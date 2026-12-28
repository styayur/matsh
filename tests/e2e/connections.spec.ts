import {test,expect} from '@playwright/test';

test('follow a bilingual reading path from an exercise to Random and IMS',async({page})=>{
 await page.goto('zh-CN/practice/#continuous-atom');
 await page.locator('#continuous-atom a').click();
 await expect(page.locator('#concept-density')).toBeVisible();
 await page.locator('#concept-density a').first().click();
 await expect(page).toHaveURL(/texts\/random\/dist-continuous\//);
 await expect(page.locator('article[data-edition=en]')).toContainText(/density/i);
 await page.locator('#connections summary').click();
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
