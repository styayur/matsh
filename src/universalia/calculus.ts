// Native trig implementations can round adjacent inputs to the same value
// in one engine and distinct values in another. A forward quotient can then
// lose every digit. Within the unit interval use a fixed-point Taylor sum.
// Scaling by 2^128 is exact for the binary64 inputs retained here. Each
// integer division truncates by less than one unit of that fixed-point grid.
// After 19 updates the next term is at most 1/40!. This is a reproducible
// approximation, not a general correctly-rounded transcendental library.
const scale=1n<<128n;
function unitTrig(x:number,cosine:boolean){
 if(Math.abs(x)>1)return cosine?Math.cos(x):Math.sin(x);
 if(Math.abs(x)<2**-27)return cosine?1:x;
 const u=BigInt(x*2**128),square=u*u;
 let term=cosine?scale:u,total=term;
 for(let i=cosine?1n:2n;i<=38n;i+=2n){
  term=-(term*square)/(scale*scale*i*(i+1n));
  if(term===0n)break;
  total+=term;
 }
 return Number(total)/2**128;
}
export const sine=(x:number)=>unitTrig(x,false);
export const cosine=(x:number)=>unitTrig(x,true);

// Value, first derivative and second derivative propagated together.
// Julia's cross-check instead differentiates the expression tree.
type Jet=[number,number,number];
function guard(ok:unknown):asserts ok {if(!ok)throw RangeError('calculus domain or budget')}
function finite(j:Jet):Jet{
 guard(j.every(n=>Number.isFinite(n)&&Math.abs(n)<=2**52));return j;
}
export function derivative(body:unknown,variable:string,x:number,order:number,resolve:(s:string)=>number,charge:()=>void){
 guard(order===1||order===2);
 // Never require second-order intermediates for a first derivative.
 function product([x,u,v]:Jet,[y,p,q]:Jet):Jet{
  return finite([x*y,u*y+x*p,order===2?v*y+2*u*p+x*q:0]);
 }
 function compose([,a,b]:Jet,y:number,p:number,q:number):Jet{
  return finite([y,p*a,order===2?q*a*a+p*b:0]);
 }
 function visit(e:unknown,depth:number):Jet{
  charge();guard(depth<32);
  if(typeof e==='number')return finite([e,0,0]);
  if(typeof e==='string')return e===variable?finite([x,1,0]):finite([resolve(e),0,0]);
  guard(Array.isArray(e)&&e.length>=2&&e.length<=18);
  if(e[0]==='block'&&e.length===2)return visit(e[1],depth+1);
  guard(e[0]==='call'&&e.length>=3);
  const [,op,...args]=e;
  const jets=args.map(a=>visit(a,depth+1));
  if(op==='+')return jets.reduce(([a,b,c],[u,v,w])=>finite([a+u,b+v,c+w]));
  if(op==='*')return jets.reduce(product);
  const t=jets[0],a=t[0];
  if(op==='-'){
   guard(jets.length<=2);
   return jets.length===1?product([-1,0,0],t):finite([a-jets[1][0],t[1]-jets[1][1],t[2]-jets[1][2]]);
  }
  if(op==='^'){
   const n=args[1];
   guard(jets.length===2&&Math.abs(jets[1][0])<=16);
   if(!Number.isInteger(n)||n<1||n>16){
    guard(a>0);
    const z=product(jets[1],compose(t,Math.log(a),1/a,-1/(a*a)));
    const y=a**jets[1][0];
    return compose(z,y,y,y);
   }
   return n===1?t:compose(t,a**n,n*a**(n-1),n*(n-1)*a**(n-2));
  }
  if(op==='/'){
   guard(jets.length===2);
   const b=jets[1][0];
   return product(t,compose(jets[1],1/b,-1/(b*b),2/b**3));
  }
  guard(jets.length===1);
  switch(op){
   case 'abs':guard(a!==0);return compose(t,Math.abs(a),Math.sign(a),0);
   case 'sin':{const y=sine(a);return compose(t,y,cosine(a),-y)}
   case 'cos':{const y=cosine(a);return compose(t,y,-sine(a),-y)}
   case 'sinh':return compose(t,Math.sinh(a),Math.cosh(a),Math.sinh(a));
   case 'cosh':return compose(t,Math.cosh(a),Math.sinh(a),Math.cosh(a));
   case 'exp':return compose(t,Math.exp(a),Math.exp(a),Math.exp(a));
   case 'log':return compose(t,Math.log(a),1/a,-1/(a*a));
   case 'sqrt':return compose(t,Math.sqrt(a),.5/Math.sqrt(a),-.25/a**1.5);
   case 'atan':return compose(t,Math.atan(a),1/(1+a*a),-2*a/(1+a*a)**2);
   case 'tan':{
    const y=Math.tan(a),p=1+y*y;
    return compose(t,y,p,2*y*p);
   }
   default:throw RangeError('unsupported derivative');
  }
 }
 return visit(body,0)[order];
}

export function secant(f:(x:number)=>number,a:number){
 guard(Math.abs(a)<=1e6);
 let fa=f(a);
 guard(Number.isFinite(fa));
 if(fa===0)return a;
 let b=a+Math.max(1,Math.abs(a))*2**-16;
 const tol=1e-10*Math.min(1,Math.abs(fa));
 for(let i=0;i<32;i++){
  guard(Math.abs(b)<=1e6);
  const fb=f(b);
  guard(Number.isFinite(fb));
  if(fb===0||(Math.abs(b-a)<=1e-12*Math.max(1,Math.abs(b))&&Math.abs(fb)<=tol))return b;
  guard(fa!==fb);
  const next=b-(b-a)*fb/(fb-fa);
  a=b;b=next;fa=fb;
 }
 throw RangeError('unconverged secant');
}

export function bracket(f:(x:number)=>number,l:number,r:number){
 guard(l<r&&l>=-1e6&&r<=1e6);
 const a=f(l),b=f(r);
 guard(Number.isFinite(a)&&Number.isFinite(b));
 if(a===0)return l;
 if(b===0)return r;
 guard((a<0)!==(b<0));
 const tol=1e-10*Math.min(1,Math.abs(a),Math.abs(b));
 for(let i=0;i<80;i++){
  const mid=l+(r-l)/2,y=f(mid);
  guard(Number.isFinite(y));
  if(y===0||(r-l<=8*Number.EPSILON*Math.max(1,Math.abs(mid))&&Math.abs(y)<=tol))return mid;
  if(mid===l||mid===r)break;
  if((y<0)===(a<0))l=mid;
  else r=mid;
 }
 throw RangeError('unconverged bracket');
}
