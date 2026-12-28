import {test,expect} from '@playwright/test';
import {readFileSync} from 'node:fs';

type Item={index:number;route:string;answers:number[]};
for(const lang of ['en','zh-CN']){
 test('recomputes textbook questions and diagnoses both directions in '+lang,async({page},info)=>{
  test.setTimeout(240000);
  const {checkpoints}: {checkpoints:Item[]}=JSON.parse(readFileSync('dist/assessment-audit.json','utf8'));
  const sweep=info.project.name==='chromium-desktop';
  const errors:string[]=[];
  page.on('pageerror',e=>errors.push(e.message));
  const messages=lang==='en'?['Matches the computed value','Too low','Too high']:['与计算值一致','偏小','偏大'];
  let last='',count=0;
  for(const q of checkpoints){
   if(!sweep&&![52,613,1193,1331,2388].includes(q.index))continue;
   const path=lang+'/'+q.route.split('#')[0];
   if(last!==path)await page.goto(path,{waitUntil:'domcontentloaded'});
   last=path;
   const cell=page.locator('[data-checkpoint="'+q.index+'"]');
   const input=cell.locator('form input'),feedback=cell.locator('form output');
   const hint=await cell.getAttribute('data-guidance');
   expect(hint).toBeTruthy();
   for(const [i,answer] of q.answers.entries()){
    await input.fill(String(answer));
    await input.press('Enter');
    await expect(feedback,q.route).toContainText(messages[i],{timeout:12000});
    if(i)await expect(feedback).toContainText(hint!);
   }
   await input.fill('');
   await expect(feedback).toBeEmpty();
   count++;
  }
  expect(errors).toEqual([]);
  expect(count).toEqual(sweep?checkpoints.length:5);
  expect(count).toBeGreaterThan(0);
  console.log(lang,count,'bilingual in-book targets checked in',info.project.name);
 });
}
