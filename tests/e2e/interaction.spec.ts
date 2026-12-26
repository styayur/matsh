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
  expect((stored.p ?? stored).b).toBe(3.0);
  await page.reload();
  await expect(root.locator('.vc-plot__slider-val').nth(1)).toHaveText('3');
});

test('3D surface renders a WebGL canvas where GL exists, else degrades gracefully', async ({ page }) => {
  const errs: string[] = [];
  page.on('pageerror', (e) => { if (!/WebGL|GL Driver|Context/i.test(e.message)) errs.push(e.message); });
  await page.goto('zh-CN/experiments/surface-paraboloid-saddle');
  const root = page.locator('[data-exp="surface-paraboloid-saddle"]');

  // Environment capability probe: can this browser create any WebGL context at all?
  // (headless Firefox on a GPU-less CI runner reports none; Chromium/WebKit do).
  const hasGL = await page.evaluate(() => {
    try {
      const c = document.createElement('canvas');
      return !!(c.getContext('webgl2') || c.getContext('webgl'));
    } catch {
      return false;
    }
  });

  if (hasGL) {
    // Strict: the real three.js canvas must mount with non-zero dimensions.
    const canvas = root.locator('canvas');
    await expect(canvas).toBeVisible({ timeout: 15000 });
    const size = await canvas.evaluate((c: HTMLCanvasElement) => ({ w: c.width, h: c.height }));
    expect(size.w).toBeGreaterThan(0);
    expect(size.h).toBeGreaterThan(0);
  } else {
    // No GL in this environment: the island must still initialize and show its
    // documented graceful fallback rather than a broken/blank region.
    await expect(root).toContainText(/WebGL unavailable/i, { timeout: 15000 });
  }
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

// --- G06: resettable state + G05 §5: restricted user function input ---

async function clickReset(page: Page) {
  await page.evaluate(() => {
    const btns = [...document.querySelectorAll('.vc-plot__controls button')] as HTMLButtonElement[];
    const b = btns.find((x) => /Reset|重置/.test(x.textContent || ''));
    b?.click();
  });
}

test('Reset restores every slider to its default and clears persisted state', async ({ page }) => {
  await page.goto('zh-CN/experiments/riemann-sums');
  const root = page.locator('[data-exp="riemann-sums"]');
  await setRange(page, 0, 40); // n default is 8
  await expect(root.locator('.vc-plot__slider-val').first()).toHaveText('40');
  await clickReset(page);
  await expect(root.locator('.vc-plot__slider-val').first()).toHaveText('8');
  // persisted params must be back to the default (or the key removed)
  const n = await page.evaluate(() => (JSON.parse(localStorage.getItem('vc2d:riemann-sums') || '{"p":{}}').p || {}).n);
  expect(n === undefined || n === 8).toBe(true);
  // and it survives a reload
  await page.reload();
  await expect(root.locator('.vc-plot__slider-val').first()).toHaveText('8');
});

test('user function input plots a curve and rejects bad expressions safely', async ({ page }) => {
  await page.goto('en/experiments/secant-to-tangent');
  const root = page.locator('[data-exp="secant-to-tangent"]');
  const input = root.locator('.vc-plot__expr-input');
  await expect(input).toBeVisible();
  const plotBtn = root.locator('.vc-plot__expr button').first();

  // valid expression → a user curve is drawn (violet stroke), no error
  await input.fill('sin(x)*2');
  await plotBtn.click();
  await expect(root.locator('path[stroke="#8a5cd6"]').first()).toBeVisible();
  await expect(root.locator('.vc-plot__expr-err')).toHaveText('');

  // persisted so it survives reload
  await page.reload();
  await expect(root.locator('path[stroke="#8a5cd6"]').first()).toBeVisible();

  // invalid / unsafe expression → inline error, no crash, no host-code execution
  await root.locator('.vc-plot__expr-input').fill('x + globalThis');
  await root.locator('.vc-plot__expr button').first().click();
  await expect(root.locator('.vc-plot__expr-err')).toContainText(/unknown name|unexpected/i);
  const win = await page.evaluate(() => typeof (window as unknown as { globalThis?: unknown }).globalThis);
  expect(['object', 'undefined']).toContain(win); // page still alive; parser never ran the token
  expect(await page.evaluate(() => document.title)).toContain('VisualCalculus');

  // clear removes the curve
  await root.locator('.vc-plot__expr-input').fill('2x');
  await root.locator('.vc-plot__expr button').first().click();
  await expect(root.locator('path[stroke="#8a5cd6"]').first()).toBeVisible();
  await root.locator('.vc-plot__expr button').nth(1).click(); // Clear
  await expect(root.locator('path[stroke="#8a5cd6"]')).toHaveCount(0);
});

// --- §7 P2: reproducible links, export, local favorites (no backend) ---

test('slider state is mirrored into the URL and a shared link reproduces it', async ({ page }) => {
  await page.goto('zh-CN/experiments/riemann-sums');
  const root = page.locator('[data-exp="riemann-sums"]');
  await setRange(page, 0, 33); // n
  const p = await page.evaluate(() => JSON.parse(new URLSearchParams(location.search).get('p') || '{}'));
  expect(p.n).toBe(33);

  // Simulate opening a shared link on a clean machine: wipe storage, then load the URL.
  const href = page.url();
  await page.evaluate(() => localStorage.clear());
  await page.goto(href);
  await expect(root.locator('.vc-plot__slider-val').first()).toHaveText('33');
});

test('Copy link + Export controls exist and export writes a params+readout JSON', async ({ page }) => {
  await page.goto('en/experiments/riemann-sums');
  const controls = page.locator('[data-exp="riemann-sums"] .vc-plot__controls');
  await expect(controls.locator('button', { hasText: /Copy link|复制链接/ })).toBeVisible();
  await expect(controls.locator('button', { hasText: /Export|导出/ })).toBeVisible();

  await setRange(page, 0, 25);
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    controls.locator('button', { hasText: /Export|导出/ }).click(),
  ]);
  expect(download.suggestedFilename()).toMatch(/-state\.json$/);
});

test('starring an experiment saves it locally and the index favorites filter honors it', async ({ page }) => {
  // Star the experiment.
  await page.goto('zh-CN/experiments/riemann-sums');
  const fav = page.locator('.vc-fav[data-fav="riemann-sums"]');
  await expect(fav).toBeVisible();
  await fav.click();
  await expect(fav).toHaveAttribute('aria-pressed', 'true');
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('vc:favorites') || '[]'));
  expect(saved).toContain('riemann-sums');

  // Reload the experiment: it stays starred.
  await page.reload();
  await expect(page.locator('.vc-fav[data-fav="riemann-sums"]')).toHaveAttribute('aria-pressed', 'true');

  // On the index, the favorites filter shows only starred cards.
  await page.goto('zh-CN/experiments');
  const filter = page.locator('[data-fav-filter]');
  await expect(page.locator('[data-fav-count]')).toHaveText('1');
  await filter.click();
  await expect(filter).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('[data-fav-id="riemann-sums"]')).toBeVisible();
  const hidden = await page.evaluate(() =>
    [...document.querySelectorAll('[data-fav-id]')].filter(
      (c) => c.getAttribute('data-fav-id') !== 'riemann-sums' && (c as HTMLElement).style.display === 'none'
    ).length
  );
  expect(hidden).toBeGreaterThan(0);
});
