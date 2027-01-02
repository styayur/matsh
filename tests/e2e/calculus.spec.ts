import {expect, test} from '@playwright/test';

// The calculus editions are translated section by section, and a section only gains a
// Chinese edition once every one of its units is translated (src/library/editions.ts).
// These tests read the built site and assert that boundary rather than a fixed count, so
// they keep passing as more sections are translated and fail if a half-translated
// section is published as if it were finished.

const book = 'active-calculus-single';
const translated = 'sec-1-1-vel';      // §1.1 - 我们如何度量速度？
const untranslated = 'sec-3-6-applied-opt';   // the next section still waiting for its Chinese edition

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

test('the chain rule edition keeps formulas, figures, solutions and its searchable Chinese prose', async ({page, baseURL}) => {
  await page.route('**/*', r => r.request().url().startsWith(baseURL!) ? r.continue() : r.abort());
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  const section = 'sec-2-5-chain';
  await page.goto('zh-CN/texts/' + book + '/' + section + '/');
  const zh = page.locator('article[data-edition=zh]');
  await expect(zh.locator('h2').first()).toContainText('链式法则');
  await expect(zh.locator('.katex-parse-error, mjx-merror')).toHaveCount(0);
  const unitNote = '译者注：原文单位如此；此处体积对时间的导数应以立方英尺每小时计。';
  const solutionsWithNote = zh.locator('details').filter({hasText: unitNote});
  await expect(solutionsWithNote).toHaveCount(2);
  for (const solution of await solutionsWithNote.all()) {
    await solution.locator(':scope > summary').click();
    await expect(solution).toHaveAttribute('open', '');
    await expect(solution.locator('p').filter({hasText: unitNote})).toBeVisible();
  }
  const text = await zh.innerText();
  expect(text).not.toMatch(/[⟦⟧⟨⟩]|differention|Using multiple rules simultaneously/);
  for (const gloss of ['（composition）', '（inner function）', '（outer function）', '（chain rule）']) {
    expect(text.split(gloss).length - 1, gloss).toBe(1);
  }
  expect(text.split(unitNote).length - 1).toBe(2);
  const counts = [];
  for (const tag of ['math', 'img', 'details']) {
    const count = await zh.locator(tag).count();
    expect(count, tag + ' survives in Chinese').toBeGreaterThan(0);
    counts.push(count);
  }
  await page.keyboard.press('ControlOrMeta+k');
  await expect(page.locator('#vc-search')).toHaveClass(/is-open/);
  await page.locator('#vc-search-scope').selectOption('text');
  await page.locator('#vc-volume').selectOption(book);
  await page.locator('#vc-search-input').fill('函数链可以包含两个以上的函数');
  const result = page.locator('#vc-search-results a').first();
  await expect(result).toBeVisible();
  await expect(result).toHaveAttribute('href', new RegExp(book + '/' + section + '/#'));
  await page.goto('en/texts/' + book + '/' + section + '/');
  const en = page.locator('article[data-edition=en]');
  for (const [index, tag] of ['math', 'img', 'details'].entries()) {
    expect(await en.locator(tag).count(), tag + ' parity').toBe(counts[index]);
  }
  expect(errors).toEqual([]);
});

test('the inverse-function edition keeps its formulas, glosses each term once and reads as Chinese', async ({page, baseURL}) => {
  await page.route('**/*', r => r.request().url().startsWith(baseURL!) ? r.continue() : r.abort());
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  const section = 'sec-2-6-inverse';
  await page.goto('zh-CN/texts/' + book + '/' + section + '/');
  const zh = page.locator('article[data-edition=zh]');
  await expect(zh.locator('h2').first()).toContainText('反函数的导数');
  await expect(zh.locator('.katex-parse-error, mjx-merror')).toHaveCount(0);
  // The term glosses live inside footnotes and activity tasks, so expand them before reading.
  await zh.evaluate((el: HTMLElement) => el.querySelectorAll('details').forEach(d => { d.open = true; }));
  const text = await zh.innerText();
  expect(text).not.toMatch(/[⟦⟧⟨⟩]/);
  for (const gloss of ['（codomain）', '（inverse）', '（one-to-one）', '（injection）', '（onto）',
    '（surjection）', '（arcsine）', '（arctangent）']) {
    expect(text.split(gloss).length - 1, gloss).toBe(1);
  }
  for (const leaked of ['Basic facts about inverse functions', 'chain rule applied to the left side',
    'they hypotenuse', 'Inverse trigonometric functions and their derivatives']) {
    expect(text, leaked).not.toContain(leaked);
  }
  expect(text).toContain('对左端应用链式法则');
  expect(text).toContain('水平线检验');
  const counts = [];
  for (const tag of ['math', 'img', 'details']) {
    const count = await zh.locator(tag).count();
    expect(count, tag + ' survives in Chinese').toBeGreaterThan(0);
    counts.push(count);
  }
  await page.keyboard.press('ControlOrMeta+k');
  await expect(page.locator('#vc-search')).toHaveClass(/is-open/);
  await page.locator('#vc-search-scope').selectOption('text');
  await page.locator('#vc-volume').selectOption(book);
  await page.locator('#vc-search-input').fill('把升高量与前进量互换');
  const result = page.locator('#vc-search-results a').first();
  await expect(result).toBeVisible();
  await expect(result).toHaveAttribute('href', new RegExp(book + '/' + section + '/#'));
  await page.goto('en/texts/' + book + '/' + section + '/');
  const en = page.locator('article[data-edition=en]');
  for (const [index, tag] of ['math', 'img', 'details'].entries()) {
    expect(await en.locator(tag).count(), tag + ' parity').toBe(counts[index]);
  }
  expect(errors).toEqual([]);
});

