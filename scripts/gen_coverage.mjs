
import {readFileSync,writeFileSync,readdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {parseFragment} from 'parse5';
function prose(n){
 if(n.tagName==='pre'||n.tagName==='code'||/^h\d$/.test(n.tagName))return '';
 if(n.nodeName==='#text')return n.value;
 return (n.childNodes??[]).map(prose).join('');
}
const read=f=>readFileSync(f,'utf8').replaceAll('\r\n','\n');
const index=JSON.parse(read('books/julia/index.json'));
const {active,sources,rev}=JSON.parse(read('docs/corpus/source.json'));
const parts=JSON.parse(read('src/data/chapters.ts').split('PartEntry[] = ')[1].split(' as unknown')[0]);
const mapped=parts.flatMap(p=>p.chapters.map(c=>({...c,scope:p.scope})));
const experiments=new Set(readdirSync('src/data/exp').filter(f=>f.endsWith('.ts')).flatMap(f=>
 [...read('src/data/exp/'+f).matchAll(/chapterId:\s*'([^']+)'/g)].map(m=>m[1])));
const totals={formulas:0,display:0,cells:0,examples:0,questions:0,definitions:0,theorems:0};
assert.deepEqual(index.filter(p=>p.kind!=='setup').map(p=>p.file),active);
const docs=index.map(page=>{
 let english;
 for(const lang of ['en','zh']){
  const html=read('books/julia/'+lang+'/'+page.slug+'.html');
  const meta=page[lang];
  assert.equal(createHash('sha256').update(html).digest('hex'),meta.sha256);
  assert.equal((html.match(/class="julia"/g)||[]).length,meta.cells);
  assert.equal((html.match(/class="math (?:inline|display)"/g)||[]).length,meta.formulas);
  const body=html.replace(/<div class="editorial">[\s\S]*?<\/div>/g,'');
  const formulas=Array.from(body.matchAll(/class="math (?:inline|display)">([\s\S]*?)<\/span>/g),m=>m[1]);
  assert.equal(formulas.length,meta.formulas-meta.editorialFormulas);
  if(lang==='en')english=formulas;
  else assert.deepEqual(formulas,english,page.file);
  if(page.kind==='chapter'||page.kind==='appendix'){
    const text=prose(parseFragment(body)).trim();
    assert(text.length>300,page.file);
    if(lang==='zh')assert(/[\u4e00-\u9fff]{2}/.test(text),page.file);
  }
 }
 const row={file:page.file,kind:page.kind,slug:page.slug,en:page.en.sha256,zh:page.zh.sha256};
 for(const k of Object.keys(totals)){
   row[k]=k==='formulas'?english.length:page.en[k];
   if(page.kind!=='setup')totals[k]+=row[k];
 }
 return row;
});
const chapters=mapped.map(({id,file,order,scope})=>{
 const page=docs.find(d=>d.file===file);
 assert.equal(Boolean(page),scope==='active');
 const source=sources[file];
 assert(source?.en&&source?.zh&&source.reviewHashMatched);
 return {id,file,order,scope,hasExperiment:experiments.has(id),source:{en:source.en,zh:source.zh},
  bodyPublished:Boolean(page),coverageStatus:page?'paired-static-body':'outside-build-source-only',
  provenance:{upstream:'Calculus with Julia 0.27 · John Verzani · '+rev,translation:'styayur · unofficial',license:'MIT with explicit external exclusions · NOTICE',figuresExcluded:true}};
});
const report={_meta:{
 artifact:'Corpus · G05',totalChapters:chapters.length,activeChapters:chapters.filter(r=>r.scope==='active').length,
 outsideChapters:chapters.filter(r=>r.scope==='outside').length,withExperiment:experiments.size,
 zhTranslated:chapters.filter(c=>sources[c.file].reviewHashMatched).length,enPresent:chapters.length,
 bodyPublished:chapters.filter(c=>c.bodyPublished).length,upstreamChecked:true,
 siteModel:'bodyPublished denotes inclusion in the static reader. Production deployment is verified separately. Original independent images excluded. Generated Julia plots counted separately.',
 officialEntries:active.length,chaptersAndAppendices:docs.filter(p=>['chapter','appendix'].includes(p.kind)).length,
 counting:'English occurrence counts, excluding setup and formulas in editorial notes. Examples and questions count singular heading labels only. No claim of independently verified solutions.',
 totals},chapters,documents:docs};
writeFileSync(process.argv[2]||'docs/chapter-coverage.json',JSON.stringify(report,null,2)+'\n');
console.log(report._meta);
