import {runNotebook} from './reactive.ts';
import {elimination,qr,svd,eigen2,lu} from './linear.ts';
import {executeProgram} from './program.ts';
export const protocol=1;
function range(ok:boolean,message='domain or budget'):asserts ok{if(!ok)throw RangeError(message)}
const finite=(x:number)=>Number.isFinite(x)&&Math.abs(x)<=1e9;
const count=(n:number,max:number)=>Number.isInteger(n)&&n>=1&&n<=max;
const mean=(v:number[])=>v.reduce((a,b)=>a+b,0)/v.length;
// Compute the small tail directly using the central series near zero
// and Laplace's continued fraction for the Mills ratio beyond it.
function tail(x:number){
 const a=Math.abs(x),phi=Math.exp(-a*a/2)/Math.sqrt(2*Math.PI);
 let q:number;
 if(a<1.5){
  let term=a,sum=a;
  for(let j=1;j<=32;j++){
   term*=a*a/(2*j+1);
   sum+=term;
   if(term<=Number.EPSILON*sum)break;
  }
  q=.5-phi*sum;
 }else{
  let r=0;
  for(let j=192;j>=1;j--)r=j/(a+r);
  q=phi/(a+r);
 }
 return x<0?1-q:q;
}
const critical95=1.959963984540054;
export function zPower(n:number,effect:number){
 range(count(n,100000)&&finite(effect),'invalid sample size or effect');
 const shift=effect*Math.sqrt(n);
 return Math.min(1,tail(critical95-shift)+tail(critical95+shift));
}
export function distribution(family:string,p:number,x:number){
 range(finite(p)&&finite(x));
 if(family==='normal'){
  range(p>0&&p*p>0);return {density:Math.exp(-((x/p)**2)/2)/(p*Math.sqrt(2*Math.PI)),cdf:tail(-x/p),survival:tail(x/p),mean:0,variance:p*p};
 }
 if(family==='exponential'){
  range(p>0&&Number.isFinite(1/p**2));return {density:x<0?0:p*Math.exp(-p*x),cdf:x<0?0:-Math.expm1(-p*x),mean:1/p,variance:1/p**2};
 }
 if(family==='bernoulli'){
  range(p>=0&&p<=1);return {mass:x===0?1-p:x===1?p:0,cdf:x<0?0:x<1?1-p:1,mean:p,variance:p*(1-p)};
 }
 range(family==='poisson'&&p>0&&p<=100&&x<=2048);
 let mass=Math.exp(-p),cdf=0;
 for(let i=0;i<=x;i++){if(i)mass*=p/i;cdf+=mass}
 return {mass:Number.isInteger(x)&&x>=0?mass:0,cdf:Math.min(1,cdf),mean:p,variance:p};
}
export function sampleStats(x:number[],y:number[],sigma:number,mu:number){
 range(Array.isArray(x)&&Array.isArray(y)&&x.length===y.length&&x.length>1&&x.length<=4096&&x.every(finite)&&y.every(finite)&&finite(sigma)&&sigma>0&&finite(mu));
 const a=mean(x),b=mean(y),dx=x.map(v=>v-a);
 const cov=dx.reduce((s,v,i)=>s+v*(y[i]-b),0)/(x.length-1);
 const variance=dx.reduce((s,v)=>s+v*v,0)/(x.length-1);
 const se=sigma/Math.sqrt(x.length),z=(a-mu)/se;
 range(se>0&&Number.isFinite(z),'standard error underflow or statistic overflow');
 const slope=variance?cov/variance:null;
 return {mean:a,variance,covariance:cov,slope,intercept:slope===null?null:b-slope*a,CI95:[a-critical95*se,a+critical95*se],z,pTwoSided:Math.min(1,2*tail(Math.abs(z))),assumption:'iid normal X, known population σ, H₀: E[X] = μ'};
}
export function simulate(n:number,seed:number){
 range(count(n,100000)&&Number.isInteger(seed)&&finite(seed));
 const u=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)+.5)/4294967296;
 let hits=0;for(let i=0;i<n;i++)if(u()**2+u()**2<=1)hits++;
 const p=hits/n;return {pi:4*p,estimatedSE:4*Math.sqrt(p*(1-p)/n)};
}
type Pair=[number,number];
export function product([a,b]:Pair,[c,d]:Pair):Pair{return [a*c-b*d,a*d+b*c]}
export function complex(mode:string,x:number,y:number){
 range(finite(x)&&finite(y));const z:Pair=[x,y];
 switch(mode){
  case 'square':return product(z,z);
  case 'conjugate':return [x,-y] as Pair;
  case 'exp':range(Math.abs(x)<700,'overflow');return [Math.exp(x)*Math.cos(y),Math.exp(x)*Math.sin(y)] as Pair;
  case 'inverse':{const d=x*x+y*y;range(d>1e-24,'pole or near pole');return [x/d,-y/d] as Pair}
  default:throw RangeError('unsupported');
 }
}
export function contour(mode:string,r:number,n:number){
 range(finite(r)&&r>0&&count(n,8192)&&n>=8);
 let real=0,imaginary=0;
 for(let i=0;i<n;i++){
  const t=2*Math.PI*(i+.5)/n,x=r*Math.cos(t),y=r*Math.sin(t);
  const [u,v]=product(complex(mode,x,y),[-y,x]);real+=u;imaginary+=v;
 }
 return {real:real*2*Math.PI/n,imaginary:imaginary*2*Math.PI/n,assumption:'counterclockwise circle centered at 0, midpoint quadrature'};
}
export function jacobian(f:(p:number[])=>number[],point:number[]){
 range(Array.isArray(point)&&count(point.length,8)&&point.every(finite));
 const center=f(point);range(count(center.length,8)&&center.every(finite));
 const columns=point.map((x,i)=>{
  const h=Math.cbrt(Number.EPSILON)*Math.max(1,Math.abs(x));
  const at=(s:number)=>f(point.map((v,j)=>j===i?v+s*h:v));
  const a=at(1),b=at(-1);
  range(a.length===center.length&&b.length===center.length&&a.every(finite)&&b.every(finite));
  return a.map((v,j)=>(v-b[j])/(2*h));
 });
 return center.map((_,i)=>columns.map(col=>col[i]));
}
export function mapping(mode:string,x:number,y:number){
 const value=complex(mode,x,y);
 const J=jacobian(([a,b])=>complex(mode,a,b),[x,y]);
 return {value,J,gradientRealPart:J[0],CRresidual:Math.hypot(J[0][0]-J[1][1],J[1][0]+J[0][1]),assumption:'smooth neighbourhood, finite differences only'};
}
export function ode(rate:number,y:number,end:number,n:number){
 range([rate,y,end].every(finite)&&end>0&&count(n,16384));
 const z=rate*end/n;
 const factor=1+z+z*z/2+z**3/6+z**4/24;
 const exact=y*Math.exp(rate*end);
 let euler=y,rk4=y;
 for(let i=0;i<n;i++){euler*=1+z;rk4*=factor}
 range([exact,euler,rk4].every(Number.isFinite),'overflow');
 return {euler,rk4,exact,eulerError:Math.abs(exact-euler),rk4Error:Math.abs(exact-rk4),eulerAmplification:Math.abs(1+z),rk4Amplification:Math.abs(factor),equation:'y′ = λy'};
}
export function interpolate(xs:number[],ys:number[],t:number){
 range(Array.isArray(xs)&&Array.isArray(ys)&&count(xs.length,16)&&xs.length===ys.length&&xs.every(finite)&&ys.every(finite)&&finite(t));
 const coeff=ys.slice();
 for(let d=1;d<xs.length;d++)for(let i=xs.length-1;i>=d;i--){
  const h=xs[i]-xs[i-d];range(Math.abs(h)>1e-12*Math.max(1,Math.abs(xs[i]),Math.abs(xs[i-d])),'repeated or near-coincident nodes');
  coeff[i]=(coeff[i]-coeff[i-1])/h;
 }
 return {value:coeff.reduceRight((a,b,i)=>a*(t-xs[i])+b),coeff};
}
export function exponential(x:number,y:number,n:number){
 range(finite(x)&&finite(y)&&Math.hypot(x,y)<=8&&count(n,64));
 let v:Pair=[1,0],sum:Pair=[1,0];
 for(let i=1;i<=n;i++){v=product(v,[x/i,y/i]);sum=[sum[0]+v[0],sum[1]+v[1]]}
 return {sum,order:n,assumption:'Maclaurin polynomial for exp(x+iy)'};
}
function linked(program:unknown){
 if(!Array.isArray(program)||program[0]!=='toplevel'||program.length<3)throw Error('notebook shape');
 const cells=program.slice(1).map((ast,i)=>({id:String(i),ast}));
 const results=runNotebook(cells);
 const target=results.find(r=>r.id===String(cells.length-1));
 if(target?.status!=='ok'||target.value===undefined)throw Error('dependency failure');
 return target.value;
}
const methods={linked,notebook:runNotebook,program:executeProgram,elimination,qr,lu,svd,eigen2,distribution,sampleStats,simulate,mapping,contour,ode,interpolate,exponential};
export function calculate(op:string,input:string){
 range(input.length<=16384&&Object.hasOwn(methods,op));
 const args:unknown=JSON.parse(input);
 const fn=methods[op as keyof typeof methods];range(Array.isArray(args)&&args.length<=fn.length);
 const result=Reflect.apply(fn,undefined,args);
 return JSON.stringify(result,(_,v)=>{if(typeof v==='number')range(Number.isFinite(v),'nonfinite');return v},2);
}
