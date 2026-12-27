import {createHash,randomUUID} from 'node:crypto';
import {parseFragment,serialize} from 'parse5';
import {readFileSync,mkdirSync,writeFileSync,renameSync,unlinkSync} from 'node:fs';
import {roots,cache,attr,walk,plain,body,read,toc,fetchFiles,assets} from './upstream.mjs';
import {corrections,redirects,external,credits} from './review.mjs';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';

const metadata={
 ims:{name:'Introduction to Modern Statistics',version:'2e · 2026-03-31',
  author:'Mine Çetinkaya-Rundel & Johanna Hardin © 2024',license:'CC BY-SA 3.0',terms:'https://creativecommons.org/licenses/by-sa/3.0/',
  notice:'Derived from OpenIntro Statistics (4e) and Introduction to Statistics with Randomization and Simulation (1e) by Diez, Barr and Çetinkaya-Rundel. Matsh edition under CC BY-SA 3.0.'},
 random:{name:'Random',version:'Web · 2026',author:'Kyle Siegrist © 1997–2026',license:'CC BY 2.0 (home) · CC BY 1.0 (credits)',
  terms:'https://creativecommons.org/licenses/by/2.0/',notice:'Probability, Mathematical Statistics, Stochastic Processes. See Credits for contributors and the additional CC BY 1.0 notice.'}
};
export const hash=x=>createHash('sha256').update(x).digest('hex');
function existing(path){
 try{return readFileSync(path)}
 catch(error){if(error.code!=='ENOENT')throw error}
}
function replaceFile(path,data){
 const before=existing(path);
 if(before&&hash(before)===hash(data))return;
 const temporary=path+'.'+randomUUID()+'.tmp';
 writeFileSync(temporary,data,{flag:'wx'});
 try{renameSync(temporary,path)}
 catch(error){unlinkSync(temporary);throw error}
}
const slug=file=>file.replace(/\.html$/,'').replaceAll('/','-').toLowerCase();
const safeID=s=>'s-'+Buffer.from(s).toString('base64url');
function image(bytes,path){
 if(bytes.length>16*1024*1024)throw Error(path);
 if(path.endsWith('.svg')){
  const fragment=parseFragment(bytes.toString());
  const elements=fragment.childNodes.filter(n=>n.tagName);
  assert(elements.length===1&&elements[0].tagName==='svg',path);
  for(const n of walk(fragment)){
   if(!n.tagName)continue;
   assert(/^(svg|circle|rect|line|polyline|polygon|g|text|tspan|path|defs|clipPath|marker|ellipse|title|desc)$/.test(n.tagName),path+' '+n.tagName);
   for(const attribute of n.attrs){
    if(path.startsWith('foundations/Partition')&&attribute.name==='ffill')attribute.name='fill';
    const {name,value}=attribute;
    assert(/^(xmlns|x[12]?|y[12]?|viewBox|cx|cy|r[xy]?|width|height|stroke(-width|-dasharray)?|fill|points|d|text-(align|anchor)|baseline-shift|font-(size|style|family|weight)|clip-path|id|marker-(start|mid|end)|marker(Width|Height)|orient|ref[XY]|transform|opacity)$/.test(name),path+' '+name);
    assert(!/[\\<>]|url\s*\(|\/\*/i.test(value)||/^url\(#[\w-]+\)$/.test(value),path);
   }
  }
  return Buffer.from(serialize(fragment));
 }
 assert(path.endsWith('.png')?bytes.subarray(0,8).toString('hex')==='89504e470d0a1a0a':/\.jpe?g$/.test(path)&&bytes[0]===255&&bytes[1]===216,path);
 return bytes;
}
function convert(id,file,table,resources,issues){
 const root=body(id,file),url=roots[id]+file;
 const macros={},used=new Set(),changes=[],objects={},seen=new Map();
 const index=table.get(file);
 const key=(kind,seed)=>{
  const base=kind+'-'+hash(seed).slice(0,16),num=seen.get(base)??0;
  seen.set(base,num+1);
  return num?base+'-'+num:base;
 };
 function text(value){
  for(const [before,after] of corrections[file]??[]){
   if(value.includes(before)){changes.push([before,after]);value=value.replaceAll(before,after)}
  }
  const parts=[];
  let start=0;
  for(const m of value.matchAll(/\\\(([\s\S]*?)\\\)|\\\[([\s\S]*?)\\\]/g)){
   if(m.index>start)parts.push(value.slice(start,m.index));
   const tex=m[1]??m[2];
   const anchor=key('math',tex);
   parts.push(['math',{id:anchor,display:m[2]!==undefined,tex}]);
   start=m.index+m[0].length;
  }
  if(start<value.length)parts.push(value.slice(start));
  if(parts.some(p=>typeof p==='string'&&/\\[()[\]]/.test(p)))issues.push([file,'delimiter',value.slice(0,120)]);
  return parts;
 }
 function nodes(n){
  const tag=n.tagName,cls=attr(n,'class')??'';
  if(n.nodeName==='#text')return text(n.value);
  if(!tag||['script','style','button','nav','footer','template','iframe','object'].includes(tag)||cls==='map')return [];
  if(cls==='latex'){
   for(const [,name,definition] of plain(n).matchAll(/\\(?:re)?newcommand\{\s*(\\\w+)\s*\}\{(.+?)\}\s*\\\)/g)){
    assert(/^(?:\\,)?\\(?:mathbb\{[A-Z]\}|boldsymbol|mathscr|mathfrak|text\{[a-zA-Z]+\})$/.test(definition),definition);
    macros[name]=definition;
   }
   return [];
  }
  const a={},sourceId=anchor(n,file);
  const kind=tag==='img'?'image':tag==='figure'?'figure':tag==='pre'||tag==='code'?'code':
    tag==='li'&&attr(n.parentNode.parentNode,'class')==='exercises'?'exercise':
    cls==='unit'?'unit':/^h[1-6]$/.test(tag)?'heading':tag==='p'?'paragraph':tag==='details'?'details':undefined;
  if(file==='poisson/Poisson.html'&&index.numbers.get(n.order)===2)a.id=safeID('dfn2');
  if(sourceId&&index.ids.get(sourceId)===n.order)a.id=safeID(sourceId);
  if(kind){
   a.kind=kind;
   a.id??=key(kind,attr(n,'src')??plain(n));
  }
  for(const name of ['start','colspan','rowspan','value'])if(/^\d{1,5}$/.test(attr(n,name)))a[name]=attr(n,name);
  if(tag==='ol'&&/^[1aiAI]$/.test(attr(n,'type')))a.type=attr(n,'type');
  if(cls==='sub')a.type='a';
  if(cls==='unit')a.number=index.numbers.get(n.order);
  if(tag==='img'){
   if(/icons\//.test(attr(n,'src')))return [];
   const path=new URL(attr(n,'src'),url).href.slice(roots[id].length);
   const res=resources[path];
   assert(res,path);
   used.add(path);
   a.alt=attr(n,'alt')||attr(n.parentNode,'title')||path.split('/').pop();
   a.src=path;
  }
  let label;
  if(tag==='a'&&attr(n,'href')&& !cls.includes('lightbox')){
   const original=attr(n,'href').trim();
   const raw=original==="JavaScript:openReference('Savant')"? '../Resources.html#Savant':
    /^javascript:openAncillary\('([^']+)'\);?$/i.exec(original)?.[1]??original;
   const link=new URL(raw.startsWith('youtu.be/')?'https://'+raw:raw,url);
   if(['https:','http:','mailto:'].includes(link.protocol)){
    const rel=link.href.slice(roots[id].length);
    if(link.href.startsWith(roots[id])&&!/^(apps|art|biographies|data)\//.test(rel)){
     const [path,fragment]=(redirects[file+'|'+rel]??redirects[rel]??rel).split('#');
     const dest=table.get(path||'index.html');
     if(dest){
      const name=decodeURIComponent(fragment??'');
      const order=dest.ids.get(name);
      if(name&&order===undefined)issues.push([file,rel,plain(n)]);
      a.page=dest.id;
      if(order!==undefined)a.target=safeID(name);
      if(!plain(n))label=dest.numbers.has(order)?'['+dest.numbers.get(order)+']':dest.labels.get(name)||dest.id;
     }else issues.push([file,rel,plain(n)]);
    }
    if(!a.page)a.href=link.href;
   }else issues.push([file,original,'unsafe scheme']);
  }
  const children=label?[label]:n.childNodes.flatMap(nodes);
  if(!/^(?:address|blockquote|q|cite|p|span|div|section|h[1-6]|ol|ul|li|a|em|strong|dfn|var|sup|sub|i|b|details|summary|figure|img|figcaption|table|caption|thead|tbody|tfoot|colgroup|col|tr|th|td|pre|code|hr|br)$/.test(tag))return children;
  if(a.id)objects[a.id]=a.kind??'anchor';
  return [[tag,a,...children]];
 }
 let i=0;
 for(const n of walk(root))n.order=i++;
 const tree=root.childNodes.flatMap(nodes);
 return {tree,macros,changes,resources:[...used],anchors:Object.keys(objects).length};
}
function anchor(n,file){
 if(file==='point/Moments.html'&&n.tagName==='h4'&&plain(n)==='The Poisson Distribution')return 'poi';
 if(file==='poisson/Gamma.html'&&n.tagName==='h4'&&plain(n)==='Connection to Bernoulli Trials')return 'ber';
 return attr(n,'id');
}
function index(id,file){
 const ids=new Map(),numbers=new Map(),labels=new Map();
 let i=0;
 for(const n of walk(body(id,file))){
  const name=anchor(n,file),unit=attr(n,'class')==='unit';
  if(unit)numbers.set(i,numbers.size+1);
  if(name&&(!ids.has(name)||unit)){
   ids.set(name,i);
   if(/^h\d$/.test(n.tagName))labels.set(name,plain(n));
  }
  i++;
 }
 if(file==='poisson/Poisson.html')ids.set('dfn2',[...numbers.keys()][1]);
 return {id:slug(file),ids,numbers,labels};
}
export function generate(id,write=false,probe=false){
 assert(Object.hasOwn(roots,id));
 const pages=toc(id);
 const table=new Map(pages.map(p=>[p.file,index(id,p.file)]));
 const issues=[],resources={},chapters=[];
 const dir='books/'+id;
 const current=dir+'/manifest.json';
 const approved=JSON.parse(existing(current)?.toString()??'{}').resources??{};
 const pending=[];
 const save=(path,data)=>{
  if(probe)return;
  if(write)replaceFile(path,data);
  else assert.equal(hash(readFileSync(path)),hash(data),'Upstream or conversion drift: '+path);
 };
 if(write){mkdirSync(dir+'/en',{recursive:true});mkdirSync('public/texts',{recursive:true})}
 const media=assets(id);
 if(write&&!probe&&!process.argv.includes('--reviewed-assets'))for(const path of media){
  if(!external.has(path)&&approved[path]?.sha256!==hash(readFileSync(cache+id+'/'+path)))pending.push(path);
 }
 if(pending.length)throw Error('Review changed media and licenses before importing: '+pending.join(', '));
 for(const path of media){
  if(external.has(path)){resources[path]={external:true};continue}
  if(probe){resources[path]={pending:true};continue}
  const bytes=readFileSync(cache+id+'/'+path);
  const content=image(bytes,path),name=hash(content)+'.'+path.split('.').pop();
  resources[path]={name,sha256:hash(bytes),license:credits[path]??metadata[id].license};
  save('public/texts/'+name,content);
 }
 for(const {file,title} of pages){
  const chapter=convert(id,file,table,resources,issues);
  const data=JSON.stringify(chapter)+'\n';
  const key=slug(file);
  const upstream=hash(read(id,file));
  chapters.push({id:key,file,upstream,title,digest:hash(data),anchors:chapter.anchors});
  save(dir+'/en/'+key+'.json',data);
 }
 if(issues.length){
  console.log(id,'issues',issues.length);
  writeFileSync(cache+id+'-issues.json',JSON.stringify(issues,null,1));
  if(!probe)throw Error('Unresolved upstream references or delimiters');
 }
 const revision=hash(JSON.stringify([chapters.map(c=>[c.file,c.upstream]),resources]));
 save(dir+'/manifest.json',JSON.stringify({schema:2,id,...metadata[id],url:roots[id],revision,original:'en',chapters,resources},null,1)+'\n');
 console.log(id,revision,chapters.length,Object.keys(resources).length);
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 for(const id of ['ims','random']){
  if(process.argv.includes('--fetch')){
   fetchFiles(id,['index.html']);
   fetchFiles(id,toc(id).map(p=>p.file));
   fetchFiles(id,assets(id).filter(p=>!external.has(p)));
  }
  generate(id,process.argv.includes('--write'),process.argv.includes('--probe'));
 }
 if(!process.argv.includes('--probe'))await import('./compare.mjs');
}
