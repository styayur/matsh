import { mkdirSync, writeFileSync } from 'node:fs';
export function record(name, report) {
  if (process.env.VC_BENCH !== '1') return;
  mkdirSync('benchmarks',{recursive:true});
  writeFileSync('benchmarks/'+name+'.json',JSON.stringify({
    node:process.version,platform:process.platform,...report
  },null,2)+'\n');
}
