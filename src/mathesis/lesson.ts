import {flow} from './flow';
import {model} from './models';
import {draw,fmt} from './plot';
import {load,save} from './storage';
import {run} from './runtime';

export function mount(root:HTMLDetailsElement){
 const index=Number(root.dataset.model);
 const en=root.closest('article')?.lang==='en';
 const t=(zh:string,eng:string)=>en?eng:zh;
 const key=(kind:string,suffix:string)=>[kind,root.closest<HTMLElement>('[data-reader]')!.dataset.reader,en?'en':'zh',suffix].join(':');
 const stepKey=key('step','explore');
 const slider=root.querySelector<HTMLInputElement>('input[type=range]')!;
 slider.value=load(stepKey)??'3';
 const form=root.querySelector('form')!,field=form.querySelector('input')!;
 const svg=root.querySelector('svg')!;
 const feedback=root.querySelector<HTMLElement>('.ms-feedback')!;
 const steps=[...root.querySelectorAll<HTMLElement>('.ms-steps li')];
 const hint=root.querySelector<HTMLElement>('[data-tip]')!;
 const trap=root.querySelector<HTMLElement>('[data-trap]')!;
 const step=root.querySelector<HTMLButtonElement>('[data-step]')!;
 const graph=flow<any>({n:slider.valueAsNumber,stage:0},{
  calculation:{deps:['n'],derive:n=>model(index,n)},
  picture:{deps:['calculation'],derive:m=>m.picture},
  solution:{deps:['calculation'],derive:m=>m.answer},
  visibility:{deps:['stage'],derive:i=>steps.map((_,k)=>k<i)}
 });
 const variant=()=>String(graph.get('n'));
 const correct=t('正确。','Correct.');
 let cancel:(()=>void)|undefined;
 function show(){
  const m=graph.get('calculation');
  const n=graph.get('n');
  root.querySelector('output')!.value=String(n);
  draw(svg,graph.get('picture'));
  root.querySelector('.ms-result')!.textContent=['DᵤT','min f','f⁻¹(n)','x(P)','f(1+h)','f(0)−L','wₙ','Sₙ','m','Dₕ','c','max A','x₊','L(1+h)','xₙ','Pₙ(1)','Lₙ','A′(n)','Tₙ','∫','∫','A','1−1/R','L','yₙ'][index]+' ≈ '+fmt(m.value)+'  '+m.detail;
  cancel?.();field.value=load(key('answer',variant()))??'';
  feedback.textContent=load(key('done',variant()))?correct:'';
  hint.hidden=trap.hidden=true;
 }
 function reveal(){
  steps.forEach((li,i)=>li.hidden=!graph.get('visibility')[i]);
  step.textContent=[t('分步推导','Derive step by step'),t('下一步','Next step'),t('收起推导','Hide steps')][graph.get('stage')];
 }
 step.onclick=()=>{graph.set({stage:(graph.get('stage')+1)%3});reveal()};
 let frame=0;
 function change(){
  cancelAnimationFrame(frame);cancel?.();
  frame=requestAnimationFrame(()=>{
   if(graph.set({n:slider.valueAsNumber}).has('calculation')){show();save(stepKey,slider.value)}
  });
 }
 slider.oninput=change;
 if(index===1){
  svg.style.cursor='ew-resize';
  svg.onpointerdown=e=>{svg.setPointerCapture(e.pointerId);move(e)};
  svg.onpointermove=e=>{if(svg.hasPointerCapture(e.pointerId))move(e)};
  function move(e:PointerEvent){
   const rect=svg.getBoundingClientRect();
   const x=((e.clientX-rect.left)*540/rect.width-60)/444*8-1;
   slider.value=String(Math.round(x));change();
  }
 }
 root.querySelector<HTMLButtonElement>('[data-reset]')!.onclick=()=>{
  cancelAnimationFrame(frame);cancel?.();slider.value='3';graph.set({n:3,stage:0});
  save(stepKey,'');save(key('answer','3'),'');save(key('done','3'),'');show();reveal();slider.focus();
 };
 root.querySelector<HTMLButtonElement>('[data-hint]')!.onclick=()=>{
  if(hint.hidden)hint.hidden=false;else trap.hidden=!trap.hidden;
 };
 field.oninput=()=>{
  cancel?.();feedback.textContent='';save(key('answer',variant()),field.value);save(key('done',variant()),'');
 };
 form.onsubmit=e=>{
  e.preventDefault();
  const expected=graph.get('solution');
  const finish=(ok:boolean)=>{
   feedback.textContent=ok?correct:t('再检查一步。','Check this step again.');
   trap.hidden=ok;save(key('done',variant()),ok?'1':'');
  };
  if(typeof expected==='number'){
   const s=field.value.trim();
   if(!/^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(s)||!Number.isFinite(Number(s))){
    feedback.textContent=t('请输入有限小数。','Enter a finite decimal.');return;
   }
   finish(Math.abs(Number(s)-expected)<=1e-7);
  }else{
   cancel?.();
   feedback.textContent=t('正在检查…','Checking…');
   cancel=run({op:'check',src:field.value,target:expected,x:0,a:0,b:1},r=>{
    if(r.status==='ok'&&r.value==='exact')finish(true);
    else if(r.value==='conditional')feedback.textContent=t('仅在共同定义域成立，请检查被约掉的因子。','Only valid on the common domain. Check cancelled factors.');
    else if(r.status==='ok'){feedback.textContent=t('未能证明等价。请用多项式并检查展开。','Equivalence unproved. Check the expansion using a polynomial.');trap.hidden=false}
    else if(r.status==='timeout')feedback.textContent=t('核验超时，请重试。','Verification timed out. Try again.');
    else if(r.status==='cancelled')feedback.textContent='';
    else feedback.textContent=t('请检查语法和次数。','Check syntax and degree.');
   });
  }
 };
 show();reveal();
}
