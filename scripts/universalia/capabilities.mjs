import {minimum} from './gates.mjs';
import {readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';

const read=name=>JSON.parse(readFileSync('dist/'+name+'.json'));
const {sha}=read('revision');
const {books}=read('editions-audit');
const {byBook,totals,formulas,confidence,misparses,diagnostics,risks,samples}=read('formula-audit');
const {fields,verified,explorations,similar,pending}=read('assessment-audit');
const {concepts,edges,paths}=read('concepts');
const semantics=read('semantics');
const {cells,objectives}=read('cells');
const whole=cells.filter(c=>['native','translated'].includes(c.grade));
const distinct=new Set(whole.map(c=>c.sha256));
const exercises=new Set(verified);
const counts={};
for(const c of whole)counts[c.method]=(counts[c.method]??0)+1;
assert.equal(whole.length,semantics.cells.native+semantics.cells.translated);
assert.equal(formulas,books.reduce((n,b)=>n+(b.formulas??0),0));
assert.equal(formulas,totals.complete+totals.partial+totals.unsupported);
assert.equal(formulas,Object.values(confidence).reduce((a,b)=>a+b,0));
const core=concepts.filter(c=>!c.book.startsWith('fields/'));
const ids=new Set(core.map(c=>c.id));
const coreEdges=edges.filter(e=>ids.has(e.from)&&ids.has(e.to));
const crossBook=paths.filter(p=>p.steps.every(c=>ids.has(c.id))&&new Set(p.steps.map(c=>c.book)).size>1);
const matrix={
 schema:1,sha,scope:'Build inventory. Performance, Julia, browsers and publication require separate run evidence.',
 states:['verified','unreliable','partial','absent','not-applicable'],
 capabilities:[
  ['chapter-alignment','verified','editions-audit.json'],
  ['formula-structure','partial','formula-audit.json'],
  ['resolve-implicit-multiplication-without-context','unreliable','formula-audit.json#risks'],
  ['rational-equivalence','partial','tests/universalia-integration.test.ts'],
  ['arbitrary-proof-grading','absent',null],
  ['restricted-programs','partial','cells.json'],
  ['native-julia-in-browser','absent',null],
  ['browser-filesystem-for-textbook-programs','not-applicable',null],
  ['translated-editions','partial','editions-audit.json'],
  ['cross-book-concepts','partial','concepts.json']
 ],
 perBook:[
  {id:'calculus-with-julia',formulas:13602,complete:semantics.complete,determined:semantics.confidence.determined,executable:semantics.executable},
  ...books.filter(b=>b.formulas).map(b=>({id:b.id,formulas:b.formulas,complete:b.structures.complete,determined:byBook[b.id].determined,executable:byBook[b.id].executable}))
 ],
 books,calculus:semantics,
 imported:{formulas,totals,confidence,misparses,diagnostics,risks,samples:samples.length},
 julia:{independentChecks:objectives.length,wholeSourceLocations:whole.length,distinctSources:distinct.size,byMethod:counts,
  note:'Source hashes do not establish pedagogical independence. Excludes model probes, RHS, redraws and fragments.'},
 assessment:{verified:exercises.size,fields,similar,pending,explorationTargets:new Set(explorations).size},
 knowledge:{concepts:core.length,crossBookPaths:crossBook.length,coreRelations:coreEdges.length,modelApplications:concepts.filter(c=>c.book.startsWith('fields/')).length,authoredRelations:edges.length,paths:paths.length},
 minimums:{eachBook:books.filter(b=>b.formulas).every(b=>b.structures.complete/b.formulas>=.8)&&semantics.complete/13602>=.8,
  libraryStructure:(semantics.complete+totals.complete)/(13602+formulas)>=.9,
  concepts:core.length>=200,relations:coreEdges.length>=300,paths:crossBook.length>=12,
  calculusStructure:semantics.complete/13602>=.8,importedStructure:totals.complete/formulas>=.8,
  juliaLocations:whole.length>=minimum.whole,juliaSources:distinct.size>=minimum.distinct,independentChecks:objectives.length>=minimum.independent,exercises:exercises.size>=500,fields:new Set(fields).size>=6,explorationTargets:new Set(explorations).size>=150}
};
writeFileSync('dist/capabilities.json',JSON.stringify(matrix,null,2)+'\n');
console.log(matrix.julia,matrix.knowledge,matrix.minimums);
