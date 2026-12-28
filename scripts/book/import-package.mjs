// node scripts/book/import-package.mjs epub|pretext input-file origin.json > chapters.json
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {importPackagedChapter,alignmentKey} from '../../src/universalia/book-ir.ts';

const [kind,file,metadata]=process.argv.slice(2);
if(!file||!metadata||!['epub','pretext'].includes(kind))throw Error('Expected format, input, metadata');
const origins=JSON.parse(readFileSync(metadata,'utf8'));
const chapters=JSON.parse(execFileSync(process.env.PYTHON||'python',[
 '-I',fileURLToPath(new URL('./package_reader.py',import.meta.url)),kind,file
],{encoding:'utf8',maxBuffer:96*1024*1024,timeout:30000}));
const ids=new Set();
if(Object.keys(origins).length!==chapters.length)throw Error('Origin count mismatch');
const result=chapters.map(row=>{
 if(!Object.hasOwn(origins,row.path))throw Error('Missing source for '+row.path);
 const origin=origins[row.path];
 const key=JSON.stringify([origin.book,origin.chapter,origin.language]);
 if(ids.has(key))throw Error('Duplicate chapter');
 ids.add(key);
 const chapter=importPackagedChapter(origin,row);
 return {...chapter,alignment:alignmentKey(chapter)};
});
process.stdout.write(JSON.stringify(result)+'\n');
