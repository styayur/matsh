import { compile } from '@/math/expr';
import type { Graph, Evidence } from '@/math/ir';

export type Rational = readonly [bigint,bigint];
export function rational(a:bigint,b=1n):Rational {
  if(!b || a.toString().length>512 || b.toString().length>512) throw new RangeError('undefined or size limit');
  if(b<0n) return rational(-a,-b);
  let x=a<0n?-a:a,y=b;
  while(y) [x,y]=[y,x%y];
  return [a/x,b/x];
}
function decimal(text:string) {
  const match=/^(\d*)(?:\.(\d*))?(?:e([+-]?\d+))?$/i.exec(text);
  if(!match || (!match[1] && !match[2])) throw new Error('nonrational');
  const exponent=Number(match[3]??0)-(match[2]?.length??0);
  if(Math.abs(exponent)>128) throw new RangeError('precision budget');
  const digits=BigInt(match[1]+(match[2]??''));
  return exponent<0 ? rational(digits,10n**BigInt(-exponent)):rational(digits*10n**BigInt(exponent));
}
const add=([a,b]:Rational,[c,d]:Rational)=>rational(a*d+b*c,b*d);
const times=([a,b]:Rational,[c,d]:Rational)=>rational(a*c,b*d);
const zero=rational(0n),one=rational(1n);
type P=Rational[];
type Fraction={n:P;d:P;excluded:P[]};
const isZero=(p:P)=>p.every(([x])=>!x);
const neg=(p:P)=>p.map(([a,b])=>rational(-a,b));
const sum=(p:P,q:P)=>Array.from({length:Math.max(p.length,q.length)},(_,i)=>add(p[i]??zero,q[i]??zero));
function mul(p:P,q:P) {
  if(p.length+q.length>34) throw new RangeError('degree limit');
  const a:P=Array(p.length+q.length-1).fill(zero);
  p.forEach((x,i)=>q.forEach((y,j)=>{a[i+j]=add(a[i+j],times(x,y));}));
  return a;
}
export function normalize(g:Graph):Fraction {
  if(g.nodes.length>80) throw new RangeError('symbolic budget');
  const list:Fraction[]=[];
  for(const t of g.nodes) {
    if(t.op!=='call'){list.push({n:t.op==='x'?[zero,one]:[decimal(t.literal)],d:[one],excluded:[]});continue;}
    const a=list[t.args[0]],b=list[t.args[1]];
    const excluded=[...a.excluded,...(b?.excluded??[])];
    let n:P,d:P;
    switch(t.name) {
      case 'neg':n=neg(a.n); d=a.d;break;
      case '+':case '-':
        n=sum(mul(a.n,b.d),mul(t.name==='+'?b.n:neg(b.n),a.d));d=mul(a.d,b.d);break;
      case '*':n=mul(a.n,b.n);d=mul(a.d,b.d);break;
      case '/':n=mul(a.n,b.d);d=mul(a.d,b.n);excluded.push(b.n);break;
      case '^':case 'pow':{
        const arg=g.nodes[t.args[1]];
        if(arg.op!=='number' || !/^\d+$/.test(arg.literal) || Number(arg.literal)>12) throw new RangeError('only small nonnegative powers');
        if(Number(arg.literal)===0) excluded.push(a.n);
        n=[one];d=[one];
        for(let i=0;i<Number(arg.literal);i++){n=mul(n,a.n);d=mul(d,a.d);}
        break;
      }
      default: throw new RangeError('outside rational expressions');
    }
    if(isZero(d)||excluded.some(isZero)) throw new RangeError('empty domain');
    list.push({n,d,excluded});
  }
  return list.at(-1)!;
}
const at=(p:P,x:Rational)=>p.reduceRight((v,c)=>add(times(v,x),c),zero);
// Horner shift p(a+t) with rational coefficients. Limits allow punctures,
// Taylor coefficients at the point require the original domain.
export function expansion(g:Graph,x:string,limit=false){
 const f=normalize(g),a=x.startsWith('-')?times(rational(-1n),decimal(x.slice(1))):decimal(x);
 const shift=(p:P)=>p.reduceRight<P>((q,c)=>sum(mul(q,[a,one]),[c]),[]);
 const n=shift(f.n),d=shift(f.d);
 const show=([v,w]:Rational)=>w===1n?String(v):v+'/'+w;
 const scale=([v,w]:Rational,[c,b]:Rational)=>rational(v*b,w*c);
 if(limit){
  const i=n.findIndex(([v])=>v!==0n),j=d.findIndex(([v])=>v!==0n);
  if(i<0||i>j)return '0';
  if(i<j)throw RangeError('pole');
  return show(scale(n[i],d[j]));
 }
 if(f.excluded.some(p=>!at(p,a)[0]))throw RangeError('excluded');
 const q:P=[];
 for(let i=0;i<=4;i++){
  let c=n[i]??zero;
  for(let j=1;j<=i;j++)c=add(c,times(q[i-j],times(rational(-1n),d[j]??zero)));
  q.push(scale(c,d[0]));
 }
 return q.map((v,i)=>'('+show(v)+')'+(i?'·t^'+i:'')).join(' + ')+' + O(t^5), t = x − ('+x+')';
}
export function exact(g:Graph,x:string):string {
  const f=normalize(g),q=x.startsWith('-')?times(rational(-1n),decimal(x.slice(1))):decimal(x);
  if(f.excluded.some(p=>!at(p,q)[0])) throw new RangeError('excluded');
  const [a,b]=at(f.n,q),[c,d]=at(f.d,q);
  const [n,m]=rational(a*d,b*c);
  return m===1n?String(n):n+'/'+m;
}
// A nonzero constant, a definite quadratic or an even polynomial with
// same-sign coefficients and a nonzero constant has no real roots.
function everywhere(p:P){
 let n=p.length-1;
 while(n>0&&!p[n][0])n--;
 if(!p[0][0])return false;
 if(n===2){
  const [a]=add(times(p[1],p[1]),times(rational(-4n),times(p[0],p[2])));
  return a<0;
 }
 return p.every(([v],i)=>!v||i%2===0&&v*p[0][0]>0n);
}
export function compareRational(a:string,b:string,moduloConstant=false):'exact'|'conditional'|'different'|'unknown' {
 try{
  const x=normalize(compile(a).graph),y=normalize(compile(b).graph);
  const difference=sum(mul(x.n,y.d),neg(mul(y.n,x.d)));
  if(!isZero(difference)){
   if(!moduloConstant)return 'different';
   // Two primitives on R can differ by any constant. The numerator
   // of their difference must be proportional to its denominator.
   const denominator=mul(x.d,y.d);
   const i=denominator.findIndex(([v])=>v!==0n);
   const u=mul(difference,[denominator[i]]);
   const v=mul(denominator,[difference[i]??zero]);
   if(!isZero(sum(u,neg(v))))return 'different';
  }
  return [...x.excluded,...y.excluded].every(everywhere)?'exact':'conditional';
 }catch{return 'unknown'}
}
// All exclusions are carried through a rewrite even if the result has a
// removable singularity. Cross multiplication proves equality on the common domain.
export function equivalence(a:string,b:string):Evidence {
  const result=compareRational(a,b);
  return result==='different'?'unknown':result;
}

