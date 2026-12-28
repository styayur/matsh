import {mathIR,type MathIR,type Tree} from './ir.ts';

// Strict common subset. Callers retain the source context and domain guards
// alongside the expression. Never infer a meaning from presentation markup.
const names=new Map(Object.entries({
 Add:['arith1','plus'],Subtract:['arith1','minus'],Negate:['arith1','unary_minus'],
 Multiply:['arith1','times'],Divide:['arith1','divide'],Power:['arith1','power'],
 Equal:['relation1','eq'],Less:['relation1','lt'],Greater:['relation1','gt']
}));
export function contentExpression(input:MathIR,format:'OpenMath'|'ContentMathML'){
 const ir=mathIR(input.source,input.anchor,input.context,input.notation,input.scope);
 if(ir.status!=='complete'||ir.semantics.confidence!=='determined'||!ir.tree||
    JSON.stringify(ir.tree)!==JSON.stringify(input.tree))throw Error('unresolved meaning');
 const om=format==='OpenMath';
 function emit(n:Tree):string{
  if(n.op==='Number'&&/^\d+$/.test(n.value!))
   return om?'<OMI>'+n.value+'</OMI>':'<cn type="integer">'+n.value+'</cn>';
  if(n.op==='Symbol'&&/^[a-zA-Z]$/.test(n.value!)&&ir.context[n.value!].sort==='scalar')
   return om?'<OMV name="'+n.value+'"/>':'<ci>'+n.value+'</ci>';
  const op=names.get(n.op);
  if(!op)throw Error('outside content subset');
  const [cd,name]=op;
  const children=n.args.map(emit).join('');
  return om?'<OMA><OMS cd="'+cd+'" name="'+name+'"/>'+children+'</OMA>':
   '<apply><csymbol cd="'+cd+'">'+name+'</csymbol>'+children+'</apply>';
 }
 const body=emit(ir.tree);
 return {format,anchor:ir.anchor,context:ir.context,guards:ir.constraints??[],xml:om?
  '<OMOBJ xmlns="http://www.openmath.org/OpenMath" version="2.0">'+body+'</OMOBJ>':
  '<math xmlns="http://www.w3.org/1998/Math/MathML">'+body+'</math>'};
}
