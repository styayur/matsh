import {readFileSync as read,writeFileSync as write,mkdtempSync,mkdirSync,readdirSync,copyFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {resolve,join} from 'node:path';

const source=process.argv[2]||process.env.MATSH_BOOK;
assert(source,'Pass the local book directory');
mkdirSync('.cache',{recursive:true});
const cwd=mkdtempSync('.cache/reimport-');
for(const folder of ['src/data','docs/corpus'])mkdirSync(join(cwd,folder),{recursive:true});
copyFileSync('src/data/chapters.ts',join(cwd,'src/data/chapters.ts'));
execFileSync(process.execPath,[resolve('scripts/book/import.mjs'),resolve(source)],{cwd,stdio:'inherit'});
const hash=data=>createHash('sha256').update(data).digest('hex');
function manifest(base,dirs){
 const result={};
 function visit(name,isFolder){
   const path=join(base,name);
   if(!isFolder){result[name]=hash(read(path));return}
   for(const entry of readdirSync(path,{withFileTypes:true})){
     assert(entry.isDirectory()||entry.isFile());
     visit(name+'/'+entry.name,entry.isDirectory());
   }
 }
 for(const name of dirs)visit(name,!name.endsWith('.json'));
 return result;
}
const dirs=['books/julia','public/cwj',...['changes','images','links','outputs','source'].map(x=>'docs/corpus/'+x+'.json')];
const fromSource=manifest(cwd,dirs);
assert.deepEqual(fromSource,manifest('.',dirs));
const summary={version:JSON.parse(read('package.json')).version,utc:new Date().toISOString(),matched:true,files:fromSource};
write('.cache/reimport.json',JSON.stringify(summary,null,2)+'\n');
console.log('Clean import byte match',Object.keys(fromSource).length);
