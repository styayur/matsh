import {readFileSync} from 'node:fs';
import {parseFragment,type DefaultTreeAdapterMap} from 'parse5';
import {linearAlgebra} from '@/library/linear-algebra';

type Node=DefaultTreeAdapterMap['node'];
// Search the literal MathJax source, including unwrapped display environments.
// Keep the book's own anchors. Never reserialize the HTML or evaluate the scripts.
const formulas=/\$\$[\s\S]*?\$\$|\$[^$]+\$|\\\([\s\S]*?\\\)|\\\[[\s\S]*?\\\]|\\begin\{([\w*]+)\}[\s\S]*?\\end\{\1\}/g;

export function GET(){
 const rows:string[][]=[];
 for(const {route,title} of linearAlgebra.chapters){
  const rel=route.endsWith('/')?route+'index.html':route;
  const html=readFileSync('public/'+rel,'utf8');
  const main=html.match(/<article\b[^>]*>([\s\S]*?)<\/article>/);
  if(!main)throw Error('Missing chapter body '+route);
  let anchor='main-content',segment='';
  function flush(){
   const text=segment.replace(/\s+/g,' ').trim();
   if(text)rows.push([route,title.zh,anchor,'',text]);
   for(const [tex] of segment.matchAll(formulas))rows.push([route,title.zh,anchor,'tex',tex]);
   segment='';
  }
  function index(node:Node){
   if('value' in node){segment+=node.value;return}
   if('tagName' in node){
    if(['script','style','iframe','template','noscript'].includes(node.tagName))return;
    const cls=node.attrs.find(a=>a.name==='class')?.value??'';
    if(cls.split(/\s+/).includes('headerlink'))return;
    const id=node.attrs.find(a=>a.name==='id')?.value;
    if(id&&/^[\w:-]+$/.test(id)){flush();anchor=id}
   }
   if('childNodes' in node)node.childNodes.forEach(index);
   if('tagName' in node&&/^(p|div|pre|li|br|h[1-6])$/.test(node.tagName))segment+=' ';
  }
  index(parseFragment(main[1]));flush();
 }
 return Response.json(rows);
}
