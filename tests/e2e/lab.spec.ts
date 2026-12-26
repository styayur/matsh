import {test,expect} from '@playwright/test';
test('lab shares a graph, exposes the chain and distinguishes a corner from a difference',async({page})=>{
  await page.goto('en/lab/?src=book#graph');
  await expect(page).toHaveURL(/\/en\/lab\/\?src=book#graph$/);
  await expect(page.locator('#live')).toContainText('1.235266');
  await page.locator('#example').selectOption('0');
  await expect(page.locator('#live')).toContainText('Not differentiable');
  await page.locator('details').first().locator('summary').click();
  await expect(page.locator('#compare')).toContainText('≈ 0');
  await page.locator('#expression').fill('1/(x-.13)');
  await expect(page.locator('#graph path')).toHaveCount(2);
  await page.reload();
  await expect(page.locator('#expression')).toHaveValue('1/(x-.13)');
  await page.locator('#expression').fill('bad(x)');
  await expect(page.locator('#warning')).toContainText('unknown');
  await expect(page.locator('#graph path')).toHaveCount(0);
  await page.locator('#reset').click();
  await page.locator('details').nth(1).locator('summary').click();
  for(let i=0;i<6;i++){
    await page.locator('#method').selectOption({index:i});
    await expect(page.locator('#estimates li')).toHaveCount(3);
    await expect(page.locator('#estimates')).not.toContainText('NaN');
  }
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2)).toBe(true);
});
