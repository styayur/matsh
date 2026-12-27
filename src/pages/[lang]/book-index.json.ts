import { parseFragment, type DefaultTreeAdapterMap } from 'parse5';
import { pages, edition } from '@/lib/book';
import { sourceHTML } from '@/lib/book-render';
import { LANGS } from '@/i18n';
import type { Lang } from '@/lib/types';
export function getStaticPaths(){return LANGS.map(lang=>({params:{lang},props:{lang}}))}
type Node=DefaultTreeAdapterMap['node'];
function content(node:Node):string{
 if('value' in node)return node.value;
 if('childNodes' in node)return node.childNodes.map(content).join('');
 return '';
}
export function GET({props:{lang}}:{props:{lang:Lang}}){
 const rows:string[][]=[];
 const languages:('en'|'zh')[]=lang==='bilingual'?['zh','en']:[edition(lang)];
 for(const page of pages)for(const code of languages){
   const prefix=lang==='bilingual'&&code==='en'?'en-':'';
   let current='main';
   let segment='';
   function flush(){
     const text=segment.replace(/\s+/g,' ').trim();
     if(text)rows.push([page.slug,page[code].title,current,'',text]);
     segment='';
   }
   function index(n:Node){
     if('value' in n){segment+=n.value;return}
     if('tagName' in n){
       const id=n.attrs.find(a=>a.name==='id')?.value;
       if(id?.startsWith('math-')){
         const tex=content(n).trim();
         rows.push([page.slug,page[code].title,prefix+id,'tex',tex]);
         segment+=tex;
         return;
       }
       if(id&&/^h[1-6]$/.test(n.tagName)){flush();current=prefix+id}
       if(n.attrs.some(a=>a.name==='class'&&a.value==='permalink'))return;
     }
     if('childNodes' in n)n.childNodes.forEach(index);
     if('tagName' in n&&/^(p|div|pre|li|h[1-6])$/.test(n.tagName))segment+=' ';
   }
   index(parseFragment(sourceHTML(page,code)));flush();
 }
 return Response.json(rows);
}
