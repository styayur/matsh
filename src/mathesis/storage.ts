const key='matsh:mathesis:1';
type State=Record<string,string>;
export function validateState(data:unknown):State{
 if(!data||typeof data!=='object'||Array.isArray(data)||Object.keys(data).length>4500)throw Error('invalid state');
 const entries=Object.entries(data);
 for(const [k,v] of entries){
  if(typeof v!=='string'||v.length>8192||!/^(draft|note|step|answer|done|last):[a-z\d-]+:(?:en|zh|bi):[a-z\d-]+$/.test(k)||
   k.startsWith('step:')&&!/^[1-6]$/.test(v)||k.startsWith('done:')&&v!=='1'||k.startsWith('last:')&&!/^[\w-]{1,96}:\d{1,3}$/.test(v))throw Error('invalid value');
 }
 if(JSON.stringify(data).length>900000)throw Error('size limit');
 return Object.fromEntries(entries);
}
function read(){return validateState(JSON.parse(localStorage.getItem(key)||'{}'))}
const en=()=>document.documentElement.lang==='en';
export function status(message:string){
 const label=document.querySelector('#reading-status');
 if(label)label.textContent=message;
}
export function load(id:string){
 try{return read()[id]}catch{return undefined}
}
export function save(id:string,value:string){
 try{
  const state=read();
  if(value)state[id]=value;else delete state[id];
  localStorage.setItem(key,JSON.stringify(validateState(state)));
 }catch{status(en()?'Could not save on this device.':'本机无法保存，请检查存储空间或输入长度。')}
}
export function stateTools(){
 let replacing=false;
 const slug=document.querySelector<HTMLElement>('[data-reader]')!.dataset.reader!;
 const lang=document.documentElement.dataset.lang==='bilingual'?'bi':en()?'en':'zh';
 const id='last:'+slug+':'+lang+':page';
 const recent=load(id);
 const resume=document.querySelector<HTMLAnchorElement>('#resume')!;
 if(recent){
  const [anchor,percent]=recent.split(':');
  if(document.getElementById(anchor)){
   resume.href='#'+anchor;resume.hidden=false;resume.textContent=(en()?'Resume · ':'继续阅读 · ')+percent+'%';
  }
 }
 addEventListener('pagehide',()=>{
  if(replacing)return;
  const at=[...document.querySelectorAll<HTMLElement>('article :is(p,h2,h3,h4,h5,h6)[id]')].filter(p=>p.getClientRects().length && p.getBoundingClientRect().top<=165).at(-1);
  if(at)save(id,at.id+':'+(document.querySelector('progress')?.value??0));
 });
 const file=document.querySelector<HTMLInputElement>('#ms-file')!;
 const note=document.querySelector('#ms-message')!;
 document.querySelector<HTMLButtonElement>('#ms-export')!.onclick=()=>{
  try{
   const a=document.createElement('a');
   a.href=URL.createObjectURL(new Blob([JSON.stringify({version:1,state:read()})],{type:'application/json'}));
   a.download='matsh-reading.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);
  }catch{note.textContent=en()?'Export failed':'导出失败'}
 };
 const confirmReplace=()=>confirm(en()?'Replace your local reading data and drafts?':'替换本机阅读记录和草稿？');
 file.onchange=async()=>{
  try{
   const f=file.files?.[0];if(!f)return;
   if(f.size>4000000)throw RangeError();
   const data=JSON.parse(await f.text());
   if(data.version!==1)throw Error();
   const state=validateState(data.state);
   if(confirmReplace()){localStorage.setItem(key,JSON.stringify(state));replacing=true;location.reload()}
  }catch{note.textContent=en()?'Invalid file or storage unavailable':'文件无效或存储不可用'}
  finally{file.value=''}
 };
 document.querySelector<HTMLButtonElement>('#ms-clear')!.onclick=()=>{
  if(!confirmReplace())return;
  try{localStorage.removeItem(key);replacing=true;location.reload()}
  catch{note.textContent=en()?'Storage unavailable':'存储不可用'}
 };
}
