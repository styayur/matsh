import {compile} from '../math/expr';
import {trace} from '../algorithms/forward';
import type {Picture} from '../mathesis/plot';
import type {Point} from '../algorithms/adaptive';
export function prepare(src:string){
 const {fn,graph}=compile(src);
 const curve:Point[]=Array.from({length:97},(_,i)=>[.5+i/48,fn(.5+i/48)]);
 return (n:number)=>{
  if(!Number.isInteger(n)||n<2||n>8)throw Error('parameter');
  const x=n/4,h=.25,y=fn(x),next=fn(x+h);
  const jet=trace(graph,x).at(-1)!;
  const slope=jet.d,prediction=y+h*slope;
  const at=(t:number):Point=>[t,y+slope*(t-x)];
  const picture:Picture={lines:[curve,[[x,y],[x+h,next]]],secondary:[[at(x-.3),at(x+.45)]],dots:[[x,y],[x+h,next]],holes:[at(x+h)]};
  return {x,h,y,next,slope,prediction,secant:(next-y)/h,error:next-prediction,picture};
 };
}
export function grade(input:string,target:number){
 const s=input.trim();
 if(!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(s)||s.length>48||!Number.isFinite(Number(s)))return 'invalid';
 const value=Number(s),tol=1e-6*Math.max(1,Math.abs(target));
 return Math.abs(value-target)<=tol?'correct':Math.abs(value+target)<=tol?'sign':'retry';
}
