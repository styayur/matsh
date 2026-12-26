import { mkdirSync, writeFileSync, readFileSync, statSync } from 'node:fs';
export function record(name, report) {
  if (process.env.VC_BENCH !== '1') return;
  mkdirSync('benchmarks',{recursive:true});
  writeFileSync('benchmarks/'+name+'.json',JSON.stringify({
    node:process.version,platform:process.platform,...report
  },null,2)+'\n');
}

// Filesystem boundary used only by the Node-based test runners.
export function evidenceOnDisk(path) {
  return statSync(path).isFile();
}
export function readObject(path) {
  return JSON.parse(readFileSync(path,'utf8'));
}
