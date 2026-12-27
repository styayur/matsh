import {compile,valuesAt} from '@/math/expr';
import {derivative,explore,guards} from '@/symbolic/derive';
import {normalize,equivalence,exact,expansion} from '@/symbolic/rational';
import {brent,integrate} from '@/algorithms/numerical';
import {enclose} from '@/algorithms/interval';
import {sample,type Point} from '@/algorithms/adaptive';

export type Operation='value'|'simplify'|'derivative'|'primitive'|'root'|'integral'|'sum'|'limit'|'plot'|'check'|'kernel'|'taylor'|'rationalLimit';
export interface Query { op:Operation; src:string; x:number; a:number; b:number; target?:string }
export interface Result {
 value:string; conditions:string[]; paths?:Point[][]; table?:Point[];
 status:'ok'|'unsupported'|'invalid'|'timeout'|'cancelled';
}
const finite=(n:number)=>{
 if(!Number.isFinite(n))throw RangeError('domain');
 return n;
};
export function validate(q:Query){
 if(q?.op==='kernel')return typeof q.src==='string'&&q.src.length<=16384&&typeof q.target==='string'&&q.target.length<=32;
 return !!q&&typeof q.src==='string'&&q.src.length<=256&&
 (q.target===undefined||typeof q.target==='string'&&q.target.length<=256)&&
 ['value','simplify','derivative','primitive','root','integral','sum','limit','plot','check','taylor','rationalLimit'].includes(q.op)&&
 [q.x,q.a,q.b].every(x=>Number.isFinite(x)&&Math.abs(x)<=1e6);
}
export const failure=(status:Result['status']):Result=>({status,value:'',conditions:[]});
const primitives=new Map([['sin(x)','-cos(x)'],['cos(x)','sin(x)'],['exp(x)','exp(x)'],['1/x','ln(abs(x))']]);
function antiderivative(src:string){
 const special=primitives.get(src.replace(/\s/g,''));
 if(special)return special;
 const {n,d,excluded}=normalize(compile(src).graph);
 if(excluded.some(p=>p.length>1)||d.length!==1)return;
 const [c,e]=d[0];
 return n.map(([a,b],k)=>a===0n?'':'('+a*e+'/'+(b*c*BigInt(k+1))+')*x^'+(k+1)).filter(Boolean).join(' + ')||'0';
}
export function compute(q:Query):Result {
 if(!validate(q))return failure('invalid');
 try{
  const {src,op,x,a,b}=q;
  if(op==='kernel')return failure('unsupported'); // routed only inside the worker
  const expr=compile(src),g=expr.graph,fn=expr.fn;
  if(g.nodes.some(t=>t.op==='call'&&t.name==='tan')&&op==='value'){
   const values=valuesAt(g,x);
   if(g.nodes.some(t=>t.op==='call'&&t.name==='tan'&&Math.abs(Math.cos(values[t.args[0]]))<1e-14))return failure('unsupported');
  }
  const conditions=guards(g);
  const ok=(s:string|number):Result=>({status:'ok',value:String(s),conditions});
  switch(op){
   case 'check':return ok(equivalence(src,q.target??''));
   case 'rationalLimit':case 'taylor':{
    try{return ok((op==='rationalLimit'?'lim (x → '+x+') = ':'')+expansion(g,String(x),op==='rationalLimit'))}
    catch{return failure('unsupported')}
   }
   case 'value':{
    const v=finite(fn(x));
    try{return ok('≈ '+v+'   ·   '+exact(g,String(x)))}catch{return ok('≈ '+v)}
   }
   case 'simplify':{
    const paths=explore(g,12).paths;
    const original=paths.find(p=>!p.steps.length)!;
    const path=paths.filter(p=>p.source.length<original.source.length).sort((a,b)=>a.source.length-b.source.length)[0];
    return path?ok(path.source):{...failure('unsupported'),conditions};
   }
   case 'derivative':{
    const d=derivative(g);
    return d?{...ok(d.formula),conditions:d.conditions}:failure('unsupported');
   }
   case 'primitive':{
    try{const v=antiderivative(src);if(v)return ok(v+' + C')}catch{ /* outside polynomial subset */ }
    return failure('unsupported');
   }
   case 'root':case 'integral':{
    if(!(a<b))return failure('invalid');
    const range=enclose(g,[a,b]);
    if(range.split||!range.supported)return failure('unsupported');
    const r=op==='root'?brent(fn,a,b):integrate(fn,a,b);
    return ok('≈ '+r.value+'  ·  '+(op==='root'?'|f|':'Δ')+' ≈ '+r.estimate);
   }
   case 'sum':{
    if(!Number.isInteger(a)||!Number.isInteger(b)||b<a||b-a>=4096)return failure('invalid');
    let sum=0;
    for(let i=a;i<=b;i++)sum=finite(sum+finite(fn(i)));
    return ok('Σ ≈ '+sum);
   }
   case 'limit':{
    // A numerical neighbourhood, never promoted to a limit.
    const table:Point[]=[];
    for(const h of [-.01,-.0001,-.000001,.000001,.0001,.01])table.push([x+h,finite(fn(x+h))]);
    return {...ok('x → '+x),table};
   }
   case 'plot':{
    if(!(a<b))return failure('invalid');
    const s=sample(expr,a,b,24,4096);
    if(!s.paths.length||s.exhausted)return failure('unsupported');
    const table:Point[]=[];
    for(let i=0;i<=8;i++){
     const t=a+(b-a)*i/8;
     if(Number.isFinite(fn(t)))table.push([t,fn(t)]);
    }
    return {...ok('f(x) = '+src),paths:s.paths,table};
   }
  }
 }catch{return failure('invalid')}
}

// Row vectors, matrices and dot products share one rectangular representation.
export function multiply(left:number[][],right:number[][]){
 for(const matrix of [left,right]){
  if(!matrix.length||matrix.length>32||!matrix[0].length||matrix[0].length>32||
    matrix.some(r=>r.length!==matrix[0].length||!r.every(Number.isFinite)))throw RangeError('matrix');
 }
 if(left[0].length!==right.length)throw RangeError('shape');
 return left.map(row=>right[0].map((_,j)=>finite(row.reduce((s,v,i)=>s+v*right[i][j],0))));
}
