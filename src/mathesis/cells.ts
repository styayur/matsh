import {gradeCheckpoint} from '../universalia/checkpoint';
import {run} from './runtime';
import {draw,fmt} from './plot';
import {load,save,stateTools} from './storage';
import type {Operation,Result} from './compute';
import {flow} from './flow';

function element<K extends keyof HTMLElementTagNameMap>(tag:K,text=''){
 const el=document.createElement(tag);el.textContent=text;return el;
}
export function initCells(){
 const root=document.querySelector<HTMLElement>('[data-reader]')!;
 stateTools();
 for(const lesson of root.querySelectorAll<HTMLDetailsElement>('.ms-lesson')){
  let mounted=false;
  const open=()=>{if(location.hash==='#'+lesson.id)lesson.open=true};
  lesson.ontoggle=async()=>{
   if(lesson.open&&!mounted){mounted=true;(await import('./lesson')).mount(lesson)}
  };
  addEventListener('hashchange',open);open();
 }
 for(const article of root.querySelectorAll('article')){
  const en=article.lang==='en';
  const t=(zh:string,enText:string)=>en?enText:zh;
  const key=(kind:string,id:string)=>[kind,root.dataset.reader,en?'en':'zh',id.replace(/^en-/,'')].join(':');
  const reason=(pre:HTMLElement)=>({
   'Julia Base':t('Julia Base · 可在本机复算','Julia Base · local replay available'),
   'fragment':t('只转换一个独立函数的右式，形参记为 x。忽略同单元的其他语句，原单元未执行。参考点 x = 0.5, 1, 2。','One isolated function body with parameter x. Other statements are omitted. The cell is not executed. Reference points x = 0.5, 1, 2.'),
   'restricted':t('受限算术表达式，已与 Julia 参考值核对。','Restricted arithmetic expression checked against Julia.'),
   'value-only':t('仅计算右式，未执行赋值或函数定义。形参记为 x，参考点为 0.5、1、2。','Evaluates the right side only. The assignment or definition is omitted. Reference samples use x = 0.5, 1, 2.'),
   'Matsh SVG':t('由 Julia 采样核对的 Matsh 重绘，原图依赖 Plots','Matsh reconstruction checked at Julia samples. The original needs Plots.'),
   'unverified-context':t('前置定义或运行环境未经验证，仅供阅读和编辑。','Context or environment unverified. Read and edit only.'),
   'package-or-io':t('依赖外部包或 I/O，网页不运行。','Package or I/O required. Execution unavailable.'),
   'source-only':t('原书题目或未启用的代码，仅供阅读。','Source question or disabled code. Read only.')
  }[pre.dataset.mode!]??'');
  function editor(host:HTMLElement,id:string,pre?:HTMLElement,formula?:string){
   const original=pre?.querySelector('code')!.textContent??'';
   const expression=formula??pre?.dataset.expression;
   const range=pre?.dataset.range?.split(',').map(Number);
   const initial=expression??original;
   const draft=key('draft',id);
   const label=element('label',expression?t('Matsh 表达式 · 浏览器计算，非 Julia 运行时','Matsh expression · browser arithmetic, no Julia runtime'):t('Julia 草稿 · 仅保存在本机','Julia draft · local only'));
   const input=element('textarea');input.rows=expression?2:5;input.maxLength=expression?256:8192;
   input.spellcheck=false;input.value=load(draft)??initial;
   const changed=element('small');
   const bar=element('div');bar.className='ms-row';
   const result=element('output');result.className='ms-result';result.setAttribute('aria-live','polite');
   const graphic=element('div');
   label.append(input);host.append(label,changed,bar,result,graphic);
   const info=element('details'),summary=element('summary',t('ⓘ 运行条件与来源','ⓘ Method and source'));
   const originalInfo=pre?reason(pre)+' '+pre.dataset.needs+' · L'+pre.dataset.line:'';
   const help=t('实数、弧度、双精度。使用 x、pi、sin(x)、*、^。积分与求根限于已检查区间的连续函数，估计误差不保证上界。邻域数表不证明极限。','Real binary64, radians. Use x, pi, sin(x), *, ^. Integration and roots require continuity on the checked interval. Estimates are not bounds. Samples do not prove limits.');
   info.append(summary,element('p',originalInfo+(expression?' '+help:'')));
   if(pre?.dataset.reference)info.append(element('p','Julia 1.10.14 · '+pre.dataset.reference));
   if(formula){
    const related=Array.from(article.querySelectorAll<HTMLElement>('pre[data-range]')).find(p=>p.dataset.expression===formula);
    if(related){
     const a=element('a',t('查看对应图形与代码','See matching plot and code'));
     const cell=related.closest<HTMLElement>('.code-cell')!;
     a.href='#'+cell.id;a.onclick=()=>{cell.querySelector<HTMLDetailsElement>('.ms-cell')!.open=true};
     host.append(a);
    }
   }
   host.append(info);
   const add=(s:string,act:()=>void)=>{const b=element('button',s);b.type='button';b.onclick=act;bar.append(b);return b};
   const reset=add(t('重置','Reset'),()=>{input.value=initial;select.value=range?'plot':'value';x.value='1';a.value=String(range?.[0]??0);b.value=String(range?.[1]??1);edit();fields();input.focus()});
   let cancel:(()=>void)|undefined;
   function edit(){
    cancel?.();graphic.replaceChildren();result.textContent='';
    const dirty=input.value!==initial;
    changed.textContent=dirty?t('已修改 · 原文保留在上方','Modified · original preserved above'):'';
    save(draft,dirty?input.value:'');
   }
   input.oninput=edit;
   if(input.value!==initial)edit();
   const select=element('select');select.setAttribute('aria-label',t('运算','Operation'));
   const num=(name:string,v:number)=>{
    const box=element('label',name+' '),field=element('input');
    field.type='number';field.step='any';field.value=String(v);box.append(field);bar.append(box);return field;
   };
   if(!expression){
    add(t('导出草稿','Save draft'),()=>{
     const a=element('a');a.download='matsh-draft.jl.txt';a.href=URL.createObjectURL(new Blob([input.value],{type:'text/plain'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
    });
    reset.onclick=()=>{input.value=initial;edit();input.focus()};
    return;
   }
   for(const [op,zh,eng] of [
    ['value','求值','Evaluate'],['derivative','求导','Derivative'],['primitive','原函数','Antiderivative'],['simplify','化简','Simplify'],
    ['root','零点 · 1e−10','Root · 1e−10'],['integral','积分 · 1e−9','Integral · 1e−9'],['sum','整数求和','Finite sum'],['limit','极限邻域','Near a limit'],['plot','图像与数表','Plot & table'],
    ['rationalLimit','有理式有限极限 · 精确','Finite rational limit · exact'],['taylor','有理式四阶展开 · 精确','Rational Taylor series · order 4']
   ]){
    const o=element('option',t(zh,eng));o.value=op;select.append(o);
   }
   bar.append(select);
   const x=num('x',1),a=num('a',range?.[0]??0),b=num('b',range?.[1]??1);
   function fields(){
    x.parentElement!.hidden=!['value','limit','taylor','rationalLimit'].includes(select.value);
    a.parentElement!.hidden=b.parentElement!.hidden=!['plot','root','integral','sum'].includes(select.value);
   }
   select.value=range?'plot':'value';fields();
   function output(r:Result){
    cancel=undefined;stop.disabled=true;go.disabled=false;
    if(r.status!=='ok'){
     result.textContent={
      unsupported:t('暂不支持该变换、区间或采样密度。','Unsupported transformation, interval or sampling density.'),
      invalid:t('检查语法、定义域、区间或计算预算。','Check syntax, domain, bounds or budget.'),
      timeout:t('计算超时','Time limit exceeded'),cancelled:t('已停止','Stopped')
     }[r.status];return;
    }
    result.textContent=r.value+(r.conditions.length?'\n'+t('条件 ','Conditions ')+r.conditions.join(', '):'');
    if(r.paths){
     const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
     svg.setAttribute('role','img');svg.setAttribute('aria-label',r.value);
     const graph=flow<any>({paths:r.paths,index:0,rows:r.table??[]},{
      point:{deps:['rows','index'],derive:(rows,i)=>rows[i]},
      scene:{deps:['paths','point'],derive:(lines,p)=>({lines,dots:p?[p]:[]})}
     });
     draw(svg,graph.get('scene'));graphic.append(svg);
     if(r.table?.length){
      const slider=element('input'),read=element('span');
      slider.type='range';slider.min='0';slider.max=String(r.table.length-1);slider.value='0';slider.setAttribute('aria-label',t('选取样本','Inspect sample'));
      slider.oninput=()=>{
       graph.set({index:slider.valueAsNumber});
       draw(svg,graph.get('scene'));read.textContent=' ( '+graph.get('point').map(fmt).join(', ')+' )';
      };
      slider.dispatchEvent(new Event('input'));graphic.append(slider,read);
     }
    }
    if(r.table){
     const table=element('table'),row=table.insertRow();
     for(const name of ['x','f(x)'])row.append(element('th',name));
     for(const point of r.table){const row=table.insertRow();for(const v of point)row.insertCell().textContent=fmt(v)}
     graphic.append(table);
    }
   }
   const go=add(t('运行','Run'),()=>{
    graphic.replaceChildren();result.textContent=t('计算中…','Computing…');go.disabled=true;stop.disabled=false;
    cancel=run({op:select.value as Operation,src:input.value,x:x.valueAsNumber,a:a.valueAsNumber,b:b.valueAsNumber},output);
   });
   const stop=add(t('停止','Stop'),()=>cancel?.());stop.disabled=true;
   bar.append(reset);
   bar.oninput=()=>{cancel?.();fields();graphic.replaceChildren();result.textContent=''};
   if(range&&input.value===initial)go.click();
  }
  for(const pre of article.querySelectorAll<HTMLElement>('pre.julia')){
   const cell=pre.closest<HTMLElement>('.code-cell')!;
   // The static disclosure keeps source, editor and provenance together.
   const details=pre.closest('details')!;
   details.classList.add('ms-cell');
   const summary=details.querySelector('summary')!;
   if(pre.dataset.program)summary.textContent=t('Julia 整单元 · 浏览器执行','Julia cell · run in browser');
   else if(pre.dataset.range)summary.textContent=t('Julia 源码与图像探索','Julia source & graph');
   else if(pre.dataset.mode==='value-only')summary.textContent=t('Julia 源码 · 仅计算右式','Julia source · right side only');
   else if(pre.dataset.mode==='fragment')summary.textContent=t('Julia 源码 · 仅探索局部函数','Julia source · isolated function only');
   else if(pre.dataset.expression)summary.textContent=t('Julia 源码与表达式计算','Julia source & calculation');
   // A single expression is part of the example. Keep it beside its result.
   const line=pre.querySelector('code')!.textContent.trim();
   const execute=(done:(r:Result)=>void,ast:unknown=JSON.parse(pre.dataset.program!))=>run({
    op:'kernel',target:pre.dataset.offsets||Number(pre.dataset.depth)>1?'linked':'program',
    src:JSON.stringify([ast]),x:0,a:0,b:0
   },done);
   if(pre.dataset.numericQuestion){
    const question=element('form');question.className='ms-row';
    const label=element('label',t('数值答案','Numerical answer'));
    const field=element('input'),submit=element('button',t('计算并核对','Compute and check')),feedback=element('output');
    field.type='number';field.step='any';field.required=true;
    feedback.setAttribute('aria-live','polite');
    let cancel:(()=>void)|undefined;
    field.oninput=()=>{cancel?.();feedback.textContent=''};
    question.onsubmit=e=>{
     e.preventDefault();
     const x=field.valueAsNumber;
     if(!Number.isFinite(x)||submit.disabled)return;
     submit.disabled=true;feedback.textContent=t('计算中…','Computing…');
     cancel=execute(r=>{
      submit.disabled=false;
      feedback.textContent=t('无法核对，请重试。','Unable to check. Try again.');
      if(r.status!=='ok')return;
      let pair;
      try{pair=JSON.parse(r.value)}catch{return}
      const grade=gradeCheckpoint(pair,x);
      if(grade==='invalid')return;
      const atol=pair[1];
      const message=grade==='match'?t('与计算值一致。','Matches the computed value.'):
       grade==='low'?t('偏小，请检查单位和舍入。','Too low. Check units and rounding.'):t('偏大，请检查单位和舍入。','Too high. Check units and rounding.');
      feedback.textContent=message+t(' 绝对容差 ',' Absolute tolerance ')+atol;
      if(grade!=='match'&&cell.dataset.guidance)feedback.textContent+=' · '+cell.dataset.guidance;
     });
    };
    label.append(field);question.append(label,submit,feedback);
    if(cell.dataset.guidance){
     const note=element('details');
     note.append(element('summary',t('解题提示','Solution hint')),element('p',cell.dataset.guidance));
     if(cell.dataset.concept){
      const next=element('a',t('关联阅读','Related reading'));
      next.href='../../library/#concept-'+cell.dataset.concept;
      note.append(next);
     }
     details.after(question,note);
    }else details.after(question);
   }else if(pre.dataset.selfCheck){
    const [kind,raw,parameter]=pre.dataset.selfCheck.split(',');
    const limit=Number(parameter),answer=Number(raw);
    const question=element('form');question.className='ms-row';
    const label=element('label',kind==='boolean'?t('判断（是 1，否 0）','Yes 1, no 0'):
     kind==='choice'?t('按源码顺序填写选项号','Choice in source order')+' (1–'+limit+')':
     t('数值 · 绝对容差 ','Number · absolute tolerance ')+parameter);
    const field=element('input'),submit=element('button',t('对照原书答案','Compare with source key')),feedback=element('output');
    field.type='number';field.step=kind==='number'?'any':'1';field.required=true;
    if(kind!=='number'){field.min=kind==='boolean'?'0':'1';field.max=kind==='boolean'?'1':parameter}
    feedback.setAttribute('aria-live','polite');
    field.oninput=()=>feedback.textContent='';
    question.onsubmit=e=>{
     e.preventDefault();
     const match=Math.abs(field.valueAsNumber-answer)<=(kind==='number'?limit:0);
     feedback.textContent=match?t('与源码答案一致。','Matches the source key.'):t('与源码答案不符。','Does not match the source key.');
    };
    label.append(field);question.append(label,submit,feedback);
    question.append(element('small',t('仅比对教材中明确给出的值，未运行 Julia。','Checks the listed key only. No Julia execution.')));
    details.after(question);
   }
   if(cell.querySelector(':scope > pre.output') && !line.includes('\n') && line.length<=64){
     const preview=element('code',line);
     preview.className='ms-preview';
     summary.prepend(preview);
   }
   const mount=()=>{
     if(!details.open)return;
     details.removeEventListener('toggle',mount);
     const panel=element('div');
     panel.className='ms-editor';
     details.append(panel);
     if(pre.dataset.program){
      if(pre.dataset.previous){
       const count=Number(pre.dataset.depth);
       if(pre.dataset.offsets){
        const sources=Array.from(article.querySelectorAll<HTMLElement>('pre.julia'));
        const group=element('p',t('本地重算所用定义来自','Recompute definitions from'));
        for(const distance of pre.dataset.offsets.split(',').map(Number)){
         const prior=sources[sources.indexOf(pre)-distance]?.closest<HTMLElement>('.code-cell');
         if(!prior?.id)continue;
         const a=element('a',prior.id.replace(/^en-/,''));
         a.href='#'+prior.id;
         group.append(' ',a);
        }
        panel.append(group);
       }else panel.append(element('p',t('先在本地重算前 '+count+' 个单元的定义和赋值。','Recomputes definitions from '+count+' preceding cell(s) locally.')));
      }
      const go=element('button',t('执行整单元','Run cell')),stop=element('button',t('停止','Stop')),out=element('output');
      const program=pre.dataset.program;
      const ast=JSON.parse(program);
      const fields:HTMLInputElement[]=[];
      if(program.includes('["probe",')){
       let node=ast;
       while(node[0]==='toplevel')node=node.at(-1);
       panel.append(element('p',t('函数定义已保留。修改实数参数后重新执行。下方核对值仅对应初始输入。','The functions are callable. Edit real arguments and run again. The reference covers the initial inputs only.')));
       for(const call of node.slice(1)){
        const group=element('div');group.className='ms-row';
        group.append(element('code',call[1]+'('));
        for(let i=2;i<call.length;i++){
         const field=element('input');
         field.type='number';field.step='any';field.required=true;field.value=String(call[i]);
         field.setAttribute('aria-label',call[1]+t(' 参数 ',' argument ')+(i-1));
         field.oninput=()=>{cancel?.();out.textContent='';call[i]=field.valueAsNumber};
         fields.push(field);
         if(i>2)group.append(', ');
         group.append(field);
        }
        group.append(')');panel.append(group);
       }
      }
      if(/\["(?:points|parametric|curve)",/.test(program))panel.append(element('p',t('重算绘图坐标，每行列出横坐标和对应纵坐标。函数区间取含端点的 17 个等距点，不能据此判断连续性。','Computed plot coordinates, one point per row. Function intervals use 17 equally spaced points including the endpoints. Sampling cannot establish continuity.')));
      if(pre.dataset.polynomial)panel.append(element('p',t('整系数多项式 · 从常数项起，按 x 的升幂列出全部系数。','Integer polynomial · all coefficients in ascending powers of x, starting with the constant.')));
      if(program.includes('"rand"'))panel.append(element('p',t('可复算随机流 · 每次从 Xoshiro 种子 2026 开始。','Reproducible stream · each run starts with Xoshiro seed 2026.')));
      if(program.includes('"find_zeros"'))panel.append(element('p',t('按网格零点和变号区间查找候选根。可能遗漏相切或相邻的根，不能证明解集完整。','Searches grid zeros and sign changes. Tangencies and nearby roots may be missed. Completeness is unproved.')));
      if(program.includes('"find_zero"'))panel.append(element('p',t('区间二分要求函数连续，单初值用割线迭代。残差检查不能证明根存在或唯一。','Bisection assumes continuity. A single start uses the secant method. A residual check cannot prove existence or uniqueness.')));
      if(program.includes('"slope"'))panel.append(element('p',t('逐步传播函数值和导数，仅适用于光滑实函数。','Propagates values and derivatives for smooth real functions.')));
      let cancel:(()=>void)|undefined;
      stop.disabled=true;
      stop.onclick=()=>cancel?.();
      go.onclick=()=>{
       if(fields.some(f=>!f.reportValidity()))return;
       go.disabled=true;stop.disabled=false;out.textContent='…';
       cancel=execute(r=>{
        go.disabled=false;stop.disabled=true;
        out.textContent=r.status==='ok'?r.value:r.status+t(' · 请检查定义域、参数和计算预算。',' · Check the domain, arguments and computation budget.');
       },ast);
      };
      out.setAttribute('aria-live','polite');
      panel.append(element('p',pre.dataset.numericQuestion?t('受限语法树 · 结果依次为题目值和绝对容差。','Restricted AST · result lists the value and absolute tolerance.'):t('受限语法树 · 单元内作用域，双精度，显示末值。','Restricted AST · local scope, binary64, last value.')),
       go,stop,out,element('p',t('Julia 受限解释器核对值','Restricted Julia interpreter reference')+' · '+pre.dataset.reference));
      if(pre.dataset.range)editor(panel,cell.id,pre);
     }else editor(panel,cell.id,pre);
   };
   details.addEventListener('toggle',mount);
   mount();
  }
  for(const h of article.querySelectorAll<HTMLElement>('h6[id*="question-"],h5[id*="question-"],h4[id*="question-"],h3[id*="question-"],h2[id*="question-"]')){
   const details=element('details'),id=key('note',h.id);details.className='ms-cell';
   details.append(element('summary',t('本机作答 · 自查','Local answer · self-review')));
   details.ontoggle=()=>{
    if(!details.open||details.childElementCount>1)return;
    const input=element('textarea');input.maxLength=8192;input.rows=4;input.value=load(id)??'';
    input.setAttribute('aria-label',t('我的思路','My reasoning'));input.oninput=()=>save(id,input.value);details.append(input);
   };
   h.after(details);
  }
  article.addEventListener('click',event=>{
   if(!(event.target instanceof Element))return;
   const link=event.target.closest<HTMLAnchorElement>('a.formula[data-expression]');
   if(!link)return;
   const existing=document.getElementById('work-'+link.id);
   if(existing){existing.remove();return}
   const box=element('div');box.className='ms-cell';box.id='work-'+link.id;
   (link.closest('p,li,table')??link).after(box);
   editor(box,link.id,undefined,link.dataset.expression);
  });
 }
}
