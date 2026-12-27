import {test,expect} from '@playwright/test';
test('connect an experimental study to its prerequisite and the reader',async({page})=>{
 await page.goto('en/library/#flux');
 await expect(page.locator('[data-study]')).toHaveCount(6);
 await expect(page.locator('.library math')).toHaveCount(6);
 await page.locator('#flux nav a[href="#projection"]').click();
 await page.locator('#projection input').press('ArrowRight');
 await expect(page.locator('#projection output')).toHaveText('1 → 5');
 await page.locator('#cancellation input').press('End');
 await expect(page.locator('#cancellation output')).toContainText('18 → 0 · Stable 0.5');
 await page.locator('.vc-lang a').last().click();
 await expect(page.locator('#flux .credit')).toContainText('实验性');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(1);
 await page.locator('.library details summary').first().click();
 await page.locator('.library a[href*="/read/limits-limits/"]').first().click();
 await expect(page.locator('article.book-body')).toHaveCount(2);
});
