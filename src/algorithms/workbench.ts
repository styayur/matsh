import { compile,type CompiledExpr } from '@/math/expr';
import type { Graph } from '@/math/ir';
import { sample } from './adaptive';
import { trace } from './forward';

export function memo<T>(limit:number) {
  if (!Number.isInteger(limit) || limit<1 || limit>32) throw new RangeError('cache capacity');
  const items=new Map<string,T>();
  return (key:string,compute:()=>T) => {
    const hit=items.has(key);
    const result=hit ? items.get(key)! : compute();
    if(hit) items.delete(key);
    else if(items.size===limit) items.delete(items.keys().next().value!);
    items.set(key,result);
    return result;
  };
}

export function workbench(){
  const expressions=memo<CompiledExpr>(8);
  const curves=memo<ReturnType<typeof sample>>(3);
  return {
    parse: (text:string)=>expressions(text,()=>compile(text)),
    plot: (expr:CompiledExpr,x:number,scale:number,center:number)=>
      curves(JSON.stringify([expr.source,x,scale,center]),
        ()=>sample(expr,x-340/scale,x+340/scale,scale,4096,center))
  };
}

export interface Neighborhood { graph:Graph; at:number; stride:number }
export function neighbors({graph,at,stride}:Neighborhood) {
  return [-2,-1,0,1,2].map(i=>{
    const x=+(at+i*stride).toFixed(2);
    const {value,d}=trace(graph,x).at(-1)!;
    return {x,value,d};
  });
}
