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
export function releaseGates(){
 const load=file=>JSON.parse(readFileSync('dist/'+file+'.json'));
 const {books}=load('editions-audit');
 requireLibrary(books);
 const audit=load('formula-audit');
 assert.equal(audit.formulas,books.reduce((n,b)=>n+(b.formulas??0),0));
 assert(audit.formulas>0&&audit.totals.complete/audit.formulas>=.8,'Insufficient imported formula coverage');
 const s=load('semantics');
 assert.equal(s.complete+s.partial+s.unsupported,13602);
 assert(s.complete/13602>=.8);
 assert.equal(Object.values(s.cells).reduce((a,b)=>a+b,0),3006);
 assert(s.cells.native+s.cells.translated>=1000,'Insufficient complete Julia cells');
 const eligible=load('cells').cells.filter(c=>['native','translated'].includes(c.grade));
 assert(eligible.every(c=>/^[a-f0-9]{64}$/.test(c.sha256)));
 assert(new Set(eligible.map(c=>c.sha256)).size>=1000,'Duplicate Julia source');
 const {verified,fields,explorations}=load('assessment-audit');
 assert(new Set(verified).size>=500&&new Set(fields).size>=6&&new Set(explorations).size>=150,'Assessment or exploration evidence missing');
}
