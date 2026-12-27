import {readFileSync} from 'node:fs';
import {expect, type Page, type TestInfo} from '@playwright/test';

// Native Chinese and MathML fonts vary by OS. Compare the same approved PNGs
// at coarse resolution in CI, and individual pixels on the reference platform.
export async function compareReading(page:Page, info:TestInfo, shot:Buffer, name:string) {
  if(process.platform==='win32'){
    expect(shot).toMatchSnapshot(name,{maxDiffPixelRatio:.008});
    return;
  }
  const reference=readFileSync(info.snapshotPath(name).replace(/-(linux|darwin)\.png$/, '-win32.png'));
  const [actual,expected]=await page.evaluate(async images=>Promise.all(images.map(async data=>{
    const bytes=Uint8Array.from(atob(data),c=>c.charCodeAt(0));
    const image=await createImageBitmap(new Blob([bytes],{type:'image/png'}));
    const {width,height}=image;
    const canvas=document.createElement('canvas');
    canvas.width=width;
    canvas.height=height;
    const ctx=canvas.getContext('2d')!;
    ctx.drawImage(image,0,0);
    const pixels=ctx.getImageData(0,0,width,height).data;
    const paper=[...pixels.slice(0,3)];
    const ink=new Array<number>(32).fill(0);
    for(let y=0;y<height;y++)for(let x=0;x<width;x++){
      const p=(y*width+x)*4;
      const area=Math.floor(y*4/height)*8+Math.floor(x*8/width);
      for(let c=0;c<3;c++)ink[area]+=Math.abs(pixels[p+c]-paper[c]);
    }
    const mass=ink.reduce((a,b)=>a+b);
    return {width,height,paper,mass,profile:ink.map(x=>x/mass)};
  })),[shot.toString('base64'),reference.toString('base64')]);
  expect(actual.paper,name).toEqual(expected.paper);
  expect(Math.abs(actual.width-expected.width),name).toBeLessThanOrEqual(2);
  expect(Math.abs(actual.height/expected.height-1),name).toBeLessThan(.4);
  expect(actual.mass/expected.mass,name).toBeGreaterThan(.45);
  expect(actual.mass/expected.mass,name).toBeLessThan(2);
  const distance=actual.profile.reduce((sum,v,i)=>sum+Math.abs(v-expected.profile[i]),0);
  expect(distance,name).toBeLessThan(name.includes('plot')?.18:.65);
}
