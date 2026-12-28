// Data-only Julia subset. No object property access, dynamic imports, or host callbacks.
type Scalar=number|boolean;
type Matrix={rows:number[][]};
type Value=Scalar|Scalar[]|Matrix;
const matrix=(a:Value):a is Matrix=>typeof a==='object'&&!Array.isArray(a);
type Scope=Map<string,Value>;
type Definition={params:string[];body:unknown};
function requireValue(condition:unknown):asserts condition{
 if(!condition)throw RangeError('Unsupported Julia operation or budget');
}
function checked(n:number){
 requireValue(Number.isFinite(n)&&Math.abs(n)<=2**52);
 return n;
}
function numeric(a:Value){
 requireValue(typeof a==='number');return checked(a);
}
const unary=new Map<string,(x:number)=>number>([
 ['sind',x=>Math.sin(x*Math.PI/180)],['cosd',x=>Math.cos(x*Math.PI/180)],['tand',x=>Math.tan(x*Math.PI/180)],
 ['sinpi',x=>Math.sin(Math.PI*x)],['cospi',x=>Math.cos(Math.PI*x)],['abs2',x=>x*x],
 ['exp2',x=>2**x],['log2',Math.log2],['expm1',Math.expm1],['log1p',Math.log1p],['cbrt',Math.cbrt],
 ['rad2deg',x=>x*(180/Math.PI)],['deg2rad',x=>x*(Math.PI/180)],
 ['abs',Math.abs],['sqrt',Math.sqrt],['sin',Math.sin],['cos',Math.cos],['tan',Math.tan],['exp',Math.exp],
 ['log',Math.log],['log10',Math.log10],['acos',Math.acos],['asin',Math.asin],['atan',Math.atan],
 ['sinh',Math.sinh],['cosh',Math.cosh],['tanh',Math.tanh],['sign',Math.sign],['ceil',Math.ceil],['floor',Math.floor]
]);
function apply(op:string,args:Value[]):Scalar{
 if((op==='=='||op==='!=')&&args.length===2&&args.every(x=>typeof x==='boolean'))return (args[0]===args[1])===(op==='==');
 if(op==='!'){requireValue(args.length===1&&typeof args[0]==='boolean');return !args[0]}
 if((op==='+'||op==='*')&&args.some(x=>typeof x==='boolean'))return apply(op,args.map(x=>typeof x==='boolean'?Number(x):x));
 const nums=args.map(numeric);
 const [a,b]=nums;
 if(op==='+')return nums.reduce((x,y)=>checked(x+y));
 if(op==='*')return nums.reduce((x,y)=>checked(x*y));
 if(op==='max')return Math.max(...nums);
 if(op==='min')return Math.min(...nums);
 if(nums.length===1){
  if(op==='-')return -a;
  if(op==='isodd'||op==='iseven'){
   requireValue(Number.isInteger(a));
   return (a%2===0)===(op==='iseven');
  }
  if(op==='tand')requireValue(Math.abs(Math.cos(a*Math.PI/180))>=1e-8);
  const fn=unary.get(op);requireValue(fn);return checked(fn(a));
 }
 requireValue(nums.length===2);
 switch(op){
  case 'rem':return checked(a%b);
  case 'hypot':return checked(Math.hypot(a,b));
  case 'log':requireValue(a>0&&a!==1&&b>0);return checked(Math.log(b)/Math.log(a));
  case '-':return checked(a-b);
  case '/':return checked(a/b);
  case '^':requireValue(Math.abs(b)<=16&&(a!==0||b>0));return checked(a**b);
  case '==':return a===b;
  case '!=':return a!==b;
  case '<':return a<b;
  case '>':return a>b;
  case '<=':return a<=b;
  case '>=':return a>=b;
  default:throw RangeError('Unknown operator');
 }
}
export function executeProgram(program:unknown):Scalar|Scalar[]|number[][]{
 let budget=4096;
 const draw=xoshiro();
 const defs=new Map<string,Definition>();
 const scope:Scope=new Map([['π',Math.PI],['pi',Math.PI],['ℯ',Math.E]]);
 function evaluate(node:unknown,env:Scope,depth:number):Value|undefined{
  requireValue(--budget>0&&depth<36);
  if(typeof node==='number')return checked(node);
  if(typeof node==='boolean')return node;
  if(typeof node==='string'){
   const value=env.get(node);requireValue(value!==undefined);return value;
  }
  requireValue(Array.isArray(node)&&node.length>=2&&node.length<=128);
  const [head,...args]=node;
  const value=(n:unknown):Value=>{
   const v=evaluate(n,env,depth+1);requireValue(v!==undefined);return v;
  };
  const [lhs,rhs]=args;
  if(head==='block'||head==='toplevel'){
   let last;
   for(const child of args)last=evaluate(child,env,depth+1);
   return last;
  }
  if(head==='='){
   requireValue(args.length===2);
   if(Array.isArray(lhs)&&lhs[0]==='call'){
    const [,name,...params]=lhs;
    requireValue(env===scope&&typeof name==='string'&&params.every(p=>typeof p==='string')&&!defs.has(name));
    defs.set(name,{params,body:rhs});return;
   }
   const v=value(rhs);
   if(typeof lhs==='string')env.set(lhs,v);
   else{
    requireValue(Array.isArray(lhs)&&lhs[0]==='tuple'&&Array.isArray(v)&&lhs.length===v.length+1);
    v.forEach((x,i)=>{const k=lhs[i+1];requireValue(typeof k==='string');env.set(k,x)});
   }
   return v;
  }
  if(head==='let'){
   requireValue(args.length===1);
   return evaluate(lhs,new Map(env),depth+1);
  }
  if(head==='&&'||head==='||'){
   const test=value(lhs);
   requireValue(args.length===2&&typeof test==='boolean');
   return (head==='&&'?test:!test)?value(rhs):test;
  }
  if(head==='comparison'){
   requireValue(args.length===5&&[rhs,args[3]].every(op=>['<','>','<=','>=','==','!='].includes(op)));
   const a=value(lhs),b=value(args[2]),c=value(args[4]);
   return apply(rhs,[a,b])&&apply(args[3],[b,c]);
  }
  if(head==='for'){
   requireValue(env!==scope&&args.length===2&&Array.isArray(lhs)&&lhs[0]==='='&&typeof lhs[1]==='string');
   const sequence=value(lhs[2]);
   requireValue(Array.isArray(sequence)&&sequence.length<=256);
   for(const item of sequence){
    const local=new Map(env).set(lhs[1],item);
    evaluate(rhs,local,depth+1);
    for(const key of env.keys())if(key!==lhs[1])env.set(key,local.get(key)!);
   }
   return;
  }
  if(head==='vcat'){
   requireValue(args.length<=16);
   const rows=args.map(row=>{
    requireValue(Array.isArray(row)&&row[0]==='row'&&row.length>=2&&row.length<=17);
    return row.slice(1).map(v=>numeric(value(v)));
   });
   requireValue(rows.every(row=>row.length===rows[0].length));
   return {rows};
  }
  if(head==='if'){
   const test=value(lhs);requireValue(typeof test==='boolean'&&args.length===3);
   return value(test?rhs:args[2]);
  }
  if(head==='tuple'||head==='vect'){
   const result=args.map(value);requireValue(result.every(x=>typeof x!=='object'));
   return result as Scalar[];
  }
  if(head==='comprehension'||(head==='call'&&(lhs==='sum'||lhs==='prod')&&Array.isArray(rhs)&&rhs[0]==='generator')){
   const gen=head==='call'?rhs:lhs;
   requireValue(args.length===(head==='call'?2:1)&&Array.isArray(gen)&&gen.length===3&&gen[0]==='generator');
   const [,body,iteration]=gen;
   const filtered=Array.isArray(iteration)&&iteration[0]==='filter';
   const binding=filtered?iteration[2]:iteration;
   if(filtered)requireValue(iteration.length===3);
   requireValue(Array.isArray(binding)&&binding[0]==='='&&binding.length===3);
   const [,target,sequence]=binding;
   const names=Array.isArray(target)&&target[0]==='tuple'?target.slice(1):[target];
   requireValue(names.length>0&&names.length<=16&&names.every(p=>typeof p==='string')&&new Set(names).size===names.length);
   let columns:Value[];
   if(Array.isArray(sequence)&&sequence[0]==='call'&&['enumerate','zip'].includes(sequence[1])){
    columns=sequence.slice(2).map(value);
    if(sequence[1]==='enumerate'){
     requireValue(columns.length===1&&Array.isArray(columns[0]));
     columns.unshift(columns[0].map((_,i)=>i+1));
    }
   }else columns=[value(sequence)];
   requireValue(columns.every(Array.isArray)&&columns.length===names.length);
   const count=Math.min(...columns.map(col=>col.length));
   requireValue(count>0&&count<=256);
   const items:number[]=[];
   for(let i=0;i<count;i++){
    const local=new Map(env);
    columns.forEach((col,j)=>local.set(names[j],col[i]));
    if(filtered){
     const keep=evaluate(iteration[1],local,depth+1);
     requireValue(typeof keep==='boolean');
     if(!keep)continue;
    }
    const item=evaluate(body,local,depth+1);
    requireValue(typeof item==='number');
    items.push(item);
   }
   requireValue(items.length>0);
   return head==='call'?apply(lhs==='sum'?'+':'*',items):items;
  }
  if(head==='ref'){
   const list=value(lhs),i=numeric(value(rhs));
   if(matrix(list)){
    requireValue(args.length===3&&Number.isInteger(i)&&i>=1&&i<=list.rows.length);
    const j=numeric(value(args[2]));
    requireValue(Number.isInteger(j)&&j>=1&&j<=list.rows[0].length);
    return list.rows[i-1][j-1];
   }
   requireValue(args.length===2&&Array.isArray(list)&&Number.isInteger(i)&&i>=1&&i<=list.length);
   return list[i-1];
  }
  requireValue((head==='call'||head==='.')&&typeof lhs==='string');
  if(head==='call'&&lhs==='rand'){
   requireValue(!defs.has(lhs)&&!env.has(lhs));
   if(args.length===1)return draw();
   requireValue(args.length===2&&Number.isInteger(rhs)&&rhs>0&&rhs<=7);
   return Array.from({length:rhs},draw);
  }
  if(head==='call'&&lhs==='filter'){
   requireValue(args.length===3&&(rhs==='isodd'||rhs==='iseven'));
   const xs=value(args[2]);
   requireValue(Array.isArray(xs));
   const kept=xs.filter(x=>apply(rhs,[x]));
   requireValue(kept.length>0);
   return kept;
  }
  if(head==='.')requireValue(args.length===2&&Array.isArray(rhs)&&rhs[0]==='tuple');
  const operands:Value[]=(head==='.'?rhs.slice(1):args.slice(1)).map(value);
  requireValue(operands.length>0&&operands.length<=16);
  if(lhs==='range'){
   const [lo,hi,n]=operands.map(numeric);
   requireValue(operands.length===3&&Number.isInteger(n)&&n>=2&&n<=256);
   return Array.from({length:n},(_,i)=>checked(i===n-1?hi:lo+(hi-lo)*i/(n-1)));
  }
  if(lhs===':'){
   const start=numeric(operands[0]),end=numeric(operands.at(-1)!),step=operands.length===3?numeric(operands[1]):1;
   const ratio=(end-start)/step;
   const size=Math.floor(ratio+Number.EPSILON*Math.abs(ratio)*2)+1;
   requireValue([2,3].includes(operands.length)&&[start,step,end].every(x=>Math.abs(x)<=1e6)&&ratio>=0&&size>0&&size<=256);
   const hitEndpoint=Math.abs(ratio-(size-1))<=Number.EPSILON*Math.abs(ratio)*2;
   return Array.from({length:size},(_,i)=>checked(i>0&&i===size-1&&hitEndpoint?end:start+step*i));
  }
  const def=defs.get(lhs);
  if(def){
   if(head==='.'){
    const xs=operands[0];
    requireValue(operands.length===1&&def.params.length===1&&Array.isArray(xs));
    return xs.map(x=>{
     const result=evaluate(def.body,new Map(scope).set(def.params[0],x),depth+1);
     requireValue(result!==undefined&&typeof result!=='object');
     return result;
    });
   }
   requireValue(def.params.length===operands.length&&head==='call');
   const local=new Map(scope);
   def.params.forEach((name,i)=>local.set(name,operands[i]));
   return evaluate(def.body,local,depth+1);
  }
  if(operands.some(matrix)){
   const [a,b]=operands;
   requireValue(head==='call'&&operands.length===2&&matrix(a)&&lhs==='*'&&(matrix(b)||Array.isArray(b)));
   const rows=matrix(b)?b.rows:b.map(v=>[numeric(v)]);
   requireValue(a.rows[0].length===rows.length&&(budget-=a.rows.length*rows.length*rows[0].length)>0);
   const product=a.rows.map(row=>rows[0].map((_,j)=>row.reduce((sum,x,k)=>checked(sum+checked(x*rows[k][j])),0)));
   return matrix(b)?{rows:product}:product.map(row=>row[0]);
  }
  if(head==='call'&&!lhs.startsWith('.')&&operands.length===2&&operands.some(Array.isArray)){
   const [a,b]=operands;
   if(Array.isArray(a)&&Array.isArray(b)){
    requireValue((lhs==='+'||lhs==='-')&&a.length===b.length);
    return a.map((v,i)=>apply(lhs,[v,b[i]]));
   }
   requireValue(lhs==='*');
   return Array.isArray(a)?a.map(v=>apply('*',[v,b])):(b as Scalar[]).map(v=>apply('*',[a,v]));
  }
  if(head==='.'||lhs.startsWith('.')){
   const size=Math.max(1,...operands.map(v=>Array.isArray(v)?v.length:1));
   requireValue((budget-=size)>0);
   const each=(i:number)=>apply(lhs.replace(/^\./,''),operands.map(v=>{
    if(!Array.isArray(v))return v;
    requireValue(v.length===size||v.length===1);
    return v.length===1?v[0]:v[i];
   }));
   return operands.some(Array.isArray)?Array.from({length:size},(_,i)=>each(i)):each(0);
  }
  if(operands.length===1&&Array.isArray(operands[0])){
   const list=operands[0];
   if(lhs==='unique')return [...new Set(list)];
   if(lhs==='sort')return list.map(numeric).sort((a,b)=>a-b);
   if(lhs==='extrema')return [apply('min',list),apply('max',list)];
   if(lhs==='diff'){
    requireValue(list.length>1);
    return list.slice(1).map((v,i)=>checked(numeric(v)-numeric(list[i])));
   }
   if(lhs==='cumsum'){
    let sum=0;
    return list.map(v=>sum=checked(sum+numeric(v)));
   }
   if(lhs==='collect')return list.slice();
   if(lhs==='reverse')return list.slice().reverse();
   if(lhs==='first')return list[0];
   if(lhs==='last')return list[list.length-1];
   if(lhs==='length')return list.length;
   const op=new Map([['sum','+'],['prod','*'],['maximum','max'],['minimum','min']]).get(lhs);
   requireValue(op);
   return apply(op,list);
  }
  return apply(lhs,operands);
 }
 const answer=evaluate(program,scope,0);
 requireValue(answer!==undefined);
 return matrix(answer)?answer.rows:answer;
}
export function agrees(actual:ReturnType<typeof executeProgram>,reference:unknown):boolean{
 if(Array.isArray(actual))return Array.isArray(reference)&&actual.length===reference.length&&actual.every((v,i)=>agrees(v,reference[i]));
 if(typeof actual==='boolean')return actual===reference;
 return typeof reference==='number'&&Number.isFinite(reference)&&Math.abs(actual-reference)<=1e-12*Math.max(1,Math.abs(reference));
}

// Public-domain xoshiro256++ by Blackman & Vigna, scalar Float64 stream.
// Initial words from Random.Xoshiro(2026) in Julia 1.10. No bulk SIMD draws.
function xoshiro(){
 let a=0x4ea86b316b97ce75n,b=0x634c17c76ce93e7an,c=0xc63befd4e7b5f7bbn,d=0x0668f56b2a4a0b29n;
 const word=(n:bigint)=>BigInt.asUintN(64,n);
 const rotate=(x:bigint,k:bigint)=>word(x<<k)|(x>>(64n-k));
 return ()=>{
  const bits=word(rotate(word(a+d),23n)+a);
  const shift=word(b<<17n);
  c^=a;d^=b;b^=c;a^=d;c^=shift;d=rotate(d,45n);
  return Number(bits>>11n)/2**53;
 };
}
