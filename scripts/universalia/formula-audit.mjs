import {numericProbe} from '../../src/universalia/probe.ts';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {operators} from '../../src/universalia/ir.ts';

const hash=value=>createHash('sha256').update(value).digest('hex');
const count=(obj,k)=>obj[k]=(obj[k]??0)+1;
export function formulaAudit(){
 const byBook={};
 const totals={complete:0,partial:0,unsupported:0},confidence={},diagnostics={},risks={},chapters={},sample=new Map();
 function record(book,section,ir){
  const {anchor,status,source,tree,semantics,dependencies,diagnostic}=ir;
  assert.equal(anchor,book.id+'/'+section.id+'#'+anchor.split('#')[1]);
  assert(source.trim()&&anchor.split('#')[1]);
  const stats=byBook[book.id]??={formulas:0,determined:0,executable:0,diagnostics:{},failures:[]};
  stats.formulas++;
  if(numericProbe(ir)!==undefined)stats.executable++;
  if(semantics.confidence==='determined')stats.determined++;
  if(status!=='complete'){
   count(stats.diagnostics,diagnostic);
   stats.failures.push({anchor,diagnostic,sha256:hash(source)});
  }
  const path=book.id+'/'+section.id;
  const chapter=chapters[path]??={revision:book.revision,license:book.license,source:section.editions[book.original].digest,complete:0,partial:0,unsupported:0};
  count(chapter,status);
  count(totals,status);
  count(confidence,semantics.confidence);
  for(const risk of semantics.risks)count(risks,risk);
  const category=diagnostic?.split(' ')[0];
  if(status!=='complete'){
   assert(category);
   count(diagnostics,category);
  }else{
   assert(tree&&!diagnostic);
   assert(!operators(tree).includes('Fragments'));
  }
  // One deterministic sample per chapter and risk or root family, independent of input order.
  const key=hash(anchor);
  for(const group of [category??tree.op,...semantics.risks]){
   const stratum=path+'#'+group;
   if(!sample.has(stratum)||key<sample.get(stratum).key)
    sample.set(stratum,{key,anchor,source,status,diagnostic,root:tree?.op,dependencies,semantics});
  }
 }
 function report(){
  const formulas=Object.values(totals).reduce((s,n)=>s+n,0);
  return {schema:1,byBook,formulas,totals,confidence,diagnostics,risks,chapters,
   misparses:null,review:'Automated integrity and structure checks. No corpus-wide semantic oracle.',
   samples:[...new Map([...sample.values()].map(({key,...row})=>[key,row])).values()]};
 }
 return {record,report};
}

export function verifyRenderedFormulas(content,expected,prefix){
 const rendered=[...content.matchAll(/<span id="([\w-]+)" class="formula(?: display)?" data-tex="([^"]*)"/g)];
 assert.equal(rendered.length,expected.length);
 for(const [i,[,anchor,raw]] of rendered.entries()){
  assert.equal(anchor,prefix+expected[i].id);
  const tex=raw.replaceAll('&lt;','<').replaceAll('&gt;','>').replaceAll('&quot;','"').replaceAll('&amp;','&');
  assert.equal(tex.replace(/\r\n/g,'\n'),expected[i].tex.replace(/\r\n/g,'\n'),anchor);
 }
}
