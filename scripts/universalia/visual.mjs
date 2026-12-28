import {chromium} from 'playwright';
import {mkdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import server from '../preview.mjs';
if(!server.listening)await new Promise(resolve=>server.once('listening',resolve));
const root='http://127.0.0.1:'+server.address().port+'/matsh/';
const dest='.cache/universalia-review/';
mkdirSync(dest,{recursive:true});
const browser=await chromium.launch();
const records=[];
try{
 for(const [lang,id,width,theme] of [['zh-CN','linear',1160,'paper'],['en','complex',390,'dark'],['zh-CN','ode',900,'warm']]){
  const page=await browser.newPage({viewport:{width,height:950}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(root+lang+'/fields/'+id+'/');
  if(theme!=='paper'){
   await page.locator('#reading-btn').click();
   await page.locator('#reading-settings [name=theme]').selectOption(theme);
   await page.keyboard.press('Escape');
  }
  const panel=page.locator('[data-figure]');
  await panel.locator('summary').click();
  await panel.locator('svg path').first().waitFor({state:'attached'});
  await panel.locator('input').press('ArrowRight');
  await page.evaluate(()=>document.fonts.ready);
  const overflow=await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
  assert(overflow<=1);
  await panel.screenshot({path:dest+id+'.png'});
  const count=await page.locator('.explore').count();
  assert.equal(count,21);
  const report=await page.evaluate(()=>{
   const times=[];
   for(const el of document.querySelectorAll('.explore'))el.open=true;
   return new Promise(resolve=>setTimeout(()=>{
    for(const el of document.querySelectorAll('.explore')){
     const slider=el.querySelector('input[type=range]');
     const t=performance.now();
     for(let i=2;i<=8;i++){slider.value=String(i);slider.dispatchEvent(new Event('input'))}
     times.push((performance.now()-t)/7);
    }
    resolve({plots:document.querySelectorAll('.explore svg path').length,maxMeanMs:Math.max(...times)});
   },250));
  });
  assert(report.plots>=21);
  await page.emulateMedia({media:'print'});
  assert.equal(await page.locator('article h1').isVisible(),true);
  assert.deepEqual(errors,[]);
  records.push({lang,id,width,theme,overflow,...report});await page.close();
 }
 writeFileSync(dest+'visual.json',JSON.stringify(records,null,2)+'\n');console.log(records);
}finally{await browser.close();server.close()}
