import {active,read,hash,save} from './audit.mjs';
import {prepare} from './edit.mjs';
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
const folder='.cache/corpus';
mkdirSync(folder,{recursive:true});
const pandoc=args=>execFileSync('pandoc',args,{encoding:'utf8'}).split(/\r?\n/)[0];
const version=pandoc(['--version']);
const args=['-f','markdown-yaml_metadata_block-smart-raw_tex-raw_html','-t','html5','--katex','--syntax-highlighting=none','--wrap=none','--preserve-tabs'];
const bib=JSON.parse(execFileSync('pandoc',['-f','biblatex','-t','csljson'],{input:read('upstream/quarto/references.bib'),encoding:'utf8'}));
const log={version,args,documents:{}};
for(const file of [...active,'_common_code.qmd']){
 for(const lang of ['en','zh']){
 const key=lang+'-'+file.replace('/','-');
 const edits=[];
 let text=prepare(file,lang,read((lang==='en'?'upstream/quarto/':'zh/')+file),edits);
 if(file==='references.qmd'){
  text+='\n'+bib.map(r=>'::: {#ref-'+r.id.replaceAll('/','-')+'}\n'+[r.author?.map(a=>[a.given,a.family,a.literal].filter(Boolean).join(' ')).join(', '),r.title,r.publisher,r.issued?.['date-parts']?.[0]?.[0],r.URL&&r.id!=='Apostol'?'<'+r.URL+'>':null,r.note].filter(Boolean).join(' · ')+'\n:::\n').join('\n');
 }
 const id=hash([version,...args,text].join('\n'));
 let html;
 try{html=readFileSync(folder+'/'+id,'utf8')}catch{
  html=execFileSync('pandoc',args,{input:text,encoding:'utf8',maxBuffer:16e6}).replaceAll('\r','');
  writeFileSync(folder+'/'+id,html);
 }
 const cells=[...text.matchAll(/^```\{\.julia #cell-(\d+) .*?\}\n([\s\S]*?)^```\s*$/gm)];
 const blocks=Array.from(html.matchAll(/<pre id="cell-(\d+)"/g));
 if(cells.length!==blocks.length)console.log('cell mismatch',key,cells.length,blocks.length,cells.filter(c=>!blocks.some(b=>b[1]===c[1])).map(c=>c[1]));
 writeFileSync(folder+'/'+key+'.html',html);
 log.documents[key]={id,edits};
 }
}
save(folder+'/log.json',log);
