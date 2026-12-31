import {expect,test} from '@playwright/test';

const entry='#volume-linear-algebra';
const book='linear-algebra/';

test.describe.configure({timeout:60000});

test('open the complete Chinese edition from the English shelf, render local MathJax and return to the same shelf',async({page,baseURL})=>{
 // External embeds and the optional tooltip CDN are not needed for the text, formulas or layout.
 await page.route('**/*',r=>r.request().url().startsWith(baseURL!)?r.continue():r.abort());
 await page.goto('en/library/'+entry);
 const shelf=page.locator(entry);
 await expect(shelf.locator('.availability')).toContainText('Simplified Chinese');
 await expect(shelf.locator('ol a')).toHaveCount(55);
 await shelf.locator('h3 a').click();
 await expect(page).toHaveURL(new URL(book,baseURL).href);
 await expect(page.locator('html')).toHaveAttribute('lang','zh');
 await expect(page.locator('article.bd-article')).toContainText('线性代数');
 await page.goto(new URL(book+'Chapter1/Vectors.html',baseURL).href,{waitUntil:'domcontentloaded'});
 await expect(page.locator('main mjx-container').first()).toBeAttached({timeout:30000});
 await expect(page.locator('mjx-merror')).toHaveCount(0);
 await expect(page.locator('iframe[src*="grasple"],iframe[src*="openla"]').first()).toBeAttached();
 await expect(page.locator('#matsh-shelf')).toBeInViewport();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(1);
 await page.locator('#matsh-shelf').click();
 await expect(page).toHaveURL(new URL('en/library/'+entry,baseURL).href);
});

test('search Chinese text, TeX and titles and land on the matching book anchors',async({page,baseURL})=>{
 await page.route('**/*',r=>r.request().url().startsWith(baseURL!)?r.continue():r.abort());
 await page.goto('zh-CN/library/');
 await page.locator('#vc-search-btn').click();
 const scope=page.locator('#vc-search-scope');
 const query=page.locator('#vc-search-input');
 const result=page.locator('#vc-search-results a').first();
 await scope.selectOption('text');
 await page.locator('#vc-volume').selectOption('linear-algebra');
 await query.fill('每个硫酸钠分子需要两个碳分子');
 await expect(result).toHaveAttribute('href',/\/matsh\/linear-algebra\/Chapter1\/Vectors\.html#/);
 await scope.selectOption('tex');
 await query.fill('\\begin{pmatrix}');
 await expect(result).toContainText('\\begin{pmatrix}');
 await scope.selectOption('book');
 await query.fill('奇异值分解');
 await page.locator('#vc-search-results a').filter({hasText:'奇异值分解'}).first().click();
 await expect(page).toHaveURL(new URL(book+'Chapter8/SingularValueDecomp.html',baseURL).href);
 await expect(page.locator('article.bd-article h1').first()).toContainText('奇异值分解');
});

test('wide inline formulas do not cause horizontal page overflow on mobile',async({page,baseURL,isMobile})=>{
 test.skip(!isMobile,'Mobile viewport check');
 await page.route('**/*',r=>r.request().url().startsWith(baseURL!)?r.continue():r.abort());
 await page.goto(book+'Appendices/ComplexNumbersCartesian.html',{waitUntil:'domcontentloaded'});
 await expect(page.locator('main mjx-container').first()).toBeAttached({timeout:30000});
 expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(2);
});
