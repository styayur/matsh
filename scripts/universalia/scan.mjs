import {readFileSync,writeFileSync,readdirSync} from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {operators} from '../../src/universalia/ir.ts';
import {executeProgram,agrees} from '../../src/universalia/program.ts';
import {calculate} from '../../src/universalia/kernel.ts';
import {verifyCheckpoints} from './checkpoints.mjs';
import {verifiedObjectives} from './objectives.mjs';
import {references} from './assessment-refs.mjs';
import {concepts,paths,edges,otherSections,concept,notes} from '../../src/universalia/concepts.ts';
import checkpointsByLocation from '../../src/universalia/checkpoints.json' with {type:'json'};
const evidence=[];
const explorations=[];
const data={complete:0,partial:0,unsupported:0,executable:0,diagnostics:{},cells:{native:0,translated:0,redrawn:0,precomputed:0,snapshot:0,source:0,unsupported:0},setup:0};
const localized=[];
const index=[];
const graph=[];
const subjects=JSON.parse(readFileSync('dist/volumes.json')).volumes;
const links=new Set(subjects.flatMap(v=>v.chapters.map(c=>c.route)));
assert.equal(new Set(concepts.map(c=>c.id)).size,concepts.length);
for(const c of concepts)assert(links.has(c.route),c.route);
assert.equal(new Set(edges.map(e=>[e.from,e.to].sort().join('/'))).size,edges.length);
for(const [id,sections] of Object.entries(otherSections)){
 concept(id);
 for(const route of sections)assert(links.has(route),route);
}
writeFileSync('dist/concepts.json',JSON.stringify({schema:1,concepts,paths,edges,otherSections,notes}));
for(const {metadata,chapters} of subjects)for(const c of chapters){
 if(c.prerequisite){
  assert(links.has(c.prerequisite),c.route);
  graph.push([c.route,'requires',c.prerequisite]);
 }
 if(metadata.id==='diffyqs')graph.push([c.route,'example','fields/ode/#linear']);
}
data.isolatedFunctions=0;
data.valueOnly=0;
data.confidence={};
data.risks={};
data.answerChecks={};
const inc=(obj,k)=>obj[k]=(obj[k]??0)+1;
const pages=JSON.parse(readFileSync('books/julia/index.json'));
assert.equal(readdirSync('dist/documents').filter(f=>f.endsWith('.json')).length,pages.length);
for(const page of pages){
 const {en,zh,lesson}=JSON.parse(readFileSync('dist/documents/'+page.slug+'.json'));
 if(lesson)explorations.push('read/'+page.slug+'/#explore');
 const aligned=new Map(zh.units.map(u=>[u.id,u]));
 const location='read/'+page.slug+'/';
 const anchors=new Set(en.units.map(u=>u.id));
 let previous;
 const history=[];
 for(const u of en.units){
  if(['definition','theorem','example','question','math','cell'].includes(u.kind)&&!u.id.startsWith('math-note-')){
   const parent=u.parent&&anchors.has(u.parent)?location+'#'+u.parent:location;
   graph.push([parent,u.kind,location+'#'+u.id]);
  }
  if(u.ir){
   const {status,source,tree,diagnostic,dependencies}=u.ir;
   assert.equal(aligned.get(u.id)?.ir?.source,source);
   data[status]++;
   inc(data.confidence,u.ir.semantics?.confidence??'legacy');
   for(const risk of u.ir.semantics?.risks??[])inc(data.risks,risk);
   if(diagnostic)inc(data.diagnostics,diagnostic.split(' ')[0]);
   if(['computable','parameter','experiment'].includes(u.formula.level)&&status==='complete')data.executable++;
   if(status==='complete')index.push([page.slug,u.id,source,operators(tree).join(' '),dependencies]);
  }
  if(u.code){
   if(page.kind==='setup'){data.setup++;continue}
    if(u.code.program)assert(agrees(executeProgram(u.code.program.ast),u.code.program.ref),page.slug+'#'+u.id);
    if(u.code.program?.previous){
     assert.equal(u.code.program.previous,previous?.digest);
     const hashes=u.code.program.dependencies??[previous.digest];
     const offsets=u.code.program.offsets;
     if(offsets){
      assert.equal(offsets[0],hashes.length);
      assert(offsets.every((d,i)=>Number.isSafeInteger(d)&&d>=1&&(!i||d<offsets[i-1])));
      assert.equal(u.code.program.ast.length,offsets.length+2);
     }
     if(hashes.length>1||offsets)assert(agrees(JSON.parse(calculate('linked',JSON.stringify([u.code.program.ast]))),u.code.program.ref));
     const parents=history.slice(-hashes.length);
     assert.deepEqual(parents.map(p=>p.digest),hashes);
     for(const p of offsets?offsets.map(d=>history.at(-d)):parents)graph.push([location+'#'+u.id,'requires',location+'#'+p.id]);
    }
    const exercise=checkpointsByLocation[page.slug+'#'+u.id];
    if(exercise)graph.push([location+'#'+u.id,'practice','library/#concept-'+exercise.concept]);
    evidence.push({source:page.file,anchor:u.id,sha256:u.digest,line:u.code.line,grade:u.code.grade,
      method:u.code.reason,program:u.code.program,requires:u.code.program?.offsets?u.code.program.offsets.map(d=>history.at(-d).id):u.code.program?.previous?previous.id:undefined,
      expression:u.code.converted??u.code.expression,references:u.code.references??u.code.outputs.filter(o=>o.status==='verified')});
    history.push(u);previous=u;
   assert(Object.hasOwn(data.cells,u.code.grade));
   inc(data.cells,u.code.grade);
   if(u.code.fragment)data.isolatedFunctions++;
   if(u.code.reason==='value-only'){
    assert(!['native','translated'].includes(u.code.grade));
    data.valueOnly++;
   }
   if(u.code.answerKey)inc(data.answerChecks,u.code.answerKey[0]);
   const partner=aligned.get(u.id);
   assert(partner?.digest);
   if(u.code.program){
    assert.deepEqual(partner.code.program?.ast,u.code.program.ast,'Bilingual program mismatch '+location+u.id);
    assert(agrees(executeProgram(partner.code.program.ast),partner.code.program.ref));
   }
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
const objectives=verifiedObjectives(evidence);
writeFileSync('dist/cells.json',JSON.stringify({schema:1,objectives,tolerance:'1e-12 max(1, abs(reference))',cells:evidence}));
const lessons=subjects.find(b=>b.metadata.id==='fields').chapters;
const fields=[...new Set(lessons.map(l=>l.id.split('/')[0]))];
const tasks=JSON.parse(readFileSync('dist/search-index.json')).filter(t=>t.kind==='practice');
const prompts=new Map(),similar=[];
for(const t of [...tasks,...lessons.map(l=>({...l.task,href:l.route}))]){
 const normalized=t.en.toLowerCase().replace(/[\d.]+/g,'#').replace(/\s+/g,' ').trim();
 if(prompts.has(normalized))similar.push([prompts.get(normalized),t.href]);
 else prompts.set(normalized,t.href);
}
const unique=route=>!similar.some(pair=>pair.includes(route));
const symbolic=JSON.parse(readFileSync('tests/fixtures/assessment-sympy.json','utf8'));
assert.deepEqual(Object.keys(symbolic).sort(),Object.keys(references).sort(),'Missing independent exercise reference');
const checked=Object.keys(references).map(id=>'practice/#'+id)
 .filter(route=>unique(route)&&tasks.some(task=>task.href===route));
const checkpoints=verifyCheckpoints(evidence,objectives);
writeFileSync('dist/assessment-audit.json',JSON.stringify({
 schema:1,fields,explorations:[...explorations,...lessons.map(l=>l.route)],
 verified:[...lessons.filter(l=>unique(l.route)).map(l=>l.id),...checked,...checkpoints.map(q=>q.route)],checkpoints,
 evidence:['scripts/universalia/checkpoints.mjs','scripts/universalia/objectives.jl','tests/e2e/checkpoints.spec.ts','tests/concepts.test.ts','tests/assessment.test.ts','scripts/universalia/assessment_sympy.py','scripts/universalia/further_sympy.py','scripts/universalia/further-refs.mjs','tests/fixtures/assessment-sympy.json','tests/e2e/connections.spec.ts'],
 pending:tasks.map(t=>t.href).filter(r=>!checked.includes(r)),similar
},null,2));
console.log(data);
