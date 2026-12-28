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
// Coefficients in ascending order. Trim only exact zeroes. Use [] for
// zero during long division so each iteration strictly decreases degree.
function trim(p:P) {
 let n=p.length;
 while(n&&!p[n-1][0])n--;
 return p.slice(0,n);
}
function divmod(p:P,q:P) {
 const r=trim(p),d=trim(q);
 if(!d.length)throw new RangeError('division by zero polynomial');
 const quotient:P=Array(Math.max(0,r.length-d.length+1)).fill(zero);
 const [a,b]=d.at(-1)!;
 while(r.length>=d.length){
  const offset=r.length-d.length;
  const k=times(r.at(-1)!,rational(b,a));
  quotient[offset]=k;
  d.forEach((c,i)=>{r[i+offset]=add(r[i+offset],times(c,[-k[0],k[1]]))});
  while(r.length&&!r.at(-1)![0])r.pop();
 }
 return {quotient,remainder:r};
}
function gcd(p:P,q:P) {
 let a=trim(p),b=trim(q);
 while(b.length)[a,b]=[b,divmod(a,b).remainder];
 return a;
}
// Sturm variations at ±infinity count distinct real roots, even when
// the final remainder is a nonconstant gcd. All coefficient size limits
// are still enforced by rational(). Overflow never certifies equality.
function realRoots(p:P) {
 const f=trim(p);
 if(!f.length)throw new RangeError('zero polynomial');
 if(f.length===1)return 0;
 const chain=[f,f.slice(1).map((v,i)=>times(v,rational(BigInt(i+1))))];
 while(chain.at(-1)!.length>1){
  const r=divmod(chain.at(-2)!,chain.at(-1)!).remainder;
  if(!r.length)break;
  chain.push(neg(r));
 }
 function variations(left:boolean) {
  let last=0,n=0;
  for(const q of chain){
   const sign=(q.at(-1)![0]>0n?1:-1)*(left&&q.length%2===0?-1:1);
   if(last&&last!==sign)n++;
   last=sign;
  }
  return n;
 }
 return variations(true)-variations(false);
}
function everywhere(p:P){
 let n=p.length-1;
 while(n>0&&!p[n][0])n--;
 if(!p[0][0])return false;
 if(n===2){
  const [a]=add(times(p[1],p[1]),times(rational(-4n),times(p[0],p[2])));
  return a<0;
 }
 return p.every(([v],i)=>!v||i%2===0&&v*p[0][0]>0n)||realRoots(p)===0;
}

// Remove the complete multiplicity of every shared factor. Only real
// zero sets matter here, including irrational points that cannot be sampled.
function outside(p:P,excluded:P[]){
 p=trim(p);
 for(const q of excluded){
  while(p.length>1){
   const divisor=gcd(p,q);
   if(divisor.length<=1)break;
   p=divmod(p,divisor).quotient;
  }
 }
 return p;
}
function sameExclusions(a:P[],b:P[]){
 const covered=(p:P[],q:P[])=>p.every(f=>everywhere(outside(f,q)));
 return covered(a,b)&&covered(b,a);
}
type Equation=[string,string];
function equation([left,right]:Equation){
 const a=normalize(compile(left).graph),b=normalize(compile(right).graph);
 const excluded=[...a.excluded,...b.excluded];
 const p=outside(sum(mul(a.n,b.d),neg(mul(b.n,a.d))),excluded);
 return {p,excluded};
}
// Each step must preserve the real solution set of the original equation.
// Identities have cofinite solution sets, so compare their exclusions too.
export function equationStep(from:Equation,to:Equation){
 try{
  if([...from,...to].some(x=>!x.trim()||x.length>160))return 'unknown';
  const a=equation(from),b=equation(to);
  if(!a.p.length&&!b.p.length)return sameExclusions(a.excluded,b.excluded)?'exact':'domain';
  if(!a.p.length)return 'missing';
  if(!b.p.length)return 'extra';
  const added=realRoots(outside(b.p,[a.p]))>0;
  const lost=realRoots(outside(a.p,[b.p]))>0;
  if(added&&a.excluded.some(q=>realRoots(gcd(b.p,q))>0))return 'domain';
  if(added)return 'extra';
  return lost?'missing':'exact';
 }catch{return 'unknown'}
}

// Certify all and only the real solutions of left=right represented by a
// finite set of rational numbers. Strip *every* multiplicity of a forbidden
// root before testing completeness. Irrational real roots also count.
export function checkRealSolutions(left:string,right:string,submitted:Rational[]){
 try{
  if(submitted.length>40)return 'unknown';
  const {p,excluded}=equation([left,right]);
  if(!p.length)return 'infinite';
  const roots=new Map(submitted.map(v=>rational(...v)).map(v=>[v.join('/'),v]));
  for(const v of roots.values()){
   if(excluded.some(q=>!at(q,v)[0]))return 'domain';
   if(at(p,v)[0])return 'extra';
  }
  return realRoots(p)===roots.size?'exact':'missing';
 }catch{return 'unknown'}
}

// A witness is a refutation only. Failure to find one proves nothing.
export function counterexample(left:string,right:string){
 try{
  if(left.length>160||right.length>160)return;
  const a=normalize(compile(left).graph),b=normalize(compile(right).graph);
  function value(f:Fraction,x:Rational){
   if(f.excluded.some(q=>!at(q,x)[0]))return null;
   const [n,d]=at(f.n,x),[u,v]=at(f.d,x);
   const [p,q]=rational(n*v,d*u);
   return q===1n?String(p):p+'/'+q;
  }
  for(const k of [0,1,-1,2,-2,3,-3,4,-4,5,-5,6,-6]){
   const x=rational(BigInt(k)),l=value(a,x),r=value(b,x);
   if(l!==r)return {x:k,left:l,right:r};
  }
  return;
 }catch{return}
}
export function compareRational(a:string,b:string,moduloConstant=false,preserveDomain=false):'exact'|'conditional'|'different'|'unknown' {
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
  if(preserveDomain&&!moduloConstant)return sameExclusions(x.excluded,y.excluded)?'exact':'conditional';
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
  const status=compareRational(prior,step,false,true);
  if(status!=='exact')return {status,index};
  prior=step;
 }
 return {status:'exact',index:steps.length};
}
