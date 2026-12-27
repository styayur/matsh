import {parseFragment} from 'parse5';
import {readFileSync,writeFileSync,mkdtempSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const rows=[];
for(const p of JSON.parse(readFileSync('books/julia/index.json'))){
 const html=readFileSync('books/julia/en/'+p.slug+'.html','utf8');
 for(const m of html.matchAll(/<pre class="julia" [^>]*><code>([\s\S]*?)<\/code>/g)){
  const src=parseFragment(m[1]).childNodes.map(n=>n.value).join('');
  rows.push(src);
 }
}
assert.equal(rows.length,3014);
const dir=mkdtempSync(join(tmpdir(),'matsh-'));
const input=join(dir,'cells'),out=join(dir,'converted');
writeFileSync(input,rows.map(s=>Buffer.from(s).toString('base64')).join('\n')+'\n');
execFileSync('julia',['--startup=no','scripts/universalia/translate.jl',input,out],{timeout:120000});
const records={};
for(const line of readFileSync(out,'utf8').trim().split(/\r?\n/)){
 const [id,s,values]=line.split('\t');
 const key=createHash('sha256').update(rows[Number(id)-1]).digest('hex');
 records[key]=[s,values.split(',').map(Number)];
}
const target='src/universalia/translations.json';
if(process.argv.includes('--write'))writeFileSync(target,JSON.stringify(records,null,1)+'\n');
else{
 const pinned=JSON.parse(readFileSync(target));
 assert.deepEqual(Object.keys(pinned),Object.keys(records));
 for(const [k,[s,values]] of Object.entries(pinned)){
  assert.equal(s,records[k][0]);
  values.forEach((y,i)=>assert(Math.abs(y-records[k][1][i])<=1e-12*Math.max(1,Math.abs(y))));
 }
}
console.log('Distinct restricted translations',Object.keys(records).length);
