import type {Tree,Context,Sort} from './ir.ts';
type Inferred=Sort|'unknown';
type Confidence='determined'|'inferred'|'ambiguous'|'structure'|'unsupported';
export interface Semantics {
 confidence:Confidence;sort:Inferred;risks:string[];
 bindings:{name:string;path:number[];shadowing:boolean}[];
 assumptions:string[];
}
export function semantics(tree:Tree|undefined,context:Context,status:string):Semantics{
 const result:Semantics={confidence:status==='unsupported'?'unsupported':'structure',sort:'unknown',risks:[],bindings:[],assumptions:[]};
 if(status!=='complete'||!tree)return result;
 const risks=new Set<string>(),assumptions=new Set<string>();
 let inferred=false,unknown=false;
 function infer(n:Tree,path:number[],scope:Set<string>):Inferred{
  const name=n.value??'';
  if(n.op==='Symbol'){
   if(scope.has(name))return 'scalar';
   const entry=context[name];
   if(!entry){inferred=true;return 'unknown'}
   for(const test of entry.assumptions??[])assumptions.add(name+': '+test);
   if(entry.domain)assumptions.add(name+' ∈ '+entry.domain);
   return entry.sort;
  }
  const body=new Set(scope);
  if(n.bind){
   result.bindings.push({name:n.bind,path,shadowing:scope.has(n.bind)||Object.hasOwn(context,n.bind)});
   body.add(n.bind);
  }
  const args=n.args.map((child,i)=>infer(child,[...path,i],i===n.args.length-1?body:scope));
  // An annotation on a free symbol does not apply to a shadowing binder.
  const dimensions=n.args.map(a=>a.op==='Symbol'&&!scope.has(a.value!)?context[a.value!]?.dimension:undefined);
  if(['Add','Subtract','Equal','Less','Greater','GreaterEqual','LessEqual'].includes(n.op)&&
     dimensions.every(Boolean)&&new Set(dimensions).size>1)risks.add('incompatible-dimensions');
  if(['Equal','NotEqual'].includes(n.op)&&args.length===2&&!args.includes('unknown')&&
     args[0]!==args[1]&&!args.every(a=>a==='scalar'||a==='complex'))risks.add('incompatible-types');
  const scalar=args.every(a=>a==='scalar');
  const complex=args.includes('complex')&&args.every(a=>a==='scalar'||a==='complex');
  if(n.op==='Multiply'&&n.implicit&&n.grouped&&n.args[0].op!=='Number'&&
     (n.args[0].op!=='Symbol'||!context[n.args[0].value!]))risks.add('call-or-product');
  switch(n.op){
   case 'Ordinal':case 'Statistic':case 'DataColumn':case 'Label':case 'Currency':case 'Starred':
    risks.add('local-notation');break;
   case 'Hypothesis':case 'Hypotheses':risks.add('test-context');return 'boolean';
   case 'Percent':if(scalar)return 'scalar';break;
   case 'PlusMinus':risks.add('range-or-alternatives');break;
   case 'Number':return 'scalar';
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
   case 'Matrix':return 'matrix';
   case 'Vector':return 'vector';
   case 'Row':if(!scalar)inferred=true;return 'unknown';
   case 'Prime':risks.add('prime-notation');break;
   case 'Subscript':risks.add('index-or-label');break;
   case 'Apply':{
    const fn=n.args[0];
    if(fn.op==='Function'&&['\\arcsin','\\arccos','\\arctan'].includes(fn.value!))
     assumptions.add('principal inverse trigonometric branch');
    if(fn.op==='Symbol'&&(!context[fn.value!]||scope.has(fn.value!)))risks.add('call-or-product');
    if(fn.op!=='Function'){inferred=true;return 'unknown'}
    if(args.length!==2||fn.args.length||fn.value==='\\det')break;
    if(args[1]==='complex'){risks.add('complex-branch');return 'complex'}
    if(args[1]==='scalar')return 'scalar';
    break;
   }
   case 'Sqrt':
    if(args[0]==='complex'){risks.add('complex-branch');return 'complex'}
    if(scalar)return 'scalar';
    break;
   case 'Abs':if(scalar||complex)return 'scalar';break;
   case 'Power':
    if(args[0]==='matrix')risks.add('matrix-power-requires-square');
    if(complex)risks.add('complex-branch');
    if(scalar)return 'scalar';
    break;
   case 'Multiply':
    if(args.includes('matrix')&&args.every(a=>a==='matrix'||a==='scalar')){
     if(args[0]==='matrix'&&args[1]==='matrix')assumptions.add('ordered product, compatible matrix dimensions');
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
   case 'Divide':case 'Positive':case 'Negate':
    if(scalar)return 'scalar';
    if(complex)return 'complex';
    break;
   case 'Dot':case 'Times':risks.add('product-type');break;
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
    return args.at(-1)??'unknown';
  }
  if(args.length&&args.every(a=>a!=='unknown')&&['Multiply','Divide','Subtract','Add'].includes(n.op))risks.add('incompatible-types');
  unknown=true;
  return 'unknown';
 }
 result.sort=infer(tree,[],new Set());
 result.risks=[...risks];
 result.assumptions=[...assumptions];
 result.confidence=risks.size?'ambiguous':unknown||result.sort==='unknown'?'structure':
  inferred||assumptions.size?'inferred':'determined';
 return result;
}
