import {executeProgram} from './program.ts';

export type Cell={id:string;ast:unknown};
type Result={id:string;status:'ok'|'definition'|'duplicate'|'cycle'|'blocked'|'error';requires:string[];value?:ReturnType<typeof executeProgram>;cached?:boolean};
const reserved=new Set('+ - * / ^ ! : == != > < <= >= Polynomial variable fromroots degree coeffs find_zero find_zeros vcat norm numericq round zero one identity factorial sind cosd tand sinpi cospi abs2 exp2 log2 expm1 log1p cbrt rad2deg deg2rad rem hypot sum prod minimum maximum filter collect range sort unique cumsum diff extrema length reverse first last map mapreduce quadgk enumerate zip sqrt sin cos tan exp log log10 abs div isapprox iszero digits in intersect dot asin acos atan sinh cosh tanh ceil floor sign max min iseven isodd'.split(' '));
const builtins=new Set(['π','pi','ℯ']);
export function analyze(ast:unknown){
 const writes=new Set<string>(),reads=new Set<string>();
 let budget=2048;
 function walk(node:unknown,local:Set<string>,level:number,top=false){
  if(--budget<0||level>32)throw Error('budget');
  if(typeof node==='string'){
   if(!local.has(node)&&!builtins.has(node)&&!reserved.has(node))reads.add(node);
   return;
  }
  if(typeof node==='number'||typeof node==='boolean')return;
  if(!Array.isArray(node)||node.length<2||node.length>128)throw Error('syntax');
  const [head,lhs,rhs]=node;
  if(head==='='&&top){
   const fn=Array.isArray(lhs)&&lhs[0]==='call';
   if(!fn&&Array.isArray(lhs)&&lhs[0]==='tuple'){
    if(lhs.length<2||node.length!==3)throw Error('tuple');
    walk(rhs,local,level+1);
    for(const name of lhs.slice(1)){
     if(typeof name!=='string'||reserved.has(name)||writes.has(name)||builtins.has(name))throw Error('assignment');
     writes.add(name);local.add(name);
    }
    return;
   }
   const name=fn?lhs[1]:lhs;
   if(typeof name!=='string'||reserved.has(name)||writes.has(name)||builtins.has(name)||node.length!==3)throw Error('assignment');
   const params=fn?lhs.slice(2):[];
   if(params.some((x:unknown)=>typeof x!=='string')||new Set(params).size!==params.length)throw Error('signature');
   if(!fn&&Array.isArray(rhs)&&rhs[0]==='='){
    walk(rhs,local,level+1,true);
    if(writes.has(name))throw Error('redefinition');
   }else walk(rhs,new Set([...local,...params]),level+1);
   writes.add(name);local.add(name);return;
  }
  if(head==='named'){walk(rhs,local,level+1);return}
  if(head==='defaults'){
   const inner=new Set(local);
   for(const opt of node.slice(2)){
    if(!Array.isArray(opt)||opt.length!==3||typeof opt[1]!=='string')throw Error('parameter');
    walk(opt[2],inner,level+1);inner.add(opt[1]);
   }
   walk(lhs,inner,level+1);return;
  }
  if(head==='let'){
   if(node.length!==2)throw Error('let');
   // Local assignments participate in the body but never become owners.
   const outer=new Set(writes);
   walk(lhs,new Set(local),level+1,true);
   for(const name of writes)if(!outer.has(name))writes.delete(name);
   return;
  }
  if(head==='->'){
   if(node.length!==3||typeof lhs!=='string'||reserved.has(lhs))throw Error('lambda');
   walk(rhs,new Set(local).add(lhs),level+1);
   return;
  }
  if(head==='generator'||head==='for'){
   const bindings=head==='for'?[lhs]:node.slice(2);
   if(!bindings.length||bindings.length>2)throw Error('iterator');
   const bound=new Set<string>();
   for(const binding of bindings){
    if(!Array.isArray(binding)||binding.length!==3)throw Error('binding');
    const pair=binding[0]==='filter'?binding[2]:binding;
    if(!Array.isArray(pair)||pair[0]!=='='||pair.length!==3)throw Error('binding');
    walk(pair[2],local,level+1);
    const names=Array.isArray(pair[1])&&pair[1][0]==='tuple'?pair[1].slice(1):[pair[1]];
    if(!names.length||names.length>16)throw Error('destructuring');
    for(const name of names){
     if(typeof name!=='string'||reserved.has(name)||bound.has(name))throw Error('binding');
     bound.add(name);
    }
   }
   const inner=new Set([...local,...bound]);
   for(const binding of bindings)if(binding[0]==='filter')walk(binding[1],inner,level+1);
   walk(head==='for'?rhs:lhs,inner,level+1);
   return;
  }
  if(head==='='||head==='global'||head==='local')throw Error('mutable state');
  for(const arg of node.slice(1))walk(arg,local,level+1,top&&(head==='toplevel'||head==='block'));
 }
 walk(ast,new Set(),0,true);
 return {writes:[...writes],reads:[...reads]};
}

