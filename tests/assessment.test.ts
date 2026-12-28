import {expect,it} from 'vitest';
import {assess,assessChain,diagnose,tasks} from '../src/universalia/assessment';
import {solutions} from '../src/universalia/answer';
import {compareRational,counterexample} from '../src/symbolic/rational';
import sympy from './fixtures/assessment-sympy.json';
import {progressByConcept} from '../src/cognition/practice-progress';
import {references,misconceptions} from '../scripts/universalia/assessment-refs.mjs';
it('matches independent derivations and rejects a wrong result of each shape',()=>{
 const wrong={real:'7',matrix:'[[1,0],[0,1]]',vector:'[2,2]',polynomial:'x+4',interval:'(0,1)',set:'{0}',truth:'false'};
 expect(Object.keys(sympy).sort()).toEqual(tasks.map(t=>t.id).sort());
 expect(Object.keys(misconceptions).sort()).toEqual(tasks.map(t=>t.id).sort());
 for(const [id,answer] of Object.entries(references)){
  const task=tasks.find(t=>t.id===id)!;
  expect(assess(task,answer),id).toBe('correct');
  expect(assess(task,sympy[id as keyof typeof sympy]),id).toBe('correct');
  expect(['retry','domain','constant','initial'],id).toContain(assess(task,misconceptions[id]));
  const error=task.kind==='truth'&&answer==='false'?'true':wrong[task.kind];
  expect(assess(task,error),id).not.toBe('correct');
 }
});
it('certifies every real solution with repeated roots, irrational factors and cancelled holes',()=>{
 const check=(expr:string,answer:string)=>solutions(answer,[expr,'0']);
 expect(check('(x-1)^2*(x+2)^3','{1,-2,1}')).toBe('exact');
 expect(check('(x-1)^2*(x+2)^3','{1}')).toBe('missing');
 expect(check('x*(x^2-2)^2','{0}')).toBe('missing');
 expect(check('x*(x^2+2)^2','{0}')).toBe('exact');
 expect(check('((x-1)^4*(x+3))/(x-1)','{-3}')).toBe('exact');
 expect(check('((x-1)^4*(x+3))/(x-1)','{-3,1}')).toBe('domain');
 expect(check('x*(x-2)/(1/(x-2))','{0}')).toBe('exact');
 expect(check('(x^2-2)^2/(x^2-2)','{}')).toBe('exact');
 expect(check('1/(x-2)','∅')).toBe('exact');
 expect(check('0/x','{}')).toBe('infinite');
 expect(check('1/(x-x)','{}')).toBe('unknown');
 expect(check('sqrt(x)','{0}')).toBe('unknown');
 expect(check('x^13','{0}')).toBe('unknown');
 expect(check('x^2-4','{-2,2,3}')).toBe('extra');
 for(let i=-4;i<=4;i++)for(let j=-3;j<=3;j++){
  const eq='(x-('+i+'))^2*(x-('+j+'))^3*((x+1)^2+1)';
  expect(check(eq,'{'+i+','+j+'}')).toBe('exact');
  expect(check(eq,'{'+i+'}')).toBe(i===j?'exact':'missing');
 }
});
it('treats root-free quartics as everywhere defined and supplies exact refutations',()=>{
 const p='((x-2)^4+(x+1)^2)';
 expect(compareRational(p+'/'+p,'1')).toBe('exact');
 expect(compareRational('((x-2)^4)/((x-2)^4)','1')).toBe('conditional');
 expect(counterexample('x/x','1')).toEqual({x:0,left:null,right:'1'});
 expect(counterexample('x/3','x/4')).toEqual({x:1,left:'1/3',right:'1/4'});
 expect(counterexample('sin(x)','x')).toBeUndefined();
 expect(counterexample('x+x','2*x')).toBeUndefined();
});
it('reports only observed differences and uses the first invalid rewrite',()=>{
 const why=(id:string,input:string)=>{
  const task=tasks.find(t=>t.id===id)!;
  return diagnose(task,input,assessChain(task,input));
 };
 expect(why('principal-square','[0,-3]')).toBe('sign');
 expect(why('critical-points','{2}')).toBe('missing');
 expect(why('radical-extraneous','{0,3}')).toBe('extra');
 expect(why('root-domain','[-2,3]')).toBe('endpoint');
 expect(why('sample-variance','2.33333')).toBe('precision');
 expect(why('continuous-atom','1.1')).toBe('probability');
 expect(why('project-line','[[1]]')).toBe('shape');
 expect(why('tangent-polynomial','1+3*(x-1) => x => 3*x-2')).toEqual({x:0,left:'-2',right:'0'});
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

it('counts distinct graded tasks and gives remaining mistakes priority',()=>{
 const a={id:'a',concept:'limit'},b={id:'b',concept:'limit'};
 const pass={done:true};
 expect(progressByConcept([a,b],{}).size).toBe(0);
 expect(progressByConcept([a,a],{a:pass}).get('limit')).toBe('first');
 expect(progressByConcept([a,b],{a:pass,b:pass}).get('limit')).toBe('transfer');
 expect(progressByConcept([a,b],{a:pass,b:{done:false}}).get('limit')).toBe('review');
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
