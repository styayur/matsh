import {describe,expect,it} from 'vitest';
import {investigate,lessons,type Topic} from '@/math/chapters';
import refs from './fixtures/julia_refs.json';
import {experimentById} from '@/data/experiments';
import {byChapter} from '@/lib/book';

describe('chapter investigations',()=>{
 for(const lesson of lessons){
  it(lesson.topic+' matches independent Julia values for every step',()=>{
    const ref=refs[('chapter.'+lesson.topic) as keyof typeof refs] as {atol:number,value:number[]};
    expect(ref.value).toHaveLength(64);
    expect(experimentById(lesson.graphic)).toBeDefined();
    expect([...byChapter.values()].some(p=>p.slug===lesson.slug)).toBe(true);
    for(let n=1;n<=64;n++){
     const state=investigate(lesson.topic,n);
     expect(Math.abs(state.estimate-ref.value[n-1])).toBeLessThanOrEqual(ref.atol);
     expect(state.error).toBeGreaterThanOrEqual(0);
     if(lesson.topic==='limit')expect(state.rows[1].y).toBeNaN();
     if(lesson.topic==='area')expect(state.error).toBeCloseTo(1/(12*n*n),12);
     if(lesson.topic==='series')expect(state.error).toBeCloseTo(4*.75**n,12);
     if(lesson.topic==='ode')expect(state.estimate).toBeLessThan(Math.E);
     if(lesson.topic==='slope')expect(state.reference).toBe(2);
    }
  });
 }
 it('rejects malformed requests and unsupported topics',()=>{
  for(const n of [NaN,Infinity,-2,0,1.2,65])expect(()=>investigate('range',n)).toThrow();
  expect(()=>investigate('unknown' as Topic,2)).toThrow();
 });
});
