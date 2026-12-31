import {readFileSync as read,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';

const entries=JSON.parse(read('dist/search-index.json'));
const catalog=JSON.parse(read('dist/library.json'));
const volumes=JSON.parse(read('dist/volumes.json'));
const interactiveIndex=JSON.parse(read('dist/linear-algebra-search.json'));
const shared='https://offline.test/matsh/linear-algebra/';
const chapterRoutes=volumes.volumes.find(v=>v.metadata.id==='linear-algebra').chapters.map(c=>c.route);
assert.equal(chapterRoutes.length,55);
assert.deepEqual(new Set(interactiveIndex.map(row=>row[0])),new Set(chapterRoutes));
assert.deepEqual(catalog.books.find(b=>b.id==='linear-algebra').sections.map(c=>c.route),chapterRoutes);
const report={terms:entries.length,topics:catalog.index.length,links:0,byKind:{}};
for(const item of entries)report.byKind[item.kind]=(report.byKind[item.kind]??0)+1;
for(const lang of ['zh-CN','en','bilingual']){
 const root='https://offline.test/matsh/'+lang+'/';
 const ids=new Map();
 function check(path){
  const url=new URL(path,path.startsWith('linear-algebra/')?new URL('../',root):root);
  const interactive=url.href.startsWith(shared);
  assert(url.href.startsWith(root)||interactive,'non-local search target');
  const target=url.pathname.slice('/matsh/'.length);
  const file='dist/'+(interactive&&target.endsWith('.html')?target:target.replace(/\/?$/,'/')+'index.html');
  if(!ids.has(file))ids.set(file,new Set(Array.from(read(file,'utf8').matchAll(/ id="([^"]+)"/g),m=>m[1])));
  if(url.hash)assert(ids.get(file).has(decodeURIComponent(url.hash.slice(1))),path);
  report.links++;
 }
 for(const item of entries)check(item.href);
 for(const row of interactiveIndex)check(row[0]+'#'+row[2]);
 for(const b of catalog.books)for(const section of b.sections)check(section.route);
 for(const b of volumes.volumes)for(const chapter of b.chapters){
  check(chapter.route);
  if(chapter.prerequisite)check(chapter.prerequisite);
 }
 for(const page of ['','practice/','library/','learn/','chapters/']){
  const html=read('dist/'+lang+'/'+page+'index.html','utf8');
  assert(!html.includes('class="katex-error"'));
  for(const [,href] of html.matchAll(/<a [^>]*?href="([^"]+)"/g)){
    const link=new URL(href,root+page);
    if((link.href.startsWith(root)||link.href.startsWith(shared))&&!link.pathname.endsWith('.json'))check(link.href);
  }
 }
}
writeFileSync('dist/search-audit.json',JSON.stringify(report,null,2)+'\n');
console.log('Checked search and navigation links',report);
