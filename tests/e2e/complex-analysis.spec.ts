import {expect,test} from '@playwright/test';

const entry='#volume-complex-analysis';
const book='complex-analysis/';
const content=book+'content/';

test('open the complete Chinese edition, use its contents and return to the same shelf',async({page,baseURL})=>{
 // GeoGebra and YouTube are optional. The local chapter and its formulas must work without them.
 await page.route('**/*',r=>r.request().url().startsWith(baseURL!)?r.continue():r.abort());
 await page.goto('en/library/'+entry);
 const shelf=page.locator(entry);
 await expect(shelf.locator('.availability')).toContainText('Simplified Chinese');
 await expect(shelf.locator('ol a')).toHaveCount(42);
 await shelf.locator('h3 a').click();
 await expect(page).toHaveURL(new URL(book,baseURL).href);
 await expect(page.locator('html')).toHaveAttribute('lang','zh-CN');
 await expect(page.locator('main')).toContainText('复分析');
 await page.locator('.matsh-nav a[href$="table_of_contents.html"]').click();
 await page.locator('#search').fill('洛朗');
 const found=page.locator('#tableOfContents li:visible a');
 await expect(found).toHaveCount(1);
 await found.click();
 await expect(page).toHaveURL(/complex-analysis\/content\/laurent_series\.html$/);
 await expect(page.locator('main mjx-container').first()).toBeAttached({timeout:12000});
 await page.locator('#dark-mode-toggle').click();
 await expect(page.locator('body')).toHaveClass(/latex-dark/);
 await expect(page.locator('.credit')).toContainText('非官方简体中文译本');
 await expect(page.locator('#matsh-shelf')).toBeInViewport();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(1);
 await page.locator('#matsh-shelf').click();
 await expect(page).toHaveURL(new URL('en/library/'+entry,baseURL).href);
});

test('search text, TeX and titles and open the domain coloring activity',async({page,baseURL,isMobile})=>{
 await page.route('**/*',r=>r.request().url().startsWith(baseURL!)?r.continue():r.abort());
 await page.goto('zh-CN/library/');
 await page.locator('#vc-search-btn').click();
 const scope=page.locator('#vc-search-scope');
 const query=page.locator('#vc-search-input');
 const result=page.locator('#vc-search-results a').first();
 await scope.selectOption('text');
 await page.locator('#vc-volume').selectOption('complex-analysis');
 await query.fill('这些点构成一个去心邻域');
 await expect(result).toHaveAttribute('href',/complex-analysis\/content\/limits\.html#/);
 await scope.selectOption('tex');
 await query.fill('\\label{limit001}');
 await expect(result).toContainText('\\label{limit001}');
 await scope.selectOption('book');
 await query.fill('域着色');
 await page.locator('#vc-search-results a').filter({hasText:'域着色'}).first().click();
 await expect(page).toHaveURL(new URL(content+'domain_coloring.html',baseURL).href);
 if(isMobile){
  await expect(page.getByText('屏幕过小',{exact:false}).last()).toBeVisible();
  await expect(page.getByText('抱歉，此小程序不支持小屏幕。',{exact:false}).first()).toBeVisible();
  return;
 }
 const frame=page.locator('iframe[name="Domain Coloring"]');
 await frame.scrollIntoViewIfNeeded();
 const applet=frame.contentFrame();
 const canvas=applet.locator('canvas').first();
 await expect(canvas).toBeVisible();
 const sample=()=>canvas.evaluate((el:HTMLCanvasElement)=>Array.from(el.getContext('2d')!.getImageData(100,180,24,1).data));
 await expect.poll(async()=> (await sample()).some(x=>x!==0),{timeout:10000}).toBeTruthy();
 const before=await sample();
 await applet.locator('select').selectOption('Phase');
 await expect.poll(sample).not.toEqual(before);
 await page.locator('#center-link').click();
 await expect(page.locator('#search')).toBeVisible();
});
