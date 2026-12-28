import {resolveToken,statisticalTokens,type Notation} from './notation.ts';
import {semantics,type Semantics} from './semantics.ts';
export type Sort='scalar'|'vector'|'matrix'|'tensor'|'set'|'boolean'|'complex'|'function'|'distribution'|'random-variable'|'event'|'pair';
export type Declaration={
 role:'parameter'|'variable'|'constant'|'function';sort:Sort;domain?:string;range?:string;
 dimension?:string;assumptions?:string[];shape?:number[];
 inputs?:Sort[];output?:Sort;subscript?:'index'|'label';element?:Sort;
};
export type Context=Record<string,Declaration>;
export type Statement='formula'|'definition'|'theorem'|'proposition'|'proof'|'derivation';
export type MathScope={
 book:string;chapter:string;statement:Statement;origins?:Record<string,'book'|'chapter'|'local'>;
 // Resolve only the outermost pair, never a nested delimiter or an argument list.
 pair?:'ordered'|'interval';
};
export type Tree={op:string;args:Tree[];value?:string;bind?:string;implicit?:boolean;grouped?:boolean};
export interface MathIR{
 schema:2; notation?:Notation; scope?:MathScope; semantics:Semantics;source:string; anchor:string; context:Context; tree?:Tree; dependencies:string[];
 constraints?:{test:'nonzero'|'nonnegative'|'positive'|'unit'|'not-one';argument:Tree;bound?:string[]}[];
 status:'complete'|'partial'|'unsupported';diagnostic?:string; assumptions:string[];
}
const node=(op:string,args:Tree[]=[],value?:string):Tree=>({op,args,value});
const ops=new Map(Object.entries({'=':'Equal','<':'Less','>':'Greater','\\le':'LessEqual','\\leq':'LessEqual','\\ge':'GreaterEqual','\\geq':'GreaterEqual','\\ne':'NotEqual','\\neq':'NotEqual','\\in':'In','\\approx':'Approx','\\to':'To','\\rightarrow':'To','+':'Add','-':'Subtract','*':'Multiply','\\cdot':'Dot','\\times':'Times','/':'Divide','\\circ':'Compose'}));
const setOps=new Map(Object.entries({'\\cap':'Intersection','\\cup':'Union','\\setminus':'SetDifference'}));
for(const [token,op] of Object.entries({'\\lt':'Less','\\gt':'Greater','\\notin':'NotIn','\\subseteq':'SubsetEqual','\\subset':'Subset','\\supseteq':'SupersetEqual','\\equiv':'Equivalent','\\preceq':'Precedes','\\downarrow':'DownArrow','\\uparrow':'UpArrow','\\sim':'TildeRelation'}))ops.set(token,op);
const greek=/^\\(?:alpha|beta|gamma|delta|epsilon|varepsilon|pi|rho|mu|sigma|xi|theta|lambda|omega|phi|psi|tau|nu|eta|varphi|Delta|Gamma|Omega|Phi|Sigma|Theta|chi|zeta|kappa|Psi|Xi|upsilon|Upsilon|vartheta)$/;
const builtins=/^\\(?:sin|cos|tan|exp|arcsin|arccos|arctan|sinh|cosh|tanh|ln|log|sec|csc|cot|min|max|det)$/;
const accents=new Map(Object.entries({'\\vec':'Vector','\\hat':'Hat','\\bar':'Bar','\\overline':'Overline','\\tilde':'Tilde','\\sqrt':'Sqrt','\\mathcal':'Calligraphic','\\mathbf':'Bold','\\boldsymbol':'BoldSymbol','\\mathscr':'Script','\\mathfrak':'Fraktur'}));
const groups=new Map(Object.entries({'(' :')','[':']','{':'}','\\{':'\\}','\\langle':'\\rangle','\\lvert':'\\rvert','\\lVert':'\\rVert','\\lfloor':'\\rfloor'}));
const symbol=(s:string)=>/^[a-zA-Z]$/.test(s)||greek.test(s);
const number=(s:string)=>/^(?:\d+(\.\d+)?|\.\d+)$/.test(s);
const relation=(s:string)=>ops.has(s)&&!['+','-','*','/','\\cdot','\\times','\\circ'].includes(s);
const starts=(s:string)=>symbol(s)||number(s)||groups.has(s)||builtins.test(s)||accents.has(s)||s.startsWith('@')||['\\bigcup','\\bigcap','\\emptyset','\\cdots','\\ldots','\\dots','\\binom','\\mathbb','\\pi','\\infty','\\frac','\\dfrac','\\tfrac','\\sum','\\prod','\\lim','\\int','\\iint','\\partial','\\nabla'].includes(s);
function parse(source:string,context:Context,accepted:Tree[],notation?:Notation,depth=0,terms=new Map<string,{op:string;value:string}>()):Tree{
 if(depth>12)throw Error('nesting');
 const stats=notation?.book==='ims';
 if(stats){
  const hypotheses=source.trim().split(/(?:\\q?quad\s*)+(?=H_\{?[0A1]\}?\s*:)/);
  if(hypotheses.length>1){
   const pair=hypotheses.map(x=>parse(x,context,accepted,notation,depth+1,terms));
   if(!pair.every(x=>x.op==='Hypothesis'))throw Error('hypothesis list');
   return node('Hypotheses',pair);
  }
  const label=/^\s*H_\{?([0A1])\}?\s*:/.exec(source);
  if(label){
   if(!/^H_(?:[0A1]|\{[0A1]\})\s*:$/.test(label[0].trim()))throw Error('hypothesis label');
   const test=parse(source.slice(label[0].length),context,accepted,notation,depth+1,terms);
   if(!['Equal','NotEqual','Less','Greater','LessEqual','GreaterEqual','Chain'].includes(test.op))throw Error('hypothesis relation');
   return node('Hypothesis',[test],label[1]);
  }
 }
 const block=/^\\begin\{(bmatrix|pmatrix|matrix|cases|aligned|align\*?)\}([\s\S]+)\\end\{\1\}$/.exec(source.trim());
 if(block){
  const kind=block[1],lines=block[2].trim().replace(/\\\\$/,'').split('\\\\');
  const rows=lines.map(line=>{
   const parts=kind.startsWith('align')?[line.replace(/&/g,'')]:line.split('&');
   return node('Row',parts.map(s=>parse(s,context,accepted,notation,depth+1,terms)));
  });
  if(rows.some(r=>r.args.length!==rows[0].args.length)||(kind==='cases'&&rows[0].args.length!==2))throw Error('shape');
  return node(kind==='cases'?'Piecewise':kind.startsWith('align')?'Derivation':'Matrix',rows);
 }
 const tokens=(source.match(/\\[a-zA-Z]+|\\[^\n]|\d+(?:\.\d+)?|\.\d+|[^\s]/g)??[])
  .map(s=>resolveToken(s,notation))
  .filter(s=>!['\\left','\\right','\\,','\\;','\\!','\\ ','\\quad','\\qquad','\\big','\\Big'].includes(s));
 if(tokens.length>384)throw Error('budget');
 let i=0;
 const cur=()=>tokens[i]??'';
 const take=()=>tokens[i++]??'';
 const need=(s:string)=>{if(take()!==s)throw Error('expected '+s)};
 const remember=(t:Tree)=>{accepted.push(t);return t};
 const argument=()=>{
  if(number(cur())&&cur().length>1)throw Error('ungrouped script');
  if(['+','-','*','\\prime','\\star'].includes(cur()))return node('ScriptMark',[],take());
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
  const termInfo=terms.get(s);
  if(termInfo)return remember(node(termInfo.op,[],termInfo.value));
  if(stats&&s==='\\$'&&number(cur()))return node('Currency',[atom()],s);
  if(s.startsWith('@Blackboard'))return node('Blackboard',[],s.slice(-1));
  if(s.startsWith('@')){
   const op=s.slice(1);
   if(cur()!=='('&&cur()!=='[')return node('StatisticOperator',[],op);
   const end=take()==='('?')':']';
   const args=[expr()];
   while(cur()===','){take();args.push(expr())}
   if(cur()==='\\mid'||cur()===';'){
    const separator=take();
    const event=expr();
    need(end);
    return node(separator===';'?'RestrictedMoment':'Conditional',[node(op,args),event],separator);
   }
   need(end);
   return node(op,args);
  }
  if(s==='\\emptyset')return node('Set');
  if(s==='\\cdots')return node('Ellipsis',[],s);
  if(s==='\\ldots'||s==='\\dots')return node('Ellipsis',[],s);
  if(s==='\\binom'){
   need('{');const top=expr();need('}');need('{');const bottom=expr();need('}');
   return node('Binomial',[top,bottom]);
  }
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
  if(s==='\\#'&&notation?.book==='random'&&cur()==='(')return node('Cardinality',[atom()]);
  if(groups.has(s)||s==='|'||s==='\\|'){
   const args=[expr()];
   while(cur()===','){take();args.push(expr())}
   if(s==='\\{'&&args.length===1&&cur()===':'){
    take();const predicate=expr();need('\\}');
    const variable=args[0];
    if(variable.op==='In'&&variable.args[0].op==='Symbol')
     return {...node('SetBuilder',[variable.args[1],predicate]),bind:variable.args[0].value};
    if(predicate.op==='In'&&predicate.args[0].op==='Symbol')
     return {...node('SetImage',[predicate.args[1],variable]),bind:predicate.args[0].value};
    throw Error('set builder scope');
   }
   if(args.length===2&&((s==='['&&cur()===')')||(s==='('&&cur()===']')))
    return node('HalfOpenInterval',args,s+take());
   if(s==='('&&notation&&cur()==='\\mid'){
    take();const given=expr();need(')');
    return node('Given',[...args,given]);
   }
   need(groups.get(s)??s);
   if(s==='\\{')return node('Set',args);
   if(s==='\\langle')return node(notation?'AngleGroup':'Vector',args);
   if(args.length>1){
    if(s==='['&&args.length===2)return node('ClosedInterval',args);
    if(s==='(')return node('Tuple',args);
    if(s==='{'&&notation)return node('Sequence',args);
    throw Error('ambiguous group');
   }
   if(s==='['&&notation)return node('Bracket',args);
   if(s==='[')throw Error('ambiguous brackets');
   if(s==='\\lfloor')return node('Floor',args);
   if(s==='\\lVert'||s==='\\|')return node('Norm',args);
   return s==='|'||s==='\\lvert'?node('Abs',args):args[0];
  }
  if(builtins.test(s)){
   const {lo,hi}=limits();
   if(lo&&s!=='\\log')throw Error('function subscript');
   if(cur()!=='('&&cur()!=='{'&&!(notation&&(cur()==='['||cur()==='\\{')))throw Error('function extent');
   const input=atom();
   const call=node('Apply',[node('Function',lo?[lo]:[],s),...(input.op==='Tuple'?input.args:[input])]);
   if(hi?.op==='Negate')throw Error('inverse notation');
   return hi?node('Power',[call,hi]):call;
  }
  if(s==='\\sum'||s==='\\prod'||s==='\\lim'||s==='\\bigcup'||s==='\\bigcap'){
   const op=s==='\\bigcup'?'BigUnion':s==='\\bigcap'?'BigIntersection':s==='\\sum'?'Sum':'Product';
   const {lo,hi}=limits(),lim=s==='\\lim';
   if(!lim&&lo?.op==='In'&&lo.args[0].op==='Symbol'&&!hi){
    const body=expr(3);
    if(['+','-'].includes(cur()))throw Error('binder extent');
    return {...node(op+'Over',[lo.args[1],body]),bind:lo.args[0].value};
   }
   if(lo?.op!==(lim?'To':'Equal')||lo.args[0].op!=='Symbol'||lim===!!hi)throw Error('bounds');
   const body=expr(3);
   if(['+','-'].includes(cur()))throw Error('binder extent');
   return {...node(lim?'Limit':op,hi?[lo.args[1],hi,body]:[lo.args[1],body]),bind:lo.args[0].value};
  }
  if(s==='\\int'||s==='\\iint'){
   const {lo,hi}=limits();
   if(lo&&!hi&&notation&&s==='\\int'){
    const body=expr(2,true);
    need('d');
    if(!symbol(cur()))throw Error('differential');
    const differential=take();
    if(cur()==='('){
     const v=atom();
     if(v.op!=='Symbol')throw Error('measure argument');
     return {...node('MeasureIntegral',[lo,node('Symbol',[],differential),body]),bind:v.value};
    }
    return node('RegionIntegral',[lo,body,node('Symbol',[],differential)]);
   }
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
  if(cur()==='_'){
   take();
   if(a.op==='Symbol'&&context[a.value!]?.subscript==='index'&&cur()==='{'){
    take();const indices=[expr()];
    while(cur()===','){take();indices.push(expr())}
    need('}');
    a=node('Subscript',[a,...indices]);
   }else a=node('Subscript',[a,argument()]);
  }
  while(cur()==="'"){take();a=node('Prime',[a])}
  if(stats&&a.op==='Statistic'&&['SE','SD','median','IQR'].includes(a.value!)&&cur()==='('){
   const input=atom();
   a=node('Apply',[a,...(input.op==='Tuple'?input.args:[input])]);
  }
  if(cur()==='('&&a.op==='Blackboard'&&a.value==='E')a=node('Expectation',[atom()]);
  if(cur()==='('&&a.op==='Symbol'&&!context[a.value!]&&a.value==='x'&&!['t','0','1'].includes(tokens[i+1]))throw Error('variable or call');
  if(cur()==='('&&(a.op==='Prime'||a.op==='Subscript'||a.op==='Symbol'&&(context[a.value!]?context[a.value!].role==='function':/^[fgFhHGPQpqrsyuvwxzVALSTKdiIRCDMWN]$|^\\(?:theta|sigma|phi)$/.test(a.value!)))){
   const input=atom();
   if(stats&&a.op==='Symbol'&&a.value==='p'&&!context.p&&input.op==='Subtract'&&
      input.args[0].value==='1'&&input.args[1].op==='Symbol'&&input.args[1].value==='p')
    a={...node('Multiply',[a,input]),implicit:true,grouped:true};
   else a=node('Apply',[a,...(input.op==='Tuple'?input.args:[input])]);
  }
  if(cur()==='^'){
   take();
   if(a.op==='Symbol'&&a.value==='e'&&!context.e)a=node('Constant',[],'e');
   if((a.op==='Symbol'||a.op==='Subscript')&&cur()==='{'&&tokens[i+1]==='(')throw Error('derivative or exponent');
   if(stats&&a.op==='Number'&&cur()==='{'&&tokens[i+3]==='}'&&['st','nd','rd','th'].includes(tokens[i+1]+tokens[i+2])){
    const suffix=tokens[i+1]+tokens[i+2];
    i+=4;a=node('Ordinal',[a],suffix);
   }else if(stats&&cur()==='{'&&tokens[i+1]==='\\star'&&tokens[i+2]==='}'){
    i+=3;a=node('Starred',[a]);
   }else a=node('Power',[a,argument()]);
   if(cur()==='('&&a.args[1].op==='Negate')throw Error('inverse or reciprocal');
  }
  if(stats&&a.op==='Starred'&&cur()==='_'){
   take();a=node('Subscript',[a,argument()]);
  }
  if(stats&&cur()==='\\%'){take();a=node('Percent',[a])}
  if(cur()==='!'){take();a=node('Factorial',[a])}
  return a;
 }
 function expr(min=1,integrand=false):Tree{
  let a=term();
  while(cur()){
   const s=cur();
   if(integrand&&s==='d'&&symbol(tokens[i+1]??''))break;
   const implicit=starts(s)||terms.has(s),op=stats&&s==='\\pm'?'PlusMinus':implicit?'Multiply':ops.get(s)??setOps.get(s);
   if(!op)break;
   const priority=setOps.has(s)?2:relation(s)?1:s==='+'||s==='-'||op==='PlusMinus'?2:3;
   if(priority<min)break;
   if(!implicit)take();
   else if(number(s)||a.op==='Divide'&&tokens[i-1]!=='}')throw Error('ambiguous juxtaposition');
   const b=expr(priority+1,integrand);
   if(setOps.has(s)&&[a.op,b.op].some(k=>['Union','Intersection','SetDifference'].includes(k)&&k!==op))throw Error('set precedence');
   if(priority===1&&a.op==='Chain')a.args.push(node(op),b);
   else if(priority===1&&[...ops].some(([key,v])=>relation(key)&&a.op===v)){
    a=node('Chain',[a.args[0],node(a.op),a.args[1],node(op),b]);
   }else {
    a=node(op==='Subtract'&&notation?.book==='random'&&explicitSet(a)&&explicitSet(b)?'SetDifference':op,[a,b]);
    if(implicit){a.implicit=true;if(s==='(')a.grouped=true}
   }
  }
  return a;
 }
 let t=expr();
 if(notation&&cur()==='\\mapsto'){
  if(t.op!=='Symbol')throw Error('mapping parameter');
  take();t={...node('Mapping',[expr()]),bind:t.value};
 }
 if(notation&&cur()===':'){
  take();const rhs=expr();
  if(rhs.op!=='To')throw Error('annotation');
  t=node('FunctionType',[t,...rhs.args]);
 }
 if(notation&&cur()===','){
  const args=[t];
  while(cur()===','){take();args.push(expr())}
  t=node('Sequence',args);
 }
 if(i!==tokens.length)throw Error('trailing '+cur());
 return t;
}
function explicitSet(x:Tree){
 return ['Set','SetBuilder','SetImage','HalfOpenInterval','SetDifference','Union','Intersection','Complement'].includes(x.op)||
  x.op==='Blackboard'&&/^[RNZQC]$/.test(x.value??'');
}
function structural(source:string,anchor:string,context:Context,notation?:Notation,scopeInfo?:MathScope):Omit<MathIR,'semantics'>{
 const ir:Omit<MathIR,'semantics'>={schema:2,source,anchor,context,notation,status:'unsupported',dependencies:[],assumptions:['single-letter variables','standard calculus function notation']};
 const accepted:Tree[]=[];
 try{
  if(scopeInfo){
   ir.scope=scopeInfo;
   if(notation&&scopeInfo.book!==notation.book)throw Error('notation book mismatch');
  }
  if(source.length>2048)throw Error('budget');
  const dialect=notation?.book==='ims'?statisticalTokens(source):undefined;
  if(dialect)source=dialect.text;
  if((source.match(/\\left\b/g)?.length??0)!==(source.match(/\\right\b/g)?.length??0))throw Error('unmatched delimiter');
  if(!context.x&&/\bx\s*\(\s*\d+\s*[+\-*/]/.test(source))throw Error('ambiguous juxtaposition');
  if(/\b[fgFhH]\s*\^\s*\{\s*-1\s*\}/.test(source))throw Error('inverse or reciprocal');
  if(/(^|[^\\a-zA-Z])[a-zA-Z]{3}/.test(source.replace(/\\(?:begin|end|operatorname)\{[A-Za-z*]+\}/g,' ')))throw Error('word or product');
  if(/(^|[^\\a-zA-Z])d[a-zA-Z]/.test(source)&&!source.includes('\\int')&&!source.includes('\\iint')){
   const d=/^\s*d([a-zA-Z])\s*\/\s*d([a-zA-Z])\s*$/.exec(source);
   if(!d)throw Error('differential notation');
   ir.tree={...node('Derivative',[node('Symbol',[],d[1])]),bind:d[2]};
   ir.dependencies=[d[1]];ir.status='complete';return ir;
  }
  const tree=parse(source,context,accepted,notation,0,dialect?.terms);
  const free=new Set<string>();
  const constraints:NonNullable<MathIR['constraints']>=[];
  function visit(n:Tree,bound:string[],parent?:Tree,position=0){
   if(n.op==='Subscript'&&n.args[0].op==='Symbol'&&!bound.includes(n.args[0].value!)){
    const use=context[n.args[0].value!]?.subscript;
    if(use==='index')n.op='Index';
    if(use==='label'){
     if(!['Symbol','Number'].includes(n.args[1].op))throw Error('compound subscript label');
     n.op='Labeled';n.value=n.args[1].value;n.args.length=1;
    }
   }
   if(n.op==='Constant'&&n.value==='e'&&bound.includes('e'))n.op='Symbol';
   // Random uses a superscript c for complements as well as scalar powers.
   // Only consume the letter as notation with evidence that the base is a set.
   if(notation?.book==='random'&&n.op==='Power'&&n.args[1].op==='Symbol'&&n.args[1].value==='c'){
    const base=n.args[0];
    const declared=base.op==='Symbol'&&!bound.includes(base.value!)?context[base.value!]?.sort:undefined;
    const inSetPosition=parent&&(['Union','Intersection','SetDifference','Probability','SubsetEqual','Subset'].includes(parent.op)||
     parent.op==='In'&&position===1||parent.op==='Conditional'&&parent.args[0].op==='Probability'&&position===1);
    if(declared==='event'||declared==='set'||explicitSet(base)||inSetPosition&&!declared&&!context.c&&!bound.includes('c')){
     n.op='Complement';
     n.args=[base];
     ir.assumptions.push('superscript c denotes complement relative to the ambient space');
    }else if(!declared&&!context.c&&!bound.includes('c'))throw Error('complement or exponent');
   }
   if(n.op==='Constant'&&n.value==='e'&&!ir.assumptions.includes('e as exponential base'))ir.assumptions.push('e as exponential base');
   const scope=bound.length?{bound:[...bound]}:{};
   if(n.op==='Divide')constraints.push({test:'nonzero',...scope,argument:n.args[1]});
   const real=(n.op==='Sqrt'||n.op==='Apply'||n.op==='Power')&&realDomain(n,bound,context);
   if(n.op==='Sqrt'&&real)constraints.push({test:'nonnegative',...scope,argument:n.args[0]});
   if(n.op==='Apply'&&n.args[0].op==='Function'&&n.args.length===2&&real){
    const [fn,x]=n.args;
    if(fn.value==='\\ln'||fn.value==='\\log'){
     constraints.push({test:'positive',...scope,argument:x});
     if(fn.args.length){
      constraints.push({test:'positive',...scope,argument:fn.args[0]},{test:'not-one',...scope,argument:fn.args[0]});
     }
    }
    if(fn.value==='\\arcsin'||fn.value==='\\arccos')constraints.push({test:'unit',...scope,argument:x});
   }
   if(n.op==='Power'&&n.args[1].op==='Negate'&&real)constraints.push({test:'nonzero',...scope,argument:n.args[0]});
   if(!parent&&scopeInfo?.pair&&(n.op==='Tuple'||n.op==='ClosedInterval')&&n.args.length===2){
    if(scopeInfo.pair==='ordered'&&n.op==='ClosedInterval')throw Error('ordered pair delimiters');
    n.op=scopeInfo.pair==='ordered'?'OrderedPair':n.op==='Tuple'?'OpenInterval':'RealInterval';
    ir.assumptions.push('outer pair declared as '+scopeInfo.pair);
   }else if(n.op==='Tuple'&&n.args.length===2){
    if(!notation)throw Error('pair or open interval');
    n.op='ParenthesizedPair';
   }
   if(n.op==='DataColumn'||n.op==='Statistic')free.add(n.value!);
   if(n.op==='Symbol'&&!bound.includes(n.value!))free.add(n.value!);
   n.args.forEach((a,i)=>visit(a,n.bind&&i===n.args.length-1?[...bound,n.bind]:bound,n,i));
  }
  visit(tree,[]);ir.tree=tree;ir.dependencies=[...free].sort();ir.status='complete';
  if(constraints.length){ir.constraints=constraints;ir.assumptions.push('local domain tests for real scalar operations only')}
 }catch(e){
  ir.diagnostic=e instanceof Error?e.message:'syntax';
  if(accepted.length){ir.status='partial';ir.tree=node('Fragments',accepted)}
 }
 return ir;
}
function realDomain(tree:Tree,bound:string[],context:Context):boolean{
 if(tree.op==='Symbol'&&!bound.includes(tree.value!)){
  const sort=context[tree.value!]?.sort;
  return !sort||sort==='scalar';
 }
 if(tree.op==='Apply'&&tree.args[0].op==='Symbol'){
  const name=tree.args[0].value!;
  return !bound.includes(name)&&context[name]?.output==='scalar';
 }
 if(tree.op==='Matrix'||tree.op==='Vector')return false;
 return tree.args.every((a,i)=>realDomain(a,tree.bind&&i===tree.args.length-1?[...bound,tree.bind]:bound,context));
}
export function mathIR(source:string,anchor:string,context:Context={},notation?:Notation,scope?:MathScope):MathIR{
 const ir=structural(source,anchor,context,notation,scope);
 return {...ir,semantics:semantics(ir.tree,context,ir.status)};
}
export function migrateIR(old:{schema:number;source:string;anchor:string;context?:Context;notation?:Notation;scope?:MathScope}){
 if(![1,2].includes(old.schema))throw Error('Unknown MathIR version');
 return mathIR(old.source,old.anchor,old.context,old.notation,old.scope);
}
export function operators(tree:Tree):string[]{
 return [tree.op,...tree.args.flatMap(operators)];
}
// Lower only elementary scalar subtrees to the existing restricted grammar.
// No implicit variable renaming and no unknown function execution.
export function scalarSource(ir:MathIR):string|undefined{
 if(ir.notation||ir.status!=='complete'||!ir.tree||Object.keys(ir.context).length)return;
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
