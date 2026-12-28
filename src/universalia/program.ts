// Data-only Julia subset. No object property access, dynamic imports, or host callbacks.
import {algebra,constructors,evaluatePolynomial,isPolynomial,type Polynomial} from './polynomial.ts';
import {derivative,bracket,secant,sine,cosine} from './calculus.ts';
type Scalar=number|boolean;
type Matrix={rows:number[][]};
type Value=Scalar|Scalar[]|Matrix|Polynomial;
const matrix=(a:Value):a is Matrix=>typeof a==='object'&&!Array.isArray(a)&&'rows' in a;
// Julia dispatches sin(pi) and tan(pi) specially. Arithmetic such as 1pi
// promotes the irrational to binary64 and must keep its small residual.
const irrationalPi=Symbol('π');
type Scope=Map<string,Value|typeof irrationalPi>;
type Definition={params:string[];body:unknown;scope:Scope;lexical:Definitions};
type Definitions=Map<string,Definition>;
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
 ['identity',x=>x],['zero',()=>0],['one',()=>1],
 ['round',x=>x-Math.floor(x)===.5?2*Math.round(x/2):Math.round(x)],
 ['factorial',x=>{
  requireValue(Number.isInteger(x)&&x>=0&&x<=17);
  let p=1;for(let i=2;i<=x;i++)p*=i;return p;
 }],
 ['sind',x=>Math.sin(x*Math.PI/180)],['cosd',x=>Math.cos(x*Math.PI/180)],['tand',x=>Math.tan(x*Math.PI/180)],
 ['sinpi',x=>Math.sin(Math.PI*x)],['cospi',x=>Math.cos(Math.PI*x)],['abs2',x=>x*x],
 ['exp2',x=>2**x],['log2',Math.log2],['expm1',Math.expm1],['log1p',Math.log1p],['cbrt',Math.cbrt],
 ['rad2deg',x=>x*(180/Math.PI)],['deg2rad',x=>x*(Math.PI/180)],
 ['abs',Math.abs],['sqrt',Math.sqrt],['sin',sine],['cos',cosine],['tan',Math.tan],['exp',Math.exp],
 ['log',Math.log],['log10',Math.log10],['acos',Math.acos],['asin',Math.asin],['atan',Math.atan],
 ['sinh',Math.sinh],['cosh',Math.cosh],['tanh',Math.tanh],['sign',Math.sign],['ceil',Math.ceil],['floor',Math.floor]
]);
const combinators=new Set(['map','mapreduce','quadgk','find_zero','find_zeros','filter','sum','prod']);
// Gauss 7 / Kronrod 15 on finite intervals. The embedded discrepancy is
// an error estimate only. Never silently accept an unconverged subdivision.
const nodes=[.9914553711208126,.9491079123427585,.8648644233597691,.7415311855993945,
 .5860872354676911,.4058451513773972,.20778495500789847];
const kronrod=[.022935322010529224,.06309209262997855,.10479001032225018,.14065325971552592,
 .1690047266392679,.19035057806478542,.20443294007529889,.20948214108472782];
