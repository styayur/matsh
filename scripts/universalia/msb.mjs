// MSB v1. The evaluator never generates or revises the reference answers.
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync} from 'node:fs';
import {isDeepStrictEqual as same} from 'node:util';
import assert from 'node:assert/strict';
import {mathIR} from '../../src/universalia/ir.ts';

const directory='benchmarks/msb-v1/';
const text=file=>readFileSync(file,'utf8').replaceAll('\r\n','\n');
const digest=s=>createHash('sha256').update(s).digest('hex');
const read=file=>text(directory+file);
const jsonl=file=>read(file).trimEnd().split('\n').map(line=>JSON.parse(line));
const development=process.argv.includes('--development');
const dev=jsonl('development.jsonl');
const samples=development?dev:jsonl('frozen.jsonl');
const challenge=development?[]:JSON.parse(read('challenge.json'));
if(!development){
 const manifest=JSON.parse(read('manifest.json'));
 assert.equal(manifest.generator,digest(text('scripts/universalia/msb_reference.py')));
 for(const [file,hash] of Object.entries(manifest.files))assert.equal(digest(read(file)),hash,file);
 assert.equal(manifest.frozen,samples.length);
 assert.equal(manifest.development,dev.length);
 assert.equal(manifest.challenge,challenge.length);
 assert(samples.length>=1200,'Insufficient frozen samples');
}
const all=development?dev:[...dev,...samples];
for(const field of ['family','anchor','sha256'])assert.equal(new Set(all.map(r=>r[field])).size,all.length,field);
for(const r of all)assert.equal(digest(r.source),r.sha256,r.anchor);
assert.equal(new Set([...all,...challenge].map(r=>r.source.replace(/\s/g,''))).size,all.length+challenge.length);
const macroCache=new Map();
function notation(row){
 if(row.evidence==='developer-challenge')return row.notation??{book:'msb',macros:{}};
 const key=row.anchor.split('#')[0];
 const [book,chapter]=key.split('/');
 if(book==='calculus-with-julia')return;
 if(!macroCache.has(key)){
  const {macros}=JSON.parse(text('books/'+book+'/en/'+chapter+'.json'));
  macroCache.set(key,{book,macros});
 }
 return macroCache.get(key);
}
const typed=sort=>({sort,role:'variable'});
const real=typed('scalar');
function context(row){
 // Inputs are lexical declarations. Neither expected sort nor free names
 // nor any other reference answers participate in prediction.
 if(row.given==='real-operands'){
  const tokens=row.source.match(/\\[a-zA-Z]+|[a-zA-Z]/g)??[];
  return Object.fromEntries(tokens.filter(s=>s!=='\\pi').map(name=>[name,real]));
 }
 return row.context??{};
}
function prefix(t){
 const tag=t.bind?t.op+'@'+t.bind:t.op;
 return [tag,...(t.value===undefined?[]:[t.value]),...t.args.map(prefix)];
}
function run(r){
 const ir=mathIR(r.source,r.anchor,context(r),notation(r),r.scope);
 const s=ir.semantics;
 const tree=ir.tree&&prefix(ir.tree);
 const structure=ir.status==='complete'&&same(tree,r.tree);
 const bindings=s.bindings.map(b=>b.name);
 const scope=same(ir.dependencies,r.free)&&same(bindings,r.bindings);
 const ambiguous=r.risks.length>0;
 const detected=s.confidence==='ambiguous'&&r.risks.every(k=>s.risks.includes(k));
 const meaning=ambiguous?detected:!s.risks.length&&['determined','inferred'].includes(s.confidence)&&r.sort===s.sort;
 const shape=!r.shape||same(s.shape,r.shape);
 const semantic=structure&&scope&&meaning&&shape;
 const determined=s.confidence==='determined';
 const highConfidenceError=determined&&!semantic;
 const failure=semantic?null:ir.status!=='complete'?ir.status:!structure?'tree':!scope?'scope':!shape?'shape':
   ambiguous?'missed-risk':s.sort==='unknown'||s.confidence==='structure'?'abstention':s.risks.length?'extra-risk':'sort';
 return {anchor:r.anchor,subject:r.subject,stratum:r.stratum,evidence:r.evidence,
  structure,semantic,ambiguous,recognized:ambiguous&&detected,determined,highConfidenceError,failure,
  actual:{confidence:s.confidence,sort:s.sort,risks:s.risks,shape:s.shape,diagnostic:ir.diagnostic,
   ...(!structure?{tree}:{}),...(!scope?{free:ir.dependencies,bindings}:{})}};
}
function summarize(rows){
 const count=key=>rows.reduce((n,r)=>n+Number(r[key]),0);
 const score=(numerator,denominator=rows.length)=>({
  numerator,denominator,rate:denominator?numerator/denominator:null
 });
 const failures={};
 for(const r of rows)if(r.failure)failures[r.failure]=(failures[r.failure]??0)+1;
 return {samples:rows.length,structureAccuracy:score(count('structure')),semanticAccuracy:score(count('semantic')),
  ambiguityRecall:score(count('recognized'),count('ambiguous')),
  falseCertainty:score(count('highConfidenceError'),count('determined')),
  falseCertaintyAll:score(count('highConfidenceError')),failures};
}
const results=[...samples,...challenge].map(run);
const group=fn=>Object.fromEntries(Object.entries(Object.groupBy(results,fn)).map(([k,rows])=>[k,summarize(rows)]));
const metrics={all:summarize(results),byEvidence:group(r=>r.evidence),byBook:group(r=>r.anchor.split('/')[0]),
 bySubject:group(r=>r.subject),byStratum:group(r=>r.stratum)};
if(!development){
 for(const subject of ['linear','calculus','ode','complex','probability','numerical'])assert(metrics.bySubject[subject]);
 for(const book of ['random','ims','calculus-with-julia'])assert(metrics.byBook[book]);
}
const inputs=['scripts/universalia/msb.mjs','src/universalia/ir.ts','src/universalia/semantics.ts','src/universalia/notation.ts'];
const report={id:'MSB-v1',split:development?'development':'frozen',expertApprovals:0,
 reference:development?digest(read('development.jsonl')):digest(read('manifest.json')),
 fingerprints:Object.fromEntries(inputs.map(f=>[f,digest(text(f))])),metrics,results};
const file=process.argv.find(arg=>arg.startsWith('--out='))?.slice(6);
if(file)writeFileSync(file,JSON.stringify(report)+'\n');
console.log(JSON.stringify(metrics.all,null,2));
if(results.some(r=>r.highConfidenceError))process.exitCode=1;
