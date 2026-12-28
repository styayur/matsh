// Compare publisher HTML with the stored tree, without running the converter or renderer.
import {parse} from 'parse5';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {corrections} from './review.mjs';

const sha=s=>createHash('sha256').update(s).digest('hex');
const normalized=s=>s.replace(/\s+/g,' ').trim();
const structural=/^(?:h[1-6]|p|table|td|li|pre|code|figure|figcaption|details|summary|img)$/;
const ignored=new Set(['script','style','footer','nav','template','iframe','object','button']);
for(const id of ['ims','random']){
 const {chapters}=JSON.parse(readFileSync('books/'+id+'/manifest.json'));
 let total=0,math=0;
 for(const {file,id:slug,upstream,digest} of chapters){
  const path=id+'/'+file;
  const html=readFileSync('.cache/upstream/'+path,'utf8');
  assert.equal(sha(html),upstream,path);
  const data=readFileSync('books/'+id+'/en/'+slug+'.json','utf8');
  assert.equal(sha(data),digest,path);
  const doc=JSON.parse(data);
  const source=[],actual=[],labels=[];
  let link=0;
  function visit(n,active=false){
   const tag=n.tagName,attr=k=>n.attrs?.find(a=>a.name===k)?.value;
   if(ignored.has(tag)||['map','latex'].includes(attr('class')))return '';
   if(tag==='img'&&attr('src')?.includes('icons/'))return '';
   active ||= tag===(id==='ims'?'main':'body');
   if(active&&structural.test(tag))source.push(tag);
   if(active&&n.nodeName==='#text'){
    let text=n.value;
    for(const [before,after] of corrections[file]??[])text=text.replaceAll(before,after);
    return text;
   }
   const s=(n.childNodes??[]).map(c=>visit(c,active)).join('');
   if(active&&tag==='a')labels.push(normalized(s));
   return s;
  }
  function extract(n){
   if(typeof n==='string')return n;
   const [tag,a,...children]=n;
   if(structural.test(tag))actual.push(tag);
   if(tag==='math'){
    math++;
    return a.display?'\\['+a.tex+'\\]':'\\('+a.tex+'\\)';
   }
   const s=children.map(extract).join('');
   // Source cross references with empty labels are numbered at import.
   if(tag==='a'&&!labels[link++]&&a.page)return '';
   return s;
  }
  const a=normalized(visit(parse(html))),b=normalized(doc.tree.map(extract).join(''));
  assert.deepEqual(actual,source,path);
  assert.equal(link,labels.length,path);
  if(a!==b){
   let i=0;
   while(a[i]===b[i])i++;
   throw Error(path+' @'+i+' '+JSON.stringify([a.slice(i-20,i+65),b.slice(i-20,i+65)]));
  }
  total+=a.length;
 }
 console.log(id,chapters.length,'pages',total,'normalized characters',math,'math objects');
}
