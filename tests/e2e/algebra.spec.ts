import {test,expect} from '@playwright/test';
test('rewrites preserve exclusions and circle curvature changes with radius',async({page})=>{
  await page.goto('en/lab/?expression=(x%2Fx)%2B0&at=0');
  await page.locator('#derive summary').click();
  await expect(page.locator('#algebra')).toContainText('x ≠ 0');
  await expect(page.locator('#algebra')).toContainText('No exact value');
  await expect(page.locator('#algebra')).toContainText('cancel');
  await expect(page.locator('#algebra')).toContainText('Conditional proof');
  await page.locator('#alternative').fill('x');
  await expect(page.locator('#algebra')).toContainText('discrepancy');
  await page.locator('#expression').fill('x*(x+x)');
  await expect(page.locator('#algebra')).toContainText('Path');
  await page.locator('#geometry summary').click();
  await expect(page.locator('#levelset path').first()).toBeAttached();
  await expect(page.locator('#curvature')).toContainText('1.000');
  await page.locator('#radius').press('ArrowRight');
  await expect(page.locator('#curvature')).toContainText('0.952');
});
