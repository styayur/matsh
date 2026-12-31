import {base,sectionPath} from '@/i18n';

interface Item { en:string; zh:string; tags:string; kind:string; href:string }
type Segment=[string,string,string,string,string];

export function initSearch(){
 const input=document.querySelector<HTMLInputElement>('#vc-search-input')!;
 const scope=document.querySelector<HTMLSelectElement>('#vc-search-scope')!;
 const volume=document.querySelector<HTMLSelectElement>('#vc-volume')!;
 const list=document.getElementById('vc-search-results')!;
 const status=document.getElementById('vc-search-status')!;
 const lang=document.documentElement.dataset.lang!;
 const en=lang==='en',bi=lang==='bilingual';
 const root=base()+lang+'/';
 const t=(zh:string,english:string)=>en?english:zh;
 const labels:Record<string,string>={
   book:t('教材','Book'),experiment:t('实验','Experiment'),chapter:t('目录','Contents'),investigation:t('随书实验','Investigation'),
   practice:t('练习','Practice'),engineering:t('工程','Engineering'),study:t('专题','Study'),path:t('自学','Study path'),
   lab:t('实验室','Lab')
 };
 let index:Promise<Item[]>|undefined,book:Promise<Segment[]>|undefined;
 let structures:Promise<[string,string,string,string,string[]][]>|undefined;
 let current=0;
 async function load<T>(path:string):Promise<T>{
   const response=await fetch(path);
   if(!response.ok)throw Error('Missing index');
   return response.json();
 }
 function link(path:string,title:string,desc:string){
   const a=document.createElement('a');
   const line=document.createElement('strong'),info=document.createElement('span');
   a.className='vc-search__item';a.href=sectionPath(lang,path);a.tabIndex=0;
   line.textContent=title;info.textContent=desc;
   a.append(line,info);list.append(a);
 }
 async function search(){
   const n=++current,kind=scope.value;
   document.getElementById('vc-volume-label')!.hidden=!['text','tex','symbol','structure'].includes(kind);
   const path=(slug:string)=>volume.value?slug:'read/'+slug+'/';
   const tex=kind==='tex';
   const normalize=(s:string)=>tex?s.replace(/\s+/g,''):s.toLowerCase();
   const q=normalize(input.value.trim());
   list.replaceChildren();status.textContent='';
   if(!q)return;
   status.textContent=t('正在检索…','Searching…');
   let count=0;
   try{
    if(kind==='symbol'||kind==='structure'){
     if(volume.selectedOptions[0]?.hasAttribute('data-literal-only')){
      status.textContent=t('本书支持教材全文和 TeX 检索。','This book supports text and TeX searches.');
      return;
     }
     const rows=await (structures??=load<[string,string,string,string,string[]][]>(base()+(volume.value?volume.value+'-':'')+'structures.json'));
     if(n!==current)return;
     for(const [slug,id,src,shape,free] of rows){
      if(kind==='symbol'?!free.includes(input.value.trim()):!(' '+shape.toLowerCase()+' ').includes(' '+q+' '))continue;
      if(++count<=40)link(path(slug)+'#'+id,src,slug+' · '+shape);
     }
    }else if(kind==='text'||tex){
     const sections=await (book??=load<Segment[]>(volume.value?base()+volume.value+'-search.json':root+'book-index.json'));
     if(n!==current)return;
     for(const [slug,title,id,type,content] of sections){
       if(tex!==(type==='tex'))continue;
       const i=normalize(content).indexOf(q);
       if(i===-1)continue;
       if(++count<=40){
        const start=tex?0:Math.max(0,i-32);
        link(path(slug)+'#'+id,title,content.slice(start,Math.max(start+120,i+q.length+35)));
       }
     }
    }else{
     const items=await (index??=load<Item[]>(base()+'search-index.json'));
     if(n!==current)return;
     for(const item of items){
       if(kind!=='all'&&item.kind!==kind)continue;
       if(!normalize([item.en,item.zh,item.tags].join(' ')).includes(q))continue;
       if(++count>40)continue;
       const title=bi?item.zh+' · '+item.en:t(item.zh,item.en);
       link(item.href,title,labels[item.kind]+' · '+(bi?item.href:t(item.en,item.zh)));
     }
    }
    status.textContent=count+t(' 项结果',' results')+(count>40?t('，显示前 40 项',' · first 40'):'');
   }catch{
    structures=undefined;
    if(tex||kind==='text')book=undefined;else index=undefined;
    if(n===current)status.textContent=t('索引加载失败，请重试。','Could not load the index. Please retry.');
   }
 }
 scope.onchange=()=>{input.focus();void search()};
 volume.onchange=()=>{book=undefined;structures=undefined;input.focus();void search()};
 input.oninput=search;
 input.onkeydown=async e=>{
  if(e.key!=='Enter'||e.isComposing)return;
  e.preventDefault();
  const request=search(),token=current;
  await request;
  if(current===token&&document.getElementById('vc-search')!.classList.contains('is-open'))list.querySelector('a')?.click();
 };
 list.addEventListener('click',event=>{
   if((event.target as Element).closest('a'))document.querySelector<HTMLButtonElement>('#vc-search button[data-close]')!.click();
 });
}