// Rebuild only affected closures. Keys include dependency IDs, order and
// contents. Keep at most one snapshot per active cell, including on failure.
export function notebook(){
 let cache=new Map<string,{key:string;result:Result}>();
 return (cells:Cell[]):Result[]=>{
  if(cells.length>128||new Set(cells.map(c=>c.id)).size!==cells.length)throw Error('invalid notebook');
  const owners=new Map<string,string[]>(),pending=new Set<string>(),out=new Map<string,Result>();
  const plan=new Map(cells.map(c=>{
   try{
    const info=analyze(c.ast);
    for(const name of info.writes)owners.set(name,[...(owners.get(name)??[]),c.id]);
    return [c.id,{...info,ast:c.ast}];
   }catch{out.set(c.id,{id:c.id,status:'error',requires:[]});return [c.id,undefined]}
  }));
  const closures=new Map<string,Set<string>>(),next=new Map<string,{key:string;result:Result}>();
  function visit(id:string):Result{
   const prior=out.get(id);
   if(prior)return prior;
   const cell=plan.get(id)!;
   const requires=[...new Set(cell.reads.flatMap(name=>owners.get(name)??[]))];
   const finish=(status:Result['status'])=>{
    const result={id,status,requires};out.set(id,result);return result;
   };
   if(pending.has(id)){
    const stack=[...pending];
    for(const key of stack.slice(stack.indexOf(id)))out.set(key,{id:key,status:'cycle',requires:[...new Set(plan.get(key)!.reads.flatMap(name=>owners.get(name)??[]))]});
    return out.get(id)!;
   }
   if(cell.writes.some(name=>owners.get(name)!.length>1))return finish('duplicate');
   pending.add(id);
   const inputs=requires.map(visit);
   pending.delete(id);
   if(out.has(id))return out.get(id)!;
   if(inputs.some(x=>x.status!=='ok'&&x.status!=='definition'))return finish('blocked');
   const closure=new Set(requires.flatMap(key=>[...closures.get(key)!]));
   closure.add(id);closures.set(id,closure);
   const body=[...closure].map(key=>plan.get(key)!.ast);
   const key=JSON.stringify([[...closure],body]);
   if(key.length>16384)return finish('error');
   const saved=cache.get(id);
   if(saved?.key===key){
    next.set(id,saved);
    const hit={...saved.result,cached:true};out.set(id,hit);return hit;
   }
   try{
    const statements=Array.isArray(cell.ast)&&cell.ast[0]==='toplevel'?cell.ast.slice(1):[cell.ast];
    const last=statements.at(-1);
    const definition=last?.[0]==='='&&last[1]?.[0]==='call'&&Array.isArray(last[1]);
    const value=executeProgram(['toplevel',...body,...(definition?[0]:[])]);
    const result:Result=definition?{id,status:'definition',requires}:{id,status:'ok',value,requires};
    out.set(id,result);next.set(id,{key,result});return result;
   }catch{return finish('error')}
  }
  for(const c of cells)visit(c.id);
  cache=next;
  return structuredClone([...out.values()]);
 };
}
export const runNotebook=notebook();

