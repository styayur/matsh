import './convert.mjs';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {posix as path} from 'node:path';
import {parseFragment,serialize} from 'parse5';
import assert from 'node:assert/strict';
import {active,hash,read,save,link,sources} from './audit.mjs';

const cache='.cache/corpus/';
const log=JSON.parse(readFileSync(cache+'log.json','utf8'));
const library='books/julia/';
const bodies=[...active,'_common_code.qmd'];
const mapped=JSON.parse(readFileSync('src/data/chapters.ts','utf8').split('PartEntry[] = ')[1].split(' as unknown')[0]).flatMap(p=>p.chapters);
const slug=f=>mapped.find(c=>c.file===f)?.id.replace('/','-').toLowerCase()??f.slice(0,-4).toLowerCase().replace(/^_/,'').replaceAll('_','-');
const nodeText=n=>n.value??(n.childNodes||[]).map(nodeText).join('');
const attr=(n,k)=>n.attrs?.find(a=>a.name===k)?.value;
const has=(n,c)=>attr(n,'class')?.split(' ').includes(c);
const all=n=>[n,...(n.childNodes??[]).flatMap(all)];
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const readPage=(lang,file)=>parseFragment(readFileSync(cache+lang+'-'+file.replace('/','-')+'.html','utf8'));
const clean=s=>s.replace(/^#\|.*$/gm,'').replace(/\s+/g,'');
const media=JSON.parse(readFileSync('docs/corpus/images.json','utf8'));
const artifacts=new Map();
const figures=[];
const manifests=[];
const refs=[];
const assetDir='public/cwj/';
mkdirSync(assetDir,{recursive:true});

// Read only character data and locally generated plots from the verified reference build.
// Never copy its HTML, JS, forms, styles, or datasets.
function outputs(file){
 const map=new Map();
 if(file==='_common_code.qmd')return map;
 const raw=read('deliverables/html/'+file.replace('.qmd','.html'));
 const main=raw.split('<main ')[1].split('</main>')[0];
 const tree=parseFragment('<main '+main+'</main>');
 const codes=all(readPage('zh',file)).filter(n=>n.tagName==='pre'&&has(n,'julia'));
 const offset=read('zh/'+file).includes('include ../_common_code')?16:0;
 for(const n of all(tree).filter(n=>has(n,'cell'))){
  const id=Number(attr(n,'id'));
  const source=codes.find(c=>attr(c,'id')==='cell-'+((id-offset)/2));
  if(!source) continue;
  const content=nodeText(source);
  const shown=all(n).find(c=>has(c,'cell-code'));
  if(shown&&clean(nodeText(shown))!==clean(content))continue;
  const out=[];
  for(const block of all(n).filter(c=>has(c,'cell-output'))){
   for(const c of all(block)){
    if(c.tagName==='pre'&&shown){
     const text=nodeText(c);
     if(text.length<12000&&!/(@\w+\.|[a-z]:[\\/]|\/(?:home|Users|tmp)\/|0x[0-9a-f]{8,}|error:|stacktrace|warning:|\.julia[\\/])/i.test(text))out.push({text});
    }
    if(c.tagName!=='img'||!/plot|ImageFile|scatter|contour|heatmap|gif\(|surface|quiver/i.test(content)||
      /figures\/|WisconsinCalculus|download\(|load\(|https?:|\.jpe?g|\.png["']|read\(/i.test(content))continue;
    const data=attr(c,'src')?.match(/^data:image\/(?:png|gif);base64,([\w+/=\s]+)$/);
    if(!data)continue;
    const bytes=Buffer.from(data[1],'base64');
    const sha256=hash(bytes);
    if(media.some(m=>m.sha256===sha256))continue;
    const ext=bytes[0]===137?'png':bytes.subarray(0,3).toString()==='GIF'?'gif':null;
    if(!ext) continue;
    const name=sha256+'.'+ext;
    const width=ext==='png'?bytes.readUInt32BE(16):bytes.readUInt16LE(6);
    const height=ext==='png'?bytes.readUInt32BE(20):bytes.readUInt16LE(8);
    artifacts.set(name,bytes);
    figures.push({file,cell:attr(source,'id'),name,width,height});
    out.push({name,width,height});
   }
  }
  if(out.length)map.set(attr(source,'id'),{out,content});
 }
 return map;
}
const validTags=new Set('h1 h2 h3 h4 h5 h6 p em strong i b code pre a del sub sup br hr span div ol ul li blockquote dl dt dd section table caption colgroup col thead th tbody tr td tfoot figure figcaption small u s mark q'.split(' '));
const voids=new Set(['hr','br','col']);
const books=new Map();
for(const file of bodies){
 const page={file,slug:slug(file),kind:sources[file].kind,id:mapped.find(c=>c.file===file)?.id??slug(file)};
 const computed=outputs(file);
 const headingKinds=[];
 for(const lang of ['en','zh']){
  const zh=lang==='zh';
  const pick=(en,cn)=>zh?cn:en;
  const id=lang+'/'+page.slug;
  const dom=readPage(lang,file);
  const nodes=all(dom);
  const toc=[];
  const ids=new Set();
  const aliases=Object.create(null);
  const labels=new Map();
  const meta={title:nodeText(nodes.find(n=>n.tagName==='h1')??{}).trim()||pick('Shared Julia setup','Julia 公共初始化代码'),toc,formulas:0,display:0,examples:0,questions:0,definitions:0,theorems:0,cells:0,plots:0,outputs:0,links:0};
  const name=lang+'-'+file.replace('/','-');
  const edits=log.documents[name].edits;
  const count={};
  const serial=k=>count[k]=(count[k]??0)+1;
  for(const n of nodes){
    const tag=n.tagName;
    let anchor=attr(n,'id');
    const old=anchor;
    if(tag==='pre'&&has(n,'julia')){
     const key=nodeText(n).match(/^#\|\s*label:\s*(fig-[\w-]+)/m)?.[1];
     if(key&&anchor)aliases[key]=anchor;
    }
    if(/^h[1-6]$/.test(tag)){
     const label=nodeText(n).trim();
     const index=serial('heading')-1;
     if(!zh)headingKinds.push(/^example\b/i.test(label)?'example':/^question\b/i.test(label)?'question':'section');
     const kind=headingKinds[index]??'section';
     if(kind==='example')meta.examples++;
     if(kind==='question')meta.questions++;
     anchor=kind+'-'+serial(kind);
     if(old)aliases[old]=anchor;
     if((tag==='h2'||tag==='h3')&&!/^(Note|注|说明|注意)$/.test(label))toc.push([anchor,label]);
    }
    if(has(n,'math')){
      let parent=n.parentNode;
      while(parent&&!has(parent,'editorial'))parent=parent.parentNode;
      const key=parent?'math-note':'math';
      anchor=key+'-'+serial(key);
      meta.formulas++;
      if(has(n,'display'))meta.display++;
    }
    for(const kind of ['definition','theorem','relationship']){
     if(has(n,kind)){
      if(kind!=='relationship')meta[kind+'s']++;
      anchor??=kind+'-'+serial(kind);
     }
    }
    if(anchor){
     if(ids.has(anchor))anchor+='-dup-'+serial('dup');
     ids.add(anchor);
     n.anchor=anchor;
     if(/^(?:fig|tbl)-/.test(anchor))labels.set(anchor,(anchor.startsWith('fig-')?pick('Figure ','图 '):pick('Table ','表 '))+serial(anchor.slice(0,3)));
    }
  }
  if(zh&&count.heading!==headingKinds.length&&headingKinds.length)console.log('heading alignment',file,count.heading,headingKinds.length);
  meta.editorialFormulas=count['math-note']??0;
  page[lang]=meta;
  books.set(id,{dom,ids,aliases,labels});
  const source=link+file;
  function render(n){
   if(n.nodeName==='#text')return esc(n.value);
   if(n.nodeName==='#comment')return '';
   let tag=n.tagName;
   const cls=attr(n,'class');
   const anchor=n.anchor;
   const inner=()=>n.childNodes.map(render).join('');
   if(!tag)return inner();
   const label=anchor&&labels.get(anchor);
   if(tag==='img'){
    const url=attr(n,'src')??'';
    const pathName=path.normalize(path.join(path.dirname(file),url));
    const item=media.find(m=>m.path===pathName)??media.find(m=>path.basename(m.path)===path.basename(url));
    const href=item?.source??(/^https?:\/\//.test(url)?url:source);
    edits.push({image:url,href});
    return '<a class="external-figure" href="'+esc(href)+'">'+esc(attr(n,'alt')||pick('See illustration at source','查看原图'))+' ↗</a>';
   }
   if(has(n,'citation')){
    const key=attr(n,'data-cites');
    const target=ids.has(key)?key:aliases[key];
    const address=target?'#'+target:'../'+slug('references.qmd')+'/#ref-'+key.replaceAll('/','-');
    return '<a data-target="'+esc(address)+'">'+esc(labels.get(key)??nodeText(n))+'</a>';
   }
   if(tag==='pre'&&has(n,'julia')){
    meta.cells++;
    const src=nodeText(n);
    const hidden=/#\|\s*echo:\s*false/.test(src)&&file!=='_common_code.qmd';
    const quiz=/\b(?:numericq|buttonq|yesnoq|radioq|multiplechoiceq|stringq|checkboxq)\s*\(/.test(src);
    const code='<pre class="julia" data-line="'+Number(attr(n,'data-line'))+'"><code>'+esc(src)+'</code></pre>';
    let result=hidden?'<details><summary>'+ (quiz?pick('Answer and Julia check','原书答案与 Julia 检验'):pick('Julia source','Julia 源码'))+'</summary>'+code+'</details>':code;
    const example=computed.get(anchor);
    if(example&&clean(src)===clean(example.content))for(const output of example.out){
      if(output.name){
       meta.plots++;
       result+='<img loading="lazy" width="'+output.width+'" height="'+output.height+'" alt="'+esc((n.parentNode.anchor&&labels.get(n.parentNode.anchor))||pick('Julia plot','Julia 绘图'))+'" src="/matsh/cwj/'+output.name+'">';
      }else{
       meta.outputs++;
       result+='<pre class="output"><samp>'+esc(output.text)+'</samp></pre>';
      }
    }
    return '<div class="code-cell" id="'+anchor+'">'+result+'</div>';
   }
   if(!validTags.has(tag))throw Error(file+' unexpected tag '+tag);
   let props=anchor?' id="'+esc(anchor)+'"':'';
   if(cls)props+=' class="'+esc(cls)+'"';
   for(const a of ['colspan','rowspan','start'])if(/^\d+$/.test(attr(n,a)))props+=' '+a+'="'+attr(n,a)+'"';
   if(tag==='a'){
    let href=attr(n,'href')??'';
    if(href.startsWith('file:///'))href=link+'integral_vector_calculus/stokes_theorem.qmd';
    if(href==='calculuswithjulia.github.io')href='https://jverzani.github.io/CalculusWithJuliaNotes.jl/';
    if(href==='../alternatives/symbolics')href+='.qmd';
    props+=' data-target="'+esc(href)+'"';
   }
   if(voids.has(tag))return '<'+tag+props+'>';
   if(tag==='h1')tag='h2';
   const heading=attr(n,'title')||label;
   const title=heading?'<strong class="caption">'+esc(heading)+'</strong>':'';
   const handle=anchor&&(/^(h[2-6])$/.test(tag)||has(n,'theorem')||has(n,'definition')||label)?'<a class="permalink" href="#'+esc(anchor)+'" aria-label="'+pick('Link to ','链接到 ')+esc(anchor)+'">§</a>':'';
   return '<'+tag+props+'>'+title+inner()+handle+'</'+tag+'>';
  }
  const info=books.get(id);
  info.html=render(dom);
  delete info.dom;
 }
 manifests.push(page);
}
for(const [name,bytes] of artifacts)writeFileSync(assetDir+name,bytes);
for(const page of manifests)for(const lang of ['en','zh']){
 const id=lang+'/'+page.slug;
 const doc=books.get(id);
 const fragment=parseFragment(doc.html);
 for(const n of all(fragment)){
  const prop=n.attrs?.find(a=>a.name==='data-target');
  if(!prop)continue;
  prop.name='href';
  page[lang].links++;
  let href=prop.value;
  if(/^https?:\/\/[^/]/i.test(href))continue;
  if(/^www\./i.test(href)){prop.value='https://'+href;continue}
  const [base,h]=href.split('#');
  const q=path.normalize(path.join(path.dirname(page.file),base.replace(/\.(html?|jmd)$/i,'.qmd')));
  let dest=!base?page.file:bodies.includes(q)?q:bodies.find(f=>path.basename(f)===path.basename(q))??bodies.find(f=>'../'+slug(f)+'/'===base);
  if(dest){
   const other=books.get(lang+'/'+slug(dest));
   const key=h?decodeURIComponent(h):'';
   const match=other.ids.has(key)?key:other.aliases[key];
   if(h&&!match)refs.push({id,href,dest,action:'chapter'});
   prop.value=(dest===page.file?'':'../'+slug(dest)+'/')+(match?'#'+match:'')||'#main';
  }else{
   prop.value=link+(sources[q]?q:page.file);
   refs.push({id,href,dest:prop.value,action:'source'});
  }
 }
 const body=serialize(fragment);
 for(const node of all(fragment))for(const a of node.attrs??[]){
  if(['href','src'].includes(a.name))assert(/^(?:https?:\/\/|#|\.\.\/|\/matsh\/cwj\/)/.test(a.value),id+' '+a.value);
 }
 assert(body.length>50,id);
 mkdirSync(library+lang,{recursive:true});
 writeFileSync(library+id+'.html',body);
 page[lang].sha256=hash(body);
}
save(library+'index.json',manifests);
save('docs/corpus/changes.json',log);
save('docs/corpus/outputs.json',figures);
save('docs/corpus/links.json',refs);
console.log('Stored',manifests.length,'pairs,',figures.length,'generated figures,',refs.length,'original link issues');
