import {formulaAudit,verifyRenderedFormulas} from '../universalia/formula-audit.mjs';
const auditFormulas=formulaAudit();
import {bookChapter,alignmentKey,importFragment} from '../../src/universalia/book-ir.ts';
import {concepts,otherSections} from '../../src/universalia/concepts.ts';
const registry=[];
function register(doc){
 const counts={};
 for(const block of doc.blocks)counts[block.kind]=(counts[block.kind]??0)+1;
 registry.push({origin:doc.origin,key:alignmentKey(doc),concepts:doc.concepts,counts});
}
const conceptsAt=route=>concepts.filter(c=>c.route===route||otherSections[c.id]?.includes(route)).map(c=>c.id);
import {readFileSync,writeFileSync,readdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {textbooks,chapter,elements,selectEditions} from '../../src/library/editions.ts';
import {mathIR,operators} from '../../src/universalia/ir.ts';
import {requireLibrary} from '../universalia/gates.mjs';
const sha=data=>createHash('sha256').update(data).digest('hex');
const json=path=>JSON.parse(readFileSync(path,'utf8'));
const pinned=json('books/editions.lock.json');
// node scripts/book/verify-editions.mjs --pin   records the fingerprint of each newly
// imported edition instead of refusing to check it; it is the only way a build can
// later prove that a page, a formula or an image has not moved since it was reviewed.
const pin=process.argv.includes('--pin');
const fresh=new Set(),restamped=new Set();
const report=[];
const read=path=>readFileSync('dist/'+path,'utf8');
const catalog=JSON.parse(read('volumes.json')).volumes;
const original=json('books/julia/index.json').filter(p=>p.kind!=='setup');
assert.equal(original.length,73);
const calculus=catalog.find(v=>v.metadata.id==='calculus-with-julia').metadata;
const selection=json('books/diffyqs/selection.json');
for(const b of selection.blocks){
 const origin={book:selection.id,chapter:b.anchor,language:'en',license:selection.license,source:b.source,revision:selection.revision};
 const doc=importFragment(origin,'latex','\\label{'+b.anchor+'}\\['+b.tex+'\\]');
 assert.equal(doc.blocks[0].source,b.tex);
 register(doc);
}
for(const p of original){
 const doc=JSON.parse(read('documents/'+p.slug+'.json'));
 for(const language of ['en','zh']){
  assert.equal(sha(readFileSync('books/julia/'+language+'/'+p.slug+'.html')),doc[language].sha256);
  assert(doc[language].units.length>0);
  const origin={book:calculus.id,chapter:p.slug,language,source:p.file,revision:calculus.revision,license:calculus.license};
  const blocks=doc[language].units.map(u=>{
   if(u.ir)return {id:u.id,kind:'math',source:u.ir.source,ir:u.ir};
   if(u.code)return {id:u.id,kind:'cell',digest:u.digest};
   const kind=['paragraph','definition','theorem','proof','example','solution','image','figure','table'].includes(u.kind)?u.kind:u.kind==='question'?'exercise':'unit';
   return {id:u.id,kind};
  });
  register(bookChapter(origin,blocks,conceptsAt('read/'+p.slug+'/')));
 }
}
report.push({id:'calculus-with-julia',chapters:original.length,coverage:{en:original.length,zh:original.length}});
const targets=new Set(),links=[],assets=new Set();
for(const b of textbooks){
 const {manifest:m,sections,coverage}=b;
 let expected=pinned[m.id];
 if(!expected){
  // --pin records the fingerprint of a newly imported edition so that every later
  // build proves the pages, formulas and images are still the ones that were checked.
  // Without it an unlisted edition is a regression, not something to silently accept.
  assert(pin,'Unreviewed edition '+m.id);
  fresh.add(m.id);
  expected={pages:sections.length,formulas:0,images:0,linkedImages:0};
 }
 const manifestSha=sha(readFileSync('books/'+m.id+'/manifest.json'));
 // A deliberate re-import changes the manifest fingerprint: only --pin may accept that,
 // and it then re-records the edition's whole fingerprint instead of comparing it.
 const restamp=pin&&expected.manifest!==undefined&&manifestSha!==expected.manifest;
 if(!restamp){
  if(expected.manifest!==undefined)assert.equal(manifestSha,expected.manifest);
  assert.equal(sections.length,expected.pages);
 }
 const entry=catalog.find(v=>v.metadata.id===m.id);
 assert.deepEqual(entry.chapters,sections);
 const stats={id:m.id,revision:m.revision,chapters:sections.length,coverage,formulas:0,images:0,external:0,exercises:0,
  structures:{complete:0,partial:0,unsupported:0},changes:0};
 const search=[],structures=[];
 for(const [i,s] of sections.entries()){
  const doc=chapter(b,i,m.original);
  stats.changes+=doc.changes.length;
  const originals=[],blocks=[];
  const origin={book:m.id,chapter:s.id,language:m.original,source:s.file,license:m.license,revision:m.revision};
  let formulas=0,images=0;
  for(const [tag,a] of elements(doc.tree)){
   if(tag==='math'){
    formulas++;
    const ir=mathIR(a.tex,m.id+'/'+s.id+'#'+a.id,{},{book:m.id,macros:doc.macros});
    originals.push(a);
    blocks.push({id:a.id,kind:'math',source:a.tex,ir});
    auditFormulas.record(m,s,ir);
    stats.structures[ir.status]++;
    if(ir.status==='complete')structures.push([s.route,a.id,a.tex,operators(ir.tree).join(' '),ir.dependencies]);
    search.push([s.route,s.editions[m.original].title,a.id,'tex',a.tex]);
   }
   if(tag!=='math'&&a.id){
    const kind=['paragraph','heading','exercise','figure','image'].includes(a.kind)?a.kind:'unit';
    blocks.push({id:a.id,kind,digest:tag==='img'?sha(a.src):undefined});
   }
   if(tag==='img'){
    const resource=m.resources[a.src];
    if(resource.external){stats.external++;continue}
    images++;
    assert(resource.license&&resource.sha256);
    const file=resource.name;
    if(!assets.has(file)){
     assert.match(file,/^[a-f0-9]{64}\.(?:png|svg|jpe?g)$/);
     const bytes=readFileSync('dist/texts/'+file);
     assert.equal(sha(bytes),file.split('.')[0]);
     if(file.endsWith('.png'))assert.equal(bytes.subarray(-8).toString('hex'),'49454e44ae426082',file);
     if(file.endsWith('.jpg'))assert.equal(bytes.subarray(-2).toString('hex'),'ffd9',file);
     assets.add(file);
    }
   }
   if(a.kind==='exercise')stats.exercises++;
  }
  register(bookChapter(origin,blocks,conceptsAt(s.route)));
  function prose(n,label){
   if(typeof n==='string')return n;
   const [tag,a,...children]=n;
   const text=tag==='math'?a.tex:children.map(c=>prose(c,label)).join('');
   if(['heading','paragraph'].includes(a.kind)&&text.trim())search.push([s.route,label,a.id,'text',text.trim()]);
   return text;
  }
  assert(doc.tree.map(n=>prose(n,s.editions[m.original].title)).join('').trim().length>100,s.id);
  // A published Chinese edition is indexed in its own words: the anchors are identical to
  // the original by construction, so a Chinese query lands on the same place of the page.
  if(s.editions.zh)chapter(b,i,'zh').tree.map(n=>prose(n,s.editions.zh.title));
  stats.formulas+=formulas;stats.images+=images;
  for(const lang of ['en','zh-CN','bilingual']){
   const route='/matsh/'+lang+'/'+s.route;
   const page=read(lang+'/'+s.route+'index.html');
   const articles=[...page.matchAll(/<article\b[^>]*data-edition="(en|zh)"[^>]*>([\s\S]*?)<\/article>/g)];
   assert.deepEqual(articles.map(a=>a[1]),selectEditions(s.editions,lang),route);
   targets.add(route);
   for(const [j,[,edition,content]] of articles.entries()){
    // A Chinese edition may order its formulas differently; the English one must not.
    verifyRenderedFormulas(content,originals,j?'alt-':'',edition!=='zh');
    assert(!/<(?:script|iframe|object|embed|style|form)\b|<[^>]*\son\w+=/i.test(content),route);
    assert.equal((content.match(/<math\b/g)??[]).length,formulas,route);
    assert.equal((content.match(/<img\b/g)??[]).length,images,route);
    for(const [,src] of content.matchAll(/<img [^>]*src="([^"]+)"/g))assert(assets.has(src.replace(/^\/matsh\/texts\//,'')),src);
    for(const [,id] of content.matchAll(/ id="([\w-]+)"/g)){
     const key=route+'#'+id;
     assert(!targets.has(key),key);
     targets.add(key);
    }
    for(const [,href] of content.matchAll(/<a [^>]*href="([^"]+)"/g)){
     if(href.startsWith('#')||href.startsWith('/matsh/'))links.push([route,href.startsWith('#')?route+href:href]);
     else assert.match(href,/^(https?:|mailto:)/);
    }
   }
  }
 }
 if(fresh.has(m.id)||restamp)pinned[m.id]={manifest:manifestSha,pages:sections.length,
  formulas:stats.formulas,images:stats.images,linkedImages:stats.external};
 if(restamp)restamped.add(m.id);
 else{
  assert.equal(stats.formulas,expected.formulas);
  assert.equal(stats.images,expected.images);
  assert.equal(stats.external,expected.linkedImages);
 }
 report.push(stats);
 writeFileSync('dist/'+m.id+'-search.json',JSON.stringify(search));
 writeFileSync('dist/'+m.id+'-structures.json',JSON.stringify(structures));
}
for(const [from,to] of links)assert(targets.has(to),from+' → '+to);
assert.deepEqual([...assets].sort(),readdirSync('dist/texts').sort());
assert.deepEqual(textbooks.map(b=>b.manifest.id).sort(),Object.keys(pinned).sort());
const audit={schema:2,books:report,assets:assets.size,links:links.length};
requireLibrary(report);
writeFileSync('dist/editions-audit.json',JSON.stringify(audit,null,2)+'\n');
writeFileSync('dist/formula-audit.json',JSON.stringify(auditFormulas.report()));
writeFileSync('dist/book-ir.json',JSON.stringify({schema:1,chapters:registry}));
if(fresh.size||restamped.size){
 const {execSync}=await import('node:child_process');
 const listed=execSync('git ls-files books/editions.lock.json',{encoding:'utf8'}).trim();
 // A build never rewrites the versioned lock file: --pin is the deliberate act of
 // recording an edition, and it says so on the console for the diff to be reviewed.
 assert(!listed||pin,'books/editions.lock.json is tracked; update it deliberately, not from a build');
 if(listed)console.log('updating the tracked books/editions.lock.json');
 writeFileSync('books/editions.lock.json',JSON.stringify(
  Object.fromEntries(Object.entries(pinned).sort(([a],[b])=>a<b?-1:1)),null,1)+'\n');
 console.log('pinned', [...fresh].join(', '));
 if(restamped.size)console.log('restamped', [...restamped].join(', '));
}
console.log(audit);
