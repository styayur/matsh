import {it,expect} from 'vitest';
import {mathIR,migrateIR,type Declaration} from '../src/universalia/ir';
import {chapterEnvironment} from '../src/universalia/environment';
import {extract} from '../src/mathesis/document';
import {numericProbe} from '../src/universalia/probe';
import {textbooks,chapter,elements} from '../src/library/editions';

it('withholds a product reading for counts in grid and table dimensions',()=>{
 const random=textbooks.find(b=>b.manifest.id==='random')!;
 for(const [section,id] of [['foundations-counting','math-7c51f0536f5b8199'],['hypothesis-chisquare','math-913340016df3cc6e']]){
  const doc=chapter(random,random.sections.findIndex(s=>s.id===section),'en');
  const source=[...elements(doc.tree)].find(([tag,attrs])=>tag==='math'&&attrs.id===id)![1].tex!;
  const ir=mathIR(source,'random/'+section+'#'+id,{},{book:'random',macros:doc.macros});
  expect(ir.status).toBe('complete');
  expect(ir.semantics).toMatchObject({confidence:'ambiguous',sort:'unknown',risks:['dimensions-or-product']});
  expect(numericProbe(ir)).toBeUndefined();
 }
 expect(mathIR('13\\times 7','grid').semantics.confidence).toBe('ambiguous');
 expect(mathIR('2\\times 10^{-3}','scientific').semantics).toMatchObject({confidence:'determined',sort:'scalar'});
 expect(mathIR('2\\cdot 3','product').semantics).toMatchObject({confidence:'determined',sort:'scalar'});
});

const real:Declaration={role:'variable',sort:'scalar'};
const fn:Declaration={role:'function',sort:'function',inputs:['scalar'],output:'complex',domain:'R',range:'C'};
const M=(...shape:number[]):Declaration=>({role:'variable',sort:'matrix',shape,subscript:'index',element:'scalar'});
const A=M(2,3),B=M(3,4);

it('isolates books, chapters and local definitions and preserves their provenance',()=>{
 const text={book:'notes',symbols:{f:fn,x:real},chapters:{maps:{},scalars:{symbols:{f:real}}}};
 const maps=chapterEnvironment(text,'maps');
 const scalars=chapterEnvironment(text,'scalars');
 const other=chapterEnvironment({...text,book:'other',symbols:{}},'maps');
 const call=maps('f(x)','m1',{statement:'proposition'});
 expect(call.scope).toMatchObject({statement:'proposition',origins:{f:'book',x:'book'}});
 expect(call.semantics).toMatchObject({sort:'complex',range:'C'});
 expect(call.tree?.op).toBe('Apply');
 expect(migrateIR(JSON.parse(JSON.stringify(call)))).toEqual(call);
 call.context.f.inputs!.length=0;
 expect(maps('f(x)','m2').semantics.sort).toBe('complex');
 const product=scalars('f(x)','m1');
 expect(product.tree?.op).toBe('Multiply');
 expect(product.scope?.origins?.f).toBe('chapter');
 expect(other('f(x)','m1').semantics.risks).toContain('call-or-product');
 const local=scalars('f(x)','m2',{symbols:{f:fn}});
 expect(local.scope?.origins?.f).toBe('local');
 expect(scalars('f(x)','m3').tree?.op).toBe('Multiply');
 expect(maps('f(x,2)','m4').semantics.risks).toContain('call-arity');
 expect(maps('f(x)','m5',{symbols:{x:A}}).semantics.risks).toContain('call-domain');
 expect(()=>chapterEnvironment(text,'toString')).toThrow('unknown chapter');
});
it('propagates document roles only in the wrapping block',()=>{
 const span=(id:number)=>'<span id="math-'+id+'" class="math inline">1=2</span>';
 const units=extract('<div class="theorem"><p>'+span(1)+'</p><div class="proof">'+span(2)+'</div></div>'+span(3),'demo');
 expect(units.flatMap(u=>u.ir?[u.ir.scope?.statement]:[])).toEqual(['theorem','proof','formula']);
 for(const u of units)if(u.ir)expect(numericProbe(u.ir)).toBeUndefined();
});
it('resolves only explicit outer delimiters and subscripts',()=>{
 const read=chapterEnvironment({book:'notes',chapters:{sets:{}}},'sets');
 expect(read('(a,b)','1').semantics.risks).toContain('pair-or-interval');
 expect(read('(a,b)','2',{pair:'interval'}).semantics.sort).toBe('set');
 expect(read('(a,b)','3',{pair:'ordered'}).semantics.sort).toBe('pair');
 expect(read('[a,b]','4',{pair:'interval'}).tree?.op).toBe('RealInterval');
 expect(read('(a,b)','5',{pair:'interval',symbols:{a:A}}).semantics.risks).toContain('interval-endpoints');
 expect(read('x_a','6',{symbols:{x:{...real,subscript:'label'}}}).dependencies).toEqual(['x']);
 expect(read('x_a','7').dependencies).toEqual(['a','x']);
});
it('keeps shapes through nested matrix products, indexed access and scalar multiples',()=>{
 const read=(s:string)=>mathIR(s,'m',{A,B,x:real,v:{role:'variable',sort:'vector',shape:[4]}});
 expect(read('2A B').semantics.shape).toEqual([2,4]);
 expect(read('(A B)v').semantics).toMatchObject({shape:[2],sort:'vector'});
 expect(read('A_{2,3}').semantics.sort).toBe('scalar');
 expect(read('A_{3,1}').semantics.risks).toContain('index-out-of-range');
 expect(read('A_2').semantics.risks).toContain('index-rank');
 expect(read('B A').semantics.risks).toContain('incompatible-shapes');
 expect(read('A+B').semantics.risks).toContain('incompatible-shapes');
 expect(read('A^2').semantics.risks).toContain('matrix-power-requires-square');
 expect(read('\\det(B)').semantics.risks).toContain('determinant-square');
 expect(read('\\begin{bmatrix}1&2\\\\3&4\\end{bmatrix}').semantics.shape).toEqual([2,2]);
});
it('keeps units and guards local to operands across binders',()=>{
 const context={x:{...real,dimension:'m'},t:{...real,dimension:'s'},z:{...real,sort:'complex' as const}};
 const read=(s:string)=>mathIR(s,'m',context);
 expect(read('2x/t^2').semantics.dimensions).toEqual({m:1,s:-2});
 expect(read('2x+t').semantics.risks).toContain('incompatible-dimensions');
 expect(read('\\sqrt{x}').constraints?.[0].test).toBe('nonnegative');
 expect(read('\\sqrt{z}').constraints).toBeUndefined();
 expect(read('\\sum_{t=1}^5 x/t').semantics.dimensions).toEqual({m:1});
 expect(read('\\sum_{t=1}^5 x/t').semantics.bindings).toEqual([{name:'t',path:[],shadowing:true}]);
 expect(read('\\sum_{e=1}^5 e^2').assumptions).not.toContain('e as exponential base');
 expect(read('1/0').semantics.risks).toContain('zero-denominator');
});
