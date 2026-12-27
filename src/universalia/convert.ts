import katex from 'katex';
import {parseFragment} from 'parse5';
import {mathIR,type MathIR,type Context} from './ir';

// Only accept an exact round trip through the local, pinned KaTeX renderer.
// Arbitrary presentation MathML cannot uniquely identify the expression.
export function toLatex(ir:MathIR){
 const rebuilt=mathIR(ir.source,ir.anchor,ir.context);
 if(ir.schema!==1||ir.status!=='complete'||JSON.stringify(rebuilt.tree)!==JSON.stringify(ir.tree))throw Error('unverified tree');
 return ir.source;
}
export function toMathML(ir:MathIR){
 return katex.renderToString(toLatex(ir),{output:'mathml',strict:'ignore',trust:false,maxExpand:128,throwOnError:true});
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
