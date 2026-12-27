import {expect,test} from '@playwright/test';
import {compareReading} from './raster';
import {contrast} from './contrast';

const chapter='zh-CN/read/integrals-improper-integrals/';
test('first visit, typography, focus, parallel sections and print',async({page})=>{
  await page.emulateMedia({colorScheme:'dark'});
  await page.goto(chapter+'#math-1');
  await expect(page.locator('body')).toHaveCSS('background-color','rgb(255, 255, 255)');
  await expect(page.locator('#math-1')).toBeInViewport();
  const form=page.locator('#reading-settings');
  await page.locator('#reading-btn').click();
  for(const [name,value] of Object.entries({theme:'dark',size:'large',spacing:'open',width:'narrow'})){
    await form.locator('[name='+name+']').selectOption(value);
  }
  await form.locator('input').check();
  await page.keyboard.press('Escape');
  await page.reload();
  await expect(page.locator('.vc-toc')).toBeHidden();
  await expect(page.locator('.book-body')).toHaveCSS('font-size','21px');
  expect(await page.locator('.book-body').evaluate(el=>parseFloat(getComputedStyle(el).lineHeight))).toBeCloseTo(44.1,2);
  await expect(page.locator('.reader')).toHaveCSS('max-width','560px');
  await expect(page.locator('body')).toHaveCSS('background-color','rgb(25, 29, 30)');
  await page.emulateMedia({media:'print'});
  await expect(page.locator('body')).toHaveCSS('background-color','rgb(255, 255, 255)');
  await expect(page.locator('.chapter-tools')).toBeHidden();
  await expect(page.locator('#math-1 math')).toBeVisible();
  await page.emulateMedia({media:'screen'});
  await page.locator('#reading-btn').click();
  await form.locator('[type=reset]').click();
  await expect(page.locator('body')).toHaveCSS('background-color','rgb(255, 255, 255)');
  await page.goto('bilingual/read/integrals-improper-integrals/#section-2');
  await page.locator('#section-2 .parallel').click();
  await expect(page.locator('#en-section-2')).toBeInViewport();
  await page.locator('.vc-lang a[href*="/en/"]').click();
  await expect(page.locator('h2:target')).toHaveId('section-2');
});

for (const theme of ['paper','warm','dark']) {
  test('rendered contrast and reading layout · '+theme,async({page,browserName},info)=>{

    test.setTimeout(75000);

    await page.emulateMedia({colorScheme:'dark'});
    await page.goto(chapter+'#math-1');
    await page.locator('#reading-btn').click();
    await page.locator('#reading-settings [name=theme]').selectOption(theme);
    await page.keyboard.press('Escape');
    await page.locator('#cell-1 summary').first().click();
    await expect(page.locator('#cell-1 .jl-kw').first()).toBeVisible();
    await expect(page.locator('.book-body img').first()).toHaveCSS('filter','none');
    const samples:Record<string,ReturnType<typeof contrast>>={};
    async function audit(name:string,selector?:string) {
      await page.evaluate(()=>document.fonts.ready.then(()=>true));
      const result=await page.evaluate(contrast);
      samples[name]=result;
      expect(result.failures,name).toEqual([]);
      expect(result.overflow,name).toBeLessThanOrEqual(1);
      if(!selector||browserName!=='chromium')return;
      const block=page.locator(selector).first();
      await expect(block).toBeVisible();
      const shot=await block.screenshot({scale:'css',animations:'disabled'});
      await info.attach(name,{body:shot,contentType:'image/png'});
      await compareReading(page,info,shot,theme+'-'+name+'.png');
    }
    await audit('julia','#cell-1 pre.julia');
    await audit('chinese','#para-3');
    expect(samples.chinese.minima.prose).toBeGreaterThanOrEqual(7);
    expect(samples.chinese.minima.math).toBeGreaterThanOrEqual(7);
    expect(samples.chinese.minima.code).toBeGreaterThanOrEqual(4.5);
    await page.goto('en/read/derivatives-taylor-series-polynomials/#explore');
    await page.locator('#explore svg path').first().waitFor({state:'attached'});
    await audit('equation','.formula.display');
    const formula=page.locator('.formula.display').first();
    if(await formula.evaluate(el=>el.scrollWidth>el.clientWidth+1)){
      await expect(formula).toHaveClass(/wide-formula/);
      expect(await formula.evaluate(el=>{
        el.scrollLeft=el.scrollWidth;
        return Math.abs(el.scrollWidth-el.clientWidth-el.scrollLeft);
      })).toBeLessThanOrEqual(1);
    }
    await audit('plot','#explore svg');
    expect(samples.plot.minima.chart).toBeGreaterThanOrEqual(4.5);
    for(const path of ['en/read/derivatives-derivatives/','zh-CN/read/integrals-orthogonal-polynomials/']){
      await page.goto(path);
      const terms=page.locator('math [mathcolor]');
      await expect(terms.first()).toBeVisible();
      const colors=await terms.evaluateAll(nodes=>nodes.map(n=>getComputedStyle(n).color));
      if(path.startsWith('en/'))expect(new Set(colors).size).toBe(2);
      await terms.first().evaluate(node=>location.hash=node.closest('a')!.id);
      await audit(path);
    }
    await page.goto('en/read/integrals-area/#investigate');
    await page.locator('#investigate input').press('ArrowRight');
    await expect(page.locator('#investigate tbody tr').first()).toBeVisible();
    await audit('table');
    await page.goto('en/experiments/secant-to-tangent/');
    await page.locator('.vc-plot svg').first().waitFor();
    await audit('experiment','.vc-formula');
    for(const route of ['en/lab/','zh-CN/library/','en/practice/','zh-CN/learn/','en/','zh-CN/chapters/','en/experiments/']){
      await page.goto(route);
      if(route.endsWith('/chapters/'))await page.locator('.book-search summary').click();
      await audit(route);
    }
    await info.attach('contrast',{body:JSON.stringify(samples),contentType:'application/json'});
  });
}
