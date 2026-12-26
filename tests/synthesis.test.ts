import { it,expect } from 'vitest';
import { models,applicable,matchModel } from '@/algorithms/models';
import { memo,workbench,neighbors } from '@/algorithms/workbench';
import { difference,trace } from '@/algorithms/forward';
import { compile } from '@/math/expr';
import { exact } from '@/symbolic/rational';
import { record,evidenceOnDisk } from '../lab/record.mjs';
import catalog from '../lab/catalog.json';

it('keeps a bounded cache, refreshing a hit and evicting the least recently used',()=>{
  const read=memo<object>(2);
  const init=()=>({});
  const a=read('a',init),b=read('b',init);
  expect(read('a',init)).toBe(a);
  read('c',init);
  expect(read('a',init)).toBe(a);
  expect(read('b',init)).not.toBe(b);
  expect(()=>memo(0)).toThrow();
  expect(()=>memo(100)).toThrow();
});

it('does not turn a hole into a value or an unresolved derivative into a zero',()=>{
  const rows=(source:string)=>neighbors({at:0,stride:0.1,graph:compile(source).graph});
  expect(rows('x/x')[2].value).toBeNaN();
  expect(rows('abs(x)')[2].d).toBeNaN();
  expect(rows('x^2')[2].d).toBe(0);
  expect(rows('x^2').map(r=>r.x)).toEqual([-.2,-.1,0,.1,.2]);
});

it('reuses an unchanged plot while changing difference step, but invalidates changed inputs',()=>{
  const lab=workbench(), expr=lab.parse('sin(x^2)');
  const run=()=>lab.plot(expr,0,80,0);
  const first=run();
  expect(lab.parse(expr.source)).toBe(expr);
  expect(run()).toBe(first);
  expect(lab.plot(expr,0,160,0)).not.toBe(first);
  expect(lab.plot(expr,1,80,0)).not.toBe(first);
  expect(lab.plot(lab.parse('sin(x)'),0,80,0)).not.toBe(first);
});

it('benchmarks the same 32 step changes with and without plot reuse',()=>{
  const lab=workbench(), source='sin(x^2)';
  const benchmark=(reuse:boolean)=>{
    let checksum=0;
    const start=performance.now();
    for(let i=0;i<32;i++){
      const instance=reuse?lab:workbench();
      const expr=instance.parse(source);
      const {paths}=instance.plot(expr,0.7,80,expr.fn(.7));
      checksum+=paths[0].length+difference(expr.fn,.7,10**(-1-i%10));
    }
    return {ms:performance.now()-start,checksum};
  };
  const fresh=benchmark(false),cached=benchmark(true);
  expect(fresh.checksum).toBe(cached.checksum);
  const cancellation=compile('(1e16+x)-1e16');
  const precise=exact(cancellation.graph,'1');
  expect(precise).toBe('1');
  expect(cancellation.fn(1)).toBe(0);
  const cases=models.map(m=>{
    const obj=compile(m.source);
    const row=trace(obj.graph,m.at).at(-1)!;
    expect(applicable(m,m.at)&&applicable(m,m.min)&&applicable(m,m.max)).toBe(true);
    expect(applicable(m,m.min-.01)||applicable(m,m.max+.01)).toBe(false);
    expect(matchModel(m.source)?.id).toBe(m.id);
    for(let i=1;i<80;i++){
      const x=m.min+(m.max-m.min)*i/80;
      expect(trace(obj.graph,x).at(-1)!.d).toBeCloseTo(difference(obj.fn,x,1e-5),6);
    }
    return {id:m.id,x:m.at,units:m.units,value:row.value,rate:row.d};
  });
  record('synthesis',{iterations:32,source,fresh,cached,decimal:{binary:cancellation.fn(1),precise},cases});
});

it('links every research decision to a checked-in evidence file',()=>{
  for(const row of catalog) {
    expect(row.evidence).toMatch(/^(benchmarks|docs)\/[\w./-]+$/);
    expect(row.evidence).not.toContain('..');
    expect(evidenceOnDisk(row.evidence),row.id).toBe(true);
  }
});

import { enclose } from '@/algorithms/interval';
it('flags remainder jumps and the negative-axis angle branch even for small amplitudes',()=>{
  expect(enclose(compile('mod(x,0.01)').graph,[0.0099,0.0101]).split).toBe(true);
  expect(enclose(compile('mod(x,0.01)').graph,[0.002,0.004]).split).toBe(false);
  expect(enclose(compile('atan2(x,-1)').graph,[-.05,.05]).split).toBe(true);
});

import { evaluateNode } from '@/math/expr';
it('rejects unknown unary and binary operations even on a malformed graph',()=>{
  for(const name of ['constructor','toString','unknown']) {
    expect(evaluateNode({op:'call',name,args:[0]},0,[2])).toBeNaN();
    expect(evaluateNode({op:'call',name,args:[0,1]},0,[2,3])).toBeNaN();
  }
});