test('the implicit-differentiation edition keeps its formulas, glosses each term once and reads as Chinese', async ({page, baseURL}) => {
  await page.route('**/*', r => r.request().url().startsWith(baseURL!) ? r.continue() : r.abort());
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  const section = 'sec-2-7-implicit';
  await page.goto('zh-CN/texts/' + book + '/' + section + '/');
  const zh = page.locator('article[data-edition=zh]');
  await expect(zh.locator('h2').first()).toContainText('隐函数的导数');
  await expect(zh.locator('.katex-parse-error, mjx-merror')).toHaveCount(0);
  // The glosses sit inside activity tasks and footnotes, so open every details element first.
  await zh.evaluate((el: HTMLElement) => el.querySelectorAll('details').forEach(d => { d.open = true; }));
  const text = await zh.innerText();
  expect(text).not.toMatch(/[⟦⟧⟨⟩]/);
  for (const gloss of ['（explicit function）', '（vertical line test）', '（implicit function）',
    '（folium of Descartes）', '（implicit differentiation）']) {
    expect(text.split(gloss).length - 1, gloss).toBe(1);
  }
  for (const leaked of ['Derivatives of functions given implicitly', 'Implicit Differentiation',
    'fails the vertical line test', 'a quartic equation', 'Is is apparent']) {
    expect(text, leaked).not.toContain(leaked);
  }
  expect(text).toContain('我们说方程');
  expect(text).toContain('展开并合并同类项');
  const counts = [];
  for (const tag of ['math', 'img', 'details']) {
    const count = await zh.locator(tag).count();
    expect(count, tag + ' survives in Chinese').toBeGreaterThan(0);
    counts.push(count);
  }
  await page.keyboard.press('ControlOrMeta+k');
  await expect(page.locator('#vc-search')).toHaveClass(/is-open/);
  await page.locator('#vc-search-scope').selectOption('text');
  await page.locator('#vc-volume').selectOption(book);
  await page.locator('#vc-search-input').fill('这条隐曲线及其切线的图像');
  const result = page.locator('#vc-search-results a').first();
  await expect(result).toBeVisible();
  await expect(result).toHaveAttribute('href', new RegExp(book + '/' + section + '/#'));
  await page.goto('en/texts/' + book + '/' + section + '/');
  const en = page.locator('article[data-edition=en]');
  for (const [index, tag] of ['math', 'img', 'details'].entries()) {
    expect(await en.locator(tag).count(), tag + ' parity').toBe(counts[index]);
  }
  expect(errors).toEqual([]);
});

