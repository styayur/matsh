import {readFileSync,writeFileSync,readdirSync} from 'node:fs';
import assert from 'node:assert/strict';
import {operators} from '../../src/universalia/ir.ts';
const data={complete:0,partial:0,unsupported:0,executable:0,diagnostics:{},cells:{},setup:0};
const index=[];
const inc=(obj,k)=>obj[k]=(obj[k]??0)+1;
const pages=JSON.parse(readFileSync('books/julia/index.json'));
assert.equal(readdirSync('dist/documents').filter(f=>f.endsWith('.json')).length,pages.length);
for(const page of pages){
 const {en,zh}=JSON.parse(readFileSync('dist/documents/'+page.slug+'.json'));
 const aligned=new Map(zh.units.map(u=>[u.id,u]));
 for(const u of en.units){
  if(u.ir){
   const {status,source,tree,diagnostic,dependencies}=u.ir;
   assert.equal(aligned.get(u.id)?.ir?.source,source);
   data[status]++;
   if(diagnostic)inc(data.diagnostics,diagnostic.split(' ')[0]);
   if(['computable','parameter','experiment'].includes(u.formula.level)&&status==='complete')data.executable++;
   if(status==='complete')index.push([page.slug,u.id,source,operators(tree).join(' '),dependencies]);
  }
  if(u.code){
   if(page.kind==='setup'){data.setup++;continue}
   inc(data.cells,u.code.grade);
   assert.equal(aligned.get(u.id)?.digest,u.digest);
  }
 }
}
assert.equal(data.complete+data.partial+data.unsupported,13602);
assert.equal(Object.values(data.cells).reduce((a,b)=>a+b,0),3006);
writeFileSync('dist/structures.json',JSON.stringify(index));
writeFileSync('dist/semantics.json',JSON.stringify(data,null,2)+'\n');
console.log(data);
