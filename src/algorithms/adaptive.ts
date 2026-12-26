import type { CompiledExpr } from '@/math/expr';
import { enclose } from './interval';

export type Point=[number,number];
export function sample(expr:CompiledExpr, lo:number, hi:number, pixelsPerUnit:number, budget=4096,center=0) {
  if (!(lo<hi && Number.isFinite(hi-lo) && pixelsPerUnit>0 && Number.isFinite(pixelsPerUnit) && Number.isInteger(budget) && budget>=3 && budget<=32768)) throw new RangeError('sample budget or range');
  const cache=new Map<number,number>();
  const paths:Point[][]=[];
  let exhausted=false, gaps=0;
  function at(x:number){
    if(cache.has(x)) return cache.get(x)!;
    if(cache.size>=budget) {exhausted=true;return NaN;}
    const y=expr.fn(x);cache.set(x,y);return y;
  }
  function visit(a:number,b:number,depth:number) {
    if(exhausted) return;
    const m=a+(b-a)/2, fa=at(a), fb=at(b), fm=at(m);
    if (![fa,fb,fm].some(Number.isFinite)) {gaps++;return;}
    const valid=[fa,fb,fm].every(Number.isFinite);
    const range=enclose(expr.graph,[a,b]);
    if (range.supported && !range.split && ((range.bounds[0]-center)*pixelsPerUnit>1200 || (range.bounds[1]-center)*pixelsPerUnit < -1200)) return;
    const jump=Math.max(Math.abs(fa-fm),Math.abs(fb-fm))*pixelsPerUnit;
    const deviation=Math.abs(fm-(fa/2+fb/2))*pixelsPerUnit;
    const uncertain = !valid || range.split || jump>64 || deviation>0.45;
    if (uncertain && depth<12 && m!==a && m!==b) {
      visit(a,m,depth+1); visit(m,b,depth+1); return;
    }
    // Never draw across a suspected pole, step or unresolved high-frequency cell.
    if (uncertain || exhausted) {gaps++;return;}
    const last=paths.at(-1);
    if(last && last.at(-1)![0]===a) last.push([b,fb]);
    else paths.push([[a,fa],[b,fb]]);
  }
  const cells=Math.min(192,Math.max(1,Math.floor((budget-1)/2)));
  const x=(i:number)=>i===cells?hi:lo+(hi-lo)*(i/cells);
  for(let i=0;i<cells && !exhausted;i++) visit(x(i),x(i+1),0);
  return {paths, evaluations:cache.size,gaps,exhausted};
}
