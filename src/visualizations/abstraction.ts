import { compile, type CompiledExpr } from '@/math/expr';
import { derivative,explore,guards } from '@/symbolic/derive';
import { exact,equivalence } from '@/symbolic/rational';
import { contour,distance,rotation,streamline,type Vec } from '@/algorithms/geometry';
import { svgEl } from './svg';
type T=(zh:string,en:string)=>string;
export function mountAbstract(t:T){
  const out=document.getElementById('algebra')!;
  const geom=document.getElementById('levelset')!;
  const radius=document.getElementById('radius') as HTMLInputElement;
  const other=document.getElementById('alternative') as HTMLInputElement;
  const familiar=document.getElementById('familiar') as HTMLInputElement;
  let last: {compiled:CompiledExpr;a:number}|undefined;
  function algebra(){
    out.replaceChildren();
    if(!last)return;
    const {compiled,a}=last, g=compiled.graph;
    const add=(s:string)=>{const p=document.createElement('p');p.textContent=s;out.append(p);};
    const conditions=guards(g);
    if(conditions.length)add(t('始终保留原条件 ','Keep original conditions ')+conditions.join(' · '));
    try {add(t('十进制输入的精确值 ','Exact decimal-input value ')+exact(g,String(a)));}
    catch{add(t('未得到精确值。','No exact value established.'));}
    if(other.value.trim())try {
      const alt=compile(other.value), evidence=equivalence(g.source,alt.source);
      if(evidence==='exact') add(t('精确恒等式 · 有理系数逐项相等。','Exact identity · rational coefficients agree.'));
      else if(evidence==='conditional') add(t('条件证明 · 两式只在共同定义域内保证相等。','Conditional proof · equal on the common domain only.')+' '+guards(alt.graph).join(' · '));
      else {
        const witness=[a,-2,-1,0,.25,1,2].find(x=>{
          const l=compiled.fn(x),r=alt.fn(x);
          return Number.isFinite(l)!==Number.isFinite(r) || Math.abs(l-r)>1e-10*Math.max(1,Math.abs(l),Math.abs(r));
        });
        if(witness!==undefined)add(t('数值差异或定义域差异，检查 x = ','Numerical or domain discrepancy at x = ')+witness);
        else add(t('未解决。有限样本未见差异，不能据此证明。','Unresolved. Samples found no difference. This is not a proof.'));
      }
    }catch{add(t('比较式无法解析。','Invalid comparison expression.'));}
    const result=derivative(g);
    if(result) {
      add('f′(x) = '+result.formula);
      if(result.conditions.length)add(t('导数仅在满足条件的内点使用 ','Use at interior points satisfying ')+result.conditions.join(' · '));
      for(const step of result.steps.filter(s=>!['identity','constant'].includes(s.rule)))
        add(step.rule+' · d/dx '+step.before+' → '+step.after);
    }else add(t('这个导数超出规则范围。','Outside the derivative rules.'));
    try {
      const plan=explore(g,20,familiar.checked?['distribute','double']:[]);
      const alternatives=plan.paths.filter(p=>p.steps.length).slice(0,4);
      for(const item of alternatives){
        add(t('路径 ','Path ')+item.steps.map(s=>s.rule+' → '+s.after).join(' · ')+
          (conditions.length?t('（原域上成立）',' (original domain)'):t('（精确恒等式）',' (exact identity)')));
      }
      if(!alternatives.length)add(t('未找到其他已验证的形式。','No other verified form found.'));
      if(plan.exhausted)add(t('已达 20 个候选上限。','Stopped at 20 candidates.'));
    }catch{add(t('超过搜索预算，未判定。','Unresolved within budget.'));}
  }
  document.addEventListener('vc:object',event=>{last=(event as CustomEvent).detail;if((document.getElementById('derive') as HTMLDetailsElement).open)algebra();});
  document.getElementById('expression')!.addEventListener('input',()=>{last=undefined;});
  document.getElementById('derive')!.ontoggle=algebra;
  familiar.onchange=algebra;other.oninput=algebra;
  function draw(){
    const r=Number(radius.value);
    const {segments}=contour((x,y)=>distance(x,y,r));
    geom.replaceChildren();
    const xy=([x,y]:Vec)=>[200+90*x,200-90*y].join(' ');
    const path=(p:Vec[],color:string,w:number)=>geom.append(svgEl('path',{d:'M'+p.map(xy).join(' L'),fill:'none',stroke:color,'stroke-width':w}));
    for(const seg of segments) path(seg,'#275f54',2);
    const [x,y]=[.8*r,.6*r];
    path([[x,y],[x+.36,y+.27]],'#97381e',4);
    path([[x+.22,y+.28],[x+.36,y+.27],[x+.33,y+.13]],'#97381e',3);
    path(streamline(rotation,[x,y],.02,65),'#276fa5',4);
    path([[x+.36,y-.48],[x-.36,y+.48]],'#276fa5',1);
    geom.append(svgEl('circle',{cx:200+90*x,cy:200-90*y,r:5,fill:'#213833'}));
    document.getElementById('curvature')!.textContent='r = '+r+' · ∇f = ('+(2*x).toFixed(2)+', '+(2*y).toFixed(2)+') · κ ≈ '+(1/r).toFixed(3);
  }
  radius.oninput=draw;draw();
}
