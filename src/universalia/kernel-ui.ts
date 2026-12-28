import {run} from '../mathesis/runtime';
export function mountKernel(host:HTMLElement){
 const en=document.documentElement.lang==='en';
 const select=host.querySelector('select')!,input=host.querySelector('textarea')!,output=host.querySelector('output')!;
 const go=host.querySelector<HTMLButtonElement>('[data-run]')!,stop=host.querySelector<HTMLButtonElement>('[data-stop]')!;
 let cancel:(()=>void)|undefined;
 const reset=()=>{cancel?.();input.value=select.selectedOptions[0].dataset.example!;output.textContent=''};
 select.onchange=reset;reset();
 input.oninput=()=>{cancel?.();output.textContent=''};
 stop.onclick=()=>cancel?.();
 go.onclick=()=>{
  go.disabled=true;stop.disabled=false;output.textContent='…';
  cancel=run({op:'kernel',target:select.value,src:input.value,x:0,a:0,b:0},r=>{
   go.disabled=false;stop.disabled=true;
   output.textContent=r.status==='ok'?'≈ '+r.value:(en?'No result · ':'无结果 · ')+r.status+' '+r.value;
  });
 };
}
