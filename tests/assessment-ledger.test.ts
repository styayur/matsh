import {it,expect} from 'vitest';
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {fields} from '../src/universalia/books';
import {grade} from '../src/universalia/study';
import {tasks,assess} from '../src/universalia/assessment';
import {concept} from '../src/universalia/concepts';
import {expected} from './fixtures/field-references';
import {misconceptions,references} from '../scripts/universalia/assessment-refs.mjs';
import sympy from './fixtures/assessment-sympy.json';

const sha=(s:string)=>createHash('sha256').update(s).digest('hex');
it('binds independent exercise references, observed decisions and sources to stable targets',()=>{
 const models=fields.flatMap(field=>field.lessons.map(lesson=>{
  const id=field.id+'/'+lesson.id;
  const reference=String(expected[field.id][lesson.id]),wrong=String(Number(reference)+1);
  const correct=grade(reference,lesson.answer),perturbed=grade(wrong,lesson.answer);
  const singular=grade('1/0',lesson.answer);
  expect(correct,id).toBe('correct');
  expect(['retry','sign'],id).toContain(perturbed);
  expect(singular,id).toBe('invalid');
  return {id,route:lesson.route,field:field.id,source:'books/fields/'+field.id+'.json',
   taskSHA256:sha(JSON.stringify(lesson)),prompt:lesson.task,prerequisite:lesson.prerequisite,
   key:lesson.answer,reference,wrong,correct,perturbed,singular};
 }));
 const structured=tasks.map(task=>{
  const id='practice/#'+task.id;
  const reference=(references as Record<string,string>)[task.id],symbolic=sympy[task.id as keyof typeof sympy];
  const wrong=misconceptions[task.id];
  const jsResult=assess(task,reference),sympyResult=assess(task,symbolic),wrongResult=assess(task,wrong);
  expect(jsResult,id).toBe('correct');
  expect(sympyResult,id).toBe('correct');
  expect(['retry','initial','domain','constant'],id).toContain(wrongResult);
  return {id,route:id,field:task.field,taskSHA256:sha(JSON.stringify(task)),
   prompt:{zh:task.zh,en:task.en},kind:task.kind,level:task.level,concept:task.concept,
   reading:concept(task.concept!).route,key:task.answer,tolerance:task.tolerance??'0',
   reference,symbolic,wrong,jsResult,sympyResult,wrongResult};
 });
 const entries=[...models,...structured];
 expect(new Set(entries.map(e=>e.id)).size).toBe(entries.length);
 if(process.env.MATSH_ASSESSMENT_LEDGER==='1'){
  const files=[...fields.map(f=>'books/fields/'+f.id+'.json'),'src/universalia/advanced-tasks.ts',
   'src/universalia/further-tasks.ts','scripts/universalia/further-refs.mjs','scripts/universalia/further_sympy.py',
   'src/universalia/assessment.ts','src/universalia/answer.ts','src/symbolic/rational.ts',
   'src/math/expr.ts','src/universalia/study.ts','tests/fixtures/field-references.ts',
   'scripts/universalia/assessment-refs.mjs','scripts/universalia/assessment_sympy.py',
   'tests/fixtures/assessment-sympy.json','tests/assessment-ledger.test.ts'];
  const sourceSHA256=Object.fromEntries(files.map(path=>[path,sha(readFileSync(path,'utf8').replaceAll('\r\n','\n'))]));
  mkdirSync('.cache',{recursive:true});
  writeFileSync('.cache/assessment-ledger.json',JSON.stringify({
   schema:1,author:'Matsh',license:'MIT',humanExpertSignoff:false,
   scope:'Independently computed references graded locally. Eligibility and duplicate filters remain in assessment-audit.json.',
   modelMethod:'Separately coded JavaScript derivations. One-unit perturbation and division-by-zero controls.',
   structuredMethod:'Separate JS and frozen SymPy results, plus one authored misconception each. Run assessment_sympy.py to verify the fixture.',
   hashEncoding:'Source UTF-8 LF. Tasks use compact JSON.stringify in field declaration order.',
   sourceSHA256,models,structured
  },null,2)+'\n');
 }
});
