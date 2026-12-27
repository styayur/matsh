import {test,expect} from '@playwright/test';

test('read the English original, switch UI at a passage, follow references and open the appendix',async({page})=>{
 await page.goto('zh-CN/library/');
 await expect(page.locator('#volume-ims .availability')).toHaveText('英文');
 await expect(page.locator('#volume-cwj .availability')).toContainText('简体中文');
 await page.locator('#volume-random a[href$="/foundations-sets/"]').evaluate((el:HTMLAnchorElement)=>el.click());
 const body=page.locator('article[data-edition=en]');
 await expect(body).toContainText('Set theory');
 await expect(body.locator('math').first()).toBeVisible();
 await expect(page.locator('[data-edition]')).toHaveCount(1);
 await body.locator('h3').nth(1).evaluate(el=>el.scrollIntoView());
 await page.locator('.vc-lang a[href*="/en/"]').click();
 await expect(page).toHaveURL(/en\/texts\/random\/foundations-sets\/#.+/);
 await expect(page.locator(':target')).toBeInViewport();
 const ref=body.locator('a[href^="#s-"]').first();
 await ref.evaluate((el:HTMLAnchorElement)=>el.click());
 await expect(page.locator(':target')).toHaveCount(1);
 await page.goto('bilingual/texts/ims/data-hello/');
 await expect(page.locator('[data-edition]')).toHaveCount(1);
 await expect(body.locator('[data-kind=exercise]').first()).toBeAttached();
 const image=body.locator('img').first();
 await image.scrollIntoViewIfNeeded();
 await expect.poll(()=>image.evaluate((el:HTMLImageElement)=>el.naturalWidth)).toBeGreaterThan(0);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(1);
 await page.goto('en/texts/ims/exercise-solutions/');
 await expect(body).toContainText('Exercise solutions');
 await page.locator('#vc-search-btn').click();
 await page.locator('#vc-search-scope').selectOption('text');
 await page.locator('#vc-volume').selectOption('random');
 await page.locator('#vc-search-input').fill('Set theory is the foundation');
 await expect(page.locator('#vc-search-results a').first()).toHaveAttribute('href',/random\/foundations-sets\/#/);
});

test('executes a complete multi-statement cell in a worker',async({page})=>{
 await page.goto('en/read/basics-variables/');
 const cell=page.locator('details:has(pre[data-program])').filter({hasText:'top = 1 + 2*3^4'}).first();
 await cell.evaluate((el:HTMLDetailsElement)=>el.open=true);
 await cell.getByRole('button',{name:'Run cell'}).click();
 await expect(cell.locator('output')).toHaveText(String((1+2*3**4)/(5-6/7)),{timeout:10000});
 const dependent=page.locator('details:has(pre[data-previous])').filter({hasText:'x = x^2'}).first();
 await dependent.evaluate((el:HTMLDetailsElement)=>el.open=true);
 await dependent.getByRole('button',{name:'Run cell'}).click();
 await expect(dependent.locator('output')).toHaveText('9',{timeout:11000});
});

test('checks sets independently of order and distinguishes interval endpoints',async({page})=>{
 await page.goto('en/practice/#critical-points');
 const set=page.locator('#critical-points form');
 await set.locator('input').fill('{2,-2}');
 await set.locator('button').click();
 await expect(set.getByRole('status')).toHaveText('Correct.');
 await page.goto('zh-CN/practice/#damping-step');
 const interval=page.locator('#damping-step form');
 await interval.locator('input').fill('[0,0.5)');
 await interval.locator('button').click();
 await expect(interval.getByRole('status')).toContainText('边界');
 await interval.locator('input').fill('(0,0.5)');
 await interval.locator('button').click();
 await expect(interval.getByRole('status')).toHaveText('正确。');
});

test('reads IMS offline including local illustrations',async({page,context,browserName})=>{
 test.skip(browserName!=='chromium','Offline emulation via Chromium');
 await page.goto('en/texts/ims/data-hello/');
 await page.locator('[data-action=save]').click();
 await expect(page.locator('.offline output')).toContainText('Saved',{timeout:20000});
 await context.setOffline(true);
 try{
  await page.reload();
  const article=page.locator('article[data-edition=en]');
  await expect(article.locator('math').first()).toBeVisible();
  const img=article.locator('img').first();
  await img.scrollIntoViewIfNeeded();
  await expect.poll(()=>img.evaluate((el:HTMLImageElement)=>el.naturalWidth)).toBeGreaterThan(0);
 }finally{await context.setOffline(false)}
});
