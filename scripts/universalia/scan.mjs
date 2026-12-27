import {readFileSync,writeFileSync,readdirSync} from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {operators} from '../../src/universalia/ir.ts';
const data={complete:0,partial:0,unsupported:0,executable:0,diagnostics:{},cells:{native:0,translated:0,redrawn:0,precomputed:0,snapshot:0,source:0,unsupported:0},setup:0};
const localized=[];
const index=[];
const graph=[];
const subjects=JSON.parse(readFileSync('dist/volumes.json')).volumes;
const links=new Set(subjects.flatMap(v=>v.chapters.map(c=>c.route)));
for(const {metadata,chapters} of subjects)for(const c of chapters){
 if(c.prerequisite){
  assert(links.has(c.prerequisite),c.route);
  graph.push([c.route,'requires',c.prerequisite]);
 }
 if(metadata.id==='diffyqs')graph.push([c.route,'example','fields/ode/#linear']);
}
data.isolatedFunctions=0;
data.answerChecks={};
const inc=(obj,k)=>obj[k]=(obj[k]??0)+1;
const pages=JSON.parse(readFileSync('books/julia/index.json'));
assert.equal(readdirSync('dist/documents').filter(f=>f.endsWith('.json')).length,pages.length);
for(const page of pages){
 const {en,zh}=JSON.parse(readFileSync('dist/documents/'+page.slug+'.json'));
 const aligned=new Map(zh.units.map(u=>[u.id,u]));
 const location='read/'+page.slug+'/';
 const anchors=new Set(en.units.map(u=>u.id));
 for(const u of en.units){
  if(['definition','theorem','example','question','math','cell'].includes(u.kind)&&!u.id.startsWith('math-note-')){
   const parent=u.parent&&anchors.has(u.parent)?location+'#'+u.parent:location;
   graph.push([parent,u.kind,location+'#'+u.id]);
  }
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
   assert(Object.hasOwn(data.cells,u.code.grade));
   inc(data.cells,u.code.grade);
   if(u.code.fragment)data.isolatedFunctions++;
   if(u.code.answerKey)inc(data.answerChecks,u.code.answerKey[0]);
   const partner=aligned.get(u.id);
   assert(partner?.digest);
   assert.deepEqual(u.code.answerKey,partner.code.answerKey,page.slug+' '+u.id);
   if(partner.digest!==u.digest)localized.push([page.slug,u.id,u.digest,partner.digest]);
   if(u.code.expression||u.code.converted)assert.equal(partner.digest,u.digest);
  }
 }
}
assert.equal(data.complete+data.partial+data.unsupported,13602);
// Lectio retains localized source text (including question explanations).
// Pin the entire ordered set of differences, not just its size.
data.localizedSourcePairs=localized.length;
data.pairHash=createHash('sha256').update(JSON.stringify(localized)).digest('hex');
assert.equal(data.pairHash,'69b924c9ee4513260f62859f659aa7e3985635c3f2335e37aed49838e4793a62');
assert.equal(Object.values(data.cells).reduce((a,b)=>a+b,0),3006);
writeFileSync('dist/structures.json',JSON.stringify(index));
data.graphEdges=graph.length;
writeFileSync('dist/relations.json',JSON.stringify({schema:1,edges:graph}));
writeFileSync('dist/semantics.json',JSON.stringify(data,null,2)+'\n');
console.log(data);
