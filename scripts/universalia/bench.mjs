import {performance} from 'node:perf_hooks';
import {readFileSync,writeFileSync} from 'node:fs';
import {cpus} from 'node:os';
import assert from 'node:assert/strict';
import {ode,simulate,contour,distribution,mapping} from '../../src/universalia/kernel.ts';
import {svd,elimination} from '../../src/universalia/linear.ts';
import {mathIR} from '../../src/universalia/ir.ts';
import {flow} from '../../src/mathesis/flow.ts';
const ref=JSON.parse(readFileSync('tests/fixtures/universalia.json'));
const input=JSON.parse(readFileSync('dist/structures.json'));
const data={node:process.version,cpu:cpus()[0].model,revision:JSON.parse(readFileSync('dist/revision.json')).sha,metrics:{}};
function record(name,n,fn){
 let checksum=0;
 for(let i=0;i<3;i++)fn(i);
 const times=[];
 for(let j=0;j<11;j++){
  const start=performance.now();
  for(let i=0;i<n;i++)checksum+=fn(i);
  times.push((performance.now()-start)*1000/n);
 }
 assert(Number.isFinite(checksum));
 times.sort((a,b)=>a-b);
 data.metrics[name]={iterationsPerBatch:n,medianMicroseconds:times[5],maxMicroseconds:times.at(-1),checksum};
}
const sample=ref.svd.at(-1).a;
record('svd8',40,()=>svd(sample).S[0]);
record('elimination8',100,()=>elimination(sample).determinant);
record('rk4_256',1000,()=>ode(-2,3,1,256).rk4);
record('monteCarlo10000',10,i=>simulate(10000,i).pi);
record('contour512',40,()=>contour('inverse',2,512).imaginary);
record('structure',1000,i=>mathIR(input[i][2],'sample').dependencies.length);
// Wasm f64.mul micro-probe. Compare a call per square. No production runtime.
const bytes=Uint8Array.from([0,97,115,109,1,0,0,0,1,6,1,96,1,124,1,124,3,2,1,0,7,5,1,1,102,0,0,10,9,1,7,0,32,0,32,0,162,11]);
const scalar=(await WebAssembly.instantiate(bytes)).instance.exports.f;
record('wasmSquare',50000,scalar);
record('jsSquare',50000,x=>x*x);
assert.equal(data.metrics.wasmSquare.checksum,data.metrics.jsSquare.checksum);
let calls=0;
const graph=flow({x:1,z:3},{y:{deps:['x'],derive:x=>x*x},fixed:{deps:['z'],derive:z=>{calls++;return z}}});
record('incremental',3000,i=>{graph.set({x:i});return graph.get('y')});
assert.equal(calls,1);
data.maxAbsoluteError={
 singular:Math.max(...ref.svd.flatMap(({a,s})=>svd(a).S.map((v,i)=>Math.abs(v-s[i])))),
 normal:Math.max(...ref.normal.map(([x,f])=>Math.abs(distribution('normal',1,x).cdf-f))),
 ode:Math.abs(ode(-2,3,1,256).rk4-ref.ode),
 jacobian:Math.max(...mapping('square',3,-2).J.flatMap((r,i)=>r.map((v,j)=>Math.abs(v-ref.jacobian[i][j])))),
 contour:Math.abs(contour('inverse',2,512).imaginary-2*Math.PI)
};
writeFileSync(process.argv[2]||'.cache/bench-universalia.json',JSON.stringify(data,null,2)+'\n');
console.log(data.maxAbsoluteError);
