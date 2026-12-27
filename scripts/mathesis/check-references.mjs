import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
let count=0,maxAbsolute=0,maxScaled=0;
function compare(a,b,path){
 if(typeof a==='number'){
  assert(Number.isFinite(b),path);
  const delta=Math.abs(a-b),scaled=delta/Math.max(1,Math.abs(a));
  assert(scaled<=1e-12,path+' drift '+delta);
  maxAbsolute=Math.max(maxAbsolute,delta);maxScaled=Math.max(maxScaled,scaled);count++;
 }else if(a&&typeof a==='object'){
  assert.deepEqual(Object.keys(a),Object.keys(b),path);
  for(const k of Object.keys(a))compare(a[k],b[k],path+'/'+k);
 }else assert.equal(a,b,path);
}
for(const [script,file] of [['replay','src/mathesis/replay.json'],['lessons','tests/fixtures/mathesis.json']]){
 const output=join(tmpdir(),'matsh-'+process.pid+'-'+script+'.json');
 execFileSync('julia',['--startup=no','scripts/mathesis/'+script+'.jl',output],{timeout:120000});
 const raw=JSON.parse(readFileSync(output));
 const prior=JSON.parse(readFileSync(file));
 if(script==='replay'){
  assert.match(raw.julia,/^1\.10\./);
  console.log('Julia',raw.julia);
  delete raw.julia;delete prior.julia;
 }
 compare(prior,raw,script);
}
console.log(JSON.stringify({numericFields:count,maxAbsolute,maxScaled}));
