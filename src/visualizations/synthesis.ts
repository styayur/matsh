import type { CompiledExpr } from '@/math/expr';
import type { Jet } from '@/algorithms/forward';
import { models,applicable,matchModel } from '@/algorithms/models';
import { exact } from '@/symbolic/rational';
import { derivative } from '@/symbolic/derive';
import { calculator } from './nearby';

type Snapshot={compiled:CompiledExpr; a:number; h:number; steps:Jet[]};
export function mountSynthesis(t:(zh:string,en:string)=>string, fmt:(x:number)=>string){
  const get=(id:string)=>document.getElementById(id)!;
  const set=(id:string,s:string)=>{get(id).textContent=s;};
  const field=(id:string)=>get(id) as HTMLInputElement;
  const at=field('at'), zoom=field('zoom'), source=field('expression');
  const model=get('model') as HTMLSelectElement, rows=get('rows');
  const panel=get('nearby') as HTMLDetailsElement;
  const file=get('object-file') as HTMLButtonElement;
  const study=get('study-rate') as HTMLAnchorElement;
  const rateLink=study.href;
  const choices=document.querySelectorAll<HTMLButtonElement>('[data-sign]');
  let current:Snapshot | undefined;
  const select=(x:number)=>{
    at.value=String(Math.round(x*100)/100);
    at.dispatchEvent(new Event('input'));
  };
  const table=calculator((values,engine)=>{
    rows.dataset.engine=engine;
    const body=values.map(({x,value,d})=>{
      const row=document.createElement('tr');
      const heading=document.createElement('th');
      heading.scope='row';
      const button=document.createElement('button');
      button.className='vc-btn';
      button.textContent=String(x);
      button.disabled=x<+at.min||x>+at.max;
      if(x===current?.a) button.setAttribute('aria-current','true');
      button.onclick=()=>{select(x);at.focus();};
      heading.append(button);
      row.append(heading);
      for(const n of [value,d]){
        const cell=document.createElement('td');
        cell.textContent=fmt(n);
        row.append(cell);
      }
      return row;
    });
    rows.replaceChildren(...body);
  });

  function nearby(){
    table.cancel();
    rows.replaceChildren();
    set('precision','');
    if(!panel.open || !current)return;
    const {compiled,a,steps}=current;
    table.request({graph:compiled.graph,at:a,stride:Math.max(0.01,Math.round(25/2**+zoom.value)/100)});
    // Recompute from decimal literals, never infer exactness from a small residual.
    try{
      const q=exact(compiled.graph,String(a));
      const [n,m='1']=q.split('/');
      const v=Number(n)/Number(m);
      set('precision',t('按输入小数精确计算 ','Exact decimal calculation ')+q+
        (Number.isFinite(v)&&v!==steps.at(-1)!.value?t(' · 与二进制计算存在舍入差异',' · Differs from binary evaluation'):''));
    }catch{set('precision',t('未得到精确值。','No exact value established.'));}
  }
  panel.ontoggle=nearby;
  window.addEventListener('pageshow',nearby);
  function clear(){
    current=undefined;
    file.disabled=true;
    study.href=rateLink;
    study.textContent=t('返回自学','Back to lessons')+' →';
    model.value='';
    choices.forEach(b=>b.disabled=true);
    for(const k of ['feedback','assumptions','prompt','application'])set(k,'');
    nearby();
  }
  document.addEventListener('vc:invalid',clear);
  document.addEventListener('vc:object',event=>{
    current=(event as CustomEvent<Snapshot>).detail;
    const {compiled,a,steps}=current;
    const {value,d}=steps.at(-1)!;
    file.disabled=false;
    const m=matchModel(compiled.source);
    model.value=m?.id??'';
    set('application','');
    set('assumptions','');
    if(m){
      const [x,y,rate]=m.units;
      set('assumptions',t(m.note[0],m.note[1])+' x ∈ ['+m.min+', '+m.max+'] '+x);
      set('application',t(m.title[0],m.title[1])+' · '+(applicable(m,a)?
        a+' '+x+' → '+fmt(value)+' '+y+' · '+fmt(d)+' '+rate:
        t('超出模型范围','Outside model range')+' ['+m.min+', '+m.max+'] '+x));
    }
    set('prompt','x = '+a+t('，向右看棕色切线。若未画出，选择无法确认。','. Follow the brown tangent to the right. If it is missing, choose Unresolved.'));
    set('feedback','');
    const goal=!Number.isFinite(value)?'function':!Number.isFinite(d)?'continuity':m?.id==='field'?'field':m?.id==='cool'?'evolution':'slope';
    const target=new URL(rateLink);
    target.searchParams.set('goal',goal);
    study.href=target.href;
    const labels={
      function:t('先检查定义域','Check the domain first'),
      continuity:t('区分连续与可导','Compare continuity and differentiability'),
      field:t('继续学习梯度','Explore gradients'),
      evolution:t('继续学习微分方程','Study differential equations'),
      slope:t('再看一次变化率的解释','Review rates of change')
    };
    study.textContent=labels[goal]+' →';
    choices.forEach(b=>{
      b.disabled=false;
      b.onclick=()=>{
        const sign=Number.isFinite(d)?Math.sign(d):2;
        const hint=sign===2?t('没有可靠的斜率。可检查定义域和左右斜率。','No reliable slope. Check the domain and one-sided slopes.'):
          sign===0?t('水平切线的斜率为零。再试试 x³ 在原点的情形。','A level tangent has zero slope. Try x³ at zero.'):
          sign>0?t('正斜率表示切线向右上升。','A positive slope tilts up to the right.'):t('负斜率表示切线向右下降。','A negative slope tilts down to the right.');
        set('feedback',(Number(b.dataset.sign)===sign?t('判断正确。','Correct. '):t('再看一眼。','Look again. '))+hint);
      };
    });
    nearby();
  });
  model.onchange=()=>{
    const m=models.find(item=>item.id===model.value);
    if(!m){source.focus();model.value=matchModel(source.value)?.id??'';return;}
    source.value=m.source;
    at.value=String(m.at);
    zoom.value='0';
    source.dispatchEvent(new Event('input'));
    at.focus();
  };
  const graph=document.querySelector<SVGSVGElement>('#graph')!;
  graph.onclick=event=>{
    if(!current)return;
    const transform=graph.getScreenCTM();
    if(!transform)return;
    const point=new DOMPoint(event.clientX,event.clientY).matrixTransform(transform.inverse());
    select(current.a+(point.x-340)/(80*2**+zoom.value));
  };
  file.onclick=()=>{
    if(!current)return;
    const {compiled,a,h,steps}=current;
    const data={schema:'visualcalculus/1',graph:compiled.graph,at:a,h,steps,
      model:matchModel(compiled.source)?.id??null,derivation:derivative(compiled.graph)??null};
    const aTag=document.createElement('a');
    aTag.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));
    aTag.download='function.json';
    aTag.click();
    setTimeout(()=>URL.revokeObjectURL(aTag.href),10000);
  };
}
