// Run from the candidate. Pass two independently built checkouts and an output file.
import {createServer} from 'vite';
import {chromium,devices} from 'playwright';
import {spawn} from 'node:child_process';
import {resolve,join} from 'node:path';
import {cpus,platform,release,totalmem} from 'node:os';
import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {setTimeout as delay} from 'node:timers/promises';
import assert from 'node:assert/strict';
const [production,base,file]=process.argv.slice(2);
assert(production&&base&&file,'compare-builds.mjs lectio-path initial-path output.json');
const read=file=>JSON.parse(readFileSync(file,'utf8'));
const roots=[resolve(production),resolve(base),process.cwd()];
const revisions=roots.map(root=>read(join(root,'dist/revision.json')));
assert.equal(revisions[0].sha,'d58507d0aae8b40d6cf968f28fa3b0fa149f2eca');
assert.equal(revisions[1].sha,'46600ffdfe65e8cfa00ba86b2ee9e7ef01eea4cf');
const sources=read('dist/structures.json').slice(0,1000).map(r=>r[2]);
const matrix=read('tests/fixtures/universalia.json').svd.at(-1).a;
const series=roots.map(()=>({}));
const median=xs=>[...xs].sort((a,b)=>a-b)[Math.floor(xs.length/2)];
const order=i=>[i%3,(i+1)%3,(i+2)%3];
const save=(i,key,value)=>{
 assert(Number.isFinite(value),key);
 (series[i][key]??=[]).push(value);
};
const snapshots=[],servers=[],children=[];
async function kernels(root){
 const server=await createServer({root,configFile:false,appType:'custom',logLevel:'error',
  resolve:{alias:{'@':join(root,'src').replaceAll('\\','/')}},
  server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true}});
 servers.push(server);
 const load=id=>server.ssrLoadModule('/src/'+id+'.ts');
 const {formula}=await load('mathesis/document');
 const {equivalence}=await load('symbolic/rational');
 const {simpson}=await load('math/calculus');
 const {flow}=await load('mathesis/flow');
 const graph=flow({x:0,z:3},{y:{deps:['x'],derive:x=>x*x},fixed:{deps:['z'],derive:z=>z}});
 const values={
  formulaUs:[1000,i=>formula(sources[i]).level.length],
  symbolicUs:[300,()=>Number(equivalence('(x+1)^2','x^2+2*x+1')==='exact')],
  incrementalUs:[4000,i=>{graph.set({x:i});return graph.get('y')}],
  simpson256Us:[300,()=>simpson(Math.sin,0,Math.PI,256)]
 };
 assert.equal(values.symbolicUs[1](),1);
 assert(Math.abs(values.simpson256Us[1]()-2)<1e-8);
 if(existsSync(join(root,'src/universalia/linear.ts'))){
  const {svd}=await load('universalia/linear');
  const {mathIR}=await load('universalia/ir');
  values.svd8Us=[60,()=>svd(matrix).S[0]];
  values.mathIRUs=[1000,i=>mathIR(sources[i],'sample').dependencies.length];
 }
 return values;
}
async function trace(browser,i,round){
 const context=await browser.newContext({...devices['Pixel 7'],serviceWorkers:'block'});
 const page=await context.newPage();
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 const host='http://127.0.0.1:'+(4521+i)+'/matsh/';
 const session=await context.newCDPSession(page);
 const visit=async path=>{
  const response=await page.goto(host+path,{waitUntil:'load'});
  assert.equal(response.status(),200);
  return page.evaluate(()=>performance.getEntriesByType('navigation')[0].loadEventEnd);
 };
 try{
  save(i,'homeLoadMs',await visit('en/'));
  await page.waitForFunction(()=>performance.getEntriesByName('first-contentful-paint').length>0);
  save(i,'homeFcpMs',await page.evaluate(()=>performance.getEntriesByName('first-contentful-paint')[0].startTime));
  save(i,'bookOpenMs',await visit('en/read/derivatives-derivatives/'));
  if(await page.locator('#reader-menu').isVisible())await page.locator('#reader-menu').click();
  await page.locator('#vc-search-btn').click();
  const search=()=>page.evaluate(async()=>{
   const input=document.querySelector('#vc-search-input');
   const status=document.getElementById('vc-search-status');
   const start=performance.now();
   input.value='derivative';
   input.dispatchEvent(new Event('input'));
   while(!status.textContent.includes('results')){
    if(performance.now()-start>5000)throw Error('Search timeout '+status.textContent);
    await new Promise(r=>setTimeout(r,1));
   }
   return performance.now()-start;
  });
  save(i,'searchColdMs',await search());
  for(let k=0;k<5;k++)save(i,'searchWarmMs',await search());
  await session.send('HeapProfiler.collectGarbage');
  const heap=async()=>Math.round((await session.send('Runtime.getHeapUsage')).usedSize/1024);
  save(i,'mobileJsHeapKiB',await heap());
  if(round===0){
   const start=Date.now();
   const records=[];
   for(let j=0;j<50;j++){
    await visit(j%2?'en/read/derivatives-derivatives/':'en/read/integrals-ftc/');
    if(j%5===4){
     await session.send('HeapProfiler.collectGarbage');
     records.push({visits:j+1,heapKiB:await heap(),elapsedMs:Date.now()-start});
    }
   }
   snapshots[i]={records,errors};
  }
  assert.deepEqual(errors,[]);
 }finally{await context.close()}
}
let browser;
try{
 const fns=[];
 for(const [i,root] of roots.entries()){
  fns.push(await kernels(root));
  const child=spawn(process.execPath,['scripts/preview.mjs','--port',String(4521+i)],{cwd:root,windowsHide:true});
  children.push(child);
  const url='http://127.0.0.1:'+(4521+i)+'/matsh/revision.json';
  for(let j=0;j<60;j++){
   const response=await fetch(url).catch(()=>null);
   if(response){assert.equal((await response.json()).sha,revisions[i].sha);break}
   if(j===59)throw Error('No preview');
   await delay(100);
  }
 }
 for(let r=-1;r<9;r++)for(const i of order(r+1)){
  for(const [name,[n,fn]] of Object.entries(fns[i])){
   let checksum=0;
   const begin=performance.now();
   for(let k=0;k<n;k++)checksum+=fn(k);
   const time=(performance.now()-begin)*1000/n;
   assert(Number.isFinite(checksum));
   if(r>=0)save(i,name,time);
  }
 }
 browser=await chromium.launch();
 for(let r=0;r<6;r++)for(const i of order(r))await trace(browser,i,r);
 const summary=series.map(row=>Object.fromEntries(Object.entries(row).map(([k,v])=>[k,median(v)])));
 const report={revisions,platform:platform()+' '+release(),cpu:cpus()[0].model,ram:totalmem(),
  node:process.version,chromium:browser.version(),profile:'Pixel 7 emulation, loopback, no service worker, JS heap after GC',
  method:'Rotating order. 1 warmup + 9 measured kernel batches. 6 fresh browser contexts per build, 5 warm searches each. Upper median. One 50-navigation stress trace per build.',
  iterations:Object.fromEntries(Object.entries(fns[2]).map(([k,[n]])=>[k,n])),summary,series,snapshots};
 writeFileSync(file,JSON.stringify(report,null,2)+'\n');
 console.table(summary);
}finally{
 for(const child of children)child.kill();
 await browser?.close();
 for(const server of servers)await server.close();
}
