import {createHash} from 'node:crypto';
import {parseFragment} from 'parse5';
import type {Notation} from './notation.ts';
import {mathIR,type MathIR} from './ir.ts';

export type Origin={book:string;chapter:string;revision:string;source:string;license:string;language:string};
type Kind='heading'|'paragraph'|'definition'|'theorem'|'proof'|'example'|'math'|'cell'|'exercise'|'solution'|'image'|'figure'|'table'|'unit';
export type Block={id:string;kind:Kind;source?:string;ir?:MathIR;resource?:string;digest?:string;parent?:string;concepts?:string[]};
export type BookChapter={schema:1;origin:Origin;blocks:Block[];concepts:string[]};
const digest=(text:string)=>createHash('sha256').update(text).digest('hex');
export function bookChapter(origin:Origin,blocks:Block[],concepts:string[]=[]):BookChapter{
 if(![origin.book,origin.chapter,origin.source,origin.license,origin.language,origin.revision].every(v=>v?.trim())||
    !blocks.length)throw Error('missing chapter provenance or content');
 const ids=new Set<string>();
 for(const b of blocks){
  if(!/^[-\p{L}\p{N}_.:]+$/u.test(b.id)||ids.has(b.id))throw Error('bad or duplicate anchor '+b.id);
  ids.add(b.id);
  const anchor=origin.chapter+'#'+b.id;
  if(b.kind==='math'&&(!b.ir||!b.source?.trim()||b.ir.source!==b.source||
    !(b.ir.anchor===origin.book+'/'+anchor||origin.book==='calculus-with-julia'&&b.ir.anchor===anchor)))throw Error('formula mismatch');
  if(b.digest!==undefined&&!/^[0-9a-f]{64}$/.test(b.digest))throw Error('invalid block digest');
  if(b.kind==='cell'&&!b.source?.trim()&&!b.digest)throw Error('missing cell');
  if(b.kind==='cell'&&b.source!==undefined&&b.digest&&digest(b.source)!==b.digest)throw Error('cell digest mismatch');
  if(b.resource&&!/^(?:[a-zA-Z\d_-]+\/)*[a-zA-Z\d_-]+(?:\.[a-zA-Z\d]+)?$/.test(b.resource))throw Error('unsafe resource');
 }
 const parents=new Map(blocks.map(b=>[b.id,b.parent]));
 const resolved=new Set<string>();
 for(const b of blocks){
  const visited=new Set<string>();
  let p:string|undefined=b.id;
  while(p!==undefined&&!resolved.has(p)){
   if(!ids.has(p))throw Error('unknown parent');
   if(visited.has(p))throw Error('cyclic parent');
   visited.add(p);
   p=parents.get(p);
  }
  for(const id of visited)resolved.add(id);
 }
 return {schema:1,origin,blocks,concepts};
}

// Fingerprint language-invariant anchors and content before attaching a translation.
export function alignmentKey({origin,blocks}:BookChapter){
 return digest(JSON.stringify([origin.book,origin.chapter,origin.revision,blocks.map(b=>
  [b.id,b.kind,b.parent,b.resource,b.kind==='math'||b.kind==='cell'?b.source!==undefined?digest(b.source):b.digest:b.kind==='image'?b.digest:null])]));
}

export function alignTranslation(original:BookChapter,translation:BookChapter){
 if(original.origin.language===translation.origin.language||alignmentKey(original)!==alignmentKey(translation))throw Error('translation mismatch');
 return original.blocks.map((block,i)=>({id:block.id,translation:translation.blocks[i].id}));
}

// Only use these intermediate rows from the local package reader. Preserve
// the original chapter bytes alongside the searchable blocks for re-import.
export function importPackagedChapter(origin:Origin,chapter:{
 path:string;raw:string;sha256:string;blocksSha256:string;blocks:Omit<Block,'ir'>[]
},notation?:Notation){
 const {path,raw,sha256}=chapter;
 if(raw.length>1_000_000||digest(raw)!==sha256||chapter.blocks.length>40_000)throw Error('chapter fingerprint or size');
 if(digest(JSON.stringify([path,sha256,chapter.blocks]))!==chapter.blocksSha256)throw Error('block fingerprint');
 const blocks=chapter.blocks.map(b=>{
  if(b.kind!=='math')return {...b};
  if(!b.source?.trim())throw Error('missing TeX');
  return {...b,ir:mathIR(b.source,origin.book+'/'+origin.chapter+'#'+b.id,{},notation)};
 });
 return {...bookChapter(origin,blocks),document:{path,raw,sha256}};
}

