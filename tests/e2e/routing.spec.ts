import { test, expect } from '@playwright/test';

test('both entry points serve a static Chinese home and keep the project base', async ({ page, baseURL }) => {
  const failures: string[] = [];
  page.on('response', r => { if (r.status() >= 400) failures.push(r.url()); });
  page.on('pageerror', err => failures.push(err.message));
  for (const href of [baseURL!.slice(0, -1), baseURL!]) {
    const query = href.endsWith('/') ? '?ref=direct#main' : '?ref=book#main';
    const r = await page.goto(href + query);
    expect(r?.ok()).toBeTruthy();
    await expect(page.locator('meta[http-equiv="refresh" i]')).toHaveCount(0);
    await expect(page.locator('main h1')).toHaveText('可视化微积分');
    await expect(page.locator('[data-exp] svg').first()).toBeVisible();
    const url = new URL(page.url());
    expect(url.pathname.replace(/\/$/, '')).toBe('/matsh');
    expect(url.search + url.hash).toBe(query);
    expect(r?.request().redirectedFrom() !== null).toBe(!href.endsWith('/'));
    expect(url.origin).toBe(new URL(baseURL!).origin);
    await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href', 'https://styayur.github.io/matsh/zh-CN/');
  }
  expect(failures).toEqual([]);
});

test('language, shared sliders, history and reload agree', async ({ page }) => {
  await page.goto('zh-CN/experiments/riemann-sums/?ref=read&ref=book&p=%7B%22n%22%3A21%7D#main');
  const slider = page.locator('.vc-plot__sliders input').first();
  await expect(slider).toHaveValue('21');
  await slider.press('ArrowRight');
  await expect(slider).toHaveValue('22');
  const first = page.url();
  await page.locator('.vc-lang a').nth(1).click();
  await expect(page.locator('html')).toHaveAttribute('data-lang', 'en');
  const second = new URL(page.url());
  expect(second.hash).toBe('#main');
  expect(second.searchParams.getAll('ref')).toEqual(['read', 'book']);
  expect(JSON.parse(second.searchParams.get('p')!).n).toBe(22);
  await page.goBack();
  await expect(page).toHaveURL(first);
  await page.goForward();
  await expect(page).toHaveURL(second.href);
  await page.reload();
  await expect(slider).toHaveValue('22');
});

test('chapter anchors resolve in all languages and missing URLs stay 404', async ({ page }) => {
  for (const lang of ['zh-CN', 'en', 'bilingual']) {
    await page.goto(lang + '/chapters');
    const chapters = page.locator('.vc-chlist li[id]');
    await expect(chapters).toHaveCount(78);
    const anchor = await chapters.last().getAttribute('id');
    await page.goto(lang + '/chapters#' + anchor);
    await expect(page.locator('li:target')).toHaveAttribute('id', anchor!);
    await page.reload();
    await expect(page.locator('li:target')).toHaveAttribute('id', anchor!);
  }
  const missing = await page.goto('en/experiments/not-a-real-experiment/');
  expect(missing?.status()).toBe(404);
  await expect(page.locator('main h1')).toHaveText('404');
});

test('readers without JavaScript see home, formulas and chapters', async ({ browser, baseURL }) => {
  const page = await browser.newPage({ javaScriptEnabled: false, baseURL });
  await page.goto('./');
  await expect(page.locator('main h1')).toHaveText('可视化微积分');
  await expect(page.locator('.vc-noscript')).toBeVisible();
  await page.goto('en/experiments/secant-to-tangent/');
  await expect(page.locator('.katex').first()).toBeVisible();
  await expect(page.locator('.vc-prose').first()).toContainText(/tangent/i);
  await page.goto('bilingual/chapters/');
  await expect(page.locator('li[id]')).toHaveCount(78);
  await page.close();
});

test('tablet navigation and long bilingual chapter and source names fit the viewport', async ({ page }) => {
  for (const route of ['en/lab/','bilingual/chapters/','en/experiments/surface-paraboloid-saddle/']) {
    await page.goto(route);
    if (route.includes('surface-')) await page.locator('[data-exp] canvas, [data-exp] tbody').first().waitFor();
    if (route.includes('lab/')) {
      await page.evaluate(() => document.querySelectorAll<HTMLDetailsElement>('main details').forEach(d => {d.open=true;}));
      await expect(page.locator('#rows tr')).toHaveCount(5);
    }
    for (const width of [320,390,768]) {
      await page.setViewportSize({width,height:830});
      await page.evaluate(()=>document.fonts.ready.then(()=>true));
      expect(await page.evaluate(()=>document.documentElement.scrollWidth),route+' at '+width).toBeLessThanOrEqual(width+2);
      expect(await page.locator('.vc-lang').evaluate(e=>e.getBoundingClientRect().right)).toBeLessThanOrEqual(width+2);
    }
  }
});
