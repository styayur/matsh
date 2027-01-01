import {readFileSync,existsSync,readdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import type {Lang} from '../lib/types';

export type Language='zh'|'en';
export type Node=string|[string,Attributes,...Node[]];
type Attributes={
 id?:string;kind?:string;page?:string;target?:string;href?:string;src?:string;alt?:string;
 display?:boolean;tex?:string;number?:number;start?:string;colspan?:string;rowspan?:string;type?:string;value?:string;characters?:string;
};
export type Content={tree:Node[];macros:Record<string,string>;changes:[string,string][];resources:string[]};
type Source={id:string;file:string;upstream:string;title:string;digest:string;anchors:number};
type Translation={version:string;author:string;license:string;upstream:string;title:string;digest:string;review:'approved'|'draft'};
export type Edition=Pick<Translation,'version'|'author'|'license'|'upstream'|'title'|'digest'>;
export type Editions=Partial<Record<Language,Edition>>;
export type Manifest={
 schema:2;id:string;course?:string;name:string;version:string;author:string;license:string;terms:string;notice:string;
 url:string;revision:string;original:Language;chapters:Source[];
 resources:Record<string,{name?:string;external?:boolean;license?:string;sha256?:string}>;
};
const languages:Language[]=['en','zh'];
const digest=(data:string)=>createHash('sha256').update(data).digest('hex');
const valid=(s:string)=>/^[a-z0-9]+(-[a-z0-9]+)*$/.test(s);
const read=(file:string)=>JSON.parse(readFileSync(file,'utf8'));

export function selectEditions(editions:Editions,lang:Lang):Language[]{
 const available=languages.filter(l=>editions[l]);
 if(!available.length)throw Error('Missing original');
 if(lang==='bilingual')return available.reverse();
 const preferred=lang==='en'?'en':'zh';
 return [editions[preferred]?preferred:available[0]];
}
export function resolveBook(manifest:Manifest,translations:Record<string,Translation>={}){
 const {id,original,chapters,author,version,license}=manifest;
 if(manifest.schema!==2||!valid(id)||!languages.includes(original)||!chapters.length||
    !author||!version||!license||!manifest.name||!/^https:\/\//.test(manifest.url)||!/^https:\/\//.test(manifest.terms))throw Error('Book metadata '+id);
 const partner=original==='en'?'zh':'en';
 const ids=new Set<string>();
 const sections=chapters.map(({id:key,file,upstream,title,digest})=>{
  if(!valid(key)||ids.has(key)||!title||!file||!upstream||!digest)throw Error('Chapter metadata '+key);
  ids.add(key);
  const editions:Editions={[original]:{title,upstream,digest,version,license,author}};
  const entry=translations[key];
  if(entry?.review==='approved'&&entry.upstream===upstream){
   if(!entry.title||!entry.author||!entry.version||!entry.digest||!entry.license)throw Error('Translation metadata '+key);
   editions[partner]=entry;
  }
  return {id:key,route:'texts/'+id+'/'+key+'/',file,editions,
   title:{en:editions.en?.title??title,zh:editions.zh?.title??title}};
 });
 const coverage=Object.fromEntries(languages.map(l=>[l,sections.filter(s=>s.editions[l]).length])) as Record<Language,number>;
 return {manifest,sections,coverage};
}
export type Textbook=ReturnType<typeof resolveBook>;
export const textbooks=readdirSync('books').sort().flatMap(id=>{
 const path='books/'+id+'/manifest.json';
 if(!existsSync(path))return [];
 const manifest:Manifest=read(path);
 if(manifest.id!==id)throw Error('Directory mismatch');
 const partner=manifest.original==='en'?'zh':'en';
 const index='books/'+id+'/'+partner+'/index.json';
 return [resolveBook(manifest,existsSync(index)?read(index):{})];
});

export function* elements(nodes:Node[]):Generator<Exclude<Node,string>>{
 for(const node of nodes)if(typeof node!=='string'){
  yield node;
  yield* elements(node.slice(2) as Node[]);
 }
}
export function alignment(doc:Content){
 const seen=new Set<string>(),objects=[];
 for(const [tag,a,...children] of elements(doc.tree)){
  if(['math','img','pre','code','figure'].includes(tag)||a.kind==='exercise'){
   if(!a.id)throw Error('Missing object anchor '+tag);
  }
  if(!a.id)continue;
  if(!/^[\w-]+$/.test(a.id)||seen.has(a.id))throw Error('Duplicate or invalid anchor '+a.id);
  seen.add(a.id);
  objects.push(JSON.stringify([a.id,tag,a.kind,a.tex,a.display,a.src,tag==='code'||tag==='pre'?children:undefined]));
 }
 // A translation may legitimately move one anchored object past another, because
 // Chinese clause order differs from English. The signature is therefore the
 // sorted multiset of objects: adding, dropping or editing one still changes it,
 // reordering does not.
 objects.sort();
 return digest(JSON.stringify([doc.macros,objects]));
}
export function chapter(book:Textbook,index:number,language:Language){
 const section=book.sections[index],record=section.editions[language];
 if(!record||!languages.includes(language))throw Error('Missing edition');
 const data=readFileSync('books/'+book.manifest.id+'/'+language+'/'+section.id+'.json','utf8');
 if(digest(data)!==record.digest)throw Error('Changed chapter '+section.route);
 const doc:Content=JSON.parse(data);
 const signature=alignment(doc);
 if(language!==book.manifest.original&&signature!==alignment(chapter(book,index,book.manifest.original)))throw Error('Alignment mismatch '+section.route);
 return doc;
}
