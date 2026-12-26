import { expect,it } from 'vitest';
import { mkdirSync, writeFileSync } from 'node:fs';
import { compile } from '@/math/expr';
import { enclose } from '@/algorithms/interval';
import { trace,difference } from '@/algorithms/forward';
import { sample } from '@/algorithms/adaptive';
import { integrate,chebyshev,brent,richardson,rk45,brackets } from '@/algorithms/numerical';
import { curvePaths,linearScale } from '@/visualizations/svg';
import catalog from '../lab/catalog.json';

it('each candidate links principle, scope, teaching purpose and measured evidence',()=>{
  expect(new Set(catalog.map(r=>r.id)).size).toEqual(catalog.length);
  for(const row of catalog) {
    expect(row.source).toMatch(/^https:\/\//);
    expect([row.principle,row.limit,row.teaching,row.runtime,row.license,row.evidence,row.decision].every(Boolean)).toBe(true);
    expect(['ADOPTED','EXPERIMENTAL','REJECTED','RESEARCHED']).toContain(row.stage);
  }
});
it('reproduces old and new sampling, numerical experiments and failure modes',()=>{
  const curve=compile('1/(x-.13)'), compound=compile('sin(x^2)');
  const x=linearScale([-2,2],[0,640]),y=linearScale([-4,4],[640,0]);
  const f=(t:number)=>1/(1+25*t*t);
  const trials:Record<string,()=>unknown>={
    uniform:()=>curvePaths(curve.fn,-2,2,x,y,{samples:500}).length,
    adaptive:()=>{const r=sample(curve,-2,2,80);return [r.paths.length,r.evaluations,r.gaps,r.exhausted];},
    interval:()=>enclose(compile('x^2+1').graph,[0,1]),
    forward:()=>trace(compound.graph,.7).at(-1),
    central:()=>difference(compound.fn,.7,1e-5),
    kronrod:()=>integrate(Math.sqrt,0,1,1e-10),
    chebyshev:()=>Math.abs(chebyshev(f,40)(.37)-f(.37)),
    richardson:()=>richardson(Math.sin,1,.01),
    brent:()=>brent(t=>t*t-2,1,2),
    dopri:()=>rk45((_,v)=>v,1,1),
    brackets:()=>brackets(t=>t**3-t,-1.4,1.4,17),
    cancellation:()=>compile('(1e16+x)-1e16').fn(1)
  };
  const report:Record<string,unknown>={node:process.version,platform:process.platform,loops:20};
  for(const [name,run] of Object.entries(trials)){
    const result=run();
    const start=performance.now();
    for(let i=0;i<20;i++) run();
    report[name]={result,meanMs:(performance.now()-start)/20};
  }
  expect(trials.adaptive()).toMatchObject([2,expect.any(Number),expect.any(Number),false]);
  if(process.env.VC_BENCH==='1'){
    mkdirSync('benchmarks',{recursive:true});
    writeFileSync('benchmarks/intuition.json',JSON.stringify(report,null,2)+'\n');
  }
});
