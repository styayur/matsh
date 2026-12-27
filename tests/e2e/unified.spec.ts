import {test,expect} from '@playwright/test';
test('one search reaches the book, formulas, a model and a study with the keyboard',async({page})=>{
 const requests:string[]=[];
 page.on('request',r=>{if(r.url().includes('book-index.json'))requests.push(r.url())});
 await page.goto('zh-CN/');
 await page.keyboard.press('Tab');
 await expect(page.locator('.skip-content')).toBeFocused();
 await page.keyboard.press('Enter');
 await expect(page.locator('main')).toBeFocused();
 const search=page.locator('#vc-search-input');
 const kind=page.locator('#vc-search-scope');
 const first=page.locator('#vc-search-results a').first();
 await page.locator('#vc-search-btn').click();
 await search.fill('船舶吃水');
 await expect(first).toHaveAttribute('href',/practice\/#case-draft/);
 expect(requests).toHaveLength(0);
 await search.press('Enter');
 await expect(page).toHaveURL(/practice\/#case-draft/);
 await page.locator('#vc-search-btn').click();
 await kind.selectOption('text');
 await search.fill('夹逼定理');
 await expect(first).toHaveAttribute('href',/\/read\/.+\/#/);
 await kind.selectOption('tex');
 await search.fill('\\sin');
 await expect(first).toHaveAttribute('href',/#math-/);
 expect(requests).toHaveLength(1);
 await kind.selectOption('study');
 await search.fill('正交投影');
 await search.press('Enter');
 await expect(page).toHaveURL(/library\/#projection/);
 await expect(page.locator('#projection input')).toBeVisible();
});
test('narrow formulas fit without hiding the final term',async({page})=>{
 await page.setViewportSize({width:390,height:844});
 for(const [path,formula,n] of [['zh-CN/practice/','.equations',7],['zh-CN/library/','.math',6]] as const){
   await page.goto(path);
   const blocks=page.locator(formula);
   await expect(blocks).toHaveCount(n);
   const overflow=await blocks.evaluateAll(els=>els.map(e=>e.scrollWidth-e.clientWidth));
   expect(Math.max(...overflow)).toBeLessThanOrEqual(1);
   await expect(page.locator('main .katex-error')).toHaveCount(0);
 }
});