test('the related-rates edition keeps its formulas, glosses each term once and reads as Chinese', async ({page, baseURL}) => {
  await page.route('**/*', r => r.request().url().startsWith(baseURL!) ? r.continue() : r.abort());
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  const section = 'sec-3-1-rel-rates';
  await page.goto('zh-CN/texts/' + book + '/' + section + '/');
  const zh = page.locator('article[data-edition=zh]');
  await expect(zh.locator('h2').first()).toContainText('相关变化率');
  await expect(zh.locator('.katex-parse-error, mjx-merror')).toHaveCount(0);
  // The glosses sit inside tasks, hints and solutions, so open every details element first.
  await zh.evaluate((el: HTMLElement) => el.querySelectorAll('details').forEach(d => { d.open = true; }));
  const text = await zh.innerText();
  expect(text).not.toMatch(/[⟦⟧⟨⟩]/);
  for (const gloss of ['（related rates）', '（right circular cone）', '（instantaneous rate of change）',
    '（inverted circular cone，尖端朝下）', '（similar triangles）', '（angle of elevation）']) {
    expect(text.split(gloss).length - 1, gloss).toBe(1);
  }
  for (const leaked of ['Related Rates Problems', 'Think about similar triangles',
    'A water tank has the shape of an inverted circular cone', 'that that the ratio']) {
    expect(text, leaked).not.toContain(leaked);
  }
  expect(text).toContain('我们就对时间隐式求导');
  expect(text).toContain('通过理解这些量本身如何关联');
  const counts = [];
  for (const tag of ['math', 'img', 'details']) {
    const count = await zh.locator(tag).count();
    expect(count, tag + ' survives in Chinese').toBeGreaterThan(0);
    counts.push(count);
  }
  await page.keyboard.press('ControlOrMeta+k');
  await expect(page.locator('#vc-search')).toHaveClass(/is-open/);
  await page.locator('#vc-search-scope').selectOption('text');
  await page.locator('#vc-volume').selectOption(book);
  await page.locator('#vc-search-input').fill('传送带把沙子倾倒在沙堆上');
  const result = page.locator('#vc-search-results a').first();
  await expect(result).toBeVisible();
  await expect(result).toHaveAttribute('href', new RegExp(book + '/' + section + '/#'));
  await page.goto('en/texts/' + book + '/' + section + '/');
  const en = page.locator('article[data-edition=en]');
  for (const [index, tag] of ['math', 'img', 'details'].entries()) {
    expect(await en.locator(tag).count(), tag + ' parity').toBe(counts[index]);
  }
  expect(errors).toEqual([]);
});

test('the lhopital edition keeps its formulas, glosses each term once and reads as Chinese', async ({page, baseURL}) => {
  await page.route('**/*', r => r.request().url().startsWith(baseURL!) ? r.continue() : r.abort());
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  const section = 'sec-3-2-lhr';
  await page.goto('zh-CN/texts/' + book + '/' + section + '/');
  const zh = page.locator('article[data-edition=zh]');
  await expect(zh.locator('h2').first()).toContainText('用导数求极限');
  await expect(zh.locator('.katex-parse-error, mjx-merror')).toHaveCount(0);
  // The glosses sit inside tasks, hints and solutions, so open every details element first.
  await zh.evaluate((el: HTMLElement) => el.querySelectorAll('details').forEach(d => { d.open = true; }));
  const text = await zh.innerText();
  expect(text).not.toMatch(/[⟦⟧⟨⟩]/);
  for (const gloss of ['（indeterminate form）', "（L'Hôpital's Rule）", '（infinity）',
    '（vertical asymptote）', '（horizontal asymptote）', '（end behavior）', '（dominates）']) {
    expect(text.split(gloss).length - 1, gloss).toBe(1);
  }
  for (const leaked of ['Applying L', 'are functions whose for which',
    'By repeated application of LHR', 'The formal name of the result is']) {
    expect(text, leaked).not.toContain(leaked);
  }
  expect(text).toContain('该结论的正式名称是洛必达法则');
  expect(text).toContain('这正是使原极限成为未定式的原因');
  // "hole" keeps the standard term 空洞 used in §1.7 rather than a bare 洞.
  expect(text).toContain('空洞');
  expect(/(?<!空)洞/.test(text), 'hole keeps the standard term 空洞').toBe(false);
  const counts = [];
  for (const tag of ['math', 'img', 'details']) {
    const count = await zh.locator(tag).count();
    expect(count, tag + ' survives in Chinese').toBeGreaterThan(0);
    counts.push(count);
  }
  await page.keyboard.press('ControlOrMeta+k');
  await expect(page.locator('#vc-search')).toHaveClass(/is-open/);
  await page.locator('#vc-search-scope').selectOption('text');
  await page.locator('#vc-volume').selectOption(book);
  await page.locator('#vc-search-input').fill('哪个函数支配另一个');
  const result = page.locator('#vc-search-results a').first();
  await expect(result).toBeVisible();
  await expect(result).toHaveAttribute('href', new RegExp(book + '/' + section + '/#'));
  await page.goto('en/texts/' + book + '/' + section + '/');
  const en = page.locator('article[data-edition=en]');
  for (const [index, tag] of ['math', 'img', 'details'].entries()) {
    expect(await en.locator(tag).count(), tag + ' parity').toBe(counts[index]);
  }
  expect(errors).toEqual([]);
});

