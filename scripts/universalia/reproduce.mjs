// Compare only the deployable static tree. CI timings and browser traces live outside it.
import {readdirSync,readFileSync,writeFileSync} from 'node:fs';
import {join,relative,sep} from 'node:path';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';

const hash=data=>createHash('sha256').update(data).digest('hex');
const files=Object.fromEntries(readdirSync('dist',{recursive:true,withFileTypes:true})
 .filter(entry=>entry.isFile())
 .map(entry=>relative('dist',join(entry.parentPath,entry.name)).split(sep).join('/'))
 .sort().map(path=>[path,hash(readFileSync(join('dist',path)))]));
assert(files['revision.json']&&files['reader-sw.js']&&files['formula-audit.json']);
const digest=hash(JSON.stringify(files));
const path='build-digests.json';
if(process.argv[2]==='record'){
 writeFileSync(path,JSON.stringify({digest,files},null,2)+'\n');
}else{
 assert.equal(process.argv[2],'compare');
 const original=JSON.parse(readFileSync(path,'utf8'));
 const differences=[...new Set([...Object.keys(original.files),...Object.keys(files)])]
  .filter(key=>original.files[key]!==files[key]);
 const evidence={sha:JSON.parse(readFileSync('dist/revision.json','utf8')).sha,
  algorithm:'SHA-256 over JSON object of sorted relative paths and file SHA-256 values',
  files:Object.keys(files).length,first:original.digest,second:digest,differences};
 writeFileSync('reproducibility.json',JSON.stringify(evidence,null,2)+'\n');
 console.log('Static files',evidence.files,'differences',differences.length,'digest',digest);
 assert.deepEqual(differences,[]);
 assert.equal(original.digest,digest);
}
