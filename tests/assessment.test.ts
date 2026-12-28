import {expect,it} from 'vitest';
import {assess,assessChain,tasks} from '../src/universalia/assessment';
import {references} from '../scripts/universalia/assessment-refs.mjs';
it('matches independent derivations and rejects a wrong result of each shape',()=>{
 const wrong={real:'7',matrix:'[[1,0],[0,1]]',vector:'[2,2]',polynomial:'x+4',interval:'(0,1)',set:'{0}'};
 for(const [id,answer] of Object.entries(references)){
  const task=tasks.find(t=>t.id===id)!;
  expect(assess(task,answer),id).toBe('correct');
  expect(assess(task,wrong[task.kind]),id).not.toBe('correct');
 }
});
it('checks shape, endpoint inclusion and preservation of the domain',()=>{
 const check=(id:string,s:string)=>assess(tasks.find(t=>t.id===id)!,s);
 expect(check('critical-points','{2,-2,2}')).toBe('correct');
 expect(check('critical-points','{2}')).toBe('retry');
 expect(check('coupling','(0.3,0.6]')).toBe('retry');
 expect(check('coupling','[.30,.60]')).toBe('correct');
 expect(check('damping-step','[0,0.5)')).toBe('retry');
 expect(check('tangent-polynomial','1+3*(x-1)')).toBe('correct');
 expect(check('tangent-polynomial','(3*x^2-2*x)/x')).toBe('domain');
 expect(check('null-coordinate','[1,1,-2]')).toBe('retry');
 expect(check('project-line','[0.5,0.5,0.5,0.5]')).toBe('retry');
 expect(check('project-line','[[0.5,0.5],[0.5,0.5]]')).toBe('correct');
 expect(check('conditional-coin',String(['HH','HT','TH'].filter(t=>t==='HH').length/3))).toBe('correct');
 expect(check('rounding-cancellation',String((2**53+1)-2**53))).toBe('correct');
});
it('keeps independent task wording when parameter values are removed',()=>{
 const normalize=(s:string)=>s.replace(/[\d.]+/g,'#').toLowerCase();
 expect(new Set(tasks.map(t=>normalize(t.en))).size).toBe(tasks.length);
 expect(new Set(tasks.map(t=>normalize(t.zh))).size).toBe(tasks.length);
 expect(new Set(tasks.map(t=>t.field)).size).toBe(6);
 for(const t of tasks)expect(assess(t,t.answer)).toBe('correct');
});

it('checks intermediate transformations even when the final polynomial is right',()=>{
 const task=tasks.find(t=>t.id==='tangent-polynomial')!;
 expect(assessChain(task,'1+3*(x-1) => 3*x-2').result).toBe('correct');
 expect(assessChain(task,'1+3*(x-1) => 2*x-1 => 3*x-2')).toEqual({result:'retry',step:1});
 expect(assessChain(task,'3*x-2 => (3*x^2-2*x)/x')).toEqual({result:'domain',step:1});
 expect(assessChain(task,'3*x => x*3').result).toBe('retry');
});

it('provides a separate hint, a reading target and a reference for each structured task',()=>{
 for(const task of tasks){
  expect(task.hint?.every(s=>s.trim().length>0),task.id).toBe(true);
  expect(task.concept,task.id).toBeTruthy();
  expect(Object.hasOwn(references,task.id),task.id).toBe(true);
 }
});
