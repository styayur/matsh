// The interactive edition runs on its own pages, outside the Matsh article renderer.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, writeFileSync} from 'node:fs';
import {dirname, join, relative, sep} from 'node:path';
import {setTimeout as delay} from 'node:timers/promises';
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
const digest=data=>createHash('sha256').update(data).digest('hex');

async function archive(){
 if(existsSync(cache)){
  const bytes=readFileSync(cache);
  assert.equal(digest(bytes),expected,'Invalid '+cache+' checksum. Remove the damaged cache file and retry.');
  return bytes;
 }
 for(let attempt=1;attempt<=3;attempt++){
  try{
   const res=await fetch(book.download,{signal:AbortSignal.timeout(180000)});
   assert(res.ok,'Complex Analysis download failed: '+res.status);
   const bytes=new Uint8Array(await res.arrayBuffer());
   assert.equal(digest(bytes),expected,'Complex Analysis release checksum mismatch');
   mkdirSync(dirname(cache),{recursive:true});
   writeFileSync(cache,bytes);
   return bytes;
  }catch(error){
   if(attempt===3)throw error;
   await delay(1500*attempt);
  }
 }
}

// Authenticate the entire pinned ZIP before unpacking it. Keep the desktop launchers out of Pages.
const files=unzipSync(await archive());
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
