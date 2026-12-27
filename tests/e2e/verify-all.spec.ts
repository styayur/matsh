import {test,expect} from '@playwright/test';
import {readFileSync} from 'node:fs';
test('exercise every exploration with keyboard input and inspect rendering',async({page},info)=>{
 test.skip(info.project.name!=='chromium-desktop','Full sweep in desktop Chromium, representative paths in every engine');
 const audit:{explorations:string[]}=JSON.parse(readFileSync('dist/assessment-audit.json','utf8'));
 test.setTimeout(300000);
 const errors:string[]=[];
 page.on('pageerror',e=>errors.push(e.message));
 const results=[];
 for(const link of audit.explorations){
  const [,id]=link.split('#');
  await page.goto('en/'+link,{waitUntil:'domcontentloaded'});
  const root=page.locator('#'+id);
  const slider=root.locator('input[type=range]').first();
  if(!await slider.isVisible())await root.locator('summary').first().click();
  const svg=root.locator('svg').first();
  await expect(svg,link).toBeVisible();
  await expect.poll(()=>svg.evaluate(s=>[...s.querySelectorAll('path')].some(p=>p.getTotalLength()>1)||s.querySelectorAll('circle').length>0),{message:link}).toBe(true);
  const before=await svg.innerHTML(),param=await slider.inputValue();
  await slider.press('ArrowRight');
  await expect.poll(async()=>await svg.innerHTML()!==before,{message:link}).toBe(true);
  expect(await slider.inputValue()).not.toBe(param);
  expect(await svg.innerHTML()).not.toMatch(/(?:NaN|Infinity)/);
  const readout=root.locator(id==='explore'?'.ms-result':'.values').first();
  expect(await readout.innerText(),link).toMatch(/\d/);
  expect(await readout.innerText(),link).not.toMatch(/NaN|Infinity|undefined/);
  results.push(link);
 }
 expect(errors).toEqual([]);
 expect(new Set(results).size).toBeGreaterThanOrEqual(150);
 console.log('Rendered and adjusted',results.length,'explorations');
});
