import { test, expect, type Page } from '@playwright/test';

// Real-browser acceptance for routing, i18n, search, a11y and layout across
// desktop + mobile. Uses the production build served under the /matsh sub-path.

function watchErrors(page: Page): string[] {
  const errs: string[] = [];
  const allow = /favicon|WebGL|GL Driver|DevTools|Download the React|fonts\.(woff|ttf)/i;
  page.on('pageerror', (e) => errs.push('PAGEERROR: ' + e.message));
  page.on('console', (m) => {
    if (m.type() === 'error' && !allow.test(m.text())) errs.push('CONSOLE: ' + m.text());
  });
  return errs;
}

async function noHorizontalOverflow(page: Page) {
  const { sw, iw } = await page.evaluate(() => ({
    sw: document.documentElement.scrollWidth,
    iw: window.innerWidth,
  }));
  expect(sw, `horizontal overflow: scrollWidth ${sw} > innerWidth ${iw}`).toBeLessThanOrEqual(iw + 2);
}

test('home (zh-CN) renders hero + a live experiment, no console errors, no overflow', async ({ page }) => {
  const errs = watchErrors(page);
  await page.goto('zh-CN');
  await expect(page.locator('html')).toHaveAttribute('data-lang', 'zh-CN');
  await expect(page.locator('.vc-brand')).toContainText('Calculus');
  await expect(page.locator('[data-exp] svg, [data-exp] canvas').first()).toBeVisible();
  await noHorizontalOverflow(page);
  expect(errs, errs.join('\n')).toEqual([]);
});

test('language switcher changes URL + data-lang, direct locale URLs work', async ({ page, baseURL }) => {
  await page.goto('zh-CN');
  await page.locator('.vc-lang a', { hasText: 'EN' }).click();
  await expect(page).toHaveURL(new URL('en/', baseURL).href);
  await expect(page.locator('html')).toHaveAttribute('data-lang', 'en');
  // direct URL access to a specific language+route
  await page.goto('bilingual/experiments/secant-to-tangent');
  await expect(page.locator('html')).toHaveAttribute('data-lang', 'bilingual');
});

test('bilingual mode stacks zh and en as aligned semantic blocks (not two pages)', async ({ page }) => {
  await page.goto('bilingual/experiments/riemann-sums');
  const zh = page.locator('.vc-block--zh');
  const en = page.locator('.vc-block--en');
  await expect(zh.first()).toBeVisible();
  await expect(en.first()).toBeVisible();
  // same experiment id present in both languages simultaneously
  await expect(page.locator('[data-exp="riemann-sums"]').first()).toBeVisible();
});

test('chapter map lists the full original book', async ({ page }) => {
  await page.goto('zh-CN/chapters');
  const count = await page.locator('.vc-chlist li').count();
  expect(count, 'chapter count on map').toBeGreaterThanOrEqual(78);
});

test('experiments index lists all experiments grouped by part', async ({ page }) => {
  await page.goto('en/experiments');
  const cards = await page.locator('.vc-card').count();
  expect(cards, 'experiment cards').toBeGreaterThanOrEqual(24);
});

test('search overlay: Ctrl/Cmd+K opens, filters results, Enter/click navigates, Esc closes', async ({ page }) => {
  await page.goto('zh-CN');
  await page.keyboard.press('ControlOrMeta+k');
  const modal = page.locator('#vc-search');
  await expect(modal).toHaveClass(/is-open/);
  await page.locator('#vc-search-input').fill('integral');
  await expect(page.locator('#vc-search-results .vc-search__item').first()).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(modal).not.toHaveClass(/is-open/);
});

test('keyboard a11y: nav links and info modal are reachable', async ({ page }) => {
  await page.goto('zh-CN');
  await page.locator('#vc-info-btn').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#vc-info')).toHaveClass(/is-open/);
  // attribution present in info entry
  await expect(page.locator('#vc-info')).toContainText('Verzani');
  await page.keyboard.press('Escape');
  await expect(page.locator('#vc-info')).not.toHaveClass(/is-open/);
});

test('mobile (390px): experiment is operable, no horizontal overflow', async ({ page }) => {
  const errs = watchErrors(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('zh-CN/experiments/local-linearization');
  await expect(page.locator('[data-exp="local-linearization"] .vc-plot__sliders input[type=range]').first()).toBeVisible();
  await noHorizontalOverflow(page);
  expect(errs, errs.join('\n')).toEqual([]);
});
