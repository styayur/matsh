import {parseFragment} from 'parse5';
import {readFileSync,writeFileSync,mkdtempSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {executeProgram,agrees} from '../../src/universalia/program.ts';
import {parseTrace,features,family,summarize} from './inventory.mjs';
import {calculate} from '../../src/universalia/kernel.ts';
const rows=[],starts=new Set(),positions=[];
for(const lang of ['en','zh'])for(const p of JSON.parse(readFileSync('books/julia/index.json'))){
 starts.add(rows.length);
 const html=readFileSync('books/julia/'+lang+'/'+p.slug+'.html','utf8');
 for(const m of html.matchAll(/<pre class="julia" [^>]*><code>([\s\S]*?)<\/code>/g)){
  const src=parseFragment(m[1]).childNodes.map(n=>n.value).join('');
  if(lang==='en'&&p.kind!=='setup')positions.push({row:rows.length,source:p.file});
  rows.push(src);
 }
}
assert.equal(rows.length,6028);
const dir=mkdtempSync(join(tmpdir(),'matsh-'));
const input=join(dir,'cells'),out=join(dir,'converted');
writeFileSync(input,rows.map(s=>Buffer.from(s).toString('base64')).join('\n')+'\n');
execFileSync('julia',['--startup=no','scripts/universalia/translate.jl',input,out],{timeout:120000});
const records={},keys={};
for(const line of readFileSync(out,'utf8').trim().split(/\r?\n/)){
 const [id,mode,s,values,extra]=line.split('\t');
 const key=createHash('sha256').update(rows[Number(id)-1]).digest('hex');
 if(mode==='key')keys[key]=[s,Number(values),Number(extra)];
 else records[key]=[s,values.split(',').map(Number),mode];
}
const answers='src/universalia/keys.json';
if(process.argv.includes('--write'))writeFileSync(answers,JSON.stringify(keys,null,1)+'\n');
else {
 const expected=JSON.parse(readFileSync(answers));
 assert.deepEqual(Object.keys(expected),Object.keys(keys));
 for(const [key,[kind,x,y]] of Object.entries(expected)){
  const [type,a,b]=keys[key];
  assert.equal(type,kind);
  if(kind==='number'){
   assert(Math.abs(a-x)<=1e-13*Math.max(1,Math.abs(x)));
   assert(Math.abs(b-y)<=1e-13*Math.max(1,Math.abs(y)));
  }else assert.deepEqual(expected[key],keys[key]);
 }
}
console.log('Independent local answer keys',Object.keys(keys).length);
const target='src/universalia/translations.json';
if(process.argv.includes('--write'))writeFileSync(target,JSON.stringify(records,null,1)+'\n');
else{
 const pinned=JSON.parse(readFileSync(target));
 assert.deepEqual(Object.keys(pinned),Object.keys(records));
 for(const [k,[s,values,mode]] of Object.entries(pinned)){
  assert.equal(mode,records[k][2]);
  assert.equal(s,records[k][0]);
  values.forEach((y,i)=>assert(Math.abs(y-records[k][1][i])<=1e-12*Math.max(1,Math.abs(y))));
 }
}
console.log('Distinct restricted translations',Object.keys(records).length);
const audit=join(dir,'audit');
const boundaries=join(dir,'starts'),failures=join(dir,'failures');
writeFileSync(boundaries,[...starts].map(i=>i+1).join('\n'));
execFileSync('julia',['--startup=no','scripts/universalia/programs.jl',input,out,boundaries,failures,audit],{timeout:180000});
const programs={};
const compiled=new Set();
for(const line of readFileSync(out,'utf8').trim().split(/\r?\n/)){
 const [id,program,value,mode,type]=line.split('\t');
 const index=Number(id)-1,src=rows[index];
 compiled.add(index);
 const offsets=mode.endsWith('@')?mode.slice(0,-1).split(',').map(Number):undefined;
 const n=offsets?.[0]??Number(mode);
 assert(Number.isInteger(n)&&n>=0&&n<=index);
 if(offsets)assert(offsets.every((d,i)=>Number.isInteger(d)&&d>=1&&(!i||d<offsets[i-1])));
 else assert(n<=8);
 for(let i=index-n+1;i<=index;i++)assert(!starts.has(i),'Cross-chapter closure');
 const chain=rows.slice(index-n,index).map(row=>createHash('sha256').update(row).digest('hex'));
 const previous=chain.at(-1);
 const key=[createHash('sha256').update(src).digest('hex'),...chain].join(':');
 const ast=JSON.parse(program),ref=JSON.parse(value);
 assert(agrees(executeProgram(ast),ref),'Julia comparison failed '+id);
 if(n>1||offsets)assert(agrees(JSON.parse(calculate('linked',JSON.stringify([ast]))),ref),'Reactive replay failed '+id);
 assert(type==='polynomial'||type==='value');
 const record={ast,ref,previous,dependencies:n>1?chain:undefined,offsets,polynomial:type==='polynomial'||undefined};
 if(programs[key])assert.deepEqual(record,programs[key]);
 programs[key]=record;
}
const programFile='src/universalia/programs.json';
if(process.argv.includes('--write-programs'))writeFileSync(programFile,JSON.stringify(programs,null,1)+'\n');
else{
 const saved=JSON.parse(readFileSync(programFile));
 assert.deepEqual(Object.keys(programs),Object.keys(saved));
 for(const [key,{ast,ref}] of Object.entries(saved)){
  assert.deepEqual(ast,programs[key].ast);
  assert.equal(saved[key].polynomial,programs[key].polynomial);
  assert.deepEqual(saved[key].offsets,programs[key].offsets);
  assert.deepEqual(saved[key].dependencies,programs[key].dependencies);
  assert.equal(saved[key].previous,programs[key].previous);
  assert(agrees(ref,programs[key].ref));
 }
}
console.log('Verified distinct mathematical programs',Object.keys(programs).length);
if(process.argv.includes('--inventory')){
 const path=process.argv[process.argv.indexOf('--inventory')+1];
 assert(path,'--inventory needs an output path');
 const traces=parseTrace(readFileSync(audit,'utf8'),rows.length);
 const diagnostics=new Map(readFileSync(failures,'utf8').trim().split(/\r?\n/).map(line=>{
  const [id,reason]=line.split('\t');
  return [Number(id)-1,reason];
 }));
 assert.equal(diagnostics.size+compiled.size,rows.length);
 const {cells,objectives}=JSON.parse(readFileSync('dist/cells.json'));
 assert.equal(cells.length,3006);
 assert.equal(positions.length,cells.length);
 const checked=new Map(objectives.map(c=>[c.index,c]));
 const counts={};
 const entries=positions.map(({row,source},index)=>{
  const {anchor,sha256,grade,method,program}=cells[index];
  const diagnostic=diagnostics.get(row);
  assert.equal(source,cells[index].source);
  assert.equal(createHash('sha256').update(rows[row]).digest('hex'),sha256);
  assert.equal(compiled.has(row),!diagnostic);
  const whole=grade==='translated'||grade==='native';
  if(program){
   const key=[sha256,...(program.dependencies??(program.previous?[program.previous]:[]))].join(':');
   assert.deepEqual(program.ast,programs[key].ast);
   assert.deepEqual(program.offsets,programs[key].offsets);
   assert.equal(program.polynomial,programs[key].polynomial);
   assert(agrees(program.ref,programs[key].ref));
  }
  if(compiled.has(row))assert(whole,'Stale build at '+source+'#'+anchor);
  const status=checked.has(index)?'independent':whole?'replay-only':
   keys[sha256]?'answer-key':grade==='redrawn'?'redrawn':
   method==='source-only'||diagnostic==='disabled'?'source-only':
   diagnostic==='definition-only'?'definition-only':records[sha256]?'partial':
   diagnostic==='missing-binding'?'missing-binding':'unsupported';
  counts[status]=(counts[status]??0)+1;
  return {index,source,anchor,sha256,grade,method,status,programDiagnostic:diagnostic,
   trace:traces[row],features:features(traces[row]),family:program?family(program.ast):undefined,
   offsets:program?.offsets,
   programSha256:program?createHash('sha256').update(JSON.stringify(program.ast)).digest('hex'):undefined,
   dependencies:program?.dependencies??(program?.previous?[program.previous]:[]),objective:checked.get(index)};
 });
 writeFileSync(path,JSON.stringify({schema:2,counts,...summarize(entries),entries},null,2)+'\n');
 console.log('Whole-cell inventory',counts);
}