// Check a constant-coefficient linear ODE on R without sampling.
// The unknown and the forcing are polynomials. Coefficients start at y.
export function residual(input:string,coefficients:number[],forcing:string,initial:number[]=[]){
 try{
  if(!coefficients.length||coefficients.length>6||!coefficients.at(-1)||
     initial.length>=coefficients.length||![...coefficients,...initial].every(Number.isSafeInteger))return 'unknown';
  function polynomial(source:string){
   const f=normalize(compile(source).graph);
   if(!f.excluded.every(everywhere))return;
   if(f.d.slice(1).some(([c])=>c))throw RangeError('nonconstant denominator');
   const [a,b]=f.d[0];
   return f.n.map(c=>times(c,rational(b,a)));
  }
  let y=polynomial(input);
  const rhs=polynomial(forcing);
  if(!y||!rhs)return 'conditional';
  let error=neg(rhs);
  for(const [order,k] of coefficients.entries()){
   if(order<initial.length&&add(y[0],rational(-BigInt(initial[order])))[0])return 'initial';
   error=sum(error,mul(y,[rational(BigInt(k))]));
   y=y.length===1?[zero]:y.slice(1).map((c,i)=>times(c,rational(BigInt(i+1))));
  }
  return isZero(error)?'exact':'different';
 }catch{return 'unknown'}
}
export function checkSteps(start:string,steps:string[]){
 if(!steps.length||steps.length>12||[start,...steps].some(x=>!x.trim()||x.length>160))return {status:'unknown',index:0};
 let prior=start;
 for(const [index,step] of steps.entries()){
  const status=compareRational(prior,step);
  if(status!=='exact')return {status,index};
  prior=step;
 }
 return {status:'exact',index:steps.length};
}
