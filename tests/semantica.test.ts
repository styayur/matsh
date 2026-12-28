import {it,expect} from 'vitest';
import {mathIR,scalarSource} from '../src/universalia/ir';
it('only lowers scalar operations and refuses ambiguous inverse notation',()=>{
 const emit=(s:string)=>scalarSource(mathIR(s,'a'));
 expect(compile(emit('\\frac{\\sqrt{x}}{x+1}')!).fn(4)).toBe(.4);
 expect(emit('f(x)')).toBeUndefined();
 expect(mathIR('f^{-1}(x)','a').status).not.toBe('complete');
 expect(mathIR('x(1-x)','a').status).not.toBe('complete');
 expect(mathIR('e^{-x^2}','a').dependencies).toEqual(['x']);
 expect(mathIR('e^x','a',{e:{role:'parameter',sort:'scalar'}}).dependencies).toEqual(['e','x']);
 expect(mathIR('\\sqrt{x}/x','a').constraints?.map(c=>c.test)).toEqual(['nonzero','nonnegative']);
});
import {toMathML,fromMathML,toLatex} from '../src/universalia/convert';
import translations from '../src/universalia/translations.json';
import {compute} from '../src/mathesis/compute';
import {compile} from '../src/math/expr';
it('cross-checks every translated scalar against all Julia samples',()=>{
 for(const [src,refs] of Object.values(translations) as [string,number[],string][]){
  [0.5,1,2].forEach((x,i)=>{
   expect(compute({op:'value',src,x,a:0,b:1}).status,src).toBe('ok');
   expect(Math.abs(compile(src).fn(x)-refs[i])).toBeLessThanOrEqual(1e-12*Math.max(1,Math.abs(refs[i])));
  });
 }
});
const cases=[
 ['x+y^2','Add','x,y'],['f(x,y)','Apply','f,x,y'],['x_i','Subscript','i,x'],
 ['\\sum_{i=1}^{n} x_i','Sum','n,x'],['\\prod_{k=1}^m k','Product','m'],
 ['\\int_0^1 x^2 dx','Integral',''],['\\iint xy dx dy','Integral',''],
 ['\\lim_{x\\to a} x','Limit','a'],['\\vec{x}','Vector','x'],['a=b=c','Chain','a,b,c'],
 ['\\begin{bmatrix}1&x\\\\0&1\\end{bmatrix}','Matrix','x'],
 ['\\begin{cases}x&x>0\\\\0&x\\le 0\\end{cases}','Piecewise','x'],
 ['\\begin{aligned}y&=x\\\\z&=y\\end{aligned}','Derivation','x,y,z'],
 ['\\{a,b\\}','Set','a,b'],['dy/dx','Derivative','y'],
 ['\\mathbb{E}(X)','Expectation','X'],['\\operatorname{Var}(X)','Variance','X'],
 ['\\frac{\\sin(x)}{x}','Divide','x'],['-x^2','Negate','x'],['f^{2}','Power','f']
];
it.each(cases)('round trips %s with scope and source intact',(tex,op,deps)=>{
 const ir=mathIR(tex,'p#1');
 expect(ir.status,ir.diagnostic).toBe('complete');
 expect(ir.dependencies.join(',')).toBe(deps);
 expect(ir.tree?.op).toBe(op);
 expect(toLatex(fromMathML(toMathML(ir),'p#1'))).toBe(tex);
});
it('rejects unknown structure, scope ambiguity and forged annotations',()=>{
 for(const s of ['x+\\unknown{1}','\\int x','\\sum x','(a,b)','x^23','x+','\\frac{1}{}','x'.repeat(4000),'\\begin{matrix}1&2\\\\3\\end{matrix}']){
  const ir=mathIR(s,'a');expect(ir.status,s).not.toBe('complete');expect(ir.diagnostic).toBeTruthy();
 }
 expect(()=>fromMathML(toMathML(mathIR('1','a')).replace('>1<','>2<'),'a')).toThrow();
});
