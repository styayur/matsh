import { test, expect, type Page } from '@playwright/test';

// Interaction-level acceptance: live math responds to input, parameter state
// survives reload, the lazy 3D surface mounts, and Julia snippets copy/download.

async function setRange(page: Page, index: number, value: number) {
  await page.evaluate(([idx, v]) => {
    const inp = document.querySelectorAll('.vc-plot__sliders input[type=range]')[idx] as HTMLInputElement;
    inp.value = String(v);
    inp.dispatchEvent(new Event('input', { bubbles: true }));
  }, [index, value] as [number, number]);
}

test('slider drives a live readout (Riemann sum converges as n grows)', async ({ page }) => {
  await page.goto('zh-CN/experiments/riemann-sums');
  const root = page.locator('[data-exp="riemann-sums"]');
  await expect(root.locator('svg').first()).toBeVisible();
  // error row is the 3rd value ("误差 / error"); capture it at n=8 then n=60
  const val = root.locator('.vc-plot__readout .vc-readout__v');
  await setRange(page, 0, 8);
  await expect(root.locator('.vc-plot__slider-val').first()).toHaveText('8');
  const errSmallN = (await val.nth(2).innerText()).replace(/[^\d.eE+-]/g, '');
  await setRange(page, 0, 60);
  const errBigN = (await val.nth(2).innerText()).replace(/[^\d.eE+-]/g, '');
  const e1 = parseFloat(errSmallN), e2 = parseFloat(errBigN);
  expect(Number.isFinite(e1) && Number.isFinite(e2)).toBe(true);
  expect(e2, `error at n=60 (${e2}) should be < error at n=8 (${e1})`).toBeLessThan(e1);
});

test('parameter state persists across reload via localStorage', async ({ page }) => {
  await page.goto('zh-CN/experiments/secant-to-tangent');
  const root = page.locator('[data-exp="secant-to-tangent"]');
  await setRange(page, 1, 3.0); // slider "b"
  const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('vc2d:secant-to-tangent') || '{}'));
  expect(stored.b).toBe(3.0);
  await page.reload();
  await expect(root.locator('.vc-plot__slider-val').nth(1)).toHaveText('3');
});

test('3D surface lazy-mounts a WebGL canvas (three chunk loads on demand)', async ({ page }) => {
  const errs: string[] = [];
  page.on('pageerror', (e) => { if (!/WebGL|GL Driver|Context/i.test(e.message)) errs.push(e.message); });
  await page.goto('zh-CN/experiments/surface-paraboloid-saddle');
  const canvas = page.locator('[data-exp="surface-paraboloid-saddle"] canvas');
  await expect(canvas).toBeVisible({ timeout: 15000 });
  const size = await canvas.evaluate((c: HTMLCanvasElement) => ({ w: c.width, h: c.height }));
  expect(size.w).toBeGreaterThan(0);
  expect(size.h).toBeGreaterThan(0);
  expect(errs, errs.join('\n')).toEqual([]);
});

test('Julia snippet copy + .jl download are wired (original computation)', async ({ page, context, browserName }) => {
  await page.goto('zh-CN/experiments/secant-to-tangent');
  const block = page.locator('.vc-code').first();
  await expect(block).toBeVisible();
  await expect(block.locator('.vc-code__copy')).toBeVisible();
  // the snippet source is the original Julia, exposed engine-agnostically via data-code
  await expect(block).toHaveAttribute('data-code', /Calculus/);
  // download affordance with a real .jl filename
  const dl = block.locator('a[download$=".jl"]').first();
  await expect(dl).toHaveAttribute('download', /\.jl$/);
  // copy round-trip is only assertable where the async clipboard API is enabled
  await context.grantPermissions(['clipboard-read', 'clipboard-write']).catch(() => {});
  await block.locator('.vc-code__copy').click();
  if (browserName === 'chromium') {
    const text = await page.evaluate(() => navigator.clipboard.readText());
    expect(text).toContain('Calculus');
  }
});

test('formula renders as KaTeX, not literal source', async ({ page }) => {
  await page.goto('en/experiments/secant-to-tangent');
  await expect(page.locator('.katex').first()).toBeVisible();
  await expect(page.locator('.vc-formula, .katex').first()).toBeVisible();
});
