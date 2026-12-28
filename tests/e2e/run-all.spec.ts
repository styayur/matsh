import {test,expect} from '@playwright/test';
import {readFileSync} from 'node:fs';
import {agrees} from '../../src/universalia/program';
type Cell={source:string;grade:string;anchor:string;method:string;program?:{ref:unknown};references:(number|{value:number})[]};
for(const lang of ['en','zh-CN'])test('compare every browser translation with the individual reference result in '+lang,async({page},info)=>{
 // Browser-specific transcendental rounding can change a finite difference
 // by order one. Every engine must execute the complete translation set.
 const files:{file:string;slug:string}[]=JSON.parse(readFileSync('books/julia/index.json','utf8'));
 const {cells}:{cells:Cell[]}=JSON.parse(readFileSync('dist/cells.json','utf8'));
 const reviewed=cells.filter(c=>c.grade==='translated'||c.method==='value-only');
 test.setTimeout(360000);
 let count=0;
 const failures=[];
 for(const {file,slug} of files){
  const group=reviewed.filter(c=>c.source===file);
  if(!group.length)continue;
  await page.goto(lang+'/read/'+slug+'/',{waitUntil:'domcontentloaded'});
  for(const {anchor,method,program,references} of group){
   const label=slug+'#'+anchor;
   const root=page.locator('#'+anchor+' details.ms-cell').first();
   await root.evaluate((el:HTMLDetailsElement)=>el.open=true);
   await root.getByRole('button',{name:lang==='en'?(program?'Run cell':'Run'):(program?'执行整单元':'运行'),exact:true}).evaluate((el:HTMLButtonElement)=>el.click());
   const output=root.locator(program?'output':'.ms-result').first();
   await expect(output,label).toHaveText(program?/^[^…]/:/^≈ /,{timeout:11000});
   const text=await output.innerText();
   const expected=program?program.ref:method==='Julia Base'?(references[0] as {value:number}).value:references[1];
   const actual=program?JSON.parse(text):Number(text.replace(/^≈ /,'').split(/\s+/)[0]);
   if(!agrees(actual,expected))failures.push([label,text,expected]);
   count++;
  }
 }
 console.log(info.project.name,lang,'Whole cells',reviewed.filter(c=>c.grade==='translated').length,'right sides only',reviewed.filter(c=>c.method==='value-only').length);
 expect(failures).toEqual([]);
 expect(count).toBe(reviewed.length);
 expect(count).toBeGreaterThan(0);
});
