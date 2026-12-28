import katex from 'katex';
import {parseFragment} from 'parse5';
import {mathIR,type MathIR,type Context} from './ir';

// Only accept an exact round trip through the local, pinned KaTeX renderer.
// Arbitrary presentation MathML cannot uniquely identify the expression.
export function toLatex(ir:MathIR){
 const rebuilt=mathIR(ir.source,ir.anchor,ir.context,ir.notation,ir.scope);
 if(ir.schema!==2||ir.status!=='complete'||JSON.stringify(rebuilt.tree)!==JSON.stringify(ir.tree))throw Error('unverified tree');
 return ir.source;
}
export function toMathML(ir:MathIR){
 if(ir.notation)throw Error('chapter renderer required');
 return katex.renderToString(toLatex(ir),{output:'mathml',strict:'ignore',trust:false,maxExpand:128,throwOnError:true});
}
// Only emit operators with unambiguous MathJSON equivalents. Never reorder products.
export type MathJSON=number|string|[string,...MathJSON[]];
export function toMathJSON(ir:MathIR):MathJSON{
 toLatex(ir);
 if(ir.semantics.confidence==='ambiguous')throw Error('ambiguous expression');
 const supported=new Set(['Add','Subtract','Multiply','Divide','Power','Negate','Sqrt','Abs','Equal','Less','Greater','LessEqual','GreaterEqual','NotEqual','Set','Matrix','Vector']);
 function emit(node:NonNullable<MathIR['tree']>):MathJSON{
  if(node.op==='Number'&&Number.isSafeInteger(Number(node.value))&&/^\d+$/.test(node.value!))return Number(node.value);
  if(node.op==='Symbol'&&/^[A-Za-z]$/.test(node.value!))return node.value!;
  if(node.op==='Constant'&&node.value==='\\pi')return 'Pi';
  if(node.op==='Constant'&&node.value==='e')return 'ExponentialE';
  if(node.op==='Matrix')return ['Matrix',['List',...node.args.map((row):MathJSON=>['List',...row.args.map(emit)])]];
  if(node.op==='Apply'&&node.args.length===2&&node.args[0].op==='Function'&&!node.args[0].args.length){
   const name=new Map([['\\sin','Sin'],['\\cos','Cos'],['\\exp','Exp'],['\\ln','Ln'],['\\tan','Tan']]).get(node.args[0].value!);
   if(name)return [name,emit(node.args[1])];
  }
  if(!supported.has(node.op))throw Error('unsupported MathJSON head '+node.op);
  return [node.op,...node.args.map(emit)];
 }
 return emit(ir.tree!);
}
export function fromMathML(markup:string,anchor:string,context:Context={}){
 if(markup.length>65536)throw Error('size');
 const fragment=parseFragment(markup);
 const annotation=fragment.childNodes.find(n=>'tagName' in n&&n.tagName==='span');
 if(!annotation)throw Error('KaTeX envelope required');
 const start='<annotation encoding="application/x-tex">';
 const index=markup.indexOf(start),end=markup.indexOf('</annotation>');
 if(index<0||end<index)throw Error('annotation');
 const text=parseFragment(markup.slice(index+start.length,end)).childNodes;
 if(text.length!==1||!('value' in text[0]))throw Error('source');
 const ir=mathIR(text[0].value,anchor,context);
 if(toMathML(ir)!==markup)throw Error('inconsistent presentation');
 return ir;
}