test('the extreme-value tests edition keeps its formulas, glosses each term once and reads as Chinese', async ({page, baseURL}) => {
  await page.route('**/*', r => r.request().url().startsWith(baseURL!) ? r.continue() : r.abort());
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  const section = 'sec-3-3-tests';
  await page.goto('zh-CN/texts/' + book + '/' + section + '/');
  const zh = page.locator('article[data-edition=zh]');
  await expect(zh.locator('h2').first()).toContainText('用导数识别极值');
  await expect(zh.locator('.katex-parse-error, mjx-merror')).toHaveCount(0);
  // The glosses sit inside tasks, hints and solutions, so open every details element first.
  await zh.evaluate((el: HTMLElement) => el.querySelectorAll('details').forEach(d => { d.open = true; }));
  const text = await zh.innerText();
  expect(text).not.toMatch(/[⟦⟧⟨⟩]/);
  for (const gloss of ['（critical number）', '（critical point）', '（critical value）',
    '（first derivative test）', '（sign chart）', '（second derivative test）',
    '（local maximum）', '（relative maximum）', '（relative minimum）',
    '（global 或 absolute maximum）', '（inflection point']) {
    expect(text.split(gloss).length - 1, gloss).toBe(1);
  }
  for (const leaked of ['Drag each of the statements', 'Identify all values of',
    'True or false: every relative maximum', 'The first derivative sign chart shows that']) {
    expect(text, leaked).not.toContain(leaked);
  }
  expect(text).toContain('把左侧的每个命题拖到右侧与它等价的命题上');
  expect(text).toContain('可能取得相对极值的唯一位置');
  // "corner point" keeps the term 角点 used in §1.7 rather than 尖点.
  expect(text).toContain('水平切线或角点');
  expect(text, 'corner point keeps 角点').not.toContain('尖点');
  // The drag-to-match and card-sort items reach the reader as static lists: the Chinese
  // edition shows the same nodes as the English one and claims no interactive scoring.
  const kinds = [];
  for (const kind of ['x-cardsort', 'x-match', 'x-premise', 'x-response']) {
    const count = await zh.locator('[data-kind=' + kind + ']').count();
    expect(count, kind + ' present in Chinese').toBeGreaterThan(0);
    kinds.push(count);
  }
  expect(await zh.locator('input[type=radio], input[type=checkbox], [aria-checked]').count(),
    'no answer-checking controls are invented').toBe(0);
  const counts = [];
  for (const tag of ['math', 'img', 'details']) {
    const count = await zh.locator(tag).count();
    expect(count, tag + ' survives in Chinese').toBeGreaterThan(0);
    counts.push(count);
  }
  await page.keyboard.press('ControlOrMeta+k');
  await expect(page.locator('#vc-search')).toHaveClass(/is-open/);
  await page.locator('#vc-search-scope').selectOption('text');
  await page.locator('#vc-volume').selectOption(book);
  await page.locator('#vc-search-input').fill('可能取得相对极值的唯一位置');
  const hit = page.locator('#vc-search-results a').first();
  await expect(hit).toBeVisible();
  await expect(hit).toHaveAttribute('href', new RegExp(book + '/' + section + '/#'));
  await page.goto('en/texts/' + book + '/' + section + '/');
  const en = page.locator('article[data-edition=en]');
  for (const [index, tag] of ['math', 'img', 'details'].entries()) {
    expect(await en.locator(tag).count(), tag + ' parity').toBe(counts[index]);
  }
  for (const [index, kind] of ['x-cardsort', 'x-match', 'x-premise', 'x-response'].entries()) {
    expect(await en.locator('[data-kind=' + kind + ']').count(), kind + ' parity').toBe(kinds[index]);
  }
  expect(errors).toEqual([]);
});

