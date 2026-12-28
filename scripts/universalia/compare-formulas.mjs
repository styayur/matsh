// Compare the complete source census with an independently built checkout.
// node scripts/universalia/compare-formulas.mjs ../start regression.json
import {readFileSync,writeFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
import {isDeepStrictEqual} from 'node:util';
import {textbooks,chapter,elements} from '../../src/library/editions.ts';
import {mathIR} from '../../src/universalia/ir.ts';
const [dir,file]=process.argv.slice(2);
assert(dir&&file);
const read=f=>JSON.parse(readFileSync(f,'utf8'));
const old=await import(pathToFileURL(resolve(dir,'src/universalia/ir.ts')));
const base=read(join(dir,'dist/revision.json')).sha;
const head=read('dist/revision.json').sha;
const result={base,head,books:{},changedScalarEntry:[],semanticChanges:[]};
const inc=(map,key)=>map[key]=(map[key]??0)+1;
function compare(book,anchor,before,after){
 assert.equal(before.source,after.source,anchor);
 const row=result.books[book]??={count:0,status:{},confidence:{},changedTrees:0,lost:[]};
 row.count++;
 inc(row.status,before.status+' -> '+after.status);
 const a=before.semantics.confidence,b=after.semantics.confidence;
 inc(row.confidence,a+' -> '+b);
 if(a!==b)result.semanticChanges.push({book,anchor,from:a,to:b,risks:after.semantics.risks});
 if(before.status==='complete'){
  if(after.status!=='complete')row.lost.push(anchor);
  else if(!isDeepStrictEqual(before.tree,after.tree))row.changedTrees++;
 }
}
for(const book of textbooks)for(const [i,section] of book.sections.entries()){
 const doc=chapter(book,i,book.manifest.original),key=book.manifest.id;
 const notation={book:key,macros:doc.macros};
 for(const [tag,a] of elements(doc.tree))if(tag==='math'){
  const anchor=key+'/'+section.id+'#'+a.id;
  compare(key,anchor,old.mathIR(a.tex,anchor,{},notation),mathIR(a.tex,anchor,{},notation));
 }
}
for(const {slug} of read('books/julia/index.json')){
 const path='dist/documents/'+slug+'.json';
 const a=read(join(dir,path)),b=read(path);
 for(const locale of ['en','zh']){
  const rows=new Map(a[locale].units.filter(u=>u.ir).map(u=>[u.id,u]));
  for(const u of b[locale].units)if(u.ir){
   const prev=rows.get(u.id);
   assert(prev,u.id);
   rows.delete(u.id);
   if(locale==='en')compare('calculus-with-julia',u.ir.anchor,prev.ir,u.ir);
   if(!isDeepStrictEqual(prev.formula,u.formula))result.changedScalarEntry.push({slug,locale,id:u.id,before:prev.formula,after:u.formula});
  }
  assert.equal(rows.size,0);
 }
}
result.total=Object.values(result.books).reduce((n,b)=>n+b.count,0);
writeFileSync(file,JSON.stringify(result,null,2)+'\n');
console.log(result.total,'formulas',result.semanticChanges.length,'confidence changes',result.changedScalarEntry.length,'scalar changes');
assert.equal(result.total,95127);
assert.deepEqual(Object.values(result.books).flatMap(row=>row.lost),[]);
assert.deepEqual(result.changedScalarEntry,[]);