const gauss=[.1294849661688697,.27970539148927664,.3818300505051189,.4179591836734694];
function rule(f:(x:number)=>number,points:number[]){
 function panel(l:number,r:number){
  const center=(l+r)/2,width=(r-l)/2,y=f(center);
  let k=kronrod[7]*y,g=gauss[3]*y;
  nodes.forEach((node,i)=>{
   const dx=width*node,pair=f(center-dx)+f(center+dx);
   k+=kronrod[i]*pair;
   if(i%2===1)g+=gauss[(i-1)/2]*pair;
  });
  return {l,r,estimate:checked(width*k),error:checked(Math.abs(width*(k-g)))};
 }
 const panels=points.slice(1).map((r,i)=>panel(points[i],r));
 while(true){
  const estimate=checked(panels.reduce((s,p)=>s+p.estimate,0));
  const error=checked(panels.reduce((s,p)=>s+p.error,0));
  if(error<=Math.sqrt(Number.EPSILON)*Math.abs(estimate))return {estimate,error,ok:true};
  if(panels.length>=16)return {estimate,error,ok:false};
  const j=panels.reduce((best,p,i)=>p.error>panels[best].error?i:best,0);
  const {l,r}=panels[j],mid=(l+r)/2;
  panels[j]=panel(l,mid);
  panels.push(panel(mid,r));
 }
}
function quadrature(f:(x:number)=>number,points:number[]){
 const ascending=points[0]<points[1];
 requireValue(points.length>=2&&points.length<=6&&points.every((x,i)=>
  Math.abs(x)<=1e6&&(!i||(ascending?x>points[i-1]:x<points[i-1]))));
 const direct=rule(f,points);
 if(direct.ok)return [direct.estimate,direct.error];
 const mapped=rule(z=>{
  const i=Math.floor(z),t=z-i,a=points[i],b=points[i+1];
  const x=t<=.5?a+(b-a)*t**2*(3-2*t):b-(b-a)*(1-t)**2*(1+2*t);
  requireValue(x!==a&&x!==b);
  return checked(f(x)*(b-a)*(6*t)*(1-t));
 },points.map((_,i)=>i));
 requireValue(mapped.ok&&Math.abs(mapped.estimate-direct.estimate)<=8*(direct.error+mapped.error));
 return [mapped.estimate,mapped.error];
}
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
  if(op==='iszero')return a===0;
  if(op==='isodd'||op==='iseven'){
   requireValue(Number.isInteger(a));
   return (a%2===0)===(op==='iseven');
  }
  if(op==='tand')requireValue(Math.abs(Math.cos(a*Math.PI/180))>=1e-8);
  const fn=unary.get(op);requireValue(fn);return checked(fn(a));
 }
 requireValue(nums.length===2);
 switch(op){
  case 'div':requireValue(Number.isInteger(a)&&Number.isInteger(b));return checked(Math.trunc(a/b));
  case 'isapprox':return Math.abs(a-b)<=Math.sqrt(Number.EPSILON)*Math.max(Math.abs(a),Math.abs(b));
  case 'atan':return checked(Math.atan2(a,b));
  case 'rem':return checked(a%b);
  case 'hypot':return checked(Math.hypot(a,b));
  case 'log':requireValue(a>0&&a!==1&&b>0);return checked(Math.log(b)/Math.log(a));
  case '-':return checked(a-b);
  case '/':return checked(a/b);
  case '^':{
   requireValue(Math.abs(b)<=16&&(a!==0||b>0));
   // Fixed multiplication order keeps polynomial cancellation independent
   // of the host's implementation of pow during root isolation.
   if(!Number.isInteger(b)||b<0)return checked(a**b);
   let value=1,factor=a;
   for(let n=b;n>0;n>>=1){
    if(n&1)value*=factor;
    if(n>1)factor*=factor;
   }
   return checked(value);
  }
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
 let budget=4096,numerical=32768,samples=2048,sampling=false;
 const charge=(cost=1)=>requireValue((sampling?(numerical-=cost):(budget-=cost))>0);
 function sample(f:(x:number)=>Scalar,x:number){
  requireValue(--samples>=0);
  const outer=sampling;
  sampling=true;
  try{return numeric(f(x))}finally{sampling=outer}
 }
 const draw=xoshiro();
 const scope:Scope=new Map<string,Value|typeof irrationalPi>([['π',irrationalPi],['pi',irrationalPi],['ℯ',Math.E]]);
 function evaluate(node:unknown,env:Scope,depth:number,defs:Definitions):Value|undefined{
  charge();requireValue(depth<36);
  if(typeof node==='number')return checked(node);
  if(typeof node==='boolean')return node;
  if(typeof node==='string'){
   const value=env.get(node);requireValue(value!==undefined);return value===irrationalPi?Math.PI:value;
  }
  requireValue(Array.isArray(node)&&node.length>=2&&node.length<=128);
  const [head,...args]=node;
  const isPi=(n:unknown)=>typeof n==='string'&&env.get(n)===irrationalPi;
  const value=(n:unknown):Value=>{
   const v=evaluate(n,env,depth+1,defs);requireValue(v!==undefined);return v;
  };
  const [lhs,rhs]=args;
  if(head==='probe'){
   requireValue(args.length<=16&&args.every(a=>Array.isArray(a)&&a[0]==='call'));
   return args.length===1?value(lhs):args.map(a=>numeric(value(a)));
  }
  if(head==='points'){
   const xs=value(lhs),ys=value(rhs);
   requireValue(args.length===2&&Array.isArray(xs)&&Array.isArray(ys)&&xs.length===ys.length&&xs.length<=128);
   return {rows:xs.map((x,i)=>[numeric(x),numeric(ys[i])])};
  }
  if(head==='curve'||head==='parametric'){
   const a=numeric(value(lhs)),b=numeric(value(rhs));
   requireValue(a<b&&Math.max(Math.abs(a),Math.abs(b))<=1e6&&
    (head==='curve'?args.length>=3&&args.length<=6:args.length===4));
   return {rows:Array.from({length:17},(_,i)=>{
    const x=i===16?b:a+(b-a)*(i/16);
    const ys=args.slice(2).map(fn=>sample(t=>{
     if(typeof fn==='string')return numeric(value(['call',fn,t]));
     requireValue(Array.isArray(fn)&&fn.length===3&&fn[0]==='->'&&typeof fn[1]==='string');
     const result=evaluate(fn[2],new Map(env).set(fn[1],t),depth+1,new Map(defs));
     requireValue(typeof result==='number');return result;
    },x));
    return head==='curve'?[x,...ys]:ys;
   })};
  }
  if(head==='repeatinner'||head==='repeatouter'){
   const xs=value(lhs),n=numeric(value(rhs));
   requireValue(args.length===2&&Array.isArray(xs)&&Number.isInteger(n)&&n>0&&xs.length*n<=256);
   charge(xs.length*n);
   return Array.from({length:xs.length*n},(_,i)=>xs[head==='repeatinner'?Math.floor(i/n):i%xs.length]);
  }
  if(head==='question'){
   requireValue(args.length===2);
   const answer=numeric(value(lhs)),tolerance=numeric(value(rhs));
   requireValue(tolerance>=0);
   return [answer,tolerance];
  }
  if(head==='slope'){
   requireValue(args.length===3&&typeof lhs==='string'&&!env.has(lhs));
   const x=numeric(value(args[2])),def=defs.get(lhs);
   requireValue(def?def.params.length===1:unary.has(lhs));
   const t=def?.params[0]??'#argument',scope=def?.scope??env;
   return derivative(def?.body??['call',lhs,t],t,x,rhs,name=>{
    const a=scope.get(name);
    requireValue(a!==undefined);
    return a===irrationalPi?Math.PI:numeric(a);
   },()=>charge());
  }
  if(head==='block'||head==='toplevel'){
   let last;
   for(const child of args)last=evaluate(child,env,depth+1,defs);
   return last;
  }
  if(head==='='){
   requireValue(args.length===2);
   if(Array.isArray(lhs)&&lhs[0]==='call'){
    const [,name,...params]=lhs;
    requireValue(typeof name==='string'&&!env.has(name)&&!defs.has(name)&&!unary.has(name)&&!combinators.has(name)&&!constructors.has(name));
    requireValue(params.every(p=>typeof p==='string'&&p!==name)&&new Set(params).size===params.length);
    defs.set(name,{params,body:rhs,scope:env,lexical:defs});return;
   }
   const v=value(rhs);
   if(typeof lhs==='string'){requireValue(!defs.has(lhs));env.set(lhs,isPi(rhs)?irrationalPi:v)}
   else{
    const items=matrix(v)&&Array.isArray(rhs)&&rhs[0]==='tuple'?v.rows:v;
    requireValue(Array.isArray(lhs)&&lhs[0]==='tuple'&&Array.isArray(items)&&lhs.length===items.length+1);
    const markers=Array.isArray(rhs)&&rhs[0]==='tuple'?rhs.slice(1).map(isPi):[];
    items.forEach((x,i)=>{const k=lhs[i+1];requireValue(typeof k==='string'&&!defs.has(k));env.set(k,markers[i]?irrationalPi:x)});
   }
   return v;
  }
  if(head==='let'){
   requireValue(args.length===1);
   return evaluate(lhs,new Map(env),depth+1,new Map(defs));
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
    evaluate(rhs,local,depth+1,new Map(defs));
    for(const key of env.keys())if(key!==lhs[1])env.set(key,local.get(key)!);
   }
   return;
  }
  if(head==='hcat'){
   requireValue(args.length<=16);
   const cols=args.map(value);
   if(cols.every(x=>typeof x==='number'))return {rows:[cols]};
   requireValue(cols.every(Array.isArray)&&cols.every(c=>c.length===cols[0].length&&c.length<=16));
   return {rows:cols[0].map((_,i)=>cols.map(c=>numeric(c[i])))};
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
   const result=args.map(value);
   if(head==='tuple'&&result.every(Array.isArray)){
    requireValue(result.length*result[0].length<=256&&result.every(r=>r.length===result[0].length));
    return {rows:result.map(r=>r.map(numeric))};
   }
   requireValue(result.every(x=>typeof x!=='object'));
   return result as Scalar[];
  }
  if(head==='comprehension'||(head==='call'&&(lhs==='sum'||lhs==='prod')&&Array.isArray(rhs)&&rhs[0]==='generator')){
   const gen=head==='call'?rhs:lhs;
   if(head==='comprehension'&&args.length===1&&Array.isArray(gen)&&gen.length===4&&gen[0]==='generator'){
    const [,body,a,b]=gen;
    requireValue([a,b].every(x=>Array.isArray(x)&&x.length===3&&x[0]==='='&&typeof x[1]==='string')&&a[1]!==b[1]);
    const xs=value(a[2]),ys=value(b[2]);
    requireValue(Array.isArray(xs)&&Array.isArray(ys)&&xs.length<=16&&ys.length<=16);
    const rows=xs.map(()=>[] as number[]);
    // Julia iterates the first index fastest.
    for(const y of ys)xs.forEach((x,i)=>{
     const local=new Map(env).set(a[1],x).set(b[1],y);
     const result=evaluate(body,local,depth+1,new Map(defs));
     requireValue(typeof result==='number');
     rows[i].push(result);
    });
    return {rows};
   }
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
     const keep=evaluate(iteration[1],local,depth+1,new Map(defs));
     requireValue(typeof keep==='boolean');
     if(!keep)continue;
    }
    const item=evaluate(body,local,depth+1,new Map(defs));
    requireValue(typeof item==='number');
    items.push(item);
   }
   requireValue(items.length>0);
   return head==='call'?apply(lhs==='sum'?'+':'*',items):items;
  }
  if(head==='ref'){
   const list=value(lhs),i=rhs==='end'&&Array.isArray(list)?list.length:numeric(value(rhs));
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
  if(head==='call'&&args.length===2&&(lhs==='sin'||lhs==='tan')&&isPi(rhs))return 0;
  if(head==='call'&&lhs==='rand'){
   requireValue(!defs.has(lhs)&&!env.has(lhs));
   if(args.length===1)return draw();
   requireValue(args.length===2&&Number.isInteger(rhs)&&rhs>0&&rhs<=7);
   return Array.from({length:rhs},draw);
  }
  const flex=defs.get(lhs);
  if(head==='call'&&flex&&Array.isArray(flex.body)&&flex.body[0]==='defaults'){
   const positional:Value[]=[],keywords=new Map<string,Value>();
   for(const a of args.slice(1)){
    if(Array.isArray(a)&&a[0]==='named'){
     requireValue(a.length===3&&typeof a[1]==='string'&&!keywords.has(a[1]));
     keywords.set(a[1],value(a[2]));
    }else positional.push(value(a));
   }
   let i=flex.params.length;
   requireValue(i<=positional.length);
   const local=new Map(flex.scope);
   flex.params.forEach((k,j)=>local.set(k,positional[j]));
   const run=(a:unknown)=>evaluate(a,local,depth+1,new Map(flex.lexical));
   for(const opt of flex.body.slice(2)){
    requireValue(Array.isArray(opt)&&opt.length===3&&['optional','named'].includes(opt[0])&&typeof opt[1]==='string');
    const k=opt[1];
    if(opt[0]==='optional'&&i<positional.length)local.set(k,positional[i++]);
    else if(opt[0]==='named'&&keywords.has(k)){local.set(k,keywords.get(k)!);keywords.delete(k)}
    else{
     const result=run(opt[2]);requireValue(result!==undefined);local.set(k,result);
    }
   }
   requireValue(!keywords.size&&i===positional.length);
   return run(flex.body[1]);
  }
  if(head==='call'&&combinators.has(lhs)&&(!['sum','prod'].includes(lhs)||args.length===3)){
   requireValue(!env.has(lhs)&&(lhs==='quadgk'?args.length>=4&&args.length<=8:lhs==='find_zeros'?[3,4].includes(args.length):args.length===(lhs==='mapreduce'?4:3)));
   const callback=(x:Scalar):Scalar=>{
    requireValue(typeof x==='number');
    let result;
    if(typeof rhs==='string'){
     requireValue((defs.has(rhs)||unary.has(rhs)||['iseven','isodd','-','+'].includes(rhs))&&!env.has(rhs));
     result=value(['call',rhs,x]);
    }else{
     requireValue(Array.isArray(rhs)&&rhs.length===3&&rhs[0]==='->'&&typeof rhs[1]==='string');
     requireValue(!defs.has(rhs[1])&&!combinators.has(rhs[1])&&!unary.has(rhs[1]));
     result=evaluate(rhs[2],new Map(env).set(rhs[1],x),depth+1,new Map(defs));
    }
    requireValue(typeof result==='number'||typeof result==='boolean');
    return result;
   };
   if(lhs==='quadgk'){
    const points=args.slice(2).map(p=>numeric(value(p)));
    const def=defs.get(rhs);
    if(points.length===2&&def?.params.length===1){
     let body=def.body;
     if(Array.isArray(body)&&body[0]==='block'&&body.length===2)body=body[1];
     const cond=Array.isArray(body)&&body[0]==='if'?body[1]:null;
     if(Array.isArray(cond)&&cond.length===4&&cond[0]==='call'&&['<','<=','>','>='].includes(cond[1])
      &&def.params[0]===cond[2]&&typeof cond[3]==='number'&&Math.min(...points)<cond[3]&&cond[3]<Math.max(...points))
      points.splice(1,0,cond[3]);
    }
    return quadrature(x=>sample(callback,x),points);
   }
   if(lhs==='find_zeros'){
    const range=args.length===3?value(args[2]):args.slice(2).map(value);
    requireValue(Array.isArray(range)&&range.length===2);
    const a=numeric(range[0]),b=numeric(range[1]);
    requireValue(-1e6<=a&&a<b&&b<=1e6);
    const roots:number[]=[],fn=(x:number)=>sample(callback,x);
    let left=a,last=fn(a);
    if(last===0)roots.push(a);
    const grid=Array.from({length:128},(_,i)=>i===127?b:a+(b-a)*((i+1)/128));
    if(a<0&&b>0&&!grid.includes(0))grid.push(0);
    for(const right of grid.sort((x,y)=>x-y)){
     const y=fn(right);
     if(y===0){requireValue(last!==0);roots.push(right)}
     else if(last!==0&&(y<0)!==(last<0))roots.push(bracket(fn,left,right));
     requireValue(roots.length<=16);
     left=right;last=y;
    }
    requireValue(roots.length);return roots;
   }
   const xs=value(args.at(-1));
   if(lhs==='find_zero'&&typeof xs==='number')return secant(x=>sample(callback,x),xs);
   requireValue(Array.isArray(xs)&&xs.length<=256);
   if(lhs==='find_zero'){
    requireValue(xs.length===2);
    return bracket(x=>sample(callback,x),numeric(xs[0]),numeric(xs[1]));
   }
   const items=xs.map(callback);
   if(lhs==='filter'){
    requireValue(items.every(x=>typeof x==='boolean'));
    const kept=xs.filter((_,i)=>items[i]);
    requireValue(kept.length>0);
    return kept;
   }
   requireValue(items.every(x=>typeof x==='number'));
   if(lhs==='map')return items;
   const op=lhs==='mapreduce'?args[2]:lhs==='sum'?'+':'*';
   requireValue(op==='+'||op==='*');
   return apply(op,items);
  }
  if(head==='.')requireValue(args.length===2&&Array.isArray(rhs)&&rhs[0]==='tuple');
  const operands:Value[]=(head==='.'?rhs.slice(1):args.slice(1)).map(value);
  if(head==='call'&&(constructors.has(lhs)||operands.some(isPolynomial))){
   requireValue(!env.has(lhs)&&!defs.has(lhs));
   return algebra(lhs,operands);
  }
  requireValue(operands.length>0&&operands.length<=16);
  if(sampling&&lhs==='log')requireValue(Math.abs(numeric(operands.at(-1)!))>=1e-14);
  const p=env.get(lhs);
  if(isPolynomial(p)){
   requireValue(head==='call'&&operands.length===1);
   return evaluatePolynomial(p,numeric(operands[0]));
  }
  if(lhs==='vcat'&&head==='call'){
   const xs=operands.flatMap(a=>Array.isArray(a)?a.map(numeric):[numeric(a)]);
   requireValue(xs.length<=256);return xs;
  }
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
     const result=evaluate(def.body,new Map(def.scope).set(def.params[0],x),depth+1,new Map(def.lexical));
     requireValue(result!==undefined&&typeof result!=='object');
     return result;
    });
   }
   requireValue(def.params.length===operands.length&&head==='call');
   const local=new Map(def.scope);
   def.params.forEach((name,i)=>local.set(name,isPi(args[i+1])?irrationalPi:operands[i]));
   return evaluate(def.body,local,depth+1,new Map(def.lexical));
  }
  if(head==='call'&&operands.length===2){
   const [a,b]=operands;
   if(lhs==='in'&&typeof a==='number'&&Array.isArray(b))return b.includes(a);
   if(Array.isArray(a)&&Array.isArray(b)){
    if(lhs==='dot'){
     requireValue(a.length===b.length);
     return apply('+',a.map((x,i)=>apply('*',[x,b[i]])));
    }
    if(lhs==='intersect'){
     charge(a.length*b.length);
     const right=new Set(b),both=[...new Set(a.filter(x=>right.has(x)))];
     requireValue(both.length);return both;
    }
   }
  }
  if(operands.some(matrix)){
   const [a,b]=operands;
   requireValue(head==='call'&&operands.length===2&&matrix(a)&&lhs==='*'&&(matrix(b)||Array.isArray(b)));
   const rows=matrix(b)?b.rows:b.map(v=>[numeric(v)]);
   requireValue(a.rows[0].length===rows.length);
   charge(a.rows.length*rows.length*rows[0].length);
   const product=a.rows.map(row=>rows[0].map((_,j)=>row.reduce((sum,x,k)=>checked(sum+checked(x*rows[k][j])),0)));
   return matrix(b)?{rows:product}:product.map(row=>row[0]);
  }
  if(head==='call'&&!lhs.startsWith('.')&&operands.length===2&&operands.some(Array.isArray)){
   const [a,b]=operands;
   if(Array.isArray(a)&&Array.isArray(b)){
    requireValue((lhs==='+'||lhs==='-')&&a.length===b.length);
    return a.map((v,i)=>apply(lhs,[v,b[i]]));
   }
   if(lhs==='/'&&Array.isArray(a))return a.map(v=>apply('/',[v,b]));
   requireValue(lhs==='*');
   return Array.isArray(a)?a.map(v=>apply('*',[v,b])):(b as Scalar[]).map(v=>apply('*',[a,v]));
  }
  if(head==='.'||lhs.startsWith('.')){
   const size=Math.max(1,...operands.map(v=>Array.isArray(v)?v.length:1));
   charge(size);
   const each=(i:number)=>apply(lhs.replace(/^\./,''),operands.map(v=>{
    if(!Array.isArray(v))return v;
    requireValue(v.length===size||v.length===1);
    return v.length===1?v[0]:v[i];
   }));
   return operands.some(Array.isArray)?Array.from({length:size},(_,i)=>each(i)):each(0);
  }
  if(operands.length===1&&Array.isArray(operands[0])){
   const list=operands[0];
   if(lhs==='-')return list.map(x=>-numeric(x));
   if(lhs==='norm')return checked(Math.hypot(...list.map(numeric)));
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
  if(lhs==='digits'&&operands.length===1){
   const n=numeric(operands[0]);requireValue(Number.isInteger(n)&&n>=0);
   return [...String(n)].reverse().map(Number);
  }
  return apply(lhs,operands);
 }
 const answer=evaluate(program,scope,0,new Map());
 requireValue(answer!==undefined);
 return isPolynomial(answer)?answer.coefficients:matrix(answer)?answer.rows:answer;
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
