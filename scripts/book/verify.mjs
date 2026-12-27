import {readFileSync,writeFileSync,statSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {gzipSync} from 'node:zlib';
import {parseFragment} from 'parse5';
import assert from 'node:assert/strict';
const pages=JSON.parse(readFileSync('books/julia/index.json'));
const read=f=>readFileSync('dist/'+f,'utf8');
const report=[];
const missing=[];
for(const lang of ['en','zh-CN','bilingual']){
 const routes=new Map();
 const local=[];
 const search=JSON.parse(read(lang+'/book-index.json'));
 for(const p of pages){
  const path='/matsh/'+lang+'/read/'+p.slug+'/';
  const html=read(path.slice(7)+'index.html');
  const ids=new Set(['main']);
  routes.set(path,ids);
  const row={lang,slug:p.slug,bytes:Buffer.byteLength(html),gzip:gzipSync(html).length,formulas:0,cells:0,links:0,images:0};
  const bodies=Array.from(html.matchAll(/<article\b[^>]*class="book-body"[^>]*>([\s\S]*?)<\/article>/g),m=>m[1]);
  assert.equal(bodies.length,lang==='bilingual'?2:1,path);
  function scan(n){
   const props=Object.fromEntries((n.attrs??[]).map(a=>[a.name,a.value]));
   if(props.id){
    assert(!ids.has(props.id),'Duplicate '+path+props.id);
    ids.add(props.id);
   }
   if(n.tagName==='math'){row.formulas++;return}
   if(n.tagName==='pre'&&props.class==='julia')row.cells++;
   if(n.tagName==='img'){
     assert(/^\/matsh\/cwj\/[a-f0-9]{64}\.(?:gif|png)$/.test(props.src));
     const bytes=readFileSync('dist/'+props.src.slice(7));
     assert.equal(createHash('sha256').update(bytes).digest('hex'),props.src.split('/').at(-1).split('.')[0]);
     row.images++;
   }
   if(n.tagName==='a'){
    const url=new URL(props.href,'https://offline.test'+path);
    assert(['http:','https:'].includes(url.protocol));
    if(url.hostname==='offline.test')local.push([path,url.pathname,decodeURIComponent(url.hash.slice(1))]);
    row.links++;
   }
   for(const child of n.childNodes??[])scan(child);
  }
  for(const body of bodies){
   assert(!/<(?:script|iframe|object|embed)\b/.test(body),path);
   scan(parseFragment(body));
  }
  const langs=lang==='bilingual'?['en','zh']:[lang==='en'?'en':'zh'];
  for(const [key,k] of [['cells','cells'],['formulas','formulas'],['images','plots']]){
    assert.equal(row[key],langs.reduce((sum,l)=>sum+p[l][k],0),path+' '+key);
  }
  report.push(row);
 }
 const practice=read(lang+'/practice/index.html');
 const targets=Array.from(practice.matchAll(/href="([^"]+\/read\/[^"]+)#(question-\d+)"/g));
 assert.equal(targets.length,pages.reduce((n,p)=>n+p.en.questions,0));
 assert.equal(new Set(targets.map(match=>match[0])).size,targets.length);
 for(const [,route,id] of targets)local.push(['practice',route,id]);
 for(const [slug,,id] of search)local.push(['index','/matsh/'+lang+'/read/'+slug+'/',id]);
 for(const [from,to,id] of local)if(!routes.has(to)||(id&&!routes.get(to).has(id)))missing.push({from,to,id});
}
const images=JSON.parse(readFileSync('docs/corpus/outputs.json'));
for(const image of images)assert(statSync('dist/cwj/'+image.name).size>0);
writeFileSync('dist/book-audit.json',JSON.stringify({pages:report,missing},null,2));
console.log('Book pages',report.length,'largest gzip',Math.max(...report.map(r=>r.gzip)),'broken local links',missing.length,missing.slice(0,6));
assert.equal(missing.length,0);
