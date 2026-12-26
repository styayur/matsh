// Isolated, never shipped. Measure startup plus one dispatch, without assuming
// the adapter is a hardware device. Compare read-back to a CPU Float32 oracle.
import { chromium,firefox,webkit } from 'playwright';
import { writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';
process.argv.push('--port','4395');
const {default:server}=await import('../scripts/preview.mjs');
const reports=[];
try {
  for(const [type,opts] of [[chromium,{}],[firefox,{}],[webkit,{}],[chromium,{channel:'chromium'}]]) {
    const browser=await type.launch(opts);
    try {
      const page=await browser.newPage();
      await page.goto('http://127.0.0.1:4395/matsh/en/lab/');
      await page.locator('#nearby summary').click();
      await page.locator('#rows tr').first().waitFor();
      const data=await page.evaluate(async()=>{
        const canvas=()=>document.createElement('canvas');
        const N=4096, xs=Float32Array.from({length:N},(_,i)=>(i-2050)/101);
        let start=performance.now();
        const ref=xs.map(x=>x*x);
        const output={samples:N,cpuMs:performance.now()-start,
          svg:!!document.querySelector('#graph path'),canvas:!!canvas().getContext('2d'),
          webgl2:!!canvas().getContext('webgl2'),table:document.querySelector('#rows').dataset.engine};
        const error=values=>values.reduce((v,n,i)=>Math.max(v,Math.abs(n-ref[i])),0);
        // (module (func (export "f") (param f64) (result f64)
        //   local.get 0 local.get 0 f64.mul))
        const bytes=Uint8Array.of(0,97,115,109,1,0,0,0,1,6,1,96,1,124,1,124,3,2,1,0,7,5,1,1,102,0,0,10,9,1,7,0,32,0,32,0,162,11);
        start=performance.now();
        try{
          const {instance}=await WebAssembly.instantiate(bytes);
          const ys=xs.map(instance.exports.f);
          output.wasm={ms:performance.now()-start,maxError:error(ys)};
        }catch(e){output.wasm={error:String(e)};}
        let device;
        start=performance.now();
        try{
          const adapter=await navigator.gpu?.requestAdapter();
          if(!adapter)return {...output,gpu:{status:'no adapter'}};
          device=await adapter.requestDevice();
          const shader=device.createShaderModule({code:
            '@group(0) @binding(0) var<storage,read_write> a: array<f32>; @compute @workgroup_size(64) fn run(@builtin(global_invocation_id) id:vec3u){let x=a[id.x]; a[id.x]=x*x;}'});
          const pipeline=await device.createComputePipelineAsync({layout:'auto',compute:{module:shader,entryPoint:'run'}});
          const size=xs.byteLength;
          const a=device.createBuffer({size,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.COPY_SRC|GPUBufferUsage.STORAGE});
          const b=device.createBuffer({size,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ});
          device.queue.writeBuffer(a,0,xs);
          const commands=device.createCommandEncoder();
          const pass=commands.beginComputePass();
          pass.setPipeline(pipeline);
          pass.setBindGroup(0,device.createBindGroup({layout:pipeline.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:a}}]}));
          pass.dispatchWorkgroups(N/64);
          pass.end();
          commands.copyBufferToBuffer(a,0,b,0,size);
          device.queue.submit([commands.finish()]);
          await b.mapAsync(GPUMapMode.READ);
          const values=new Float32Array(b.getMappedRange().slice(0));
          b.unmap();
          output.gpu={status:'computed',fallback:adapter.info?.isFallbackAdapter,ms:performance.now()-start,maxError:error(values)};
        }catch(e){output.gpu={status:'failed',error:String(e)};}
        finally{device?.destroy();}
        return output;
      });
      reports.push({browser:type.name(),options:opts,version:browser.version(),...data});
    }finally{await browser.close();}
  }
}finally{server.close();}
console.log(reports);
writeFileSync('benchmarks/backends.json',JSON.stringify({platform:process.platform,reports},null,2)+'\n');
for(const report of reports){
  assert(report.svg && report.table==='worker');
  assert.equal(report.wasm.maxError,0);
  if(report.gpu.status==='computed') assert.equal(report.gpu.maxError,0);
}
