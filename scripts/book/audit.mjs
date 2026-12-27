import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync,readdirSync,mkdirSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {resolve,join} from 'node:path';
import assert from 'node:assert/strict';
import {parse} from 'yaml';

export const root=resolve(process.argv[2] || process.env.MATSH_BOOK || 'source-not-configured');
export const read=file=>readFileSync(join(root,file),'utf8').replace(/^\uFEFF/,'');
export const hash=data=>createHash('sha256').update(data).digest('hex');
export const save=(path,data)=>writeFileSync(path,JSON.stringify(data,null,2)+'\n');
export const rev='9916ae48a3ea873d47d9c50b9bad3439af3de409';
export const link='https://github.com/jverzani/CalculusWithJuliaNotes.jl/blob/'+rev+'/quarto/';
const git=(...args)=>execFileSync('git',['-C',join(root,'upstream'),...args],{encoding:'utf8'}).trim();
assert.equal(git('rev-parse','HEAD'),rev);
assert.equal(git('status','--porcelain','--untracked-files=no'),'');
const inventory={};
const record=(name,category)=>{
 const bytes=readFileSync(join(root,name));
 return inventory[name]={category,bytes:bytes.length,sha256:hash(bytes)};
};
for(const name of git('ls-files','-z').split('\0').filter(Boolean)){
 const category=name.endsWith('.qmd')?'quarto':/\.(?:jpe?g|png(?:-large)?|gif|svg)$/i.test(name)?'image':name.includes('_extensions/')?'extension':'support';
 record('upstream/'+name,category);
}
for(const name of readdirSync(join(root,'zh'),{recursive:true,withFileTypes:true})){
 if(!name.isFile()) continue;
 const path=join(name.parentPath,name.name).slice(root.length+1).replaceAll('\\','/');
 if(path.includes('/.localmt/'))continue;
 const en=inventory[path.replace(/^zh\//,'upstream/quarto/')];
 if(en||/^zh\/(?:pdf_preamble\.tex|pdf_compat\.lua|LICENSE)$/.test(path))record(path,en?.category??'support');
}
assert.equal(inventory['upstream/LICENSE'].sha256,inventory['zh/LICENSE'].sha256);
const contents=prefix=>{
 const doc=parse(read(prefix+'/_quarto.yml'));
 assert.equal(doc.version,'0.27');
 return doc.book.chapters.flatMap(row=>typeof row==='string'?[row]:[row.part,...row.chapters].filter(s=>s.endsWith('.qmd')));
};
export const active=contents('upstream/quarto');
assert.deepEqual(active,contents('zh'));
assert.equal(active.length,73);
const review=JSON.parse(read('reports/reviews.json'));
const mapping=read('reports/mapping.tsv').trimEnd().split(/\r?\n/).slice(1).map(line=>line.split('\t'));
export const sources={};
for(const [file,scope,en,zh,status] of mapping){
 assert.equal(inventory['upstream/quarto/'+file]?.sha256,en,file);
 assert.equal(inventory['zh/'+file]?.sha256,zh,file);
 assert.equal(active.includes(file),scope==='主书',file);
 const alias=status==='符号链接';
 if(!alias)for(const key of ['数学','语言']){
   const assessment=review[file][key];
   assert(assessment.sha256===zh&&assessment['结论']==='通过'&&assessment['上游']===rev,file);
 }
 const kind=active.includes(file)?file==='index.qmd'?'preface':file==='references.qmd'?'bibliography':!file.includes('/')?'part':file.startsWith('misc/')?'appendix':'chapter':alias?'alias':file==='_common_code.qmd'?'setup':file.includes('test_files/')?'test':'outside';
 sources[file]={kind,en,zh,reviewHashMatched:!alias};
}
assert.equal(Object.keys(sources).length,112);
const outputs=JSON.parse(read('reports/html-manifest.json'))['文件清单'];
for(const [name,row] of Object.entries(outputs))assert.equal(record('deliverables/html/'+name,'reference-build').sha256,row.SHA256,name);
const images=Object.entries(inventory).filter(([f,r])=>r.category==='image'&&f.startsWith('upstream/'));
const risks=read('reports/licenses.txt').split(/\r?\n/);
const decisions=images.map(([f,r])=>{
 const path=f.slice('upstream/quarto/'.length);
 const match=risks.find(line=>line.includes(' quarto/'+path+' |'));
 return {path,sha256:r.sha256,source:link+encodeURI(path),decision:'link-only',reason:match?.split(' | ').at(-1)??'No verified grant for this asset'};
});
mkdirSync('docs/corpus',{recursive:true});
save('docs/corpus/source.json',{rev,version:'0.27',active,sources,inventory:Object.fromEntries(Object.entries(inventory).sort(([a],[b])=>a<b?-1:1))});
save('docs/corpus/images.json',decisions);
console.log('Audit',Object.keys(inventory).length,'assets',images.length,'image paths',Object.keys(outputs).length,'verified build files',Object.values(sources).reduce((a,r)=>{a[r.kind]=(a[r.kind]||0)+1;return a},{}));
