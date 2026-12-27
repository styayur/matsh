import {it,expect} from 'vitest';
import {cases,evaluateCase} from '@/cognition/cases';
import {problems,checkAnswer} from '@/cognition/practice';
import {topological} from '@/cognition/graph';
import {reading} from '@/lib/book';
import refs from './fixtures/julia_refs.json';
it('calculation scope and manual proof boundary',()=>{
 for(const p of problems){
   expect(topological(p.concept).at(-1)).toBe(p.concept);
   expect(reading.some(row=>row.slug===p.slug)).toBe(true);
   expect(checkAnswer(p,String(p.answer))).toBe(p.answer===undefined?'manual':'correct');
 }
 const volume=problems.find(p=>p.id==='volume')!;
 expect(checkAnswer(volume,'2+8/3')).toBe('correct');
 expect(checkAnswer(volume,'14')).toBe('retry');
 for(const s of ['','1/0','x+1','sqrt(-1)','window','2'.repeat(130)])expect(checkAnswer(volume,s)).toBe('invalid');
});
it('all engineering controls agree with Julia',()=>{
 for(const c of cases){
  const r=refs[('practice.'+c.id) as keyof typeof refs] as {atol:number;value:number[]};
  expect(r.value).toHaveLength(c.max-c.min+1);
  for(let x=c.min;x<=c.max;x++)expect(Math.abs(evaluateCase(c.id,x)-r.value[x-c.min])).toBeLessThanOrEqual(r.atol);
  for(const x of [c.min-1,c.max+1,NaN,1.1])expect(()=>evaluateCase(c.id,x)).toThrow();
 }
});
