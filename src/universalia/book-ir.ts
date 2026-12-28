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
  if(b.kind==='math'&&(!b.ir||!b.source?.trim()||b.ir.source!==b.source||!b.ir.anchor.endsWith('#'+b.id)))throw Error('formula mismatch');
  if(b.kind==='cell'&&!b.source&&!b.digest)throw Error('missing cell');
  if(b.resource&&!/^(?:[a-zA-Z\d_-]+\/)*[a-zA-Z\d_-]+(?:\.[a-zA-Z\d]+)?$/.test(b.resource))throw Error('unsafe resource');
 }
 for(const b of blocks)if(b.parent&&!ids.has(b.parent))throw Error('unknown parent');
 return {schema:1,origin,blocks,concepts};
}

// Fingerprint language-invariant anchors and content before attaching a translation.
export function alignmentKey({origin,blocks}:BookChapter){
 return digest(JSON.stringify([origin.book,origin.chapter,origin.revision,blocks.map(b=>
  [b.id,b.kind,b.parent,b.resource,b.kind==='math'||b.kind==='cell'?b.digest??digest(b.source!):null])]));
}

// Data-only interchange subset. It does not evaluate TeX macros or render HTML.
export function importFragment(origin:Origin,format:'html'|'markdown'|'latex'|'ipynb',text:string,notation?:Notation){
 if(text.length>1_000_000)throw Error('fragment budget');
 const blocks:Block[]=[];
 function add(kind:Kind,source:string,anchor?:string){
  if(!source.trim())return;
  const id=anchor||kind+'-'+digest(source).slice(0,20);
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
 if(format==='ipynb'){
  const notebook=JSON.parse(text);
  if(notebook.nbformat!==4||!Array.isArray(notebook.cells))throw Error('notebook version');
  for(const c of notebook.cells){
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
