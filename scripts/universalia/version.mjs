import {readFileSync,writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
import {releaseGates} from './gates.mjs';
export function parse(value){
 const m=/^([1-9]\d{3})\.(0[1-9]|1[0-2])\.(0|[1-9]\d*)$/.exec(value);
 if(!m||!Number.isSafeInteger(+m[3]))throw Error('Invalid CalVer');
 return m.slice(1).map(Number);
}
export function compare(a,b){
 const x=parse(a),y=parse(b);
 return x[0]-y[0]||x[1]-y[1]||x[2]-y[2];
}
export function nextVersion(tags,now=new Date()){
 const month=now.toISOString().slice(0,7).replace('-','.');
 const micro=tags.filter(t=>t.startsWith('v'+month+'.')).map(t=>parse(t.slice(1))[2]);
 const value=month+'.'+(Math.max(-1,...micro)+1);
 parse(value);return value;
}
const read=path=>JSON.parse(readFileSync(path));
export function versions(record=read('release.json')){
 const {codename,calver,milestone,protocols}=record;
 const packageVersion=calver===null?milestone+'-dev.0':parse(calver).join('.');
 return {version:calver??packageVersion,packageVersion,codename,protocols,tag:calver===null?null:'v'+calver};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const record=read('release.json'),pkg=read('package.json'),lock=read('package-lock.json');
 const mode=process.argv[2]??'--check';
 if(['--next','--prepare','--preflight'].includes(mode)){
  const tags=execFileSync('git',['ls-remote','--tags','--refs','origin'],{encoding:'utf8'}).trim().split(/\r?\n/).map(line=>line.split('/').at(-1));
  const next=nextVersion(tags);
  console.log({next,compatible:parse(next).join('.')});
  if(mode==='--next')process.exit(0);
  if(mode==='--prepare')record.calver=next;
  if(mode==='--preflight'){
   releaseGates();
   assert.equal(record.calver,next,'Month or tag changed. Prepare and verify a new candidate.');
   const rev=read('dist/revision.json');
   assert.equal(rev.sha,execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim());
   assert.equal(rev.tag,'v'+next);
  }
 }else assert.equal(mode,'--check');
 const {packageVersion}=versions(record);
 if(mode==='--prepare'){
  pkg.version=lock.version=lock.packages[''].version=packageVersion;
  for(const [file,data] of [['release.json',record],['package.json',pkg],['package-lock.json',lock]])writeFileSync(file,JSON.stringify(data,null,2)+'\n');
 }
 for(const v of [pkg.version,lock.version,lock.packages[''].version])assert.equal(v,packageVersion);
 console.log(versions(record));
}
