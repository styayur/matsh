import { mountAbstract } from './abstraction';
import { workbench } from '@/algorithms/workbench';
import { mountSynthesis } from './synthesis';
import { examples } from '@/algorithms/examples';
import { trace,difference } from '@/algorithms/forward';
import { enclose,next } from '@/algorithms/interval';
import { integrate,chebyshev,brent,richardson,rk45,brackets } from '@/algorithms/numerical';
import { pick } from '@/i18n';
import type { Lang } from '@/lib/types';
import { svgEl } from './svg';

export const tr=(zh:string,en:string)=>pick({zh,en},document.documentElement.dataset.lang as Lang);
export const fmt=(x:number)=>Number.isFinite(x)?String(+x.toPrecision(7)):'—';
export const el=(id:string)=>document.getElementById(id)!;
export const input=(id:string)=>el(id) as HTMLInputElement;
export const say=(id:string,s:string)=>{el(id).textContent=s;};
export function numbers(){
  const k=(el('method') as HTMLSelectElement).selectedIndex;
  const notes=[
    ['差值只是误差估计，奇点会消耗细分预算。','The pair estimates error. Singularities can exhaust the subdivision budget.'],
    ['在 [−1,1] 用余弦节点插值，比较 x=0.37。离开区间可能失准。','Interpolate at cosine nodes in [−1,1] and check x=0.37. Extrapolation can fail.'],
    ['消去中心差分的二阶项。须足够光滑，极小步长会放大舍入误差。','Cancel the leading centered-difference error. Smoothness matters and tiny steps amplify rounding.'],
    ['在 [1,2] 内插值，必要时退回二分。只有连续时变号才保证存在零点。','Interpolate in [1,2], falling back to bisection. A sign change requires continuity to guarantee a root.'],
    ['y(0)=1，比较 t=1。嵌入解的差控制局部步长，不能保证全局误差。','Start with y(0)=1, compare at t=1. The embedded pair controls local steps, without guaranteeing global accuracy.'],
    ['变号区间和转折候选来自 [−1.4,1.4] 的有限采样，可能漏掉偶重根。','Sign changes and turns are sampled on [−1.4,1.4]. Even roots can be missed.'],
  ];
  say('conditions',tr(notes[k][0],notes[k][1]));
  const list=el('estimates'); list.replaceChildren();
  for(let i=1;i<=+input('level').value;i++){
    const row=document.createElement('li');list.append(row);
    try{
      const tol=10**-i;
      if(k===5){
        const {roots,turning}=brackets(x=>x**3-x,-1.4,1.4,2**i+1);
        const show=(a:number[][])=>a.map(p=>'['+p.map(x=>+x.toFixed(4)).join(', ')+']').join(' ') || '—';
        row.textContent=tr('根 ','Roots ')+show(roots)+tr(' · 转折 ',' · Turns ')+show(turning);continue;
      }
      const f=(x:number)=>1/(1+25*x*x);
      const result=[
        ()=>integrate(Math.sqrt,0,1,tol),()=>({value:chebyshev(f,i*5)(.37),cost:i*5}),
        ()=>richardson(Math.sin,1,tol),()=>brent(x=>x*x-2,1,2,tol),()=>rk45((_,y)=>y,1,1,tol)
      ][k]();
      const ref=[2/3,f(.37),Math.cos(1),Math.SQRT2,Math.E][k];
      row.textContent=(k===1?'n='+i*5:(k===2?'h=':'tol=')+tol)+' → '+fmt(result.value)+tr(' · 参考差 ',' · discrepancy ')+fmt(Math.abs(result.value-ref))+tr(' · 求值 ',' · calls ')+result.cost;
    }catch{row.textContent=tr('超出预算或精度不足','Budget or precision exhausted');}
  }
}