// Data-only interchange subset. It does not evaluate TeX macros or render HTML.
export function importFragment(origin:Origin,format:'html'|'markdown'|'latex'|'ipynb'|'pluto',text:string,notation?:Notation){
 if(text.length>1_000_000)throw Error('fragment budget');
 const blocks:Block[]=[];
 const repeats=new Map<string,number>();
 function add(kind:Kind,source:string,anchor?:string){
  if(!source.trim())return;
  const key=kind+'-'+digest(source).slice(0,20);
  const count=(repeats.get(key)??0)+1;
  repeats.set(key,count);
  const id=anchor??(count>1?key+'-'+count:key);
  const b:Block={id,kind,source};
  if(kind==='math')b.ir=mathIR(source,origin.book+'/'+origin.chapter+'#'+id,{},notation);
  blocks.push(b);
 }
 function markdown(source:string){
  const lines=source.replaceAll('\r\n','\n').split('\n');
  let fence='',body:string[]=[];
  for(const line of lines){
   const trim=line.trim();
   if(fence){
    if(trim===fence){add(fence==='$$'?'math':'cell',body.join('\n'));body=[];fence=''}
    else body.push(line);
   }else if(/^```(?:julia)?$/.test(trim))fence='```';
   else if(trim==='$$')fence='$$';
   else if(/^\$\$.+\$\$$/.test(trim))add('math',trim.slice(2,-2));
   else if(/^#{1,6} /.test(trim))add('heading',trim.replace(/^#+ /,''));
   else add('paragraph',line);
  }
  if(fence)throw Error('unclosed block');
 }
 if(format==='pluto'){
  // Physical order in a .jl file can differ from the reading order. Keep
  // Julia macros as data, including the literal body of Markdown cells.
  const [head,...pieces]=text.replaceAll('\r\n','\n').split(/^# ╔═╡ /m);
  if(!head.startsWith('### A Pluto.jl notebook ###\n')||!pieces.at(-1)?.startsWith('Cell order:\n'))throw Error('Pluto header or order');
  const order=pieces.pop()!.trimEnd().split('\n').slice(1);
  const cells=new Map<string,string>();
  const uuid=/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/;
  for(const piece of pieces){
   const end=piece.indexOf('\n'),id=piece.slice(0,end);
   if(end<0||!uuid.test(id)||cells.has(id))throw Error('Pluto cell id');
   cells.set(id,piece.slice(end+1).trimEnd());
  }
  for(const row of order){
   const id=row.slice(4),source=cells.get(id);
   if(!/^# (?:╟─|╠═)/.test(row)||!source)throw Error('Pluto order');
   cells.delete(id);
   const prose=row.startsWith('# ╟─')&&/^md"/.test(source);
   add(prose?'paragraph':id.startsWith('00000000-0000-0000-0000-00000000000')?'unit':'cell',source,id);
  }
  if(cells.size)throw Error('Pluto missing cell');
 }else if(format==='ipynb'){
  const notebook=JSON.parse(text);
  if(notebook.nbformat!==4||!Array.isArray(notebook.cells))throw Error('notebook version');
  for(const c of notebook.cells){
   if(!c||!(typeof c.source==='string'||Array.isArray(c.source)&&c.source.every((s:unknown)=>typeof s==='string'))||
    c.id!==undefined&&typeof c.id!=='string')throw Error('invalid notebook source');
   const source=Array.isArray(c.source)?c.source.join(''):c.source;
   if(c.cell_type==='code')add('cell',source,c.id);
   else if(c.cell_type==='markdown')markdown(source);
   else throw Error('unsupported notebook cell');
  }
 }else if(format==='markdown')markdown(text);
 else if(format==='latex'){
  // A sequence of labelled display equations, as in the Diffy Qs selection.
  for(const line of text.trim().split(/\r?\n(?=\\label\{)/)){
   const m=/^\\label\{([\w:-]+)\}\\\[([\s\S]+)\\\]$/.exec(line.trim());
   if(!m)throw Error('expected labelled display');
   add('math',m[2],m[1]);
  }
 }else if(format==='html'){
  for(const node of parseFragment(text).childNodes){
   if(!('tagName' in node)){if('value' in node&&node.value.trim())throw Error('missing block');continue}
   const kind=new Map<string,Kind>([['pre','cell'],['p','paragraph'],['h2','heading'],['math','math']]).get(node.tagName);
   if(!kind||node.childNodes.some(c=>!('value' in c)))throw Error('unsupported markup');
   add(kind,node.childNodes.map(c=>'value' in c?c.value:'').join(''),node.attrs.find(a=>a.name==='id')?.value);
  }
 }else throw Error('unknown adapter');
 return bookChapter(origin,blocks);
}
