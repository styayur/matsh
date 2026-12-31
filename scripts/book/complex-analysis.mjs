// The interactive edition runs on its own pages, outside the Matsh article renderer.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, renameSync, rmdirSync, unlinkSync, writeFileSync} from 'node:fs';
import {dirname, join, relative, sep} from 'node:path';
import {unzipSync} from 'fflate';
import book from '../../books/complex-analysis/interactive.json' with {type:'json'};

const source='books/complex-analysis/';
const output='public/complex-analysis';
const [expected,name]=readFileSync(source+'SHA256SUMS','utf8').trim().split(/\s+/);
assert.match(expected,/^[a-f0-9]{64}$/);
assert.equal(name,'Complex-Analysis-zh-CN-offline.zip');
assert.match(book.version,/^\d{4}-\d\d-\d\d$/);
assert.equal(book.download,'https://github.com/styayur/matsh/releases/download/complex-analysis-zh-CN-'+book.version+'/'+name);
const cache='.cache/complex-analysis/'+name;
const size=96833743;

function checked(bytes){
 assert.equal(bytes.length,size,'Invalid archive size');
 assert.equal(createHash('sha256').update(bytes).digest('hex'),expected,'Invalid archive checksum');
 return bytes;
}

function archive(){
 // Trust a cached copy only after it verifies; re-download when it is missing or corrupt.
 try{
  return checked(readFileSync(cache));
 }catch{
  mkdirSync(dirname(cache),{recursive:true});
  // Give each download a private staging directory. Only a verified file can become the cache.
  const temp=mkdtempSync(join(dirname(cache),'fetch-'));
  const file=join(temp,'book.zip');
  try{
   execFileSync('curl',['-q','--fail','--silent','--show-error','--location','--proto','=https',
    '--max-filesize',String(size),'--retry','3','--retry-all-errors','--max-time','180',
    '--output',file,book.download],{stdio:'inherit'});
   const bytes=checked(readFileSync(file));
   try{unlinkSync(cache);}catch{}
   renameSync(file,cache);
   return bytes;
  }finally{
   try{unlinkSync(file);}catch{}
   rmdirSync(temp);
  }
 }
}

// Authenticate the entire pinned ZIP before unpacking it. Keep the desktop launchers out of Pages.
const files=unzipSync(archive());
assert.equal(Object.keys(files).length,2948);
delete files['Run.bat'];
delete files['serve_local.py'];
assert.equal(Object.keys(files).length,2946);
const pages=new Set(book.pages.map(({id})=>id==='index'?'index.html':'content/'+id+'.html'));
assert.equal(pages.size,42);
const fragments=['message-modal','small_screen_message','fixed_applets_message'];
for(const id of fragments)assert(files['content/'+id+'.html']);
const nav=readFileSync(source+'navigation.html','utf8').replaceAll('\r\n','\n').replace('{{download}}',book.download);
const marker='<!-- Main DIV Starts here -->';
// Preserve the theme switch in the chapter toolbar on small screens.
const mobile='<style>.fixed-bar .dark-mode-button{display:inline-block}</style>';
for(const file of pages){
 const html=Buffer.from(files[file]).toString('utf8');
 assert(html.includes('<html lang="zh-CN">')&&html.includes('非官方简体中文译本')&&html.includes(book.license),file);
 if(file==='content/license.html')assert(html.includes(book.revision));
 assert.equal(html.split(marker).length,2,file);
 const bar=nav.replaceAll('{{root}}',file==='index.html'?'':'../');
 files[file]=html.replace('</head>',mobile+'</head>').replace(marker,bar+marker);
 const main=html.match(/<main\b[^>]*>[\s\S]*?<\/main>/)?.[0];
 assert(main&&files[file].includes(main),'Chapter body changed: '+file);
}

// Refuse unexpected files in the generated directory, including stale files from other editions.
if(existsSync(output)){
 assert(lstatSync(output).isDirectory(),'Expected a real output directory');
 for(const entry of readdirSync(output,{recursive:true,withFileTypes:true})){
  const path=relative(output,join(entry.parentPath,entry.name)).split(sep).join('/');
  assert(!entry.isSymbolicLink()&&(entry.isDirectory()||Object.hasOwn(files,path)),'Unexpected file: '+path);
 }
}
for(const [file,bytes] of Object.entries(files)){
 assert(file.split('/').every(part=>/^[A-Za-z0-9_][A-Za-z0-9_. -]*$/.test(part)),file);
 const dest=join(output,file);
 mkdirSync(dirname(dest),{recursive:true});
 writeFileSync(dest,bytes);
}
console.log('Complex Analysis:',pages.size,'pages,',Object.keys(files).length,'files, SHA-256',expected);
