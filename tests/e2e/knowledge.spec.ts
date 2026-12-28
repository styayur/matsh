import {test,expect} from '@playwright/test';
test('preserve upstream examples and distinguish the bilingual mathematical correction',async({page})=>{
 await page.goto('bilingual/read/basics-calculator/#erratum-cell-23');
 await expect(page.locator('#erratum-cell-23')).toContainText('8.33%');
 await expect(page.locator('#en-erratum-cell-23')).toContainText('1/12');
 await expect(page.locator('#erratum-cell-35')).toContainText((2*Math.PI**3).toFixed(5));
 await expect(page.locator('#cell-23 pre.julia')).toContainText('(60 - 50)');
 await page.goto('en/read/basics-logical-expressions/#erratum-cell-18');
 await expect(page.locator('#erratum-cell-18')).toContainText('== (!A || !B)');
 await page.goto('zh-CN/read/basics-numbers-types/#erratum-cell-52');
 await expect(page.locator('#erratum-cell-52')).toContainText('次正规数');
 await expect(page.locator('#erratum-cell-52')).toContainText(String(2**11-1));
 await page.goto('bilingual/read/integrals-area-between-curves/#erratum-cell-70');
 await expect(page.locator('#cell-70 pre.julia')).toContainText('ys = [0, 1.2, 2, 3]');
 for(const prefix of ['','en-']){
  const correction=page.locator('#'+prefix+'erratum-cell-70');
  await expect(correction).toContainText('5/2');
  await expect(correction).toContainText(String(3-1.2));
 }
});
test('search concepts in both languages, then read the conditions without hover',async({page})=>{
 await page.goto('en/library/#concept-independence');
 const field=page.locator('#connections input');
 await field.fill('独立性');
 await expect(page.locator('#concept-independence')).toContainText('Heads and tails');
 await expect(page.locator('#concept-variance')).toBeHidden();
 await field.fill('CDF');
 await expect(page.locator('#concept-cdf')).toBeVisible();
 const condition=page.locator('#concept-cdf .why').first();
 await condition.locator('summary').press('Enter');
 await expect(condition.locator('span')).toContainText('half-line');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(1);
});
test('inspect a Calculus formula by anchor and navigate back to its topic and practice',async({page})=>{
 await page.goto('en/read/limits-limits/');
 const panel=page.locator('#formula-probe');
 await panel.locator('summary').click();
 const id=await page.locator('article.book-body a.formula').first().getAttribute('id');
 await panel.locator('input').fill('unknown-query-for-an-anchor');
 await expect(panel.locator('output')).toContainText('No matching');
 await panel.locator('input').fill(id!);
 await expect(panel.locator('a')).toHaveAttribute('href','#'+id);
 await page.locator('#study-links a').first().click();
 await expect(page.locator('#concept-limit')).toBeVisible();
 await page.locator('#concept-limit a[href$="#removable-hole"]').click();
 await expect(page.locator('#removable-hole input')).toBeVisible();
});
