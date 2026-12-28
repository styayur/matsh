import {test,expect} from '@playwright/test';

test('edit a definition, interrupt a run, and recompute with the keyboard',async({page})=>{
 await page.goto('en/read/precalc-functions/#cell-43');
 const box=page.locator('#cell-43 details.ms-cell').first();
 await box.evaluate((node:HTMLDetailsElement)=>node.open=true);
 const field=box.getByRole('spinbutton',{name:'height argument 1'});
 await expect(field).toHaveValue('0.5');
 await field.fill('6');
 const run=box.getByRole('button',{name:'Run cell',exact:true});
 await run.evaluate((button:HTMLButtonElement)=>{
  button.click();
  button.parentElement!.querySelectorAll('button')[1].click();
 });
 await expect(box.locator('output')).toContainText('cancelled');
 await run.press('Enter');
 await expect(box.locator('output')).toHaveText('4');
 await field.fill('2');
 await expect(box.locator('output')).toBeEmpty();
 await run.press('Enter');
 await expect(box.locator('output')).toHaveText('8');
});
