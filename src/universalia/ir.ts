import {semantics,type Semantics} from './semantics.ts';
export type Sort='scalar'|'vector'|'matrix'|'tensor'|'set'|'boolean'|'complex'|'function'|'distribution'|'random-variable';
export type Context=Record<string,{role:'parameter'|'variable'|'constant'|'function';sort:Sort;domain?:string;assumptions?:string[]}>;
export type Tree={op:string;args:Tree[];value?:string;bind?:string;implicit?:boolean;grouped?:boolean};
export interface MathIR{
 schema:2; semantics:Semantics;source:string; anchor:string; context:Context; tree?:Tree; dependencies:string[];
 constraints?:{test:'nonzero'|'nonnegative'|'positive';argument:Tree}[];
 status:'complete'|'partial'|'unsupported';diagnostic?:string; assumptions:string[];
}
const node=(op:string,args:Tree[]=[],value?:string):Tree=>({op,args,value});
const ops=new Map(Object.entries({'=':'Equal','<':'Less','>':'Greater','\\le':'LessEqual','\\leq':'LessEqual','\\ge':'GreaterEqual','\\geq':'GreaterEqual','\\ne':'NotEqual','\\neq':'NotEqual','\\in':'In','\\approx':'Approx','\\to':'To','\\rightarrow':'To','+':'Add','-':'Subtract','*':'Multiply','\\cdot':'Dot','\\times':'Times','/':'Divide','\\circ':'Compose'}));
const greek=/^\\(?:alpha|beta|gamma|delta|epsilon|varepsilon|pi|rho|mu|sigma|xi|theta|lambda|omega|phi|psi|tau|nu|eta|varphi|Delta|Gamma|Omega|Phi|Sigma|Theta)$/;
const builtins=/^\\(?:sin|cos|tan|exp|arcsin|arccos|arctan|sinh|cosh|tanh|ln|log|sec|csc|cot|min|max|det)$/;
const accents=new Map(Object.entries({'\\vec':'Vector','\\hat':'Hat','\\bar':'Bar','\\overline':'Overline','\\tilde':'Tilde','\\sqrt':'Sqrt','\\mathcal':'Calligraphic','\\mathbf':'Bold'}));
const groups=new Map(Object.entries({'(' :')','[':']','{':'}','\\{':'\\}','\\langle':'\\rangle','\\lvert':'\\rvert','\\lVert':'\\rVert','\\lfloor':'\\rfloor'}));
const symbol=(s:string)=>/^[a-zA-Z]$/.test(s)||greek.test(s);
const number=(s:string)=>/^(?:\d+(\.\d+)?|\.\d+)$/.test(s);
const relation=(s:string)=>ops.has(s)&&!['+','-','*','/','\\cdot','\\times','\\circ'].includes(s);
const starts=(s:string)=>symbol(s)||number(s)||groups.has(s)||builtins.test(s)||accents.has(s)||['\\pi','\\infty','\\frac','\\dfrac','\\tfrac','\\sum','\\prod','\\lim','\\int','\\iint','\\partial','\\nabla'].includes(s);
function parse(source:string,context:Context,accepted:Tree[],depth=0):Tree{
 if(depth>12)throw Error('nesting');
 const block=/^\\begin\{(bmatrix|pmatrix|matrix|cases|aligned|align\*?)\}([\s\S]+)\\end\{\1\}$/.exec(source.trim());
 if(block){
  const kind=block[1],lines=block[2].trim().replace(/\\\\$/,'').split('\\\\');
  const rows=lines.map(line=>{
   const parts=kind.startsWith('align')?[line.replace(/&/g,'')]:line.split('&');
   return node('Row',parts.map(s=>parse(s,context,accepted,depth+1)));
  });
  if(rows.some(r=>r.args.length!==rows[0].args.length)||(kind==='cases'&&rows[0].args.length!==2))throw Error('shape');
  return node(kind==='cases'?'Piecewise':kind.startsWith('align')?'Derivation':'Matrix',rows);
 }
 const tokens=(source.match(/\\[a-zA-Z]+|\\[^\n]|\d+(?:\.\d+)?|\.\d+|[^\s]/g)??[])
  .filter(s=>!['\\left','\\right','\\,','\\;','\\!','\\ ','\\quad','\\qquad','\\big','\\Big'].includes(s));
 if(tokens.length>384)throw Error('budget');
 let i=0;
 const cur=()=>tokens[i]??'';
 const take=()=>tokens[i++]??'';
 const need=(s:string)=>{if(take()!==s)throw Error('expected '+s)};
 const remember=(t:Tree)=>{accepted.push(t);return t};
 const argument=()=>{
  if(number(cur())&&cur().length>1)throw Error('ungrouped script');
  return atom();
 };
 function limits(){
  let lo:Tree|undefined,hi:Tree|undefined;
  if(cur()==='_'){take();lo=argument()}
  if(cur()==='^'){take();hi=argument()}
  return {lo,hi};
 }
 function atom():Tree{
  const s=take();
  if(number(s))return remember(node('Number',[],s));
  if(['\\pi','\\infty'].includes(s))return remember(node('Constant',[],s));
  if(symbol(s))return remember(node('Symbol',[],s));
  if(s==='\\frac'||s==='\\dfrac'||s==='\\tfrac'){
   if(cur()!=='{')throw Error('fraction groups');
   const a=atom();if(cur()!=='{')throw Error('fraction groups');
   return node('Divide',[a,atom()]);
  }
  if(accents.has(s)){
   if(s==='\\sqrt'&&cur()==='[')throw Error('root index');
   return node(accents.get(s)!,[argument()]);
  }
  if(s==='\\partial'||s==='\\nabla')return node(s==='\\partial'?'Partial':'Nabla',[term()]);
  if(s==='\\mathbb'){
   need('{');const name=take();need('}');
   if(!/^[ERNQCZ]$/.test(name))throw Error('blackboard symbol');
   return node('Blackboard',[],name);
  }
  if(s==='\\operatorname'){
   need('{');const name=take()+take()+take();need('}');
   if(name!=='Var'||cur()!=='(')throw Error('operator');
   return node('Variance',[atom()]);
  }
  if(groups.has(s)||s==='|'){
   const args=[expr()];
   while(cur()===','){take();args.push(expr())}
   need(groups.get(s)??'|');
   if(s==='\\{')return node('Set',args);
   if(s==='\\langle')return node('Vector',args);
   if(args.length>1){
    if(s==='['&&args.length===2)return node('ClosedInterval',args);
    if(s==='(')return node('Tuple',args);
    throw Error('ambiguous group');
   }
   if(s==='[')throw Error('ambiguous brackets');
   if(s==='\\lfloor')return node('Floor',args);
   if(s==='\\lVert')return node('Norm',args);
   return s==='|'||s==='\\lvert'?node('Abs',args):args[0];
  }
  if(builtins.test(s)){
   const {lo,hi}=limits();
   if(lo&&s!=='\\log')throw Error('function subscript');
   if(cur()!=='('&&cur()!=='{')throw Error('function extent');
   const input=atom();
   const call=node('Apply',[node('Function',lo?[lo]:[],s),...(input.op==='Tuple'?input.args:[input])]);
   if(hi?.op==='Negate')throw Error('inverse notation');
   return hi?node('Power',[call,hi]):call;
  }
  if(s==='\\sum'||s==='\\prod'||s==='\\lim'){
   const {lo,hi}=limits(),lim=s==='\\lim';
   if(lo?.op!==(lim?'To':'Equal')||lo.args[0].op!=='Symbol'||lim===!!hi)throw Error('bounds');
   const body=expr(3);
   if(['+','-'].includes(cur()))throw Error('binder extent');
   return {...node(lim?'Limit':s==='\\sum'?'Sum':'Product',hi?[lo.args[1],hi,body]:[lo.args[1],body]),bind:lo.args[0].value};
  }
  if(s==='\\int'||s==='\\iint'){
   const {lo,hi}=limits();
   if(!!lo!==!!hi)throw Error('integral bounds');
   const body=expr(2,true);
   let result=body;
   for(let j=0;j<(s==='\\int'?1:2);j++){
    need('d');if(!symbol(cur()))throw Error('differential');
    result={...node('Integral',lo&&hi?[lo,hi,result]:[result]),bind:take()};
   }
   if(s==='\\iint'&&lo)throw Error('region');
   return result;
  }
  throw Error(s?'unknown '+s:'missing operand');
 }
 function term():Tree{
  if(cur()==='-'||cur()==='+')return node(take()==='-'?'Negate':'Positive',[term()]);
  let a=atom();
  if(cur()==='_'){take();a=node('Subscript',[a,argument()])}
  while(cur()==="'"){take();a=node('Prime',[a])}
  if(cur()==='('&&a.op==='Blackboard'&&a.value==='E')a=node('Expectation',[atom()]);
  if(cur()==='('&&a.op==='Symbol'&&!context[a.value!]&&a.value==='x'&&!['t','0','1'].includes(tokens[i+1]))throw Error('variable or call');
  if(cur()==='('&&(a.op==='Prime'||a.op==='Subscript'||a.op==='Symbol'&&(context[a.value!]?context[a.value!].role==='function':/^[fgFhHGPQpqrsyuvwxzVALSTKdiIRCDMWN]$|^\\(?:theta|sigma|phi)$/.test(a.value!)))){
   const input=atom();
   a=node('Apply',[a,...(input.op==='Tuple'?input.args:[input])]);
  }
  if(cur()==='^'){
   take();
   if(a.op==='Symbol'&&a.value==='e'&&!context.e)a=node('Constant',[],'e');
   if((a.op==='Symbol'||a.op==='Subscript')&&cur()==='{'&&tokens[i+1]==='(')throw Error('derivative or exponent');
   a=node('Power',[a,argument()]);
   if(cur()==='('&&a.args[1].op==='Negate')throw Error('inverse or reciprocal');
  }
  if(cur()==='!'){take();a=node('Factorial',[a])}
  return a;
 }
 function expr(min=1,integrand=false):Tree{
  let a=term();
  while(cur()){
   const s=cur();
   if(integrand&&s==='d'&&symbol(tokens[i+1]??''))break;
   const implicit=starts(s),op=implicit?'Multiply':ops.get(s);
   if(!op)break;
   const priority=relation(s)?1:s==='+'||s==='-'?2:3;
   if(priority<min)break;
   if(!implicit)take();
   else if(number(s)||a.op==='Divide'&&tokens[i-1]!=='}')throw Error('ambiguous juxtaposition');
   const b=expr(priority+1,integrand);
   if(priority===1&&a.op==='Chain')a.args.push(node(op),b);
   else if(priority===1&&[...ops].some(([key,v])=>relation(key)&&a.op===v)){
    a=node('Chain',[a.args[0],node(a.op),a.args[1],node(op),b]);
   }else {
    a=node(op,[a,b]);
    if(implicit){a.implicit=true;if(s==='(')a.grouped=true}
   }
  }
  return a;
 }
 const t=expr();
 if(i!==tokens.length)throw Error('trailing '+cur());
 return t;
}
function structural(source:string,anchor:string,context:Context):Omit<MathIR,'semantics'>{
 const ir:Omit<MathIR,'semantics'>={schema:2,source,anchor,context,status:'unsupported',dependencies:[],assumptions:['single-letter variables','standard calculus function notation','[a,b] closed interval','(a,b) ordered arguments or coordinates']};
 const accepted:Tree[]=[];
 try{
  if(source.length>2048)throw Error('budget');
  if((source.match(/\\left\b/g)?.length??0)!==(source.match(/\\right\b/g)?.length??0))throw Error('unmatched delimiter');
  if(/\bx\s*\(\s*\d+\s*[+\-*/]/.test(source))throw Error('ambiguous juxtaposition');
  if(/\b[fgFhH]\s*\^\s*\{\s*-1\s*\}/.test(source))throw Error('inverse or reciprocal');
  if(/(^|[^\\a-zA-Z])[a-zA-Z]{3}/.test(source.replace(/\\(?:begin|end|operatorname)\{[A-Za-z*]+\}/g,' ')))throw Error('word or product');
  if(/(^|[^\\a-zA-Z])d[a-zA-Z]/.test(source)&&!source.includes('\\int')&&!source.includes('\\iint')){
   const d=/^\s*d([a-zA-Z])\s*\/\s*d([a-zA-Z])\s*$/.exec(source);
   if(!d)throw Error('differential notation');
   ir.tree={...node('Derivative',[node('Symbol',[],d[1])]),bind:d[2]};
   ir.dependencies=[d[1]];ir.status='complete';return ir;
  }
  const tree=parse(source,context,accepted);
  const free=new Set<string>();
  const constraints:NonNullable<MathIR['constraints']>=[];
  function visit(n:Tree,bound:string[]){
   if(n.op==='Constant'&&n.value==='e'&&!ir.assumptions.includes('e as exponential base'))ir.assumptions.push('e as exponential base');
   if(n.op==='Divide')constraints.push({test:'nonzero',argument:n.args[1]});
   const real=Object.values(context).every(s=>s.sort==='scalar');
   if(n.op==='Sqrt'&&real)constraints.push({test:'nonnegative',argument:n.args[0]});
   if(n.op==='Apply'&&n.args[0].value==='\\ln'&&real)constraints.push({test:'positive',argument:n.args[1]});
   if(n.op==='Tuple'&&n.args.length===2)throw Error('pair or open interval');
   if(n.op==='Symbol'&&!bound.includes(n.value!))free.add(n.value!);
   n.args.forEach((a,i)=>visit(a,n.bind&&i===n.args.length-1?[...bound,n.bind]:bound));
  }
  visit(tree,[]);ir.tree=tree;ir.dependencies=[...free].sort();ir.status='complete';
  if(constraints.length){ir.constraints=constraints;ir.assumptions.push('local domain tests for real scalar operations only')}
 }catch(e){
  ir.diagnostic=e instanceof Error?e.message:'syntax';
  if(accepted.length){ir.status='partial';ir.tree=node('Fragments',accepted)}
 }
 return ir;
}
export function mathIR(source:string,anchor:string,context:Context={}):MathIR{
 const ir=structural(source,anchor,context);
 return {...ir,semantics:semantics(ir.tree,context,ir.status)};
}
export function migrateIR(old:{schema:number;source:string;anchor:string;context?:Context}){
 if(![1,2].includes(old.schema))throw Error('Unknown MathIR version');
 return mathIR(old.source,old.anchor,old.context);
}
export function operators(tree:Tree):string[]{
 return [tree.op,...tree.args.flatMap(operators)];
}
// Lower only elementary scalar subtrees to the existing restricted grammar.
// No implicit variable renaming and no unknown function execution.
export function scalarSource(ir:MathIR):string|undefined{
 if(ir.status!=='complete'||!ir.tree||Object.keys(ir.context).length)return;
 const infix=new Map(Object.entries({Power:'^',Multiply:'*',Dot:'*',Divide:'/',Add:'+',Subtract:'-'}));
 function emit(n:Tree):string{
  if(n.op==='Number')return n.value!;
  if(n.op==='Constant'&&n.value==='\\pi')return 'pi';
  if(n.op==='Constant'&&n.value==='e')return 'e';
  if(n.op==='Symbol'&&n.value==='x')return 'x';
  if(n.op==='Negate')return '(-'+emit(n.args[0])+')';
  if(n.op==='Sqrt'||n.op==='Abs')return n.op.toLowerCase()+'('+emit(n.args[0])+')';
  if(infix.has(n.op))return '('+emit(n.args[0])+infix.get(n.op)+emit(n.args[1])+')';
  if(n.op==='Apply'&&n.args.length===2&&n.args[0].op==='Function'&&!n.args[0].args.length){
   const fn=n.args[0].value!.slice(1);
   if(/^(sin|cos|tan|ln|exp|sinh|cosh|tanh)$/.test(fn))return fn+'('+emit(n.args[1])+')';
  }
  throw Error('outside scalar subset');
 }
 try{const s=emit(ir.tree);if(s.length<=240)return s}catch{return}
 return;
}
