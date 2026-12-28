import type {Tree,Context,Sort} from './ir.ts';
type Inferred=Sort|'unknown';
type Confidence='determined'|'inferred'|'ambiguous'|'structure'|'unsupported';
type Dimensions=Map<string,number>;
type Properties={shape?:number[];units?:Dimensions;range?:string};
type Bound=Map<string,Inferred>;
const sameShape=(a:number[],b:number[])=>a.length===b.length&&a.every((n,i)=>n===b[i]);
// Bounded exact decimal arithmetic for testing local domain conditions.
// No floating conversion near zero or ±1, and no evaluation of symbolic calls.
type Literal=readonly [bigint,bigint];
function fold(n:Tree,parts:(Literal|undefined)[]):Literal|undefined{
 if(n.op==='Number'&&n.value&&n.value.length<=40&&/^(?:\d+\.?\d*|\.\d+)$/.test(n.value))
  return [BigInt(n.value.replace('.','')),10n**BigInt(n.value.split('.')[1]?.length??0)];
 if(!parts[0])return;
 const [a,b]=parts[0];
 if(n.op==='Positive')return [a,b];
 if(n.op==='Negate')return [-a,b];
 if(parts.length!==2||!parts[1])return;
 const [c,d]=parts[1];
 let p:bigint,q:bigint;
 switch(n.op){
  case 'Add':p=a*d+c*b;q=b*d;break;
  case 'Subtract':p=a*d-c*b;q=b*d;break;
  case 'Multiply':p=a*c;q=b*d;break;
  case 'Divide':if(!c)return;p=a*d;q=b*c;break;
  case 'Power':{
   if(c%d||c<0n||c>12n*d||(!a&&!c))return;
   p=a**(c/d);q=b**(c/d);break;
  }
  default:return;
 }
 if(p.toString().length+q.toString().length>192)return;
 return q<0n?[-p,-q]:[p,q];
}
const dimensionKey=(d:Dimensions)=>JSON.stringify([...d].sort(([a],[b])=>a<b?-1:a>b?1:0));
function combine(a:Dimensions,b:Dimensions,power:number){
 const units=new Map(a);
 for(const [key,exponent] of b){
  const next=(units.get(key)??0)+exponent*power;
  if(next)units.set(key,next);
  else units.delete(key);
 }
 return units;
}
export interface Semantics {
 confidence:Confidence;sort:Inferred;risks:string[];
 bindings:{name:string;path:number[];shadowing:boolean}[];
 assumptions:string[];
 shape?:number[];dimensions?:Record<string,number>;range?:string;
}
export function semantics(tree:Tree|undefined,context:Context,status:string):Semantics{
 const result:Semantics={confidence:status==='unsupported'?'unsupported':'structure',sort:'unknown',risks:[],bindings:[],assumptions:[]};
 if(status!=='complete'||!tree)return result;
 const risks=new Set<string>(),assumptions=new Set<string>();
 let inferred=false,unknown=false;
 const properties=new Map<Tree,Properties>();
 const constants=new Map<Tree,Literal|undefined>();
 const literal=(n:Tree)=>constants.get(n)?.[0];
 function infer(n:Tree,path:number[],scope:Bound):Inferred{
  const props:Properties={};
  properties.set(n,props);
  const name=n.value??'';
  if(n.op==='Symbol'){
   if(scope.has(name)){
    const local=scope.get(name)!;
    if(local==='scalar')props.units=new Map();
    if(local==='unknown')inferred=true;
    return local;
   }
   const entry=context[name];
   if(!entry){inferred=true;return 'unknown'}
   if(entry.shape){
    const rank=entry.sort==='matrix'?2:entry.sort==='vector'?1:entry.sort==='tensor'?entry.shape.length:0;
    if(!rank||entry.shape.length!==rank||!entry.shape.every(n=>Number.isSafeInteger(n)&&n>0))risks.add('invalid-shape');
    else props.shape=[...entry.shape];
   }
   if(entry.dimension)props.units=new Map([[entry.dimension,1]]);
   if(entry.range)props.range=entry.range;
   if((entry.role==='function')!==(entry.sort==='function'))risks.add('inconsistent-declaration');
   for(const test of entry.assumptions??[])assumptions.add(name+': '+test);
   if(entry.domain)assumptions.add(name+' ∈ '+entry.domain);
   return entry.sort;
  }
  const body=new Map(scope);
  if(n.bind){
   result.bindings.push({name:n.bind,path,shadowing:scope.has(n.bind)||Object.hasOwn(context,n.bind)});
   // A mapping or an arbitrary set does not supply a scalar type.
   const domain=n.args[0];
   const index=n.op==='Sum'||n.op==='Product';
   const declaredSet=domain?.op==='Blackboard'&&['SetBuilder','SetImage'].includes(n.op);
   body.set(n.bind,index?'scalar':declaredSet?(domain.value==='C'?'complex':'scalar'):'unknown');
  }
  const args=n.args.map((child,i)=>infer(child,[...path,i],i===n.args.length-1?body:scope));
  constants.set(n,fold(n,n.args.map(a=>constants.get(a))));
  const [left,right]=n.args.map(a=>properties.get(a)!);
  const a=left?.shape,b=right?.shape,u=left?.units,v=right?.units;
  if(['Add','Subtract','Equal','NotEqual','Less','Greater','GreaterEqual','LessEqual'].includes(n.op)){
   if(u&&v&&dimensionKey(u)!==dimensionKey(v))risks.add('incompatible-dimensions');
   if(a&&b&&!sameShape(a,b))risks.add('incompatible-shapes');
   if(n.op==='Add'||n.op==='Subtract'){
    if(a&&b&&sameShape(a,b))props.shape=a;
    if(u&&v&&dimensionKey(u)===dimensionKey(v))props.units=u;
   }
  }
  if(n.op==='Multiply'||n.op==='Divide'){
   if(u&&v)props.units=combine(u,v,n.op==='Divide'?-1:1);
   if(b&&args[0]==='scalar'&&n.op==='Multiply')props.shape=b;
   if(a&&args[1]==='scalar')props.shape=a;
  }
  if(n.op==='Power'){
   if(v?.size)risks.add('dimensioned-exponent');
   const exp=constants.get(n.args[1]);
   if(u&&exp){
    const [p,q]=exp;
    if(!(p%q)&&Number.isSafeInteger(Number(p/q))){
     const units=combine(new Map(),u,Number(p/q));
     if([...units.values()].every(Number.isSafeInteger))props.units=units;
     else risks.add('dimension-overflow');
    }else if(u.size)risks.add('fractional-dimension');
   }
  }
  if(n.op==='Positive'||n.op==='Negate'||n.op==='Labeled')Object.assign(props,left);
  if(['Equal','NotEqual'].includes(n.op)&&args.length===2&&!args.includes('unknown')&&
     args[0]!==args[1]&&!args.every(a=>a==='scalar'||a==='complex'))risks.add('incompatible-types');
  const scalar=args.every(a=>a==='scalar');
  const complex=args.includes('complex')&&args.every(a=>a==='scalar'||a==='complex');
  if(n.op==='Multiply'&&n.implicit&&n.grouped&&
     (args[0]==='unknown'||args[0]==='function'))risks.add('call-or-product');
  switch(n.op){
   case 'Ordinal':case 'Statistic':case 'DataColumn':case 'Label':case 'Currency':case 'Starred':
    risks.add('local-notation');break;
   case 'Hypothesis':case 'Hypotheses':risks.add('test-context');return 'boolean';
   case 'Percent':if(scalar)return 'scalar';break;
   case 'PlusMinus':risks.add('range-or-alternatives');break;
   case 'Number':props.units=new Map();return 'scalar';
   case 'Constant':if(name==='\\infty')return 'unknown';if(name==='e')inferred=true;return 'scalar';
   case 'RegionIntegral':risks.add('measure-or-variable');break;
   case 'AngleGroup':risks.add('inner-product-or-vector');break;
   case 'Complement':assumptions.add('ambient set required');return args[0]==='event'?'event':'set';
   case 'SetDifference':case 'Union':case 'Intersection':
    if(args.every(a=>a==='event'))return 'event';
    if(args.every(a=>a==='set'))return 'set';
    risks.add('set-operands');break;
   case 'Given':risks.add('conditioning-context');break;
   case 'ParenthesizedPair':risks.add('pair-or-interval');break;
   case 'OrderedPair':return 'pair';
   case 'RealInterval':case 'OpenInterval':
    if(!scalar){
     if(args.includes('unknown'))inferred=true;
     if(args.some(a=>a!=='scalar'&&a!=='unknown'))risks.add('interval-endpoints');
    }
    return 'set';
   case 'Sequence':case 'Ellipsis':case 'ScriptMark':risks.add('notation-context');break;
   case 'Bracket':risks.add('group-or-index');break;
   case 'Conditional':case 'RestrictedMoment':risks.add('conditioning-context');break;
   case 'Mapping':inferred=true;return 'function';
   case 'Probability':if(args.length===1&&args[0]==='event'){assumptions.add('probability measure on the declared event space');return 'scalar'}risks.add('event-space');break;
   case 'Covariance':case 'Correlation':case 'StandardDeviation':
    risks.add('distribution-and-moments');break;
   case 'SetBuilder':case 'HalfOpenInterval':inferred=true;return 'set';
   case 'Set':return 'set';
   case 'ClosedInterval':risks.add('interval-or-vector');return 'set';
   case 'Blackboard':if('RNZQC'.includes(name)){inferred=true;return 'set'}break;
   case 'Function':return 'function';
   case 'Matrix':props.shape=[args.length,n.args[0].args.length];return 'matrix';
   case 'Vector':return 'vector';
   case 'Row':if(!scalar)inferred=true;return 'unknown';
   case 'Prime':risks.add('prime-notation');break;
   case 'Subscript':risks.add('index-or-label');break;
   case 'Labeled':return args[0];
   case 'Index':{
    if(!['matrix','tensor','vector'].includes(args[0])){risks.add('not-indexable');break}
    if(a&&a.length!==args.length-1){risks.add('index-rank');break}
    for(const [i,idx] of n.args.slice(1).entries()){
     if(idx.op==='Number'){
      const k=Number(idx.value);
      if(!Number.isSafeInteger(k)||k<1||a&&k>a[i])risks.add('index-out-of-range');
     }else if(args[i+1]!=='scalar'&&args[i+1]!=='unknown')risks.add('index-type');
    }
    assumptions.add('one-based integer indices within shape');
    const decl=context[n.args[0].value!];
    props.units=u;
    return decl?.element??'unknown';
   }
   case 'Apply':{
    const fn=n.args[0];
    if(fn.op==='Function'&&['\\arcsin','\\arccos','\\arctan'].includes(fn.value!))
     assumptions.add('principal inverse trigonometric branch');
    if(fn.op==='Symbol'){
     const decl=context[fn.value!];
     if(!decl||scope.has(fn.value!)||decl.sort!=='function')risks.add('call-or-product');
     else if(decl.inputs){
      if(decl.inputs.length!==args.length-1){risks.add('call-arity');break}
      if(decl.inputs.some((sort,i)=>args[i+1]!=='unknown'&&sort!==args[i+1])){risks.add('call-domain');break}
      if(args.includes('unknown'))inferred=true;
      props.range=decl.range;
      return decl.output??'unknown';
     }
    }
    if(fn.op!=='Function'){inferred=true;return 'unknown'}
    if(args.length!==2||fn.args.length)break;
    if(fn.value==='\\det'){
     if(args[1]!=='matrix'){risks.add('determinant-matrix');break}
     if(b&&b[0]!==b[1]){risks.add('determinant-square');break}
     assumptions.add('square matrix over a scalar field');
     return 'scalar';
    }
    if(args[1]==='complex'){risks.add('complex-branch');return 'complex'}
    if(v?.size&&['\\sin','\\cos','\\tan','\\ln','\\log','\\exp','\\arcsin','\\arccos','\\arctan'].includes(fn.value!))
     risks.add('dimensioned-function-argument');
    const x=constants.get(n.args[1]);
    if((fn.value==='\\log'||fn.value==='\\ln')&&x&&x[0]<=0n)risks.add('real-log-domain');
    if((fn.value==='\\arcsin'||fn.value==='\\arccos')&&x&&(x[0]>x[1]||x[0]<-x[1]))risks.add('inverse-trig-domain');
    if(args[1]==='scalar')return 'scalar';
    break;
   }
   case 'Sqrt':
    if(args[0]==='complex'){risks.add('complex-branch');return 'complex'}
    if(u){
     if([...u.values()].every(k=>k%2===0))props.units=new Map([...u].map(([s,k])=>[s,k/2]));
     else risks.add('fractional-dimension');
    }
    if((literal(n.args[0])??0n)<0n)risks.add('negative-real-radicand');
    if(scalar)return 'scalar';
    break;
   case 'Abs':if(scalar||complex){props.units=u;return 'scalar'}break;
   case 'Power':
    if(literal(n.args[0])===0n&&(literal(n.args[1])??1n)<=0n)risks.add('zero-power-domain');
    if(args[0]==='matrix'){
     if(!a||a[0]!==a[1])risks.add('matrix-power-requires-square');
     else if(n.args[1].op==='Number'&&Number.isSafeInteger(Number(n.args[1].value))){
      props.shape=a;return 'matrix';
     }else risks.add('matrix-power-exponent');
     break;
    }
    if(complex)risks.add('complex-branch');
    if(scalar)return 'scalar';
    break;
   case 'Multiply':
    if(args[0]==='matrix'&&(args[1]==='matrix'||args[1]==='vector')){
     if(a&&b){
      if(a[1]!==b[0]){risks.add('incompatible-shapes');break}
      props.shape=[a[0],...b.slice(1)];
     }else assumptions.add('ordered product, compatible matrix dimensions');
     return args[1];
    }
    if(args.includes('scalar')&&args.includes('vector'))return 'vector';
    if(args.includes('scalar')&&args.includes('tensor'))return 'tensor';
    if(args.includes('matrix')&&args.every(a=>a==='matrix'||a==='scalar')){
     return 'matrix';
    }
    if(scalar)return 'scalar';
    if(complex)return 'complex';
    break;
   case 'Add':case 'Subtract':
    if(args[0]===args[1]&&['vector','matrix','tensor'].includes(args[0])){
     assumptions.add('equal shapes');return args[0];
    }
    if(scalar)return 'scalar';
    if(complex)return 'complex';
    break;
   case 'Positive':case 'Negate':
    if(['vector','matrix','tensor'].includes(args[0]))return args[0];
    if(scalar)return 'scalar';
    if(complex)return 'complex';
    break;
   case 'Divide':
    if(literal(n.args[1])===0n)risks.add('zero-denominator');
    if(scalar)return 'scalar';
    if(complex)return 'complex';
    break;
   case 'Dot':case 'Times':
    // A table or grid may be described by two counts joined by ×.
    // Neither the syntax nor scalar types alone establish multiplication.
    if(n.op==='Times'&&n.args.every(arg=>arg.op==='Number'&&/^0*[1-9]\d*$/.test(arg.value!))){
     risks.add('dimensions-or-product');break;
    }
    if(scalar||complex){
     if(u&&v)props.units=combine(u,v,1);
     return complex?'complex':'scalar';
    }
    risks.add('product-type');break;
   case 'Equal':case 'NotEqual':case 'In':case 'Chain':inferred=true;return 'boolean';
   case 'Less':case 'Greater':case 'LessEqual':case 'GreaterEqual':
    if(args.includes('complex'))risks.add('unordered-complex');
    if(!scalar)inferred=true;
    return 'boolean';
   case 'Expectation':case 'Variance':
    if(args[0]==='random-variable'){assumptions.add('finite required moments');return 'scalar'}
    break;
   case 'Sum':case 'Product':case 'Limit':case 'Integral':case 'Derivative':
    inferred=true;
    if(n.op==='Sum')Object.assign(props,properties.get(n.args.at(-1)!));
    return args.at(-1)??'unknown';
  }
  if(args.length&&args.every(a=>a!=='unknown')&&['Multiply','Divide','Subtract','Add'].includes(n.op))risks.add('incompatible-types');
  unknown=true;
  return 'unknown';
 }
 result.sort=infer(tree,[],new Map());
 const root=properties.get(tree)!;
 if(root.shape)result.shape=root.shape;
 if(root.units?.size)result.dimensions=Object.fromEntries(root.units);
 if(root.range)result.range=root.range;
 result.risks=[...risks];
 result.assumptions=[...assumptions];
 result.confidence=risks.size?'ambiguous':unknown||result.sort==='unknown'?'structure':
  inferred||assumptions.size?'inferred':'determined';
 return result;
}
