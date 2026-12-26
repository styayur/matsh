import {test,expect} from '@playwright/test';
import {readFileSync} from 'node:fs';

test('one object drives table, graph, model, practice and export',async({page})=>{
  await page.goto('en/lab/?ref=book#graph');
  await page.locator('#engineering summary').click();
  await page.locator('#model').selectOption('pipe');
  await expect(page.locator('#application')).toContainText('0.25 m/s · -0.25 (m/s)/cm');
  await expect(page.locator('#expression')).toHaveValue('1/x^2');
  await page.locator('#nearby summary').click();
  await expect(page.locator('#rows')).toHaveAttribute('data-engine','worker');
  await expect(page.locator('#rows tr')).toHaveCount(5);
  await page.locator('#rows button').first().click();
  await expect(page.locator('#at')).toHaveValue('1.5');
  await expect(page.locator('#rows [aria-current]')).toHaveText('1.5');
  await page.locator('#challenge summary').click();
  await page.locator('[data-sign="-1"]').click();
  await expect(page.locator('#feedback')).toContainText('Correct');
  const download=page.waitForEvent('download');
  await page.locator('#object-file').click();
  const file=JSON.parse(readFileSync(await (await download).path(),'utf8'));
  expect(file).toMatchObject({schema:'visualcalculus/1',at:1.5,model:'pipe',graph:{source:'1/x^2'}});
  expect(JSON.stringify(file)).not.toMatch(/profile|book|progress/);
  await page.reload();
  await expect(page.locator('#model')).toHaveValue('pipe');
  await page.locator('#at').press('Home');
  await expect(page.locator('#application')).toContainText('Outside model range');
  await page.locator('#expression').fill('abs(x)');
  await expect(page.locator('#application')).toBeEmpty();
  const box=(await page.locator('#graph').boundingBox())!;
  await page.locator('#graph').click({position:{x:box.width*.75,y:box.height/2}});
  expect(+await page.locator('#at').inputValue()).toBeGreaterThan(-3);
  await page.locator('#expression').fill('bad(');
  await expect(page.locator('#rows tr')).toHaveCount(0);
  await expect(page.locator('#object-file')).toBeDisabled();
});

test('CPU table and SVG work without a worker, WebAssembly or GPU',async({page})=>{
  await page.addInitScript(()=>{
    for(const name of ['Worker','WebAssembly']) Object.defineProperty(window,name,{value:undefined});
    Object.defineProperty(navigator,'gpu',{value:undefined});
  });
  await page.goto('bilingual/lab/?expression=abs(x)&at=0');
  await page.locator('#nearby summary').click();
  await expect(page.locator('#rows')).toHaveAttribute('data-engine','cpu');
  await expect(page.locator('#study-rate')).toHaveAttribute('href',/goal=continuity/);
  await expect(page.locator('#rows tr').nth(2)).toContainText('—');
  await expect(page.locator('#graph path').first()).toBeVisible();
  await page.locator('#expression').fill('(1e16+x)-1e16');
  await page.locator('#at').evaluate((el:HTMLInputElement)=>{el.value='1';el.dispatchEvent(new Event('input'));});
  await expect(page.locator('#precision')).toContainText('Exact decimal calculation');
  await expect(page.locator('#precision')).toContainText('Differs');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2)).toBe(true);
});
