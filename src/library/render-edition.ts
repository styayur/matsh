import katex from 'katex';
import type {Content,Node,Textbook,Language} from './editions.ts';
import {chapter} from './editions.ts';
import type {Lang} from '../lib/types';

const tags=new Set('address blockquote q cite p span div section h1 h2 h3 h4 h5 h6 ol ul li a em strong dfn var sup sub i b details summary figure img figcaption table caption thead tbody tfoot colgroup col tr th td pre code hr br'.split(' '));
const escape=(s:string)=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const mathCache=new Map<string,string>();
// An online-only exercise leaves nothing to reproduce; the reader says so in its own language.
const serverOnly={en:'In the original text this is an online exercise whose statement is served by the exercise system, so only its heading appears in this offline edition.',zh:'原题在英文版中为在线交互式习题，其题目文本由习题系统提供，未随源文件发布，因此本离线版仅保留其标题。'};
// A fill-in blank from the source text: an underline the reader completes.
const blankLabel={en:'fill in the blank',zh:'填空处'};
export function typeset(tex:string,display:boolean,macros:Content['macros']){
 if(tex.length>16384||/\\(?:href|url|includegraphics|html\w+|def|gdef|newcommand|require|input)\b/.test(tex))throw Error('Unsafe or oversized math');
 const input=tex.replace(/_\\bs\s*(\{[^{}]*\}|[a-zA-Z])/g,'_{\\bs{$1}}').replace(/^\$(?=\d)/,'\\$');
 const key=JSON.stringify([input,display,macros]);
 let result=mathCache.get(key);
 if(result)return result;
 result=katex.renderToString(input,{output:'mathml',trust:false,strict:'ignore',throwOnError:true,
   maxExpand:500,maxSize:20,displayMode:display,macros:{'\\mbox':'\\text','\\scr':'\\mathscr',...macros}});
 if(mathCache.size>=12000)mathCache.clear();
 mathCache.set(key,result);
 return result;
}
export function renderEdition(book:Textbook,index:number,language:Language,lang:Lang,base:string,secondary=false){
 const {manifest,sections}=book,doc=chapter(book,index,language);
 const prefix=secondary?'alt-':'';
 const targets=new Map(sections.map(s=>[s.id,s]));
 function render(n:Node):string{
  if(typeof n==='string')return escape(n);
  const [tag,a,...children]=n;
  let attributes=a.id?' id="'+prefix+a.id+'"':'';
  if(tag==='math'){
   if(!a.id||!a.tex)throw Error('Empty formula '+sections[index].id);
   return '<span'+attributes+' class="formula'+(a.display?' display':'')+'" data-tex="'+escape(a.tex)+'">'+typeset(a.tex,!!a.display,doc.macros)+'</span>';
  }
  if(a.kind==='server-only')return '<p'+attributes+'>'+escape(serverOnly[language==='zh'?'zh':'en'])+'</p>';
  if(tag==='fillin'){
   const n=Math.min(200,Math.max(1,Number(a.characters)||20));
   return '<span'+attributes+' class="fillin" style="width:'+n+'ch" role="textbox" aria-label="'
     +escape(blankLabel[language==='zh'?'zh':'en'])+'">&nbsp;</span>';
  }
  if(!tags.has(tag))throw Error('Unsupported tag '+tag);
  if(a.kind)attributes+=' data-kind="'+escape(a.kind)+'"';
  for(const k of ['start','colspan','rowspan','type','value'] as const){
   if(a[k]!==undefined)attributes+=' '+k+'="'+escape(a[k]!)+'"';
  }
  if(tag==='a'){
   if(a.page){
    const dest=targets.get(a.page);
    if(!dest)throw Error('Unknown chapter '+a.page);
    const paired=dest.editions.zh&&dest.editions.en;
    const local=a.page===sections[index].id&&a.target;
    const destPrefix=paired&&lang==='bilingual'&&language==='en'?'alt-':'';
    const href=(local?'':base+lang+'/'+dest.route)+(a.target?'#'+destPrefix+a.target:'');
    attributes+=' href="'+escape(href)+'"';
   }else if(a.href){
    const url=new URL(a.href);
    if(!['https:','http:','mailto:'].includes(url.protocol))throw Error('Unsafe link');
    attributes+=' href="'+escape(url.href)+'" rel="noreferrer"';
   }
  }
  if(tag==='img'){
   const resource=manifest.resources[a.src!];
   if(!resource)throw Error('Missing image');
   const alt=escape(a.alt??'');
   if(resource.external){
    const href=new URL(a.src!,manifest.url);
    if(!href.href.startsWith(manifest.url))throw Error('External path');
    return '<a'+attributes+' href="'+escape(href.href)+'" rel="noreferrer">↗ '+(alt||'Original image')+'</a>';
   }
   if(!/^[a-f0-9]{64}\.(png|svg|jpe?g)$/.test(resource.name??''))throw Error('Asset digest');
   return '<img'+attributes+' src="'+base+'texts/'+resource.name+'" alt="'+alt+'" loading="lazy">';
  }
  if(['br','hr','col'].includes(tag))return '<'+tag+attributes+'>';
  const number=a.number?'<span class="ordinal">['+Number(a.number)+']</span> ':'';
  return '<'+tag+attributes+'>'+number+children.map(render).join('')+'</'+tag+'>';
 }
 return {html:doc.tree.map(render).join(''),changes:doc.changes};
}
