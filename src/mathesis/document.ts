import {parseFragment, type DefaultTreeAdapterMap} from 'parse5';
import {createHash} from 'node:crypto';
import {compile} from '@/math/expr';
import {topics} from './topics';
import {guards} from '@/symbolic/derive';
import replay from './replay.json';
import translations from '../universalia/translations.json';
import keys from '../universalia/keys.json';
import programs from '../universalia/programs.json';
import {mathIR,scalarSource,type MathIR,type Statement} from '../universalia/ir';
import source from '../../docs/corpus/source.json';

type Edition='zh'|'en';
type Node=DefaultTreeAdapterMap['node'];
type Capability='browser'|'native-julia'|'local-julia'|'verified'|'static'|'external';
export interface Output {
 id:string; type:'text'|'number'|'table'|'figure'|'rich-text';
 status:'snapshot'|'verified'|'dynamic'|'error'; source:string; value?:string|number;
}
export interface Unit {
 ir?:MathIR;
 id:string; kind:string; parent?:string; digest?:string;
 code?:{language:string; line:number; capabilities:Capability[]; reason:string;
  grade?:'native'|'translated'|'redrawn'|'precomputed'|'snapshot'|'source'|'unsupported';
  converted?:string; fragment?:string; references?:number[];
  program?:{ast:unknown;ref:unknown;previous?:string;dependencies?:string[];offsets?:number[];polynomial?:boolean};
  answerKey?:[string,number,number];
  requires:string[]; inputs:Record<string,number>; outputs:Output[]; expression?:string; domain?:number[]};
 formula?:{level:'display'|'parsed'|'computable'|'parameter'|'experiment';expression?:string; guards?:string[]};
}
export interface BookAdapter<P>{
 id:string; version:string; license:string; revision:string;
 read:(page:P,lang:Edition)=>string;
 units:(html:string,slug:string)=>Unit[];
}
const digest=(s:string)=>createHash('sha256').update(s).digest('hex');
const content=(n:Node):string=>'value' in n?n.value:'childNodes' in n?n.childNodes.map(content).join(''):'';
const props=(n:Node)=>Object.fromEntries('attrs' in n?n.attrs.map(a=>[a.name,a.value]):[]);
const curves=new Map<string,[string,number]>([
 ['f(x) = 1 - x^2/2\nplot(f, -3, 3)',['1-x^2/2',0]],
 ['plot(sin, 0, 2pi)',['sin(x)',1]],
 ['f(x) = 1 / (1 + x^2)\nplot(f, -3, 3)',['1/(1+x^2)',2]],
 ['f(x) = exp(-x^2/2)\nplot(f, -2, 2)',['exp(-x^2/2)',3]],
 ['plot(x -> cos(x) - x, 0, pi/2)',['cos(x)-x',4]],
 ['plot(0, pi/2) do x\n    cos(x) - x\nend',['cos(x)-x',4]],
 ['plot(x^5 - x + 1, -3/2, 3/2)',['x^5-x+1',5]],
 ['plot(x^5, -2, 2)',['x^5',6]],
 ['plot(1/x, -1, 1)',['1/x',7]],
 ['q(x) = 1/x\nplot(q, -1, 1)',['1/x',7]],
 ['plot( x -> exp(-x/pi) * sin(x), 0, 2pi)',['exp(-x/pi)*sin(x)',8]],
 ['plot(64 - (1/2)*32 * x^2, 0, 2)',['64-16*x^2',9]],
 ['f(x) = abs(x)/x\nplot(f, -2, 2)',['abs(x)/x',10]],
 ['plot(x -> x * exp(-x), 0, 5)',['x*exp(-x)',11]],
 ['k(x) = sin(pi/4 * x)\nplot(k, -2, 2)',['sin(pi*x/4)',12]],
 ['plot(sin, 0, 4pi)',['sin(x)',13]],
 ['@syms x\nplot(x^3 - x + 1, -3, 3)',['x^3-x+1',14]]
]);
const programDepths=new Map<string,Set<number>>();
for(const key of Object.keys(programs)){
 const [sha,...chain]=key.split(':');
 if(chain.length<2)continue;
 if(!programDepths.has(sha))programDepths.set(sha,new Set());
 programDepths.get(sha)!.add(chain.length);
}
export function classify(src:string,line:number,id:string,previous?:string,history:string[]=[]):NonNullable<Unit['code']>{
 const body=src.replace(/^#\|[^\n]*\n/gm,'').trim();
 const requires=Array.from(body.matchAll(/^(?:using|import)\s+([\w.]+)/gm),m=>m[1]);
 const outputs:Output[]=[];
 const ref='scripts/mathesis/replay.jl';
 const base={language:'Julia',line,outputs,requires,inputs:{}};
 if(Object.hasOwn(replay.scalars,src)){
  const value=replay.scalars[src as keyof typeof replay.scalars];
  outputs.push({id:id+'-ref',type:'number',status:'verified',source:ref,value});
  return {...base,grade:'translated',capabilities:['browser','verified','local-julia'],reason:'Julia Base',expression:src};
 }
 const curve=curves.get(body);
 const computed=programs[digest(src) as keyof typeof programs];
 if(curve){
  const [expression,key]=curve;
  const [a,b]=replay.curves[key];
  if(a===null||b===null)throw Error('Curve domain');
  outputs.push({id:id+'-ref',type:'figure',status:'verified',source:ref,value:key});
  if(computed)return {...base,grade:'translated',program:computed,capabilities:['browser','verified'],reason:'program',expression,domain:[a,b],inputs:{x:(a+b)/2}};
  return {...base,grade:'redrawn',capabilities:['browser','verified'],requires:['Plots'],reason:'Matsh SVG',expression,domain:[a,b],inputs:{x:(a+b)/2}};
 }
 const entry=translations[digest(src) as keyof typeof translations];
 let program:NonNullable<Unit['code']>['program']=programs[digest(src) as keyof typeof programs]??
  (previous?programs[(digest(src)+':'+digest(previous)) as keyof typeof programs]:undefined);
 for(const n of programDepths.get(digest(src))??[]){
  if(program||history.length<n)continue;
  const key=[digest(src),...history.slice(-n)].join(':');
  program=programs[key as keyof typeof programs];
 }
 if(program){
  return {...base,grade:'translated',program,capabilities:['browser','verified'],reason:'program'};
 }
 if(entry&&entry[2]==='whole'){
  const [converted,references]=entry as [string,number[],string];
  return {...base,grade:'translated',converted,references,capabilities:['browser','verified'],reason:'restricted'};
 }
 if(entry&&entry[2]==='binding'){
  const [converted,references]=entry as [string,number[],string];
  return {...base,grade:'source',converted,references,capabilities:['browser','verified'],reason:'value-only'};
 }
 const external=requires.length||/\b(plot|plotly|scatter|surface|SymPy|Pkg|download|include|savefig)/.test(body);
 const reading=!body||/#\|\s*eval:\s*false|\b(?:numericq|buttonq|yesnoq|radioq|multiplechoiceq|stringq|checkboxq)\s*\(/.test(src);
 const fragment=entry?{fragment:entry[0] as string,references:entry[1] as number[]}:{};
 const answerKey=keys[digest(src) as keyof typeof keys] as [string,number,number]|undefined;
 return {...base,...fragment,answerKey,grade:reading?'source':external?'unsupported':'source',capabilities:[reading?'static':external?'external':'static'],
  reason:reading?'source-only':external?'package-or-io':'unverified-context'};
}

// Only complete expressions, without interpreting arbitrary TeX commands or groups.
export function formula(tex:string,parsed?:MathIR):NonNullable<Unit['formula']>{
 const display={level:'display'} as const;
 let s=tex.trim().replace(/\\(sin|cos|exp|tan|ln)(?=\s*\()/g,'$1')
  .replace(/\\pi\b/g,'π').replace(/\\cdot\b/g,'*').replace(/\^\{(\d+)\}/g,'^$1')
  .replace(/\\frac\{(\d+)\}\{(\d+)\}/g,'($1/$2)');
 if(!/^[\dxπ().+*/^a-z\s-]{1,96}$/.test(s)||/\d\s+\d|[a-wyz]|\*\*|\/\/|\.\./.test(s.replace(/(?:sin|cos|exp|tan|ln)\s*\(/g,'('))){
  // Only x and Euler's e can survive scalarSource as bare letters. Ignore
  // command names when ruling out a multivariate expression before parsing.
  if(!parsed&&/[a-df-wyzA-Z=<>_]/.test(tex.replace(/\\[a-zA-Z]+/g,'')))return display;
  const lowered=scalarSource(parsed??mathIR(tex,''));
  if(!lowered)return display;
  s=lowered;
 }
 try{
  const {graph,fn}=compile(s);
  const variable=graph.nodes.some(n=>n.op==='x');
  return {level:variable?'parameter':Number.isFinite(fn(0))?'computable':'parsed',expression:s,guards:guards(graph)};
 }catch{return display}
}
export function extract(html:string,slug:string){
 const units:Unit[]=[];
 let previous:string|undefined;
 const history:string[]=[];
 let section:string|undefined,paragraph=0,image=0;
 function visit(n:Node,parent?:string,cell?:Unit['code'],statement:Statement='formula'){
  if(!('tagName' in n))return;
  const a=props(n),tag=n.tagName;
  const role=a.class?.split(/\s+/).find((kind:string)=>['definition','theorem','proposition','proof','derivation'].includes(kind));
  if(role)statement=role as Statement;
  let id=a.id as string|undefined;
  if(/^h[2-6]$/.test(tag))section=id;
  if(tag==='p')id??='para-'+(++paragraph);
  if(tag==='img')id??='figure-'+(++image);
  if(id){
   const kind=tag==='p'?'paragraph':tag==='img'?'image':id.split('-')[0];
   const unit:Unit={id,kind,parent:parent??(id!==section?section:undefined)};
   if(kind==='math'){
    const tex=content(n);
    if(!id.startsWith('math-note-'))unit.ir=mathIR(tex,slug+'#'+id,{},undefined,
     {book:'calculus-with-julia',chapter:slug,statement});
    unit.formula=unit.ir?formula(tex,unit.ir):{level:'display'};
   }
   if(a.class==='code-cell'){
    const pre=n.childNodes.flatMap(c=>'tagName' in c&&c.tagName==='details'?c.childNodes:[c]).find(c=>props(c).class==='julia');
    if(!pre)throw Error(slug+' '+id);
    const src=content(pre);
    unit.digest=digest(src);
    unit.code=cell=classify(src,Number(props(pre)['data-line']),id,previous,history);
    history.push(unit.digest);
    previous=src;
   }
   units.push(unit);parent=id;
  }
  if(cell&&(tag==='img'||a.class==='output')){
   if(cell.grade==='source'||cell.grade==='unsupported')cell.grade='snapshot';
   cell.outputs.push({id:tag==='img'?id!:parent+'-out-'+cell.outputs.length,type:tag==='img'?'figure':'text',source:a.src??'translation-build',status:'snapshot'});
  }
  for(const child of n.childNodes)visit(child,parent,cell,statement);
 }
 for(const n of parseFragment(html).childNodes)visit(n);
 return units;
}
export function documentFor<P extends {slug:string;file:string}>(adapter:BookAdapter<P>,page:P){
 function edition(lang:Edition){
  const html=adapter.read(page,lang);
  return {sha256:digest(html),units:adapter.units(html,page.slug)};
 }
 const en=edition('en'),zh=edition('zh');
 const topic=topics.find(p=>p.slug===page.slug);
 const lesson=topic&&{id:'explore',parent:topic.anchor,concept:topic.slug,prerequisite:topic.prerequisite==='-'?null:topic.prerequisite,
  inputs:{n:{min:1,max:6,initial:3}},derivation:topic.rule,conclusion:topic.after,
  exercise:{source:'Matsh',zh:topic.task,en:topic.taskEn,objective:topic.original,answer:[1,10,17].includes(topic.index)?'polynomial':'real'}};
 for(const edition of [en,zh]){
  const expressions=new Set(edition.units.map(u=>u.code?.expression).filter(Boolean));
  for(const u of edition.units)if(u.formula?.expression&&expressions.has(u.formula.expression)&&u.formula.level==='parameter')u.formula.level='experiment';
 }
 const targets=new Map(zh.units.map(n=>[n.id,n]));
 const aligned=en.units.filter(n=>!['paragraph','image'].includes(n.kind)&&!n.id.startsWith('math-note-')&&targets.get(n.id)?.kind===n.kind).map(n=>n.id);
 return {schema:1,id:adapter.id+'/'+page.slug,book:adapter.id,version:adapter.version,license:adapter.license,
  source:page.file,revision:adapter.revision,environment:{julia:replay.julia,reference:'Base',browser:'Matsh binary64',snapshot:'Quarto / version unknown'},
  aligned,lesson,en,zh};
}
export const juliaBook={id:'calculus-with-julia',version:source.version,revision:source.rev,license:'MIT · NOTICE',units:extract};
