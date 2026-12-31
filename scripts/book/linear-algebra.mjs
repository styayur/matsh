// The interactive Linear Algebra edition runs on its own pages, outside the Matsh article renderer.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, renameSync, rmdirSync, unlinkSync, writeFileSync} from 'node:fs';
import {dirname, join, relative, resolve, sep} from 'node:path';
import {unzipSync} from 'fflate';
import book from '../../books/linear-algebra/interactive.json' with {type:'json'};

const source='books/linear-algebra/';
const output='public/linear-algebra';
const [expected,name]=readFileSync(source+'SHA256SUMS','utf8').trim().split(/\s+/);
assert.match(expected,/^[a-f0-9]{64}$/);
assert.equal(name,'Linear-Algebra-zh-CN-offline.zip');
assert.match(book.version,/^\d+\.\d+\.\d+$/);
assert.match(book.releaseTag,/^linear-algebra-zh-CN-\d{4}-\d\d-\d\d$/);
assert.equal(book.download,`https://github.com/styayur/matsh/releases/download/${book.releaseTag}/${name}`);
const cache='.cache/linear-algebra/'+name;
const size=36096184;
const prefix='linear-algebra-zh-CN-offline/';

function verifyBytes(bytes,label){
  assert.equal(bytes.length,size,'Invalid archive size: '+label);
  assert.equal(createHash('sha256').update(bytes).digest('hex'),expected,'Invalid archive checksum: '+label);
  return bytes;
}

function cachedArchive(){
  try{
    const bytes=readFileSync(cache);
    return verifyBytes(bytes,cache);
  }catch(error){
    if(error&&error.code==='ENOENT')return null;
    throw error;
  }
}

function archive(){
  const cached=cachedArchive();
  if(cached)return cached;
  mkdirSync(dirname(cache),{recursive:true});
  // Give each download a private staging directory. Only a verified file can become the cache.
  const temp=mkdtempSync(join(dirname(cache),'fetch-'));
  const file=join(temp,'book.zip');
  try{
    execFileSync('curl',['-q','--fail','--silent','--show-error','--location','--proto','=https',
      '--max-filesize',String(size),'--retry','3','--retry-all-errors','--max-time','240',
      '--output',file,book.download],{stdio:'inherit'});
    const bytes=verifyBytes(readFileSync(file),file);
    renameSync(file,cache);
    return bytes;
  }finally{
    if(existsSync(file))unlinkSync(file);
    rmdirSync(temp);
  }
}

// Authenticate the entire pinned ZIP before unpacking it.
const unpacked=unzipSync(archive());
const files={};
for(const [key,bytes] of Object.entries(unpacked)){
  assert(key.startsWith(prefix),'Unexpected zip root entry: '+key);
  const file=key.slice(prefix.length);
  if(file==='.buildinfo'||file==='离线阅读说明.txt')continue;
  assert(file&&!file.includes('\\')&&file.split('/').every(part=>/^[A-Za-z0-9_][A-Za-z0-9_.() -]*$/.test(part)),'Unsafe archive path: '+file);
  files[file]=bytes;
}
assert.equal(Object.keys(unpacked).length,658);
assert.equal(Object.keys(files).length,656);
const pages=new Set(book.pages.map(({id})=>id+'.html'));
assert.equal(pages.size,55);
for(const file of pages)assert(Object.hasOwn(files,file),'Missing chapter page: '+file);

const navTemplate=readFileSync(source+'navigation.html','utf8').replaceAll('\r\n','\n').replace('{{download}}',book.download);
const marker='<article class="bd-article">';
for(const file of pages){
  const original=Buffer.from(files[file]);
  assert(original.subarray(0,3).compare(Buffer.from([0xef,0xbb,0xbf]))!==0,'Unexpected BOM: '+file);
  const html=original.toString('utf8');
  assert(Buffer.from(html,'utf8').equals(original),'Non-canonical UTF-8: '+file);
  assert(html.includes('<html lang="zh"')&&html.includes('非官方简体中文本地化译本')&&html.includes(book.license),file);
  assert.equal(html.split(marker).length,2,file);
  const root='../'.repeat(file.split('/').length-1);
  const nav=navTemplate.replaceAll('{{root}}',root);
  const out=html.replace(marker,nav+marker);
  // Prove that removing the Matsh navigation bar restores the released page byte for byte.
  assert(out.replace(nav,'')===html,'Chapter body changed: '+file);
  const article=html.match(/<article\b[^>]*>[\s\S]*?<\/article>/)?.[0];
  assert(article&&out.includes(article),'Article changed: '+file);
  files[file]=Buffer.from(out,'utf8');
}

// Refuse unexpected files in the generated directory, including stale files from other editions.
let existing=[];
try{existing=readdirSync(output,{recursive:true,withFileTypes:true});}catch(error){if(!error||error.code!=='ENOENT')throw error;}
for(const entry of existing){
  const path=relative(output,join(entry.parentPath,entry.name)).split(sep).join('/');
  assert(!entry.isSymbolicLink()&&(entry.isDirectory()||Object.hasOwn(files,path)),'Unexpected file: '+path);
}
const outAbs=resolve(output)+sep;
for(const [file,bytes] of Object.entries(files)){
  const dest=join(output,file);
  assert(resolve(dest).startsWith(outAbs),'Path escapes output: '+file);
  mkdirSync(dirname(dest),{recursive:true});
  writeFileSync(dest,bytes);
}
console.log('Linear Algebra:',pages.size,'pages,',Object.keys(files).length,'files, SHA-256',expected);
