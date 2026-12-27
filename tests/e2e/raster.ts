import {readFileSync} from 'node:fs';
import {expect, type Page, type TestInfo} from '@playwright/test';

// Native Chinese and MathML fonts vary by OS. Compare the same approved PNGs
// at coarse resolution in CI, and individual pixels on the reference platform.
export async function compareReading(page:Page, info:TestInfo, shot:Buffer, name:string) {
  if(process.platform==='win32'){
    expect(shot).toMatchSnapshot(name,{maxDiffPixelRatio:.008});
    if(info.config.updateSnapshots==='all')return;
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
    // Fractional device pixels can expose a strip of the parent at the edge.
    // Use the dominant interior colour, independently of crop alignment.
    const histogram=new Map<number,number>();
    let mode=0,most=0;
    for(let i=0;i<pixels.length;i+=4){
      const value=(pixels[i]<<16)|(pixels[i+1]<<8)|pixels[i+2];
      const count=(histogram.get(value)??0)+1;
      histogram.set(value,count);
      if(count>most){mode=value;most=count}
    }
    const paper=[mode>>16,(mode>>8)&255,mode&255];
    const ink=new Array<number>(32).fill(0);
    for(let y=2;y<height-2;y++)for(let x=2;x<width-2;x++){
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
  expect(distance,name).toBeLessThan(name.includes('plot') ? .18 : .65);
}
