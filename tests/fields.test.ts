import {it,expect} from 'vitest';
import {fields,volumes} from '../src/universalia/books';
import {prepare,grade} from '../src/universalia/study';
import {compile} from '../src/math/expr';
import {figure} from '../src/universalia/geometry';
it('keeps all six subject figures finite for each parameter',()=>{
 for(const {id} of fields)for(let i=1;i<=20;i++){
  const {scene}=figure(id,i);
  expect(Object.values(scene).flat(3).filter(x=>typeof x==='number').every(Number.isFinite)).toBe(true);
 }
});
import {validateState} from '../src/mathesis/storage';
it('keeps all reading routes stable and distinct',()=>{
 const routes=volumes.flatMap(v=>v.chapters.map(c=>c.route));
 expect(new Set(routes).size).toBe(routes.length);
 for(const field of fields)for(const lesson of field.lessons){
  expect(routes).toContain(lesson.prerequisite);
  expect(()=>validateState({['done:fields-'+field.id+':zh:'+lesson.id]:'1'})).not.toThrow();
 }
});
it('checks every scene, answer and tangent against centred differences on every slider stop',()=>{
 const questions=new Set<string>();
 for(const f of fields)for(const lesson of f.lessons){
  const {expression:s}=lesson,model=prepare(s),fn=compile(s).fn;
  questions.add(lesson.task.zh);
  for(let n=2;n<=8;n++){
   const {x,slope,secant,picture,next,error}=model(n);
   expect(picture.lines.flat(2).every(Number.isFinite),s).toBe(true);
   const h=1e-5;
   expect(Math.abs(slope-(fn(x+h)-fn(x-h))/(2*h)),s).toBeLessThan(2e-6);
   for(const value of [lesson.answer,secant,next,error]){
    expect(grade(String(value),value),s).toBe('correct');
    expect(grade(String(value+1),value),s).not.toBe('correct');
   }
  }
 }
 expect(questions.size).toBe(126);
 for(const s of ['','NaN','1e999','0x0','1+2','Infinity',' '])expect(grade(s,0)).toBe('invalid');
});
