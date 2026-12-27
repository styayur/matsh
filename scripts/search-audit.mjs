import {readFileSync as read,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';

const entries=JSON.parse(read('dist/search-index.json'));
const catalog=JSON.parse(read('dist/library.json'));
const volumes=JSON.parse(read('dist/volumes.json'));
const report={terms:entries.length,topics:catalog.index.length,links:0,byKind:{}};
for(const item of entries)report.byKind[item.kind]=(report.byKind[item.kind]??0)+1;
for(const lang of ['zh-CN','en','bilingual']){
 const root='https://offline.test/matsh/'+lang+'/';
 const ids=new Map();
 function check(path){
  const url=new URL(path,root);
  assert(url.href.startsWith(root),'non-local search target');
  const file='dist/'+url.pathname.slice(7).replace(/\/?$/,'/')+'index.html';
  if(!ids.has(file))ids.set(file,new Set(Array.from(read(file,'utf8').matchAll(/ id="([^"]+)"/g),m=>m[1])));
  if(url.hash)assert(ids.get(file).has(decodeURIComponent(url.hash.slice(1))),path);
  report.links++;
 }
 for(const item of entries)check(item.href);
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
    if(link.href.startsWith(root)&&!link.pathname.endsWith('.json'))check(link.href);
  }
 }
}
writeFileSync('dist/search-audit.json',JSON.stringify(report,null,2)+'\n');
console.log('Checked search and navigation links',report);
