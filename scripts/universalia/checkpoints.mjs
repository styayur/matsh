import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {parseFragment} from 'parse5';
import {executeProgram} from '../../src/universalia/program.ts';
import {gradeCheckpoint} from '../../src/universalia/checkpoint.ts';

const digest=text=>createHash('sha256').update(text).digest('hex');
const read=name=>JSON.parse(readFileSync(name,'utf8'));
const normalized=s=>s.toLowerCase().replace(/[\d.]+/g,'#').replace(/\s+/g,' ').trim();

export function verifyCheckpoints(cells,objectives){
 const entries=read('src/universalia/checkpoints.json');
 const records=read('tests/fixtures/whole-cells.json');
 const pages=read('books/julia/index.json');
 const concepts=new Set(read('dist/concepts.json').concepts.map(c=>c.id));
 const result=[],seen=new Set(),cache=new Map();
 function content(file){
  if(!cache.has(file))cache.set(file,readFileSync(file,'utf8').replaceAll('\r\n','\n'));
  return cache.get(file);
 }
 for(const [key,{index,en,zh,concept}] of Object.entries(entries)){
  const [slug,id]=key.split('#'),cell=cells[index];
  const route='read/'+slug+'/#'+id;
  assert(concepts.has(concept));
  assert.equal(cell.source,pages.find(p=>p.slug===slug).file);
  assert.equal(cell.anchor,id);
  const goal=objectives.find(r=>r.index===index);
  const record=records.find(r=>r.index===index);
  assert(goal&&record&&goal.sha256===cell.sha256&&goal.referenceSha256===record.referenceSha256);
  assert.deepEqual(goal.shape,[2]);
  assert(JSON.stringify(cell.program.ast).includes('["question",'));
  const pair=executeProgram(cell.program.ast);
  const [target,atol]=record.expected.map(Number);
  const delta=Math.max(2*atol,Math.abs(target)*.01,1);
  const answers=[target,target-delta,target+delta];
  const outcomes=answers.map(a=>gradeCheckpoint(pair,a));
  assert.deepEqual(outcomes,['match','low','high'],key);
  const prompts={};
  for(const [lang,note] of [['en',en],['zh',zh]]){
   const html=content('dist/'+(lang==='en'?'en':'zh-CN')+'/read/'+slug+'/index.html');
   const marker='data-checkpoint="'+index+'"';
   const start=html.indexOf(marker);
   assert(start>=0&&html.lastIndexOf(marker)===start,'Missing or duplicate '+key);
   const fragment=html.slice(html.lastIndexOf('<div',start),html.indexOf('</div>',start)+6);
   const node=parseFragment(fragment).childNodes[0];
   const attrs=Object.fromEntries(node.attrs.map(a=>[a.name,a.value]));
   assert.equal(attrs.id,id);
   assert.equal(attrs['data-concept'],concept);
   const library=content('dist/'+(lang==='en'?'en':'zh-CN')+'/library/index.html');
   const entry=library.split('id="concept-'+concept+'"')[1]?.split('id="concept-')[0];
   assert(entry?.includes('/'+route+'"'),'Missing concept link '+key);
   assert.equal(attrs['data-guidance'],note);
   assert(fragment.includes('data-numeric-question')&&fragment.includes('data-program='));
   assert(note.trim().length>=12&&!seen.has(normalized(note)),'Repeated explanation '+key);
   seen.add(normalized(note));
   const source=content('books/julia/'+lang+'/'+slug+'.html');
   const before=source.split('<div class="code-cell" id="'+id+'">')[0];
   assert(before.length<source.length);
   // A diagram cell can separate the prose from the executable response.
   // Fingerprint the complete source context including the intervening figure.
   const heading=before.lastIndexOf('<h');
   const tail=before.slice(Math.max(heading,before.lastIndexOf('</div>')+6));
   const question=tail.trim()?tail:before.slice(Math.max(0,heading));
   const plain=question.replace(/<pre\b[\s\S]*?<\/pre>/g,' ').replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim();
   assert(plain.length>2&&!seen.has(lang+normalized(plain)),'Repeated or missing prompt '+key+' '+lang);
   seen.add(lang+normalized(plain));
   prompts[lang]=digest(question);
  }
  result.push({index,route,concept,prompts,explanationSha256:digest(JSON.stringify([zh,en])),
   referenceSha256:goal.referenceSha256,sourceSha256:cell.sha256,answers,outcomes});
 }
 return result;
}
