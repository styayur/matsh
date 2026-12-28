import {verifiedObjectives} from './objectives.mjs';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
export function requireLibrary(books){
 const ids=new Set();
 let bilingual=0;
 for(const {id,coverage,chapters} of books){
  assert(id&&!ids.has(id)&&Number.isSafeInteger(chapters)&&chapters>0,'Duplicate or empty textbook');
  assert([coverage.en,coverage.zh].every(n=>Number.isSafeInteger(n)&&n>=0&&n<=chapters),'Invalid coverage');
  assert(Math.max(coverage.en,coverage.zh)===chapters,'Incomplete source edition');
  ids.add(id);
  if(coverage.en===chapters&&coverage.zh===chapters)bilingual++;
 }
 assert(ids.size>=3&&bilingual>=1,'Require three verified full texts and one complete bilingual edition');
}
export function requireStructures(books,s){
 const imports=books.filter(b=>b.id!=='calculus-with-julia');
 let total=13602,complete=s.complete;
 assert(complete/total>=.8,'Calculus structure coverage');
 for(const b of imports){
  assert(b.formulas>0&&b.structures.complete/b.formulas>=.8,b.id+' structure coverage');
  total+=b.formulas;complete+=b.structures.complete;
 }
 assert(complete/total>=.9,'Library structure coverage');
}
export function requireGraph({concepts,edges,paths}){
 const nodes=new Map(concepts.map(c=>[c.id,c]));
 assert(nodes.size===concepts.length&&concepts.filter(c=>!c.book.startsWith('fields/')).length>=200,'Insufficient unique concepts');
 const pairs=new Set();
 let mathematical=0;
 for(const e of edges){
  assert(e.from!==e.to&&nodes.has(e.from)&&nodes.has(e.to)&&e.condition?.trim()&&e.type?.trim(),'Incomplete edge');
  assert.deepEqual(e.sources,[nodes.get(e.from).route,nodes.get(e.to).route]);
  if(![e.from,e.to].some(id=>nodes.get(id).book.startsWith('fields/')))mathematical++;
  pairs.add([e.from,e.to].sort().join('/'));
 }
 assert(pairs.size===edges.length&&mathematical>=300,'Duplicate or missing relations');
 const routes=new Set();
 for(const p of paths){
  const ids=p.steps.map(c=>c.id);
  assert(ids.length>=2&&new Set(ids).size===ids.length&&new Set(ids.map(k=>nodes.get(k).book)).size>1);
  for(let i=1;i<ids.length;i++)assert(pairs.has([ids[i-1],ids[i]].sort().join('/')),'Unexplained path step');
  if(p.steps.every(c=>!nodes.get(c.id).book.startsWith('fields/')))routes.add(ids.join('/'));
 }
 assert(routes.size>=12,'Insufficient learning paths');
}
export function releaseGates(){
 const load=file=>JSON.parse(readFileSync('dist/'+file+'.json'));
 const {books}=load('editions-audit');
 requireLibrary(books);
 const audit=load('formula-audit');
 assert.equal(audit.formulas,books.reduce((n,b)=>n+(b.formulas??0),0));
 assert(audit.formulas>0&&audit.totals.complete/audit.formulas>=.8,'Insufficient imported formula coverage');
 const s=load('semantics');
 assert.equal(s.complete+s.partial+s.unsupported,13602);
 requireStructures(books,s);
 requireGraph(load('concepts'));
 assert.equal(Object.values(s.cells).reduce((a,b)=>a+b,0),3006);
 assert(s.cells.native+s.cells.translated>=1000,'Insufficient complete Julia cells');
 const eligible=load('cells').cells.filter(c=>['native','translated'].includes(c.grade));
 assert(eligible.every(c=>/^[a-f0-9]{64}$/.test(c.sha256)));
 assert(new Set(eligible.map(c=>c.sha256)).size>=1000,'Duplicate Julia source');
 const inventory=load('cells');
 const checks=verifiedObjectives(inventory.cells);
 assert.deepEqual(checks,inventory.objectives);
 assert(checks.length>=1000,'Insufficient independently checked whole-cell objectives');
 const {verified,fields,explorations}=load('assessment-audit');
 assert(new Set(verified).size>=500&&new Set(fields).size>=6&&new Set(explorations).size>=150,'Assessment or exploration evidence missing');
}
