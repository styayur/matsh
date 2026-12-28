import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFileSync,writeFileSync} from 'node:fs';
import {performance} from 'node:perf_hooks';

const online=process.argv[2].startsWith('https://');
const server=online?null:(await import('../preview.mjs')).default;
if(server&&!server.listening)await new Promise(resolve=>server.once('listening',resolve));
const base=online?process.argv[2]:'http://127.0.0.1:'+server.address().port+'/matsh/';
const browser=await chromium.launch();
const page=await browser.newPage();
const report={base,errors:[],browser:browser.version()};
page.on('pageerror',e=>report.errors.push(e.message));
page.on('response',r=>{if(r.status()>=400)report.errors.push([r.url(),r.status()])});
const visit=async path=>{
 const r=await page.goto(base+path,{timeout:60000});
 assert.equal(r.status(),200,path);
};
const get=async path=>{const r=await page.request.get(base+path);assert.equal(r.status(),200);return r.json()};
try{
 report.revision=await get('revision.json');
 assert.equal(report.revision.packageVersion,JSON.parse(readFileSync('package.json')).version);
 assert.equal(report.revision.version,JSON.parse(readFileSync('release.json')).calver??report.revision.packageVersion);
 if(online)assert.equal(report.revision.sha,process.argv[3]);
 const slugs=JSON.parse(readFileSync('books/julia/index.json')).filter(p=>p.kind!=='setup').map(p=>p.slug);
 if(!online&&process.argv[2]==='soak'){
  await visit('zh-CN/read/derivatives-taylor-series-polynomials/#explore');
  await page.locator('#explore svg path').first().waitFor();
  const client=await page.context().newCDPSession(page);
  const heap=async()=>{await client.send('HeapProfiler.collectGarbage');return (await client.send('Runtime.getHeapUsage')).usedSize};
  const samples=[];
  const start=performance.now();
  report.memory=[];report.changes=0;
  const duration=300000;
  for(let i=0;performance.now()-start<duration;i++){
   if(i%15===0)report.memory.push([Math.round(performance.now()-start),await heap()]);
   const timings=await page.evaluate(async()=>{
    const root=document.querySelector('#explore'),slider=root.querySelector('input[type=range]'),times=[];
    const frame=()=>new Promise(r=>requestAnimationFrame(r));
    for(let j=0;j<30;j++){
     const v=String(+slider.value%6+1);
     const t=performance.now();
     slider.value=v;slider.dispatchEvent(new Event('input',{bubbles:true}));
     await frame();await frame();
     if(root.querySelector('output').value!==v||!root.querySelector('svg path'))throw Error('stale frame');
     times.push(performance.now()-t);
    }
    return times;
   });
   samples.push(...timings);report.changes+=timings.length;
  }
  report.memory.push([Math.round(performance.now()-start),await heap()]);
  samples.sort((a,b)=>a-b);
  report.latencyMs={P50:samples[Math.ceil(samples.length*.5)-1],P95:samples[Math.ceil(samples.length*.95)-1]};
  report.deltaBytes=report.memory.at(-1)[1]-report.memory[0][1];
 }else{
  report.paths=[];report.executed=0;report.legacy=0;report.stopped=0;
  for(const lang of online?['zh-CN','en','bilingual']:['zh-CN','en']){
   const index=lang==='en'?'en':'zh';
   const selected=online?['basics-calculator','precalc-plotting','integrals-area']:slugs;
   for(const slug of selected){
    const manifest=online?await get('documents/'+slug+'.json'):JSON.parse(readFileSync('dist/documents/'+slug+'.json'));
    const cells=manifest[index].units.filter(u=>u.code?.expression||u.code?.converted);
    if(!cells.length&&!manifest.lesson)continue;
    await visit(lang+'/read/'+slug+'/');
    if(manifest.lesson){
     const root=page.locator('#explore');
     await root.locator('summary').click();
     await root.locator('svg').waitFor();
     // Horizontal or vertical segments have zero bounding-box area.
     await root.locator('svg path,svg circle').first().waitFor({state:'attached'});
     assert(await root.locator('svg').evaluate(s=>s.querySelector('path')?.getTotalLength()>0||!!s.querySelector('circle')));
     const slider=root.locator('input[type=range]');
     await slider.press('ArrowRight');
     await page.waitForFunction(()=>document.querySelector('#explore output').value==='4');
     await root.locator('[data-step]').click();
     assert(await root.locator('.ms-steps li').first().isVisible());
     if(slug==='integrals-area'){
      await root.locator('form input').fill('0.25');
      await root.locator('form input').press('Enter');
      assert.match(await root.locator('.ms-feedback').innerText(),/正确|Correct/);
     }
    }
    for(const cell of online?cells.slice(0,1):cells){
     const root=page.locator('#'+cell.id+' .ms-cell');
     await root.locator('summary').first().click();
     if(!cell.code.domain)await root.locator('button').first().click();
     await root.locator('.ms-result').filter({hasText:/≈|f\(x\) =/}).waitFor({timeout:6000});
     if(cell.code.domain)assert(await root.locator('svg path').count());
     if(cell.code.expression)report.legacy++;
     report.executed++;
    }
    report.paths.push([lang,slug,cells.length,!!manifest.lesson]);
   }
  }
  await visit('en/read/basics-calculator/#cell-3');
  const cell=page.locator('#cell-3 .ms-cell');
  await cell.locator('summary').first().click();
  await cell.locator('textarea').fill('sin(x^2+1)/(1+x*x)');
  await cell.locator('select').selectOption('sum');
  await cell.locator('input[type=number]').last().fill('4095');
  for(let k=0;k<20;k++){
   const result=await cell.evaluate(el=>{
    const [run,stop]=el.querySelectorAll('button');
    run.click();stop.click();return el.querySelector('output').textContent;
   });
   assert.equal(result,'Stopped');report.stopped++;
  }
  await cell.getByRole('button',{name:'Run',exact:true}).click();
  await cell.locator('.ms-result').filter({hasText:'Σ'}).waitFor();
  report.afterStop=await cell.locator('.ms-result').innerText();
  if(!online){
   const {cells}=await get('semantics.json');
   assert.equal(report.legacy,124);
   assert.equal(report.executed,2*(cells.translated+cells.redrawn));
  }
 }
 assert.deepEqual(report.errors,[]);
 console.log(JSON.stringify({...report,paths:report.paths?.length}));
} finally{
 writeFileSync(online?'production.json':'.cache/m15/'+process.argv[2]+'.json',JSON.stringify(report,null,2));
 await browser.close();server?.close();
}