test('the families-of-functions edition keeps its formulas, glosses each term once and reads as Chinese', async ({page, baseURL}) => {
  await page.route('**/*', r => r.request().url().startsWith(baseURL!) ? r.continue() : r.abort());
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  const section = 'sec-3-4-families';
  await page.goto('zh-CN/texts/' + book + '/' + section + '/');
  const zh = page.locator('article[data-edition=zh]');
  await expect(zh.locator('h2').first()).toContainText('用导数描述函数族');
  await expect(zh.locator('.katex-parse-error, mjx-merror')).toHaveCount(0);
  // The glosses sit in the introduction, tasks and solutions, so open every details element first.
  await zh.evaluate((el: HTMLElement) => el.querySelectorAll('details').forEach(d => { d.open = true; }));
  const text = await zh.innerText();
  expect(text).not.toMatch(/[⟦⟧⟨⟩]/);
  for (const gloss of ['（parameters）', '（phase shift）']) {
    expect(text.split(gloss).length - 1, gloss).toBe(1);
  }
  for (const leaked of ['Describing families of functions in terms of parameters',
    'Without using a graphing utility', 'Construct a first derivative sign chart',
    'Consider the two-parameter family of functions']) {
    expect(text, leaked).not.toContain(leaked);
  }
  expect(text).toContain('这些常量称为');
  expect(text).toContain('用参数描述函数族');
  expect(text).toContain('二重零点');
  // Identical English keeps one rendering across sections: the block label "Statement" reads
  // 题目 here exactly as in §3.3, and the repeated answer sentence reads as in §2.3.
  const zhLabels = await zh.locator('p[data-kind="label"], summary').allInnerTexts();
  expect(zhLabels.filter(t => t.trim() === '题目').length).toBeGreaterThan(20);
  expect(zhLabels.filter(t => t.trim() === 'Statement').length).toBe(0);
  // The Desmos window and slider instructions reach the reader as static prose: the Chinese
  // edition shows the same figures and formulas and invents no interactive controls.
  expect(text).toContain('窗口中，可以调节参数');
  expect(await zh.locator('input[type=radio], input[type=checkbox], [aria-checked]').count(),
    'no answer-checking controls are invented').toBe(0);
  const counts = [];
  for (const tag of ['math', 'img', 'details']) {
    const count = await zh.locator(tag).count();
    expect(count, tag + ' survives in Chinese').toBeGreaterThan(0);
    counts.push(count);
  }
  const kinds = [];
  for (const kind of ['exercise', 'solution', 'answer', 'hint', 'task', 'statement']) {
    const count = await zh.locator('[data-kind=' + kind + ']').count();
    expect(count, kind + ' present in Chinese').toBeGreaterThan(0);
    kinds.push(count);
  }
  await page.keyboard.press('ControlOrMeta+k');
  await expect(page.locator('#vc-search')).toHaveClass(/is-open/);
  await page.locator('#vc-search-scope').selectOption('text');
  await page.locator('#vc-volume').selectOption(book);
  await page.locator('#vc-search-input').fill('刻画了所有可能的不竖直直线');
  const hit = page.locator('#vc-search-results a').first();
  await expect(hit).toBeVisible();
  await expect(hit).toHaveAttribute('href', new RegExp(book + '/' + section + '/#'));
  await page.goto('en/texts/' + book + '/' + section + '/');
  const en = page.locator('article[data-edition=en]');
  for (const [index, tag] of ['math', 'img', 'details'].entries()) {
    expect(await en.locator(tag).count(), tag + ' parity').toBe(counts[index]);
  }
  for (const [index, kind] of ['exercise', 'solution', 'answer', 'hint', 'task', 'statement'].entries()) {
    expect(await en.locator('[data-kind=' + kind + ']').count(), kind + ' parity').toBe(kinds[index]);
  }
  const enLabels = await en.locator('p[data-kind="label"], summary').allInnerTexts();
  const labelPairs: [string, string][] = [['题目', 'Statement'], ['练习', 'Exercise'],
    ['解答', 'Solution'], ['答案', 'Answer'], ['提示', 'Hint'], ['例题', 'Example'],
    ['任务', 'Task'], ['探究', 'Exploration'], ['活动', 'Activity']];
  for (const [zhLabel, enLabel] of labelPairs) {
    const zhCount = zhLabels.filter(t => t.trim() === zhLabel).length;
    expect(zhCount, zhLabel + ' printed').toBeGreaterThan(0);
    expect(enLabels.filter(t => t.trim() === enLabel).length, enLabel + ' parity').toBe(zhCount);
  }
  expect(errors).toEqual([]);
});

