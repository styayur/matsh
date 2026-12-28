import {expect,it} from 'vitest';
import {mathIR,type Context} from '../src/universalia/ir';
import {contentExpression} from '../src/universalia/content';
import {checkSteps,residual} from '../src/symbolic/rational';
import {assess,tasks} from '../src/universalia/assessment';

const ims=(s:string)=>mathIR(s,'ims/a#m1',{},{book:'ims',macros:{}});
it.each([
 ['SE(\\hat{p}).','Apply',['SE','p']],
 ['p(1-p)','Multiply',['p']],
 ['50^{th}','Ordinal',[]],
 ['SE.','Statistic',['SE']],
 ['df=(r-1)(c-1).','Equal',['c','df','r']],
 ['\\texttt{family\\_income},','DataColumn',['family_income']],
 ['H_0: p=0.5 \\quad H_A: p \\neq 0.5.','Hypotheses',['p']],
 ['z^{\\star}','Starred',['z']],
 ['t^{\\star}_{df}','Subscript',['df','t']],
 ['\\hat p \\pm 1.96\\times SE.','PlusMinus',['SE','p']],
 ['19.5\\%','Percent',[]],
 ['\\frac{\\bar{x}}{median}','Divide',['median','x']]
] as const)('preserves the source and free identifiers in %s',(source,op,deps)=>{
 const ir=ims(source);
 expect(ir.status,ir.diagnostic).toBe('complete');
 expect(ir.source).toBe(source);
 expect(ir.tree?.op).toBe(op);
 expect(ir.dependencies).toEqual(deps);
});
it.each(['H_0: p','H_0: p =','H_A: p>','^\\star','\\text{a+b}','\\input{file}','x,,','x=,','x+.','\\texttt{a}\\unknown','\ue000'])('does not invent a missing argument for %s',s=>{
 expect(ims(s).status).not.toBe('complete');
});
it('guards incompatible dimensions, events, binding and syntax-independent export',()=>{
 const context:Context={x:{role:'variable',sort:'scalar',dimension:'m'},t:{role:'variable',sort:'scalar',dimension:'s'}};
 const bad=mathIR('x+t','a',context);
 expect(bad.semantics.risks).toContain('incompatible-dimensions');
 expect(()=>contentExpression(bad,'ContentMathML')).toThrow();
 const ir=mathIR('1/x','a',context);
 expect(contentExpression(ir,'ContentMathML').xml).toContain('<csymbol cd="arith1">divide</csymbol>');
 expect(contentExpression(ir,'OpenMath').guards[0].test).toBe('nonzero');
 expect(()=>contentExpression({...ir,source:'1+x'},'OpenMath')).toThrow();
 const A={role:'variable',sort:'event'} as const;
 const event=mathIR('\\P(A^c)','a',{A},{book:'random',macros:{'\\P':'\\mathbb{P}'}});
 expect(event.dependencies).toEqual(['A']);
 expect(event.semantics.sort).toBe('scalar');
 expect(mathIR('\\sum_{i=1}^n (x/i)','a').dependencies).toEqual(['n','x']);
});
it('checks every rewrite, pole and initial value before accepting a solution',()=>{
 expect(checkSteps('x*x-1',['(x+1)*(x-1)','x^2-1']).status).toBe('exact');
 expect(checkSteps('1',['x/x','1'])).toEqual({status:'conditional',index:0});
 expect(checkSteps('1',['2','1']).status).toBe('different');
 expect(residual('(x^3-x)/x',[0,1],'2*x')).toBe('conditional');
 expect(residual('x^2',[0,1],'2*x')).toBe('exact');
 expect(residual('x^2+x',[0,1],'2*x')).toBe('different');
 const task=tasks.find(t=>t.id==='ode-jerk')!;
 expect(assess(task,'x^3+x^2')).toBe('initial');
 expect(assess(task,'x^3+x^2+1+x^4')).toBe('retry');
});

it('rejects poor single-book coverage even under a high weighted average',async()=>{
 const {requireStructures}=await import('../scripts/universalia/gates.mjs');
 const s={complete:12500};
 const books=[{id:'one',formulas:80000,structures:{complete:79000}},{id:'two',formulas:100,structures:{complete:79}}];
 expect(()=>requireStructures(books,s)).toThrow(/two structure/);
 books[1].structures.complete++;
 expect(()=>requireStructures(books,s)).not.toThrow();
 books[0].structures.complete=64000;
 expect(()=>requireStructures(books,s)).toThrow(/Library/);
});

it('only evaluates closed numeric scalar expressions in the reader',async()=>{
 const {numericProbe}=await import('../src/universalia/probe');
 expect(numericProbe(ims('61/219'))).toBeCloseTo(61/219);
 expect(numericProbe(ims('19.5\\%'))).toBe(.195);
 for(const source of ['x/x','0^0','1/0','\\sqrt{-1}','H_0: p=0.2','2=2','SE','1e2','3','\\infty'])
  expect(numericProbe(ims(source)),source).toBeUndefined();
});
