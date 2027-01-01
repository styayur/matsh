import {expect, test} from '@playwright/test';

// The calculus editions are translated section by section, and a section only gains a
// Chinese edition once every one of its units is translated (src/library/editions.ts).
// These tests read the built site and assert that boundary rather than a fixed count, so
// they keep passing as more sections are translated and fail if a half-translated
// section is published as if it were finished.

const book = 'active-calculus-single';
const translated = 'sec-1-1-vel';      // §1.1 - 我们如何度量速度？
const untranslated = 'sec-2-4-other-trig';   // the next section still waiting for its Chinese edition

test.describe.configure({timeout: 60000});

test('a fully translated section is published in Chinese, keeps its formulas, anchors and shelf route', async ({page, baseURL}) => {
  await page.route('**/*', r => r.request().url().startsWith(baseURL!) ? r.continue() : r.abort());
  await page.goto('zh-CN/library/');
  const shelf = page.locator('#volume-' + book);
  await expect(shelf.locator('.availability')).toContainText('简体中文');
  const translatedCount = await shelf.locator('.availability').innerText();
  expect(translatedCount, 'published Chinese sections counted on the shelf').toMatch(/简体中文 \([1-9]\d*\/\d+\)/);

  await page.goto('zh-CN/texts/' + book + '/' + translated + '/');
  const body = page.locator('article[data-edition=zh]');
  await expect(body).toContainText('我们如何度量速度？');
  await expect(body.locator('h2, h3').filter({hasText: '引言'}).first()).toBeAttached();
  // Formulas come from the KaTeX pipeline, not from literal TeX left in the prose.
  await expect(body.locator('math').first()).toBeAttached({timeout: 30000});
  expect(await body.locator('math').count(), 'formula count').toBeGreaterThan(100);
  await expect(body.locator('.katex-parse-error, mjx-merror')).toHaveCount(0);
  // The Chinese edition reuses the original anchors, so a deep link written against the
  // English source still lands on the same block.
  const anchorsOf = (edition: string) => page.evaluate((ed: string) => [...document.querySelectorAll('article[data-edition=' + ed + '] [id]')]
    .map(el => el.id)
    .filter(id => /^(s-|heading-|math-|figure-|p-|fn-)/.test(id)), edition);
  const zhAnchors = await anchorsOf('zh');
  expect(zhAnchors.length).toBeGreaterThan(50);
  await page.goto('en/texts/' + book + '/' + translated + '/');
  const enAnchors = await anchorsOf('en');
  expect(enAnchors.length, 'the English original is still served').toBeGreaterThan(50);
  const invented = zhAnchors.filter(id => !enAnchors.includes(id));
  expect(invented, 'a translation may not invent or rename an anchor').toEqual([]);
  const deep = enAnchors.find(id => id.startsWith('heading-'))!;
  await page.goto('zh-CN/texts/' + book + '/' + translated + '/#' + deep);
  await expect(page.locator(':target')).toHaveCount(1);
  await expect(page.locator(':target')).toBeInViewport();
  // Search and offline entry are wired on the Chinese page as on the English one.
  await expect(page.locator('a[href$="/zh-CN/library/"]').first()).toBeAttached();
  await expect(page.locator('[data-action=save]')).toBeAttached();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(2);
});

test('a section that is not fully translated is still served in English, not in half Chinese', async ({page, baseURL}) => {
  await page.route('**/*', r => r.request().url().startsWith(baseURL!) ? r.continue() : r.abort());
  await page.goto('zh-CN/texts/' + book + '/' + untranslated + '/');
  await expect(page.locator('article[data-edition]')).toHaveCount(1);
  await expect(page.locator('article[data-edition=en]')).toBeAttached();
});

test('Chinese full text, TeX and title search reach the translated anchors, and bilingual reading aligns them', async ({page, baseURL}) => {
  await page.route('**/*', r => r.request().url().startsWith(baseURL!) ? r.continue() : r.abort());
  await page.goto('zh-CN/texts/' + book + '/' + translated + '/');
  await page.keyboard.press('ControlOrMeta+k');
  await expect(page.locator('#vc-search')).toHaveClass(/is-open/);
  const scope = page.locator('#vc-search-scope');
  const results = page.locator('#vc-search-results a');
  await scope.selectOption('text');
  await page.locator('#vc-volume').selectOption(book);
  // This phrase exists only in the Chinese edition of the translated section.
  await page.locator('#vc-search-input').fill('下落球的瞬时速度');
  await expect(results.first()).toBeVisible();
  await expect(results.first()).toHaveAttribute('href', new RegExp(book + '/' + translated + '/#'));
  await scope.selectOption('tex');
  await page.locator('#vc-search-input').fill('\\lim_{x \\to a}');
  await expect(results.first()).toContainText('\\lim_{x \\to a}');
  await scope.selectOption('book');
  await page.locator('#vc-search-input').fill('极限');
  await expect(results.first()).toBeVisible();

  await page.goto('bilingual/texts/' + book + '/' + translated + '/');
  await expect(page.locator('article[data-edition=en]')).toContainText('How do we measure velocity?');
  await expect(page.locator('article[data-edition=zh]')).toContainText('我们如何度量速度？');
  const dup = await page.evaluate(() => {
    const seen = new Set<string>(), twice = new Set<string>();
    for (const el of document.querySelectorAll('[id]')) {
      if (seen.has(el.id)) twice.add(el.id); else seen.add(el.id);
    }
    return [...twice];
  });
  expect(dup, 'one anchor may not name two blocks').toEqual([]);
});

test('fill-in blanks survive the import and the translation, and the reading title is the section heading', async ({page, baseURL}) => {
  await page.route('**/*', r => r.request().url().startsWith(baseURL!) ? r.continue() : r.abort());
  // §1.5 asks the student to complete sentences; upstream marks those holes with <fillin>,
  // an empty element that a naive importer erases, leaving statements that read as nonsense.
  await page.goto('zh-CN/texts/' + book + '/sec-1-5-units/');
  const zh = page.locator('article[data-edition=zh]');
  await expect(zh.locator('h2').first()).toContainText('导数的解读、估计与使用');
  const blanks = zh.locator('.fillin');
  const zhBlanks = await blanks.count();
  expect(zhBlanks, 'every blank of the source is still there').toBeGreaterThan(0);
  await expect(blanks.first()).toBeVisible();
  expect(await blanks.first().evaluate(el => getComputedStyle(el).borderBottomWidth)).not.toBe('0px');
  expect(await blanks.first().getAttribute('aria-label')).toBe('填空处');

  await page.goto('en/texts/' + book + '/sec-1-5-units/');
  const enBlanks = await page.locator('article[data-edition=en] .fillin').count();
  expect(zhBlanks, 'no blank invented or lost in translation').toBe(enBlanks);
});
