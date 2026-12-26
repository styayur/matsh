import {it,expect} from 'vitest';
import { knowledge,topological } from '@/cognition/graph';
import { units } from '@/cognition/units';
import { update,recommend,decode,gain,respond,day } from '@/cognition/model';
import {compare} from '../lab/models';
import {record} from '../lab/record.mjs';

it('covers the complete textbook registry and detects prerequisites cycles',()=>{
  const k=knowledge();
  expect(k.chapters).toHaveLength(78);
  expect(k.experiments).toHaveLength(37);
  for(const c of [...k.chapters,...k.experiments]) expect(k.units[c.concept]).toBeDefined();
  expect(()=>topological('function',{function:{...units.function,needs:['function']}})).toThrow();
  for(const id in k.units){
    const path=topological(id);
    for(const dep of units[id].needs) expect(path.indexOf(dep)).toBeLessThan(path.indexOf(id));
  }
});
it('explains a missed prerequisite and a due review',()=>{
  expect(recommend({},'slope',0).id).toBe('function');
  const a=respond({},'function',false,0), b=respond(respond({},'function',true,0),'function',true,50);
  expect(recommend(a,'area',0).reason).toBe('prerequisite');
  expect(recommend(a,'area',600000).reason).toBe('review');
  expect(recommend(b,'area',60).id).toBe('limit');
  expect(b.function.due).toBe(50+2*day);
  expect(decode(JSON.stringify(b))).toEqual(b);
  expect(decode('{"function":{"p":-1},"__proto__":1}')).toEqual({});
});
it('keeps BKT probabilities calibrated to assumptions and compares synthetic traces',()=>{
  for(let p=0;p<=1;p+=.01){
    expect(update(p,true)).toBeGreaterThanOrEqual(update(p,false));
    expect(gain(p,.5,.12)).toBeGreaterThanOrEqual(-1e-12);
  }
  const right=compare([true,true,true,true]),mixed=compare([true,false,false,true]);
  expect(right.trajectory[3].bkt).toBeGreaterThan(mixed.trajectory[3].bkt);
  expect(right.retention[2]).toBeCloseTo(.9);
  record('cognition',{synthetic:true,right,mixed});
});
