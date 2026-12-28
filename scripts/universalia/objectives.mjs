import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {family} from './inventory.mjs';
import {parseFragment} from 'parse5';
import {pathToFileURL} from 'node:url';
import {executeProgram,agrees} from '../../src/universalia/program.ts';
const fixture='tests/fixtures/whole-cells.json';
const oracle='scripts/universalia/objectives.jl';
const read=name=>JSON.parse(readFileSync(name,'utf8'));
const digest=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const oracleSha256=createHash('sha256').update(readFileSync(oracle,'utf8').replaceAll('\r\n','\n')).digest('hex');
const dependenciesOf=p=>p.dependencies??(p.previous?[p.previous]:[]);
// Re-pin directly from the source edition. The normal build will independently
// check these anchors and programs against both rendered editions. In particular
// no successful previous dist/ or stale objective fixture is needed to bootstrap.
function sourceCells(){
 const {scalars}=read('src/mathesis/replay.json');
 const programs=read('src/universalia/programs.json'),cells=[];
 const byHash=new Map();
 for(const [key,program] of Object.entries(programs)){
  const [hash]=key.split(':');
  if(!byHash.has(hash))byHash.set(hash,[]);
  byHash.get(hash).push(program);
 }
 for(const {kind,slug,file} of read('books/julia/index.json')){
  if(kind==='setup')continue;
  const html=readFileSync('books/julia/en/'+slug+'.html','utf8');
  const history=[];
  for(const match of html.matchAll(/<div class="code-cell" id="([^"]+)">(?:(?!<\/div>)[\s\S])*?<pre class="julia" [^>]*><code>([\s\S]*?)<\/code>/g)){
   const source=parseFragment(match[2]).childNodes.map(n=>n.value).join('');
   const sha256=createHash('sha256').update(source).digest('hex');
   const found=(byHash.get(sha256)??[]).filter(p=>{
    const deps=dependenciesOf(p);
    return deps.every((d,i)=>history[history.length-deps.length+i]===d);
   });
   assert(found.length<=1,'Ambiguous source closure');
   const program=Object.hasOwn(scalars,source)?undefined:found[0];
   cells.push({sha256,source:file,anchor:match[1],program,grade:program?'translated':undefined,method:program?'program':undefined});
   history.push(sha256);
  }
 }
 assert.equal(cells.length,3006);
 return cells;
}
function fingerprints(reference,program,dependencies){
 return {programSha256:digest(program.polynomial?['polynomial',program.ast]:program.ast),dependencySha256:digest(program.offsets?[dependencies,program.offsets]:dependencies),
  referenceSha256:digest([oracleSha256,reference])};
}
// Subtract decimal significands before rounding the discrepancy to binary64.
// Converting a 256-bit oracle directly to Number would hide final-ulp errors.
function decimal(s){
 const m=/^(-?)(\d+)(?:\.(\d+))?(?:e([+-]?\d+))?$/i.exec(s);
 assert(m&&s.length<=160,'Invalid decimal');
 const fraction=m[3]??'',exponent=Number(m[4]??0)-fraction.length;
 assert(Math.abs(exponent)<=512);
 return {n:BigInt(m[1]+m[2]+fraction),exponent};
}
function difference(x,y){
 const a=decimal(x.toPrecision(100)),b=decimal(y);
 const e=Math.min(a.exponent,b.exponent);
 const delta=a.n*10n**BigInt(a.exponent-e)-b.n*10n**BigInt(b.exponent-e);
 return Math.abs(Number(String(delta)+'e'+e));
}
function resultShape(x){
 if(!Array.isArray(x))return [];
 if(x.every(Array.isArray)){
  assert(x.every(row=>row.length===x[0].length));
  return [x.length,x[0].length];
 }
 return [x.length];
}
export function verifiedObjectives(cells,entries=read(fixture)){
 const goals=new Set(),sources=new Set(),families=new Map(),report=[];
 for(const entry of entries){
  const {index,goal,expected,atol,comparison,shape,sha256,location,dependencies}=entry;
  const cell=cells[index];
  assert(goal.trim()&&!goals.has(goal)&&!sources.has(sha256),'Repeated objective or source');
  assert.equal(cell.sha256,sha256);
  assert.equal(location,cell.source+'#'+cell.anchor);
  assert.equal(cell.grade,'translated');
  assert.equal(cell.method,'program');
  const key=family(cell.program.ast);
  assert(!families.has(key),'Repeated calculation family at '+location+' and '+families.get(key));
  families.set(key,location);
  assert.deepEqual(dependenciesOf(cell.program),dependencies);
  const parents=cells.slice(index-dependencies.length,index);
  assert(parents.every(c=>c.source===cell.source),'Cross-chapter reference');
  assert.deepEqual(parents.map(c=>c.sha256),dependencies);
  const fingerprintsHere=fingerprints({index,goal,expected,atol,comparison,shape},cell.program,dependencies);
  for(const [key,value] of Object.entries(fingerprintsHere))assert.equal(entry[key],value,key+' at '+location);
  const result=executeProgram(cell.program.ast);
  assert(agrees(result,cell.program.ref),'Julia replay failed at '+location);
  assert.deepEqual(resultShape(result),shape,location);
  const actual=[result].flat(2);
  assert(actual.length>0&&actual.length===expected.length&&atol>0&&atol<=1e-6);
  assert(comparison==='exact'||comparison==='approximate');
  const components=actual.map((x,i)=>{
   const target=expected[i];
   if(typeof x==='boolean'){
    assert.equal(comparison,'exact');
    assert.equal(String(x),target,location);
    return {absolute:0,relative:null,scaled:0};
   }
   const y=Number(target);
   assert(Number.isFinite(x)&&Number.isFinite(y));
   const absolute=difference(x,target);
   if(comparison==='exact')assert.equal(absolute,0,location);
   return {absolute,relative:y===0?null:absolute/Math.abs(y),scaled:absolute/Math.max(1,Math.abs(y))};
  });
  if(JSON.stringify(cell.program.ast).includes('["question",')){
   assert.deepEqual(shape,[2]);
   assert.equal(actual[1],Number(expected[1]),'Grading tolerance at '+location);
  }
  const error=Math.max(...components.map(c=>c.absolute));
  assert(error<=atol,location+' error '+error);
  goals.add(goal);sources.add(sha256);
  report.push({index,location,goal,sha256,error,atol,comparison,shape,...fingerprintsHere,oracleSha256,components});
 }
 return report;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const lines=execFileSync('julia',['--startup=no',oracle],{encoding:'utf8',timeout:90000}).trim().split(/\r?\n/);
 const regenerate=process.argv.includes('--write');
 const cells=regenerate?sourceCells():null;
 const records=regenerate?[]:read(fixture);
 if(!regenerate)assert.equal(lines.length,records.length);
 for(const [i,line] of lines.entries()){
  const [id,goal,values,tol,comparison,dims]=line.split('\t'),index=Number(id);
  const reference={index,goal,expected:values.split(','),atol:Number(tol),comparison,shape:JSON.parse(dims)};
  if(regenerate){
   const {sha256,source,anchor,program}=cells[index];
   assert(program,'Rebuild before pinning '+index);
   const dependencies=dependenciesOf(program);
   records.push({...reference,sha256,location:source+'#'+anchor,dependencies,...fingerprints(reference,program,dependencies)});
  }else{
   const {index,goal,expected,atol,comparison,shape,referenceSha256}=records[i];
   assert.deepEqual(reference,{index,goal,expected,atol,comparison,shape});
   assert.equal(referenceSha256,digest([oracleSha256,reference]));
  }
 }
 if(regenerate){
  verifiedObjectives(cells,records);
  writeFileSync(fixture,JSON.stringify(records,null,2)+'\n');
 }
 console.log('Whole-cell objectives with independent checks',records.length);
}
