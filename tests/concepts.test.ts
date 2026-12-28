import {it,expect} from 'vitest';
import {fields} from '../src/universalia/books';
import {prepare,grade} from '../src/universalia/study';

import {expected} from './fixtures/field-references';
it('checks every authored concept key separately from the plotted formula',()=>{
 for(const field of fields){
  const keys=expected[field.id];
  expect(Object.keys(keys).sort()).toEqual(field.lessons.map(l=>l.id).sort());
  for(const lesson of field.lessons){
   const reference=keys[lesson.id];
   expect(lesson.answer,lesson.id).toBeCloseTo(reference,11);
   expect(grade(String(reference),lesson.answer),lesson.id).toBe('correct');
   expect(grade(String(reference+1),lesson.answer),lesson.id).not.toBe('correct');
   expect(grade('1/0',lesson.answer),lesson.id).toBe('invalid');
  }
 }
});
it('uses both components of the gradient and rejects the missing-factor answer',()=>{
 const lesson=fields.flatMap(f=>f.lessons).find(l=>l.id==='direction')!;
 const model=prepare(lesson.expression);
 for(let n=2;n<=8;n++)expect(model(n).y).toBeCloseTo(2*(n/4)*.6+2*.8,12);
 expect(grade('-2',lesson.answer)).not.toBe('correct');
});
