import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs';
import {dirname} from 'node:path';
import {execFileSync} from 'node:child_process';
import {parse} from 'parse5';
export const roots={random:'https://www.randomservices.org/random/',ims:'https://openintrostat.github.io/ims/'};
export const cache='.cache/upstream/';
export const attr=(n,k)=>n.attrs?.find(a=>a.name===k)?.value;
export function* walk(n){yield n;for(const c of n.childNodes??[])yield* walk(c)}
export const plain=n=>[...walk(n)].map(x=>x.value??'').join('').replace(/\s+/g,' ').trim();
export const read=(id,path)=>readFileSync(cache+id+'/'+path,'utf8');
export function toc(id){
 const list=[...walk(parse(read(id,'index.html')))].filter(n=>n.tagName==='a'&&(id==='ims'?attr(n,'class')?.includes('sidebar-item-text'): /^[\w/]+\.html$/.test(attr(n,'href')))).map(n=>({file:attr(n,'href').replace(/^\.\//,''),title:plain(n)}));
 if(id==='random')list.unshift({file:'index.html',title:'Random'});
 return list.filter(({file},i)=>list.findIndex(x=>x.file===file)===i);
}
export function fetchFiles(id,files){
 const missing=[...new Set(files)].filter(p=>!existsSync(cache+id+'/'+p));
 if(!missing.length)return;
 console.log(id,missing.length);
 const config=missing.map(p=>{
  if(!/^[a-zA-Z0-9_./+ -]+$/.test(p)||p.includes('..')||p.startsWith('/')||!Object.hasOwn(roots,id))throw Error(p);
  const out=cache+id+'/'+p;
  mkdirSync(dirname(out),{recursive:true});
  return 'url = "'+new URL(p,roots[id]).href+'"\noutput = "'+out+'"\n';
 }).join('');
 writeFileSync(cache+id+'.curl',config);
 execFileSync('curl',['-q','--fail','--silent','--show-error','--remove-on-error','--max-filesize','16777216','--retry','3','--retry-all-errors','--max-time','55','--parallel','--parallel-max','5','--config',cache+id+'.curl'],{stdio:'inherit'});
}
export function body(id,file){
 const doc=parse(read(id,file));
 const root=[...walk(doc)].find(n=>n.tagName===(id==='ims'?'main':'body'));
 if(!root)throw Error('Missing text '+file);
 return root;
}
export function assets(id){
 const paths=new Set();
 for(const {file} of toc(id)){
  if(!existsSync(cache+id+'/'+file))continue;
  for(const n of walk(body(id,file)))if(n.tagName==='img'&&!/icons\//.test(attr(n,'src'))){
   const u=new URL(attr(n,'src'),roots[id]+file);
   if(!u.href.startsWith(roots[id]))throw Error(u.href);
   paths.add(u.href.slice(roots[id].length));
  }
 }
 return [...paths].sort();
}
