import {test,expect} from '@playwright/test';
import {readFileSync} from 'node:fs';
const references:Record<string,string>=JSON.parse(readFileSync('tests/fixtures/assessment-sympy.json','utf8'));

for(const language of ['en','zh-CN']){
 test('grade every independent structured reference in '+language,async({page})=>{
  await page.goto(language+'/practice/');
  const rows=await page.locator('form[data-task]').evaluateAll((forms,values:Record<string,string>)=>{
   return forms.map(element=>{
    const form=element as HTMLFormElement;
    const id=form.dataset.task!;
    const good=values[id];
    if(!good)throw Error('Missing reference for '+id);
    const wrong=good==='true'?'false':good==='false'?'true':good.startsWith('[[')?'[[99,1],[1,2]]':good.startsWith('{')?'{888}':
     good.startsWith('[')?'[101,102]':good.startsWith('(')?'(101,102)':good.endsWith('+C')?'x+C':'121';
    const outcomes:string[]=[];
    form.addEventListener('assessed',e=>outcomes.push((e as CustomEvent<string>).detail));
    for(const value of [wrong,'1/0',good]){
     form.querySelector('input')!.value=value;
     form.requestSubmit();
    }
    return {id,outcomes};
   });
  },references);
  expect(rows.map(r=>r.id).sort()).toEqual(Object.keys(references).sort());
  for(const {id,outcomes} of rows){
   expect(outcomes,id).toHaveLength(3);
   expect(['retry','initial'],id).toContain(outcomes[0]);
   expect(['invalid','unknown','constant'],id).toContain(outcomes[1]);
   expect(outcomes[2],id).toBe('correct');
  }
 });
}

test('change sample size and distinguish power from false rejection probability',async({page},info)=>{
 await page.goto('en/texts/ims/foundations-errors/');
 const panel=page.locator('#test-power');
 await panel.locator('summary').click();
 await expect(panel.locator('output')).toContainText('Power ≈ 0.5160053');
 const curve=panel.locator('svg path').first();
 const initial=await curve.getAttribute('d');
 await panel.locator('[name=effect]').fill('0');
 await expect(panel.locator('output')).toContainText('Type I error ≈ 0.05');
 expect(await curve.getAttribute('d')).toBe(initial);
 await panel.locator('[name=size]').fill('100');
 await expect(panel.locator('output')).toContainText('n = 100');
 expect(await curve.getAttribute('d')).not.toBe(initial);
 await panel.locator('button').click();
 await expect(panel.locator('output')).toContainText('Power ≈ 0.5160053');
 await panel.screenshot({path:info.outputPath('power.png')});
});

test('follow a bilingual reading path from an exercise to Random and IMS',async({page},info)=>{
 await page.goto('zh-CN/practice/#continuous-atom');
 await page.locator('#continuous-atom a[href$="#concept-density"]').click();
 await expect(page.locator('#concept-density')).toBeVisible();
 await page.locator('#concept-density a').first().click();
 await expect(page).toHaveURL(/texts\/random\/dist-continuous\//);
 await expect(page.locator('article[data-edition=en]')).toContainText(/density/i);
 await page.locator('#connections > summary').click();
 const explanation=page.locator('#connections ol details').first();
 await explanation.locator('summary').click();
 await expect(explanation.locator('li').first()).toBeVisible();
 await page.locator('#connections').screenshot({path:info.outputPath('reading-path.png')});
 await page.locator('#connections a[href$="/ims/foundations-mathematical/"]').first().click();
 await expect(page.locator('article[data-edition=en]')).toContainText(/normal distribution/i);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(1);
});

test('keep exact grading and opt-in history available offline',async({page,context,browserName})=>{
 test.skip(browserName!=='chromium','Offline service worker emulation in desktop and mobile Chromium');
 await page.goto('en/practice/#sample-variance');
 await page.locator('#remember').check();
 await page.locator('[data-action=save]').click();
 await expect(page.locator('.offline output')).toContainText('Saved',{timeout:20000});
 await context.setOffline(true);
 try{
  await page.reload();
  const form=page.locator('#sample-variance form');
  for(const s of ['2.333333333333333','7/3']){
   await form.locator('input').fill(s);
   await form.locator('button').click();
  }
  await expect(form.getByRole('status')).toHaveText('Correct.');
  await page.reload();
  await expect(page.locator('#practice-history')).toContainText('Attempts 2 · Mistakes 1');
 }finally{await context.setOffline(false)}
});

test('recommend a prerequisite after a missed response, then clear it on mastery',async({page})=>{
 await page.goto('en/practice/#continuous-atom');
 await page.locator('#remember').check();
 const form=page.locator('#continuous-atom form');
 const link=form.locator('[data-review]');
 await expect(link).toBeHidden();
 await form.locator('input').fill('0.5');
 await form.locator('button').click();
 await expect(link).toBeVisible();
 await expect(link).toHaveAttribute('href',/dist-introduction/);
 await page.reload();
 await expect(page.locator('#practice-history [data-review]')).toBeVisible();
 await form.locator('input').fill('0');
 await form.locator('button').click();
 await expect(form.getByRole('status')).toHaveText('Correct.');
 await expect(link).toBeHidden();
 await expect(page.locator('#practice-history [data-review]')).toHaveCount(0);
});

test('evaluate a closed IMS ratio and withhold a verdict on its rounded equation',async({page})=>{
 await page.goto('en/texts/ims/inference-tables/#math-991ef86a26115d61');
 const lab=page.locator('#formula-probe');
 await lab.locator('summary').click();
 await expect(lab.locator('output')).toContainText('≈ 0.278538812785');
 await expect(lab.locator('a')).toHaveAttribute('href','#math-991ef86a26115d61');
 const option=lab.locator('option').filter({hasText:'61/219 = 0.2785.'}).first();
 await lab.locator('select').selectOption(await option.getAttribute('value') as string);
 await expect(lab.locator('output')).toContainText('No automatic evaluation');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(1);
});

test('check an intermediate identity before accepting the tangent',async({page})=>{
 await page.goto('en/practice/#tangent-polynomial');
 const form=page.locator('#tangent-polynomial form');
 await form.locator('input').fill('1+3*(x-1) => x => 3*x-2');
 await form.locator('button').click();
 await expect(form.getByRole('status')).toContainText('Rewrite 1');
 await form.locator('input').fill('1+3*(x-1) => 3*x-2');
 await form.locator('button').click();
 await expect(form.getByRole('status')).toHaveText('Correct.');
});
