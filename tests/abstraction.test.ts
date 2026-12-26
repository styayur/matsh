import { it,expect } from 'vitest';
import { compile } from '@/math/expr';
import { trace } from '@/algorithms/forward';
import { exact,equivalence,rational } from '@/symbolic/rational';
import { derivative,explore,guards } from '@/symbolic/derive';
import { distance,contour,rotation,streamline,convolution } from '@/algorithms/geometry';
import { planeCell,dualCorner,components } from '../lab/geometry';
import { record } from '../lab/record.mjs';
const graph=(f:string)=>compile(f).graph;

it('normalizes rational coefficients without filling any removable holes',()=>{
  expect(rational(4n,-6n)).toEqual([-2n,3n]);
  expect(exact(graph('0.1+.2'),'0')).toBe('3/10');
  expect(exact(graph('(1e16+x)-1e16'),'1')).toBe('1');
  for(const h of ['x/x','0*(1/x)','1/(1/x)','x^0']) expect(()=>exact(graph(h),'0')).toThrow();
  expect(equivalence('(x^2-1)/(x-1)','x+1')).toBe('conditional');
  expect(equivalence('x+x','2*x')).toBe('exact');
  expect(equivalence('sin(x)','x')).toBe('unknown');
  expect(equivalence('x^65','x')).toBe('unknown');
  expect(guards(graph('sqrt(1/x)'))).toHaveLength(2);
});
it('symbolic derivatives agree with forward AD at regular samples',()=>{
  for(const f of ['sin(x^2)','exp(3*x)','x/(1+x)','sqrt(x)','x^1','x^0','ln(x)']){
    const g=graph(f),d=derivative(g)!;
    for(const x of [.25,1,2])expect(compile(d.formula).fn(x)).toBeCloseTo(trace(g,x).at(-1)!.d,9);
  }
  expect(derivative(graph('abs(x)'))).toBeNull();
  expect(derivative(graph('sqrt(x)'))!.conditions.join()).toContain('x > 0');
});
it('replays each verified rewrite and respects a strict search cap',()=>{
  const g=graph('(x/x)+0'),result=explore(g);
  expect(result.conditions).toContain('x ≠ 0');
  expect(result.paths.some(p=>p.source==='1')).toBe(true);
  expect(new Set(result.paths.map(p=>p.root)).size).toBe(1);
  for(const {steps} of result.paths)for(const s of steps)expect(equivalence(s.before,s.after)).not.toBe('unknown');
  const tiny=explore(graph('x*(x+1)'),1);
  expect(tiny.exhausted).toBe(true);
  expect(tiny.paths).toHaveLength(1);
  expect(()=>explore(g,1000)).toThrow();
  expect(explore(graph('x*(x+x)')).paths.length).toBeGreaterThan(2);
});
it('checks geometry against analytic radii, a planar cut and exact sublevel counts',()=>{
  const circle=contour((x,y)=>distance(x,y,1));
  const radialError=Math.max(...circle.segments.flat().map(([x,y])=>Math.abs(distance(x,y,1))));
  expect(radialError).toBeLessThan(.002);
  expect(circle.cells).toBeLessThan(64*64);
  const path=streamline(rotation,[1,0]);
  const drift=Math.max(...path.map(([x,y])=>Math.abs(distance(x,y,1))));
  expect(drift).toBeLessThan(1e-4);
  const lic=convolution([1,0],()=>.25);
  expect(lic).toBe(.25);
  expect(()=>contour(()=>0,14)).toThrow();
  const plane=planeCell(1.5);
  expect(plane).toHaveLength(4);
  for(const [x,y,z] of plane.flat())expect(x+y+z).toBe(1.5);
  const corner=dualCorner([0,1,2].map(axis=>({axis,value:.25*axis})));
  expect(corner).toEqual([0,.25,.5]);
  const counts=[0,1,2].map(t=>components([0,2,0],t));
  expect(counts).toEqual([2,2,1]);
  const plan=explore(graph('(x/x)+0'));
  record('abstraction',{cells:circle.cells,segments:circle.segments.length,radialError,drift,lic,triangles:plane.length,corner,counts,plan});
});
