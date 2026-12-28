import {verifyCheckpoints} from './checkpoints.mjs';
import {verifiedObjectives} from './objectives.mjs';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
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
 assert(Number.isSafeInteger(complete)&&complete<=total&&complete/total>=.8,'Calculus structure coverage');
 for(const b of imports){
  assert(Number.isSafeInteger(b.formulas)&&b.formulas>0&&Number.isSafeInteger(b.structures.complete)&&
   b.structures.complete<=b.formulas&&b.structures.complete/b.formulas>=.8,b.id+' structure coverage');
  total+=b.formulas;complete+=b.structures.complete;
 }
 assert(complete/total>=.9,'Library structure coverage');
}
/** @param {{concepts: typeof import('../../src/universalia/concepts.ts').concepts, edges: typeof import('../../src/universalia/concepts.ts').edges, paths: typeof import('../../src/universalia/concepts.ts').paths, notes?: typeof import('../../src/universalia/concepts.ts').notes}} graph */
export function requireGraph({concepts,edges,paths,notes=[]}){
 const nodes=new Map(concepts.map(c=>[c.id,c]));
 const core=c=>['read','texts/ims','texts/random'].includes(c.book);
 assert(nodes.size===concepts.length&&concepts.filter(core).length>=200,'Insufficient unique concepts');
 const ids=new Set(nodes.keys());
 for(const n of notes){
  assert(n.from===n.id&&!ids.has(n.id)&&nodes.has(n.to)&&n.source===nodes.get(n.to).route&&n.zh&&n.en,'Invalid teaching note');
  ids.add(n.id);
 }
 const pairs=new Set();
 let mathematical=0;
 for(const e of edges){
  assert(e.from!==e.to&&nodes.has(e.from)&&nodes.has(e.to)&&e.condition?.trim()&&e.type?.trim(),'Incomplete edge');
  assert.deepEqual(e.sources,[nodes.get(e.from).route,nodes.get(e.to).route]);
  assert.equal(e.direction,'from-to');
  if([e.from,e.to].every(id=>core(nodes.get(id))))mathematical++;
  pairs.add([e.from,e.to].sort().join('/'));
 }
 assert(pairs.size===edges.length&&mathematical>=300,'Duplicate or missing relations');
 const routes=new Set();
 for(const p of paths){
  const ids=p.steps.map(c=>c.id);
  assert(ids.length>=2&&new Set(ids).size===ids.length&&new Set(ids.map(k=>nodes.get(k).book)).size>1);
  assert.deepEqual(p.steps,ids.map(id=>nodes.get(id)));
  assert.equal(p.links.length,ids.length-1);
  assert.equal(p.traversal.length,p.links.length);
  for(let i=1;i<ids.length;i++){
   const e=edges.find(e=>e.from===ids[i-1]&&e.to===ids[i]||e.from===ids[i]&&e.to===ids[i-1]);
   assert(e,'Unexplained path step');
   assert.deepEqual(p.links[i-1],e);
   assert.equal(p.traversal[i-1],e.from===ids[i]?'reverse':'forward');
  }
  if(p.steps.every(core))routes.add(ids.join('/'));
 }
 assert(routes.size>=12,'Insufficient learning paths');
}
export const minimum=Object.freeze({whole:600,distinct:550,independent:400});
export function scaleFailures({whole,distinct,independent,exercises,fields,explorations}){
 return [
  ['complete Julia locations',whole,minimum.whole],['distinct Julia sources',distinct,minimum.distinct],
  ['independently checked whole-cell objectives',independent,minimum.independent],
  ['verified exercises',exercises,500],['subjects',fields,6],['explorations',explorations,150]
 ].flatMap(([name,value,minimum])=>Number.isSafeInteger(value)&&value>=minimum?[]:[name+' '+value+' / '+minimum]);
}
export function releaseGates(){
 const load=file=>JSON.parse(readFileSync('dist/'+file+'.json'));
 const {books}=load('editions-audit');
 requireLibrary(books);
 const audit=load('formula-audit');
 const imported=books.filter(b=>b.id!=='calculus-with-julia');
 assert.deepEqual(Object.keys(audit.byBook).sort(),imported.map(b=>b.id).sort());
 for(const book of imported){
  assert.equal(book.formulas,audit.byBook[book.id].formulas);
  assert.equal(book.formulas-audit.byBook[book.id].failures.length,book.structures.complete);
  assert.equal(book.formulas,book.structures.complete+book.structures.partial+book.structures.unsupported);
  for(const key of ['complete','partial','unsupported'])assert(Number.isSafeInteger(book.structures[key])&&book.structures[key]>=0);
 }
 for(const key of ['complete','partial','unsupported'])assert.equal(audit.totals[key],imported.reduce((n,b)=>n+b.structures[key],0));
 assert.equal(audit.formulas,books.reduce((n,b)=>n+(b.formulas??0),0));
 assert(audit.formulas>0&&audit.totals.complete/audit.formulas>=.8,'Insufficient imported formula coverage');
 const s=load('semantics');
 for(const key of ['complete','partial','unsupported'])assert(Number.isSafeInteger(s[key])&&s[key]>=0);
 assert.equal(s.complete+s.partial+s.unsupported,13602);
 requireStructures(books,s);
 requireGraph(load('concepts'));
 assert.equal(Object.values(s.cells).reduce((a,b)=>a+b,0),3006);
 const eligible=load('cells').cells.filter(c=>['native','translated'].includes(c.grade));
 assert.equal(eligible.length,s.cells.native+s.cells.translated);
 assert(eligible.every(c=>/^[a-f0-9]{64}$/.test(c.sha256)));
 const inventory=load('cells');
 const checks=verifiedObjectives(inventory.cells);
 assert.deepEqual(checks,inventory.objectives);
 const {verified,fields,explorations,checkpoints}=load('assessment-audit');
 assert.deepEqual(checkpoints,verifyCheckpoints(inventory.cells,checks));
 assert.deepEqual(verified.filter(id=>id.startsWith('read/')),checkpoints.map(q=>q.route));
 const failures=scaleFailures({whole:eligible.length,distinct:new Set(eligible.map(c=>c.sha256)).size,
  independent:checks.length,exercises:new Set(verified).size,fields:new Set(fields).size,explorations:new Set(explorations).size});
 try{
  // Recompute against the pinned split, never trust an old results file.
  execFileSync(process.env.PYTHON||'python',['-B','scripts/universalia/msb_reference.py'],{stdio:'inherit'});
  execFileSync(process.execPath,['scripts/universalia/msb.mjs'],{stdio:'inherit'});
 }catch{failures.push('MSB v1 integrity, coverage or false certainty')}
 assert(!failures.length,'Unmet release gates\n'+failures.join('\n'));
}
