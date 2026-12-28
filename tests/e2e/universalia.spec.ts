import {test,expect} from '@playwright/test';
test('library search, linked lesson, local mastery, restart and keyboard',async({page})=>{
 const errors:string[]=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.goto('zh-CN/library/');
 await page.locator('#vc-search-btn').click();
 const input=page.locator('#vc-search-input');
 await input.fill('霍奇对偶');await input.press('Enter');
 await expect(page).toHaveURL(/fields\/linear\/#hodge$/);
 const lesson=page.locator('#hodge');
 await expect(lesson.locator('svg path').first()).toBeVisible();
 await lesson.locator('[type=range]').press('ArrowRight');
 await expect(lesson.locator('.values')).toContainText('1.25');
 const prompts=lesson.locator('form');
 for(const [i,s] of ['4','-3','-2','0'].entries()){
  const item=prompts.nth(i);
  await item.locator('input').fill(s);await item.locator('button').click();
  await expect(item.locator('output')).toHaveText('正确。');
 }
 await lesson.locator('.mark').click();await page.reload();
 await expect(lesson.locator('small')).toContainText('★ · 已掌握');
 await expect(lesson.locator('.values')).toContainText('1.25');
 await lesson.locator('.reset').click();await expect(lesson.locator('small')).not.toContainText('已掌握');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(1);
 await page.locator('#vc-search-btn').click();await page.locator('#vc-search-scope').selectOption('structure');
 await input.fill('Integral');await expect(page.locator('#vc-search-results a').first()).toHaveAttribute('href',/read\/.*#math-/);
 expect(errors).toEqual([]);
});
test('bounded worker and subscription-free offline chapter',async({page,context,browserName})=>{
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('en/fields/ode/');
 await page.locator('[data-figure] summary').click();
 const curve=page.locator('[data-figure] output');
 await expect(curve).toContainText('b = -0.3');
 await page.locator('[data-figure] input').press('End');
 await expect(curve).toContainText('b = 1');
 await expect(page.locator('.selection math')).toHaveCount(4);
 const lab=page.locator('.kernel');
 await lab.locator('summary').click();
 await lab.locator('select').selectOption('svd');
 await lab.locator('[data-run]').click();
 await expect(lab.locator('output')).toContainText('"Vt"',{timeout:11000});
 await lab.locator('textarea').fill('[[[1,2],[3]]]');
 await lab.locator('[data-run]').click();
 await expect(lab.locator('output')).toContainText('invalid');
 if(browserName==='chromium'){
  await page.locator('[data-action=save]').click();
  await expect(page.locator('.offline output')).toContainText('Saved',{timeout:15000});
  await context.setOffline(true);
  try{
   await page.reload();
   await expect(page.locator('h1')).toContainText('Differential');
   await lab.locator('summary').click();await lab.locator('[data-run]').click();
   await expect(lab.locator('output')).toContainText('nullspace',{timeout:10000});
  }finally{await context.setOffline(false)}
 }
 expect(errors).toEqual([]);
});
test('distinguishes source keys and translated arithmetic',async({page})=>{
 await page.goto('en/read/basics-calculator/');
 const key=page.locator('#cell-62 form.ms-row');
 await expect(key).toContainText('Checks the listed key only. No Julia execution.');
 await key.locator('input').fill('3');
 await key.locator('button').click();
 await expect(key.locator('output')).toHaveText('Matches the source key.');
 await key.locator('input').fill('2');
 await key.locator('button').click();
 await expect(key.locator('output')).toHaveText('Does not match the source key.');
 const quiz=page.locator('#cell-52 form.ms-row');
 await expect(quiz.locator('button')).toHaveText('Compute and check');
 await quiz.locator('input').fill('3.142857142857143');
 await quiz.locator('button').click();
 await expect(quiz.locator('output')).toHaveText('Matches the computed value. Absolute tolerance 0.001');
 await quiz.locator('input').fill('3.14');
 await quiz.locator('button').click();
 await expect(quiz.locator('output')).toContainText('Too low. Check units and rounding. Absolute tolerance 0.001');
});
