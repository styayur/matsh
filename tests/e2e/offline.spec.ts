import { test, expect } from '@playwright/test';
test('the surface lesson remains readable when WebGL is disabled', async ({ page }) => {
  await page.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext;
    Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', {
      value: function(kind: string, ...options: unknown[]) {
        return kind.includes('webgl') ? null : Reflect.apply(get, this, [kind, ...options]);
      },
    });
  });
  await page.goto('en/experiments/surface-paraboloid-saddle/');
  await expect(page.locator('[data-exp]')).toContainText('WebGL unavailable');
  await expect(page.locator('[data-exp] tbody tr')).toHaveCount(7);
  const before=await page.locator('[data-exp] caption').textContent();
  await page.locator('[data-exp] input[type=range]').press('ArrowRight');
  await expect(page.locator('[data-exp] caption')).not.toHaveText(before!);
  await expect(page.locator('.vc-prose').first()).toBeVisible();
});
