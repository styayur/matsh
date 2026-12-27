import { chromium } from 'playwright';
import { readFileSync,writeFileSync } from 'node:fs';
import server from '../preview.mjs';
const browser=await chromium.launch(), samples=[];
try {
 for(let i=0;i<7;i++) for(const slug of ['basics-calculator','derivatives-derivatives','integrals-area','limits-limits']){
  const page=await browser.newPage();
  await page.goto('http://127.0.0.1:'+server.address().port+'/matsh/zh-CN/read/'+slug+'/');
  await page.evaluate(()=>document.fonts.ready);
  samples.push(await page.evaluate(slug=>{
    const nav=performance.getEntriesByType('navigation')[0];
    return {slug,load:nav.loadEventEnd,ready:nav.domContentLoadedEventEnd,html:nav.decodedBodySize,
      assets:performance.getEntriesByType('resource').reduce((sum,r)=>sum+r.decodedBodySize,0)};
  },slug));
  await page.close();
 }
 const median=k=>samples.map(s=>s[k]).sort((a,b)=>a-b)[14];
 const summary=Object.fromEntries(['load','ready','html','assets'].map(k=>[k,median(k)]));
 console.log(summary);
 writeFileSync(process.argv[2],JSON.stringify({revision:JSON.parse(readFileSync('dist/revision.json')),browser:browser.version(),summary,samples},null,2));
} finally {await browser.close();server.close()}