test('the global-optimization edition keeps its formulas, holds every term untranslated-once and reads as Chinese', async ({page, baseURL}) => {
  await page.route('**/*', r => r.request().url().startsWith(baseURL!) ? r.continue() : r.abort());
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  const section = 'sec-3-5-optimization';
  await page.goto('zh-CN/texts/' + book + '/' + section + '/');
  const zh = page.locator('article[data-edition=zh]');
  await expect(zh.locator('h2').first()).toContainText('全局最优化');
  await expect(zh.locator('.katex-parse-error, mjx-merror')).toHaveCount(0);
  await zh.evaluate((el: HTMLElement) => el.querySelectorAll('details').forEach(d => { d.open = true; }));
  const text = await zh.innerText();
  expect(text).not.toMatch(/[⟦⟧⟨⟩]/);
  // §3.5 adds no new gloss: "The Extreme Value Theorem" also heads a unit in
  // active-calculus-multi, so the English name stays out of the Chinese body.
  expect(text.split('（Extreme Value Theorem）').length - 1).toBe(0);
  for (const leaked of ['Finding the absolute max and min', 'Not enough information is given.',
    'The Extreme Value Theorem', 'Recall the difference between a relative maximum']) {
    expect(text, leaked).not.toContain(leaked);
  }
  expect(text).toContain('最值定理告诉我们');
  expect(text).toContain('把一段长 20 厘米的铁丝剪成两段');
  expect(text).toContain('尖峰函数');
  // The upstream answer list mixes "Absolute max" with "Absolute maximum"; the Chinese
  // keeps that difference as 绝对极大 versus 绝对极大值 instead of merging them.
  expect(text).toContain('绝对极大');
  expect(text).toContain('绝对极大值');
  // Identical English keeps one rendering across sections: block label "Statement" reads
  // 题目 here exactly as in §3.3 and §3.4.
  const zhLabels = await zh.locator('p[data-kind="label"], summary').allInnerTexts();
  expect(zhLabels.filter(t => t.trim() === '题目').length).toBe(33);
  expect(zhLabels.filter(t => t.trim() === 'Statement').length).toBe(0);
  // The Doenet and card-sort activities reach the reader as static prose only.
  expect(await zh.locator('[data-kind="x-assemblage"]').count()).toBeGreaterThan(0);
  expect(await zh.locator('input[type=radio], input[type=checkbox], [aria-checked]').count(),
    'no answer-checking controls are invented').toBe(0);
  const counts = [];
  for (const tag of ['math', 'img', 'details']) {
    const count = await zh.locator(tag).count();
    expect(count, tag + ' survives in Chinese').toBeGreaterThan(0);
    counts.push(count);
  }
  const kinds = [];
  for (const kind of ['exercise', 'solution', 'answer', 'hint', 'task', 'statement', 'note']) {
    const count = await zh.locator('[data-kind=' + kind + ']').count();
    expect(count, kind + ' present in Chinese').toBeGreaterThan(0);
    kinds.push(count);
  }
  await page.keyboard.press('ControlOrMeta+k');
  await expect(page.locator('#vc-search')).toHaveClass(/is-open/);
  await page.locator('#vc-search-scope').selectOption('text');
  await page.locator('#vc-volume').selectOption(book);
  await page.locator('#vc-search-input').fill('最值定理告诉我们');
  const hit = page.locator('#vc-search-results a').first();
  await expect(hit).toBeVisible();
  await expect(hit).toHaveAttribute('href', new RegExp(book + '/' + section + '/#'));
  await page.goto('en/texts/' + book + '/' + section + '/');
  const en = page.locator('article[data-edition=en]');
  for (const [index, tag] of ['math', 'img', 'details'].entries()) {
    expect(await en.locator(tag).count(), tag + ' parity').toBe(counts[index]);
  }
  for (const [index, kind] of ['exercise', 'solution', 'answer', 'hint', 'task', 'statement', 'note'].entries()) {
    expect(await en.locator('[data-kind=' + kind + ']').count(), kind + ' parity').toBe(kinds[index]);
  }
  const enLabels = await en.locator('p[data-kind="label"], summary').allInnerTexts();
  const labelPairs: [string, string][] = [['题目', 'Statement'], ['练习', 'Exercise'],
    ['解答', 'Solution'], ['答案', 'Answer'], ['提示', 'Hint'], ['例题', 'Example'],
    ['任务', 'Task'], ['探究', 'Exploration'], ['活动', 'Activity'], ['注记', 'Note']];
  for (const [zhLabel, enLabel] of labelPairs) {
    const zhCount = zhLabels.filter(t => t.trim() === zhLabel).length;
    expect(zhCount, zhLabel + ' printed').toBeGreaterThan(0);
    expect(enLabels.filter(t => t.trim() === enLabel).length, enLabel + ' parity').toBe(zhCount);
  }
  expect(errors).toEqual([]);
});