export function mountLab(){
  mountAbstract(tr);
  mountSynthesis(tr,fmt);
  const bench=workbench();
  const graph=el('graph'), expr=input('expression'), x=input('at'), zoom=input('zoom'), example=input('example');
  const initial=new URLSearchParams(location.search);
  // A shared chapter point can be a fraction off the standard slider grid.
  if(initial.has('sourceTopic')){
    x.step='any';
    if(initial.get('sourceTopic')==='series') x.max='63';
  }
  for(const field of [expr,x,zoom,input('step')]) if(initial.has(field.id)) field.value=initial.get(field.id)!;
  let initializing=true;
  function render(){
    graph.replaceChildren();
    el('algebra').replaceChildren();
    for(const id of ['warning','trace','live','compare','uncertainty','reason']) say(id,'');
    let compiled;
    try{compiled=bench.parse(expr.value);}catch(e){document.dispatchEvent(new Event('vc:invalid'));say('warning',String(e));return;}
    const a=+x.value, scale=80*2**+zoom.value, h=10**-Number(input('step').value);
    const steps=trace(compiled.graph,a), {value,d,d2}=steps.at(-1)!;
    const center=Number.isFinite(value)?value:0;
    const px=(u:number)=>340+scale*(u-a), py=(v:number)=>170-scale*(v-center);
    const curve=bench.plot(compiled,a,scale,center);
    function line(x1:number,y1:number,x2:number,y2:number,stroke:string,width=1){
      if([x1,y1,x2,y2].every(v=>Number.isFinite(v)&&Math.abs(v)<1e8))
        graph.append(svgEl('line',{x1,y1,x2,y2,stroke,'stroke-width':width}));
    }
    line(0,py(0),680,py(0),'var(--figure-axis)');line(px(0),0,px(0),340,'var(--figure-axis)');
    for(const path of curve.paths){
      const data=path.map(([u,v],i)=>(i?'L':'M')+px(u).toFixed(2)+' '+Math.max(-700,Math.min(1040,py(v))).toFixed(2)).join(' ');
      graph.append(svgEl('path',{d:data,fill:'none',stroke:'#275f54','stroke-width':3}));
    }
    if(Number.isFinite(value)){
      if(Number.isFinite(d)) {
        const len=160/Math.hypot(1,d);
        line(340-len,170+len*d,340+len,170-len*d,'#bf5938',2);
      }
      graph.append(svgEl('circle',{cx:340,cy:170,r:5,fill:'#97381e'}));
    }
    const dx=2**-Number(zoom.value);
    const caption=svgEl('text',{x:18,y:317,fill:'#365e55','font-size':20});
    caption.textContent='Δx = '+dx;
    graph.append(caption);
    line(18,330,98,330,'#365e55',2);
    line(18,325,18,335,'#365e55',2);
    line(98,325,98,335,'#365e55',2);
    const fd=difference(compiled.fn,a,h);
    say('live','x = '+a+' · f(x) ≈ '+fmt(value)+' · '+(Number.isFinite(d)?tr('切线斜率 ≈ ','Slope ≈ ')+fmt(d):
      !Number.isFinite(value)?tr('函数未定义或溢出','Undefined or overflow'):expr.value==='abs(x)'&&a===0?tr('不可导','Not differentiable'):tr('不能确认导数','Derivative unresolved')));
    const selected=examples.find(e=>e[0]===expr.value);
    if(selected) say('reason',tr(selected[3],selected[4]));
    say('compare','h = '+fmt(h)+tr(' · 中心差分 ≈ ',' · Central difference ≈ ')+fmt(fd)+tr(' · 与自动微分相差 ',' · AD difference ')+fmt(Math.abs(fd-d))+' · f″ ≈ '+fmt(d2));
    for(const [i,t] of steps.entries()){
      const n=compiled.graph.nodes[i], item=document.createElement('li');
      item.textContent='#'+(i+1)+' '+t.rule+(n.op==='call'?'('+n.args.map(k=>'#'+(k+1)).join(', ')+')':'')+' ≈ '+fmt(t.value)+' · d/dx ≈ '+fmt(t.d);
      el('trace').append(item);
    }
    const range=enclose(compiled.graph,[next(a-h,false),next(a+h)]);
    say('uncertainty',(range.supported&&!range.split&&range.bounds.every(Number.isFinite)?
      tr('二进制输入下，区间函数值包含于 ','For binary inputs the range lies in ')+'['+range.bounds.join(', ')+']':tr('无可靠区间界','No certified interval bound'))+
      tr(' · 留白区间 ',' · Gaps ')+curve.gaps);
    if(curve.exhausted) say('warning',tr('已达采样上限。局部放大后再观察。','Sampling budget reached. Zoom in to inspect.'));
    const url=new URL(location.href);
    for(const field of [expr,x,zoom,input('step')]) url.searchParams.set(field.id,field.value);
    if (!initializing) try{history.replaceState(history.state,'',url);dispatchEvent(new Event('vc:state'));}catch{}
    document.dispatchEvent(new CustomEvent('vc:object',{detail:{compiled,a,h,steps}}));
  }
  for(const field of [x,zoom,input('step')]) field.oninput=render;
  expr.oninput=()=>{example.value='';render();};
  example.onchange=()=>{if(example.value!==''){expr.value=examples[+example.value][0];x.value=example.value==='5'?'1':example.value==='7'?'0.25':'0';zoom.value='0';render();}};
  el('reset').onclick=()=>{expr.value='sin(x^2)';example.value='';x.value='0.7';zoom.value='0';input('step').value='4';render();};
  el('level').oninput=numbers; el('method').onchange=numbers;
  numbers();render();initializing=false;
}
