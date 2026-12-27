import type {Picture} from './plot';
import type {Point} from '@/algorithms/adaptive';
import {multiply} from './compute';
import {riemann,trapezoid} from '@/math/calculus';

type F=(x:number)=>number;
const seq=(n:number,f:(k:number)=>Point)=>Array.from({length:n+1},(_,i)=>f(i));
const curve=(f:F,a:number,b:number)=>seq(128,i=>{const x=a+(b-a)*i/128;return [x,f(x)]});
const area=(f:F,a:number,b:number):Point[]=>[[a,0],...curve(f,a,b),[b,0],[a,0]];
const square=(x:number)=>x*x;
const {sqrt,exp,log,sin,cos,PI}=Math;
export function model(index:number,n:number){
 if(!Number.isInteger(n)||n<1||n>6)throw RangeError('parameter');
 const h=1/n,r=n+1;
 const result=(value:number,answer:number|string,picture:Picture,detail='')=>({value,answer,picture,detail});
 switch(index){
  case 0:{
   const len=Math.hypot(n,1),x=n+n/len,y=1+1/len;
   const v=multiply([[2*n,2]],[[3/5],[4/5]])[0][0];
   const rings=[1,2,3,4,5,6].map(k=>curve(t=>sqrt(Math.max(0,k*k-t*t)),0,k));
   const arrow:Point[]=[[n,1],[x,y],[x-.2*n/len-.1/len,y-.2/len+.1*n/len],[x,y],[x-.2*n/len+.1/len,y-.2/len-.1*n/len]];
   return result(v,-v,{lines:rings,secondary:[arrow,[[n,1],[n+.6,1.8]]],dots:[[n,1]],equal:true},'∇T = ('+2*n+', 2)');
  }
  case 1:return result(1,'x^2-'+2*n+'*x+'+(n*n+1),{lines:[curve(x=>square(x-n)+1,-1,7)],secondary:[curve(square,-1,7)],dots:[[n,1]]},'x = '+n);
  case 2:return result(sqrt(n),-sqrt(n),{lines:[curve(square,0,sqrt(6)),seq(128,i=>[square(i/128*sqrt(6)),i/128*sqrt(6)])],secondary:[[[0,0],[6,6]]],dots:[[sqrt(n),n],[n,sqrt(n)]],equal:true});
  case 3:{
   const t=n*PI/6,x=2*cos(t),y=2*sin(t);
   return result(x,2*t,{lines:[seq(128,i=>[2*cos(t*i/128),2*sin(t*i/128)]),[[0,0],[x,y]]],secondary:[[[x,y],[x,0]]],dots:[[x,y]],equal:true},'θ = '+n+'π/6');
  }
  case 4:{
   const d=2**-n;
   return result(2+d,2-d,{lines:[[[0,1],[1,2]],[[1,2],[2,3]]],holes:[[1,2]],dots:[[1-d,2-d],[1+d,2+d]]},'h = '+d);
  }
  case 5:return result(n-2,3*Math.abs(n-2),{lines:[[[-1,1],[0,2]],[[0,2],[1,3]]],holes:n===2?[]:[[0,2]],dots:[[0,n]]});
  case 6:{
   let a=1,b=2;
   for(let i=0;i<n;i++){const c=(a+b)/2;if(c*c<2)a=c;else b=c}
   return result(b-a,(b-a)/2,{lines:[curve(x=>x*x-2,1,2)],secondary:[[[a,-1],[a,2]],[[b,-1],[b,2]]],dots:[[a,a*a-2],[b,b*b-2]]},'['+a+', '+b+']');
  }
  case 7:{
   const dots=seq(n,k=>[k,2-2**(1-k)]);
   return result(dots[n][1],2**-n,{lines:[],dots,secondary:[[[0,2],[6,2]]]},'2 − Sₙ = '+2**(1-n));
  }
  case 8:return result((square(1+h)-1)/h,2-h,{lines:[curve(square,0,2),[[1,1],[1+h,square(1+h)]]],secondary:[[[0,-1],[2,3]]],dots:[[1,1],[1+h,square(1+h)]]});
  case 9:{
   const f=(x:number)=>x**3;
   return result((f(1+h)-f(1-h))/(2*h),square(h/2),{lines:[curve(f,0,2),[[1-h,f(1-h)],[1+h,f(1+h)]]],secondary:[[[0,-2],[2,4]]],dots:[[1-h,f(1-h)],[1+h,f(1+h)]]});
  }
  case 10:return result(n/2,n+'*x-'+n*n+'/4',{lines:[curve(square,0,n),[[0,0],[n,n*n]]],secondary:[[[0,-n*n/4],[n,.75*n*n]]],dots:[[n/2,n*n/4]]});
  case 11:return result(square(n/2),n*n,{lines:[curve(x=>x*(n-x),0,n)],dots:[[n/2,n*n/4]],secondary:[[[n/2,0],[n/2,n*n/4]]]});
  case 12:{
   const x=sqrt(n/3),f=(t:number)=>t**3-n*t;
   return result(x,-6*x,{lines:[curve(f,-2.4,2.4)],secondary:[[[-2,-12],[2,12]]],dots:[[x,f(x)],[-x,f(-x)],[0,0]]});
  }
  case 13:return result(1+h/2,1+h/2-sqrt(1+h),{lines:[curve(sqrt,0,2)],secondary:[[[0,.5],[2,1.5]]],dots:[[1+h,sqrt(1+h)],[1+h,1+h/2]]});
  case 14:{
   let x=2;
   const trace:Point[]=[];
   for(let k=0;k<n;k++){trace.push([x,x*x-2]);x=(x+2/x)/2;trace.push([x,0])}
   return result(x,(n+2/n)/2,{lines:[curve(t=>t*t-2,1.3,2)],secondary:[trace],dots:[[x,0]]},'|xₙ²−2| = '+Math.abs(x*x-2).toExponential(3));
  }
  case 15:{
   function p(t:number){let y=1;for(let k=n;k>0;k--)y=1+t*y/k;return y}
   let fact=1;for(let k=1;k<=r;k++)fact*=k;
   return result(p(1),1/fact,{lines:[curve(exp,-1,2)],secondary:[curve(p,-1,2)],dots:[[1,p(1)]]},'|e−Pₙ(1)| = '+Math.abs(Math.E-p(1)).toPrecision(5));
  }
  case 16:case 18:{
   const left=index===16;
   const panels=Array.from({length:n},(_,i):Point[]=>{
    const x=i/n,y=(i+1)/n;
    return [[x,0],[x,x*x],[y,left?x*x:y*y],[y,0],[x,0]];
   });
   const value=left?riemann(square,0,1,n,'left'):trapezoid(square,0,1,n);
   return result(value,left?1/n:1/(24*n*n),{lines:[curve(square,0,1)],shade:panels},'|Δ| = '+Math.abs(value-1/3).toPrecision(5));
  }
  case 17:return result(n*n,n**3+'*x^2',{lines:[curve(square,0,6)],shade:[area(square,0,n)],dots:[[n,n*n]]},'A(n) = '+(n**3/3).toPrecision(5));
  case 19:{
   const f=(x:number)=>2*x/(1+x*x);
   return result(log(1+n*n),log((1+n*n)/2),{lines:[curve(f,0,6)],shade:[area(f,0,n)]},'u = '+(1+n*n));
  }
  case 20:{
   const f=(x:number)=>x*exp(x);
   return result((n-1)*exp(n)+1,(1-exp(-n))/n,{lines:[curve(f,0,n)],shade:[area(f,0,n)]},'neⁿ = '+f(n).toPrecision(6));
  }
  case 21:{
   const p=curve(square,0,n);
   return result(n**3/6,n*n/4,{lines:[p,[[0,0],[n,n*n]]],shade:[[...p,[0,0]]],secondary:[[[n/2,n*n/4],[n/2,n*n/2]]]});
  }
  case 22:{
   const f=(x:number)=>1/(x*x);
   return result(1-1/r,1/(2*r),{lines:[curve(f,1,8)],shade:[area(f,1,r)]},'R = '+r+' · Δ = '+(1/r).toPrecision(5));
  }
  case 23:{
   const x=3*cos(n),y=3*sin(n);
   return result(3*n,Math.hypot(3-x,y),{lines:[seq(128,i=>[3*cos(n*i/128),3*sin(n*i/128)])],secondary:[[[x,y],[x-y/3,y+x/3]]],dots:[[3,0],[x,y]],equal:true});
  }
  case 24:{
   const points=seq(n,k=>[k/n,(1+h)**k]);
   return result(points[n][1],2*(Math.E-points[n][1]),{lines:[curve(exp,0,1)],secondary:[points],dots:points});
  }
  default:throw RangeError('unknown lesson');
 }
}
