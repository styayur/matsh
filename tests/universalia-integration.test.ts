import {expect,it} from 'vitest';
import {mathIR,migrateIR,scalarSource} from '../src/universalia/ir';
import {assess,tasks} from '../src/universalia/assessment';
import {executeProgram} from '../src/universalia/program';
import {concepts,edges,paths,concept} from '../src/universalia/concepts';
import {textbooks,chapter,elements} from '../src/library/editions';
import {renderEdition} from '../src/library/render-edition';
import type {Lang} from '../src/lib/types';
import {fields} from '../src/universalia/books';
import julia from '../books/julia/index.json';
import {verifyRenderedFormulas} from '../scripts/universalia/formula-audit.mjs';

const notation={book:'random',macros:{'\\bs':'\\boldsymbol','\\E':'\\mathbb{E}','\\P':'\\mathbb{P}','\\R':'\\mathbb{R}','\\cov':'\\text{cov}'}};
const read=(s:string)=>mathIR(s,'random/test#formula',{},notation);
it('resolves only declared chapter macros and preserves ambiguous notation',()=>{
 const conditional=read('\\P(X \\gt 0 \\mid Y=1)');
 expect(conditional.tree?.op).toBe('Conditional');
 expect(conditional.dependencies).toEqual(['X','Y']);
 expect(conditional.semantics.risks).toContain('conditioning-context');
 expect(migrateIR(JSON.parse(JSON.stringify(conditional)))).toEqual(conditional);
 expect(mathIR(conditional.source,'other').status).not.toBe('complete');
 expect(read('\\cov(X,Y)').tree?.op).toBe('Covariance');
 expect(read('\\E[\\bs X]').tree?.args[0].op).toBe('BoldSymbol');
 expect(read('(a,b)').semantics.risks).toContain('pair-or-interval');
 expect(read('x \\in [0,1)').tree?.args[1]).toMatchObject({op:'HalfOpenInterval',value:'[)'});
 expect(scalarSource(conditional)).toBeUndefined();
 expect(mathIR('\\int x dx','a',{},{book:'random',macros:{'\\int':'\\text{int}'}}).status).not.toBe('complete');
});
it.each([
 ['\\{x \\in \\R: x \\gt a\\}','SetBuilder',['a']],
 ['\\{X_t: t \\in T\\}','SetImage',['T','X']],
 ['\\bigcup_{i \\in I} A_i','BigUnionOver',['A','I']],
 ['\\int_A f(x) d\\mu(x)','MeasureIntegral',['A','\\mu','f']],
 ['x \\mapsto a x','Mapping',['a']],
 ['\\sum_{j \\in J} \\E(X_j)','SumOver',['J','X']]
] as const)('keeps scope and source for %s',(s,op,free)=>{
 const ir=read(s);
 expect(ir.status,ir.diagnostic).toBe('complete');
 expect(ir.source).toBe(s);
 expect(ir.tree?.op).toBe(op);
 expect(ir.dependencies).toEqual(free);
 expect(ir.semantics.bindings).toHaveLength(1);
});
it('keeps guards inside their binder and distinguishes branches',()=>{
 expect(read('\\sum_{i=1}^n 1/i').constraints?.[0].bound).toEqual(['i']);
 expect(read('\\log(x)').constraints?.[0].test).toBe('positive');
 expect(read('\\log_b(x)').constraints?.map(c=>c.test)).toEqual(['positive','positive','not-one']);
 expect(read('\\arccos(x)').constraints?.[0].test).toBe('unit');
 expect(read('\\R - \\{0\\}').tree?.op).toBe('SetDifference');
 expect(read('\\langle f,g \\rangle').semantics.risks).toContain('inner-product-or-vector');
 expect(mathIR('\\sqrt{z}','a',{z:{sort:'complex',role:'variable'}}).constraints).toBeUndefined();
 expect(read('x^{-2}').constraints?.[0].test).toBe('nonzero');
 expect(read('\\int_A f \\, d\\mu').semantics.risks).toContain('measure-or-variable');
});
it('detects changed source and displaced translated anchors',()=>{
 const span='<span id="alt-m1" class="formula" data-tex="x &lt; 0">';
 const expected=[{id:'m1',tex:'x < 0'}];
 verifyRenderedFormulas(span,expected,'alt-');
 expect(()=>verifyRenderedFormulas(span.replace('0','1'),expected,'alt-')).toThrow();
 expect(()=>verifyRenderedFormulas(span,expected,'')).toThrow();
});
it('lets a translation reorder formulas but never drop, invent or edit one',()=>{
 const pair=[{id:'m1',tex:'x < 0'},{id:'m2',tex:'y \\ge 0'}];
 const first='<span id="m1" class="formula" data-tex="x &lt; 0">';
 const second='<span id="m2" class="formula display" data-tex="y \\ge 0">';
 verifyRenderedFormulas(second+first,pair,'',false);
 expect(()=>verifyRenderedFormulas(second+first,pair,'')).toThrow();
 expect(()=>verifyRenderedFormulas((second+first).replace('m2','m3'),pair,'',false)).toThrow();
 expect(()=>verifyRenderedFormulas(first,pair,'',false)).toThrow();
 expect(()=>verifyRenderedFormulas(second.replace('\\ge','>')+first,pair,'',false)).toThrow();
});
it('does not leak the complement mark into free variables or discard a scalar exponent',()=>{
 const event=read('\\P(A \\cap B^c)');
 expect(event.tree?.args[0].args[1].op).toBe('Complement');
 expect(event.dependencies).toEqual(['A','B']);
 expect(read('A^c').status).not.toBe('complete');
 expect(read('c = A^c \\cap B').dependencies).toEqual(['A','B','c']);
 const scalar=mathIR('x^c','x',{x:{sort:'scalar',role:'variable'}},notation);
 expect(scalar.dependencies).toEqual(['c','x']);
 expect(scalar.tree?.op).toBe('Power');
});
it.each([
 ['foundations-sets','math-7cda9e3eea26a2b6-1','Intersection','A B'],
 ['foundations-order','math-21e8767b8be94c92','Equal','A B c'],
 ['foundations-sets','math-0420dcaa779ff251','SetBuilder','S p'],
 ['foundations-measure','math-fba2a28cf01fac2b','SetImage','B I'],
 ['foundations-integral','math-a3e62136ad260342','MeasureIntegral','F S f'],
 ['prob-conditional','math-a54eb2a3a3e6d7eb','Conditional','A B'],
 ['expect-covariance','math-3ee4d6f9606f31eb','Covariance','A B'],
 ['expect-variance','math-5a4500ea876b94ba-1','Variance','X'],
 ['dist-discrete','math-aeb2790da6d4e68a','Probability','N'],
 ['model-slr','math-270098e985523ed5','Statistic','SST'],
 ['model-slr','math-158a3f716d8b6951','DataColumn','family_income'],
 ['model-mlr','math-660497540f85b1c8','DataColumn','debt_to_income'],
 ['foundations-errors','math-86b550df150ad57b','Hypotheses','p'],
 ['foundations-mathematical','math-07557cfd1a154cc9','PlusMinus','SE'],
 ['inference-one-prop','math-d564d1226f95ac24','PlusMinus','SE p z'],
 ['inference-one-prop','math-825960abb1f6c3b6','Starred','z'],
 ['inference-one-prop','math-c1bfa39e9109804a','Hypothesis','p'],
 ['model-slr','math-a52254b3301929f6','Equal','r'],
 ['foundations-mathematical','math-1d942cbfbdd64715','Equal','\\alpha']
])('checks original notation at %s#%s',(section,id,root,free)=>{
 const book=textbooks.find(b=>b.sections.some(s=>s.id===section))!;
 const doc=chapter(book,book.sections.findIndex(s=>s.id===section),'en');
 const source=[...elements(doc.tree)].find(([tag,a])=>tag==='math'&&a.id===id)![1].tex!;
 const ir=mathIR(source,section+'#'+id,{},{book:book.manifest.id,macros:doc.macros});
 expect(ir.status,source).toBe('complete');
 expect(ir.tree?.op).toBe(root);
 expect(ir.dependencies).toEqual(free.split(' '));
});
it('compares exact numbers, domains, arbitrary constants and matrix shapes',()=>{
 const check=(id:string,s:string)=>assess(tasks.find(t=>t.id===id)!,s);
 expect(check('project-line','[[1/2,.50],[5e-1,2/4]]')).toBe('correct');
 expect(check('coupling','[3/10,0.600000000000000001]')).toBe('retry');
 expect(check('sample-variance','2.333333333333333')).toBe('retry');
 expect(check('conditional-coin','1/3')).toBe('correct');
 expect(check('conditional-coin','1/0')).toBe('invalid');
 expect(check('continuous-atom','-1e-18')).toBe('retry');
 expect(check('rounding-cancellation','1e-13')).toBe('retry');
 expect(check('tangent-polynomial','(3*x-2)*(x^2+1)/(x^2+1)')).toBe('correct');
 expect(check('primitive-family','x^3/3-x')).toBe('constant');
 expect(check('primitive-family','(x^3-3*x)/3+c')).toBe('correct');
 expect(check('primitive-family','x^3/3-x+7+C')).toBe('correct');
 expect(check('primitive-family','x^3/3+7+C')).toBe('retry');
 expect(check('primitive-family','x^3/3-x+x/x-1+C')).toBe('domain');
 expect(check('chain-rule','sin(x)')).toBe('unknown');
 expect(check('radical-extraneous','{0,3}')).toBe('retry');
 expect(check('root-domain','[-2,3]')).toBe('retry');
 expect(check('corner-sides','[1,-1]')).toBe('retry');
 expect(check('jordan-square','['.repeat(50000))).toBe('invalid');
});
it('executes local function broadcasts and vector operations with shape checks',()=>{
 const xs=['vect',1,2,3];
 expect(executeProgram(['toplevel',['=',['call','f','x'],['call','abs2','x']],['.','f',['tuple',xs]]])).toEqual([1,4,9]);
 expect(executeProgram(['call','+',xs,['call','*',2,xs]])).toEqual([3,6,9]);
 expect(()=>executeProgram(['call','+',xs,['vect',2]])).toThrow();
 expect(()=>executeProgram(['call','tand',90])).toThrow();
 expect(executeProgram(['call','collect',['call',':',.2,.2,.6]])).toEqual([.2,.4,.6]);
 expect(executeProgram(['call','filter','iseven',['call',':',1,5]])).toEqual([2,4]);
 expect(()=>executeProgram(['call','range',1,3,1e9])).toThrow();
 expect(()=>executeProgram(['call','filter','eval',xs])).toThrow();
});
it('connects the three editions to real sections and practice',()=>{
 const routes=new Set([...fields.flatMap(f=>f.lessons.map(l=>l.route)),...julia.map(p=>'read/'+p.slug+'/'),...textbooks.flatMap(b=>b.sections.map(s=>s.route))]);
 for(const c of concepts)expect(routes.has(c.route),c.route).toBe(true);
 for(const edge of edges)expect(edge.sources).toEqual([concept(edge.from).route,concept(edge.to).route]);
 for(const path of paths)expect(new Set(path.steps.map(s=>s.book)).size).toBeGreaterThan(1);
 for(const task of tasks)if(task.concept)expect(concept(task.concept)).toBeDefined();
});

it('checks every path step and counts textbook concepts separately from applications',async()=>{
 const {requireGraph}=await import('../scripts/universalia/gates.mjs');
 requireGraph({concepts,edges,paths});
 expect(()=>requireGraph({concepts,edges:[...edges,{...edges[0],from:edges[0].to,to:edges[0].from,sources:[...edges[0].sources].reverse()}],paths})).toThrow();
 expect(()=>requireGraph({concepts,edges,paths:paths.filter(p=>p.steps.some(c=>c.book.startsWith('fields/')))})).toThrow();
});

it('carries every fill-in blank of the imported calculus text into both reader editions',()=>{
 const book=textbooks.find(b=>b.manifest.id==='active-calculus-single')!;
 const index=book.sections.findIndex(s=>s.id==='sec-1-5-units');
 const doc=chapter(book,index,'en');
 const blanks=[...elements(doc.tree)].filter(([,a])=>a.kind==='fillin');
 expect(blanks.length).toBeGreaterThan(0);
 expect(blanks.every(([,a])=>/^\d+$/.test(a.characters||''))).toBe(true);
 for(const [language,lang] of [['en','en'],['zh','zh-CN']] as const){
  const {html}=renderEdition(book,index,language,lang as Lang,'/');
  // One rendered blank per source blank, and no marker may leak into the page.
  expect((html.match(/class="fillin"/g)||[]).length).toBe(blanks.length);
  expect(html).not.toMatch(/[⟦⟧⟨⟩]/);
 }
 const zh=chapter(book,book.sections.findIndex(s=>s.id==='sec-1-5-units'),'zh');
 expect(zh.tree.length).toBe(doc.tree.length);
});

it('keeps a blank written inside a formula identical in both reader editions',()=>{
 const book=textbooks.find(b=>b.manifest.id==='active-calculus-single')!;
 const index=book.sections.findIndex(s=>s.id==='sec-1-2-lim');
 const blanks=(language:'en'|'zh')=>[...elements(chapter(book,index,language).tree)]
  .filter(([tag,a])=>tag==='math'&&/\\underline\{\\hspace\{\d+ex\}\}/.test(a.tex||''));
 const found=blanks('en');
 // The upstream source asks the reader to fill a gap inside a displayed formula;
 // losing it would silently shorten an exercise, so the TeX must survive both editions.
 expect(found.length).toBeGreaterThan(0);
 expect(blanks('zh').length).toBe(found.length);
 expect(blanks('zh').map(([,a])=>a.tex)).toEqual(found.map(([,a])=>a.tex));
 const {html}=renderEdition(book,index,'zh','zh-CN','/');
 expect((html.match(/kaTeX-underline|munder/g)||[]).length).toBeGreaterThan(0);
});

it('turns text written directly inside an upstream container into translatable prose',()=>{
 const book=textbooks.find(b=>b.manifest.id==='active-calculus-single')!;
 const at=(id:string)=>book.sections.findIndex(s=>s.id===id);
 // A ProTEUS card statement and an alert label are bare text under a <div> upstream, and
 // bare text is not prose: it never becomes a translation unit, so the activity would stay
 // in English on a page the reader is told is finished.  The import has to wrap it.
 const texts=(id:string,kind:string,language:'en'|'zh')=>{
  const out:string[]=[];
  (function walk(node:any){
   if(!Array.isArray(node))return;
   if(node[0]==='div'&&(node[1]||{}).kind===kind){
    // No child may be a bare string, or the reader has nothing to translate.
    expect(node.slice(2).every((child:any)=>Array.isArray(child)),kind+' keeps bare text').toBe(true);
    node.slice(2).forEach((child:any)=>{
     if((child[1]||{}).kind==='paragraph')out.push(child.slice(2).filter((x:any)=>typeof x==='string').join(''));
    });
   }
   node.slice(2).forEach(walk);
  })(chapter(book,at(id),language).tree);
  return out;
 };
 const cards=texts('sec-1-6-second-d','x-premise','en');
 expect(cards.length).toBe(9);
 expect(cards.some((t)=>/[A-Za-z]/.test(t))).toBe(true);
 const translated=texts('sec-1-6-second-d','x-premise','zh');
 expect(translated.length).toBe(9);
 expect(translated.every((t)=>/[一-鿿]/.test(t))).toBe(true);
 // The label of an <alert> is prose too, and it opens a sentence the student must read.
 expect(texts('sec-1-1-vel','x-alert','zh')).toEqual(['特别注意']);
 expect(texts('sec-1-4-derivative-fxn','x-alert','zh')).toEqual(['注记']);
 const {html}=renderEdition(book,at('sec-1-6-second-d'),'zh','zh-CN','/');
 expect(html).toContain('切线位于图像的下方');
 expect(html).not.toContain('the tangent line lies below the graph');
});

it('publishes a section on the terms it defines, with the English original alongside',()=>{
 const book=textbooks.find(b=>b.manifest.id==='active-calculus-single')!;
 const at=(id:string)=>book.sections.findIndex(s=>s.id===id);
 const index=at('sec-1-7-lim-cont-diff');
 const en=chapter(book,index,'en'),zh=chapter(book,index,'zh');
 // The gate that lets a Chinese page be served at all: reviewed, and still matching upstream.
 expect((zh as any).review).not.toBe('draft');
 expect(zh.tree.length).toBe(en.tree.length);
 // A term is introduced where it is defined, so the reader can meet the English original there.
 const prose=(doc:any)=>{
  // A term may sit inside an emphasised or linked child, so read every run of reader text.
  // TeX lives in node attributes and never reaches this collector.
  const out:string[]=[];
  (function walk(node:any){
   if(!Array.isArray(node))return;
   // A tree is a list of sibling nodes, an element is [tag, attrs, ...children].
   const kids=typeof node[0]==='string'?node.slice(2):node;
   kids.forEach((child:any)=>{
    if(typeof child==='string')out.push(child);else walk(child);
   });
  })(doc.tree);
  return out;
 };
 const zhText=prose(zh).join(' ');
 for(const term of ['连续（continuous）','可导','局部线性（locally linear）','单侧（one-sided）',
  '左极限（left-hand limit）','右极限（right-hand limit）','空洞（hole）','跳跃（jump）','尖角（sharp corner）']){
  expect(zhText,term).toContain(term);
 }
 // No English sentence may survive as prose: three words in a row would mean an untranslated unit.
 expect(prose(zh).some((t)=>/[A-Za-z]{2,}(?:\s+[A-Za-z]{2,}){2,}/.test(t))).toBe(false);
 const {html}=renderEdition(book,index,'zh','zh-CN','/');
 expect(html).toContain('极限、连续与可导');
 expect(html).not.toContain('is continuous at');
 expect(html).not.toContain('the overall limit does not exist');
 // Fill-in blanks are structural: losing one would silently shorten an exercise.
 const blanks=(doc:any)=>[...elements(doc.tree)].filter(([tag])=>tag==='fillin').length;
 expect(blanks(zh)).toBe(blanks(en));
 expect(blanks(zh)).toBeGreaterThan(0);
});

it('glosses each key term once and keeps the section title free of English',()=>{
 const book=textbooks.find(b=>b.manifest.id==='active-calculus-single')!;
 const at=(id:string)=>book.sections.findIndex(s=>s.id===id);
 const index=at('sec-1-8-tan-line-approx');
 const en=chapter(book,index,'en'),zh=chapter(book,index,'zh');
 expect((zh as any).review).not.toBe('draft');
 expect(zh.tree.length).toBe(en.tree.length);
 const runs=(doc:any)=>{
  const out:string[]=[];
  (function walk(node:any){
   if(!Array.isArray(node))return;
   const kids=typeof node[0]==='string'?node.slice(2):node;
   kids.forEach((child:any)=>{if(typeof child==='string')out.push(child);else walk(child);});
  })(doc.tree);
  return out;
 };
 const zhText=runs(zh).join(' ');
 // A term that the English original names is glossed exactly where the Chinese first defines it.
 for(const term of ['切线近似（tangent line approximation）','局部线性化（local linearization）',
  '点斜式（point-slope form）','局部线性原理（principle of local linearity）']){
  expect(zhText.split(term).length-1,term).toBe(1);
 }
 // Prose must not smuggle English through: glosses aside, three words in a row is untranslated.
 const bare=(t:string)=>t.replace(/（[A-Za-z][A-Za-z ,.\/-]*）/g,'');
 expect(runs(zh).some((t)=>/[A-Za-z]{2,}(?:\s+[A-Za-z]{2,}){2,}/.test(bare(t)))).toBe(false);
 // The heading doubles as the shelf label and breadcrumb, so it stays Chinese-only.
 expect(book.sections[index].title.zh).toBe('切线近似');
 const {html}=renderEdition(book,index,'zh','zh-CN','/');
 expect(html).toContain('切线近似');
 expect(html).not.toContain('The tangent line approximation');
 expect(html).not.toContain('is concave down there');
 const blanks=(doc:any)=>[...elements(doc.tree)].filter(([tag])=>tag==='fillin').length;
 expect(blanks(zh)).toBe(blanks(en));
});

it('publishes the elementary derivative rules with Chinese headings and single glosses',()=>{
 const book=textbooks.find(b=>b.manifest.id==='active-calculus-single')!;
 const at=(id:string)=>book.sections.findIndex(s=>s.id===id);
 const index=at('sec-2-1-elem-rules');
 const en=chapter(book,index,'en'),zh=chapter(book,index,'zh');
 expect((zh as any).review).not.toBe('draft');
 expect(zh.tree.length).toBe(en.tree.length);
 // Structural parity: every block kind survives the translation in the same quantity.
 const counts=(doc:any)=>{const m:Record<string,number>={};for(const [tag] of elements(doc.tree))m[tag]=(m[tag]||0)+1;return m;};
 expect(counts(zh)).toEqual(counts(en));
 expect(counts(zh).math).toBeGreaterThan(0);
 const runs=(doc:any)=>{
  const out:string[]=[];
  (function walk(node:any){
   if(!Array.isArray(node))return;
   const kids=typeof node[0]==='string'?node.slice(2):node;
   kids.forEach((child:any)=>{if(typeof child==='string')out.push(child);else walk(child);});
  })(doc.tree);
  return out;
 };
 const zhText=runs(zh).join(' ');
 // Rule names keep their English original exactly once, at the heading that introduces them.
 for(const term of ['求和法则（Sum Rule）','常数倍数法则（Constant Multiple Rule）','几个关键记号（notation）']){
  expect(zhText.split(term).length-1,term).toBe(1);
 }
 const bare=(t:string)=>t.replace(/（[A-Za-z][A-Za-z ,.\/-]*）/g,'');
 expect(runs(zh).some((t)=>/[A-Za-z]{2,}(?:\s+[A-Za-z]{2,}){2,}/.test(bare(t)))).toBe(false);
 // The English reads d/dx aloud; that pronunciation is a sound, not untranslated prose.
 expect(zhText.split('dee-y dee-x').length-1).toBe(1);
 expect(book.sections[index].title.zh).toBe('基本求导法则');
 const {html}=renderEdition(book,index,'zh','zh-CN','/');
 expect(html).toContain('基本求导法则');
 for(const leaked of ['Elementary derivative rules','The Sum Rule','Applying the power rule','Some Key Notation']){
  expect(html,leaked).not.toContain(leaked);
 }
 const blanks=(doc:any)=>[...elements(doc.tree)].filter(([tag])=>tag==='fillin').length;
 expect(blanks(zh)).toBe(blanks(en));
});

it('publishes the sine and cosine section with Chinese headings and single glosses',()=>{
 const book=textbooks.find(b=>b.manifest.id==='active-calculus-single')!;
 const at=(id:string)=>book.sections.findIndex(s=>s.id===id);
 const index=at('sec-2-2-sin-cos');
 const en=chapter(book,index,'en'),zh=chapter(book,index,'zh');
 expect((zh as any).review).not.toBe('draft');
 expect(zh.tree.length).toBe(en.tree.length);
 // Structural parity: every block kind survives the translation in the same quantity.
 const counts=(doc:any)=>{const m:Record<string,number>={};for(const [tag] of elements(doc.tree))m[tag]=(m[tag]||0)+1;return m;};
 expect(counts(zh)).toEqual(counts(en));
 expect(counts(zh).math).toBeGreaterThan(0);
 const runs=(doc:any)=>{
  const out:string[]=[];
  (function walk(node:any){
   if(!Array.isArray(node))return;
   const kids=typeof node[0]==='string'?node.slice(2):node;
   kids.forEach((child:any)=>{if(typeof child==='string')out.push(child);else walk(child);});
  })(doc.tree);
  return out;
 };
 const zhText=runs(zh).join(' ');
 // The function names keep their English original exactly once, in the opening paragraph.
 for(const gloss of ['（sine）','（cosine）','（circular）']){
  expect(zhText.split(gloss).length-1,gloss).toBe(1);
 }
 // Repeated labels (Hint/Task/Answer/…) always render as the same Chinese string.
 for(const label of ['提示','任务','答案','小结','题目','解答']){
  expect(zhText.includes(label),label).toBe(true);
 }
 const bare=(t:string)=>t.replace(/（[A-Za-z][A-Za-z ,.\/-]*）/g,'');
 expect(runs(zh).some((t)=>/[A-Za-z]{2,}(?:\s+[A-Za-z]{2,}){2,}/.test(bare(t)))).toBe(false);
 expect(book.sections[index].title.zh).toBe('正弦函数与余弦函数');
 const {html}=renderEdition(book,index,'zh','zh-CN','/');
 expect(html).toContain('正弦函数与余弦函数');
 for(const leaked of ['The sine and cosine functions','The derivatives of the sine and cosine functions',
  'Analyzing the behavior of a periodic function in context','trignometric']){
  expect(html,leaked).not.toContain(leaked);
 }
 const blanks=(doc:any)=>[...elements(doc.tree)].filter(([tag])=>tag==='fillin').length;
 expect(blanks(zh)).toBe(blanks(en));
});

it('publishes the product and quotient rules with Chinese headings and single glosses',()=>{
 const book=textbooks.find(b=>b.manifest.id==='active-calculus-single')!;
 const at=(id:string)=>book.sections.findIndex(s=>s.id===id);
 const index=at('sec-2-3-prod-quot');
 const en=chapter(book,index,'en'),zh=chapter(book,index,'zh');
 expect((zh as any).review).not.toBe('draft');
 expect(zh.tree.length).toBe(en.tree.length);
 // Structural parity: every block kind survives the translation in the same quantity.
 const counts=(doc:any)=>{const m:Record<string,number>={};for(const [tag] of elements(doc.tree))m[tag]=(m[tag]||0)+1;return m;};
 expect(counts(zh)).toEqual(counts(en));
 expect(counts(zh).math).toBeGreaterThan(0);
 const runs=(doc:any)=>{
  const out:string[]=[];
  (function walk(node:any){
   if(!Array.isArray(node))return;
   const kids=typeof node[0]==='string'?node.slice(2):node;
   kids.forEach((child:any)=>{if(typeof child==='string')out.push(child);else walk(child);});
  })(doc.tree);
  return out;
 };
 const zhText=runs(zh).join(' ');
 // The two rule names keep their English original exactly once, in their own headings.
 for(const gloss of ['（Product Rule）','（Quotient Rule）']){
  expect(zhText.split(gloss).length-1,gloss).toBe(1);
 }
 // The body prose uses the Chinese name only; 33 such sentences must carry no English.
 expect(zhText.split('乘积法则').length-1).toBeGreaterThan(10);
 expect(zhText.split('商法则').length-1).toBeGreaterThan(10);
 // An English-tree artifact (a space before end-of-sentence punctuation) must not be copied.
 expect(runs(zh).some((t)=>/[ \t\u00a0\u3000][。；，]/.test(t))).toBe(false);
 const bare=(t:string)=>t.replace(/（[A-Za-z][A-Za-z ,.\/-]*）/g,'');
 expect(runs(zh).some((t)=>/[A-Za-z]{2,}(?:\s+[A-Za-z]{2,}){2,}/.test(bare(t)))).toBe(false);
 expect(book.sections[index].title.zh).toBe('乘积法则与商法则');
 const {html}=renderEdition(book,index,'zh','zh-CN','/');
 expect(html).toContain('乘积法则与商法则');
 for(const leaked of ['The Product Rule','The Quotient Rule','The product and quotient rules',
  'Combining rules','Identifying the structure of an expression','Applying the product rule']){
  expect(html,leaked).not.toContain(leaked);
 }
 const blanks=(doc:any)=>[...elements(doc.tree)].filter(([tag])=>tag==='fillin').length;
 expect(blanks(zh)).toBe(blanks(en));
});

it('publishes the other trigonometric derivatives with single glosses',()=>{
 const book=textbooks.find(b=>b.manifest.id==='active-calculus-single')!;
 const at=(id:string)=>book.sections.findIndex(s=>s.id===id);
 const index=at('sec-2-4-other-trig');
 const en=chapter(book,index,'en'),zh=chapter(book,index,'zh');
 expect((zh as any).review).not.toBe('draft');
 expect(zh.tree.length).toBe(en.tree.length);
 // Structural parity: every block kind survives the translation in the same quantity.
 const counts=(doc:any)=>{const m:Record<string,number>={};for(const [tag] of elements(doc.tree))m[tag]=(m[tag]||0)+1;return m;};
 expect(counts(zh)).toEqual(counts(en));
 expect(counts(zh).math).toBeGreaterThan(0);
 const runs=(doc:any)=>{
  const out:string[]=[];
  (function walk(node:any){
   if(!Array.isArray(node))return;
   const kids=typeof node[0]==='string'?node.slice(2):node;
   kids.forEach((child:any)=>{if(typeof child==='string')out.push(child);else walk(child);});
  })(doc.tree);
  return out;
 };
 const zhText=runs(zh).join(' ');
 // Each function name keeps its English original exactly once, in the unit that defines it.
 for(const gloss of ['（tangent）','（cotangent）','（secant）','（cosecant）',
  '（Fundamental Trigonometric Identity）','（damped oscillation）']){
  expect(zhText.split(gloss).length-1,gloss).toBe(1);
 }
 // Body prose uses the Chinese names only.
 for(const term of ['正切函数','余切函数','正割函数','余割函数','商法则','基本三角恒等式']){
  expect(zhText.split(term).length-1,term).toBeGreaterThan(1);
 }
 // An English-tree artifact (a space before end-of-sentence punctuation) must not be copied.
 expect(runs(zh).some((t)=>/[ \t\u00a0\u3000][。；，]/.test(t))).toBe(false);
 const bare=(t:string)=>t.replace(/（[A-Za-z][A-Za-z ,.\/-]*）/g,'');
 expect(runs(zh).some((t)=>/[A-Za-z]{2,}(?:\s+[A-Za-z]{2,}){2,}/.test(bare(t)))).toBe(false);
 expect(book.sections[index].title.zh).toBe('其他三角函数的导数');
 const {html}=renderEdition(book,index,'zh','zh-CN','/');
 expect(html).toContain('其他三角函数的导数');
 for(const leaked of ['Derivatives of other trigonometric functions',
  'Finding and analyzing the second derivatives','The unit circle and the definition of the sine',
  'Because we know the derivatives of the sine and cosine function','instanateous']){
  expect(html,leaked).not.toContain(leaked);
 }
 const blanks=(doc:any)=>[...elements(doc.tree)].filter(([tag])=>tag==='fillin').length;
 expect(blanks(zh)).toBe(blanks(en));
});

it('publishes the chain rule with complete structure, unique glosses and disclosed upstream units',async()=>{
 const book=textbooks.find(b=>b.manifest.id==='active-calculus-single')!;
 const index=book.sections.findIndex(s=>s.id==='sec-2-5-chain');
 expect(book.sections[index].editions.zh).toBeDefined();
 expect(book.sections[index].title.zh).toBe('链式法则');
 const en=chapter(book,index,'en'),zh=chapter(book,index,'zh');
 const counts=(doc:typeof en)=>{
  const result:Record<string,number>={};
  for(const [tag] of elements(doc.tree))result[tag]=(result[tag]||0)+1;
  return result;
 };
 expect(counts(zh)).toEqual(counts(en));
 for(const tag of ['math','img','details'])expect(counts(zh)[tag],tag).toBeGreaterThan(0);
 const formulas=(doc:typeof en)=>[...elements(doc.tree)]
  .filter(([tag])=>tag==='math').map(([,a])=>JSON.stringify([a.id,a.tex,a.display])).sort();
 expect(formulas(zh)).toEqual(formulas(en));
 const runs:string[]=[];
 for(const node of elements(zh.tree)){
  for(const child of node.slice(2))if(typeof child==='string')runs.push(child);
 }
 const text=runs.join(' ');
 for(const gloss of ['（composition）','（inner function）','（outer function）','（chain rule）']){
  expect(text.split(gloss).length-1,gloss).toBe(1);
 }
 expect(text).toContain('脚注');
 expect(text).toContain('内函数');
 expect(text).toContain('外函数');
 expect(runs.some(t=>/[ \t\u00a0\u3000][。；，！？：]/.test(t))).toBe(false);
 expect(runs.some(t=>/[A-Za-z]{2,}(?:\s+[A-Za-z]{2,}){2,}/
  .test(t.replace(/（[A-Za-z][A-Za-z ,.\/-]*）/g,'')))).toBe(false);
 const {readFileSync}=await import('node:fs');
 const draft=JSON.parse(readFileSync('books/active-calculus-single/drafts/sec-2-5-chain.json','utf8'));
 const translations=new Map<string,string>();
 const markers=(text:string)=>(text.match(/⟦\d+⟧|⟨\/?\d+⟩/g)||[]).sort();
 for(const unit of draft.units){
  expect(unit.zh,unit.i).toBeTruthy();
  expect(markers(unit.zh),unit.i).toEqual(markers(unit.en));
  if(translations.has(unit.en))expect(unit.zh,unit.i).toBe(translations.get(unit.en));
  else translations.set(unit.en,unit.zh);
 }
 expect(draft.units).toHaveLength(381);
 const originalUnits=[...elements(en.tree)].filter(([tag,...rest])=>tag==='q'&&rest
  .slice(1).some(child=>typeof child==='string'&&child.trim()==='feet per hour'));
 expect(originalUnits).toHaveLength(2);
 expect(text.split('译者注：原文单位如此；此处体积对时间的导数应以立方英尺每小时计。').length-1).toBe(2);
 const {html}=renderEdition(book,index,'zh','zh-CN','/');
 expect(html).not.toMatch(/[⟦⟧⟨⟩]/);
 for(const leaked of ['The chain rule','Using multiple rules simultaneously','differention']){
  expect(html,leaked).not.toContain(leaked);
 }
 expect(html).not.toMatch(/katex-parse-error|mjx-merror/);
 const {parseFragment}=await import('parse5');
 const errors:string[]=[];
 parseFragment(html,{onParseError:error=>errors.push(error.code)});
 expect(errors).toEqual([]);
});

it('publishes the inverse-function edition with complete structure, unique glosses and repaired upstream slips',async()=>{
 const book=textbooks.find(b=>b.manifest.id==='active-calculus-single')!;
 const index=book.sections.findIndex(s=>s.id==='sec-2-6-inverse');
 expect(book.sections[index].editions.zh).toBeDefined();
 expect(book.sections[index].title.zh).toBe('反函数的导数');
 const en=chapter(book,index,'en'),zh=chapter(book,index,'zh');
 const counts=(doc:typeof en)=>{
  const result:Record<string,number>={};
  for(const [tag] of elements(doc.tree))result[tag]=(result[tag]||0)+1;
  return result;
 };
 expect(counts(zh)).toEqual(counts(en));
 for(const tag of ['math','img','details'])expect(counts(zh)[tag],tag).toBeGreaterThan(0);
 const formulas=(doc:typeof en)=>[...elements(doc.tree)]
  .filter(([tag])=>tag==='math').map(([,a])=>JSON.stringify([a.id,a.tex,a.display])).sort();
 expect(formulas(zh)).toEqual(formulas(en));
 const runs:string[]=[];
 for(const node of elements(zh.tree)){
  for(const child of node.slice(2))if(typeof child==='string')runs.push(child);
 }
 const text=runs.join(' ');
 // Every English original is glossed exactly once, in the unit that defines the term.
 for(const gloss of ['（codomain）','（inverse）','（one-to-one）','（injection）','（onto）',
  '（surjection）','（arcsine）','（arctangent）']){
  expect(text.split(gloss).length-1,gloss).toBe(1);
 }
 for(const term of ['反函数','陪域','定义域','一对一','反正弦','反正切','水平线检验','勾股定理']){
  expect(text.split(term).length-1,term).toBeGreaterThan(1);
 }
 expect(runs.some(t=>/[ \t\u00a0\u3000][。；，！？：]/.test(t))).toBe(false);
 expect(runs.some(t=>/[A-Za-z]{2,}(?:\s+[A-Za-z]{2,}){2,}/
  .test(t.replace(/（[A-Za-z][A-Za-z ,.\/-]*）/g,'')))).toBe(false);
 const {readFileSync}=await import('node:fs');
 const draft=JSON.parse(readFileSync('books/active-calculus-single/drafts/sec-2-6-inverse.json','utf8'));
 const translations=new Map<string,string>();
 const markers=(text:string)=>(text.match(/⟦[\d.]+⟧|⟨\/?[\d.]+⟩/g)||[]).sort();
 for(const unit of draft.units){
  expect(unit.zh,unit.i).toBeTruthy();
  expect(markers(unit.zh),unit.i).toEqual(markers(unit.en));
  if(translations.has(unit.en))expect(unit.zh,unit.i).toBe(translations.get(unit.en));
  else translations.set(unit.en,unit.zh);
 }
 expect(draft.units).toHaveLength(347);
 // Upstream writes "by applying the chain rule applied to the left side" and
 // "the length of they hypotenuse"; the translation states the intended meaning once
 // and must not carry either slip over, nor double the verb in Chinese.
 const byId=new Map(draft.units.map((unit:{i:string;zh:string})=>[unit.i,unit.zh]));
 expect(byId.get('6.5')).toContain('对左端应用链式法则');
 expect(byId.get('6.5')).not.toMatch(/应用链式法则应用|法则法则/);
 expect(byId.get('6.11.0.6.2.1')).toContain('斜边长度之比');
 const {html}=renderEdition(book,index,'zh','zh-CN','/');
 expect(html).not.toMatch(/[⟦⟧⟨⟩]/);
 for(const leaked of ['Derivatives of inverse functions','Basic facts about inverse functions',
  'chain rule applied to the left side','they hypotenuse','Inverse trigonometric functions']){
  expect(html,leaked).not.toContain(leaked);
 }
 expect(html).not.toMatch(/katex-parse-error|mjx-merror/);
 const {parseFragment}=await import('parse5');
 const errors:string[]=[];
 parseFragment(html,{onParseError:error=>errors.push(error.code)});
 expect(errors).toEqual([]);
});

it('publishes the implicit-differentiation edition with complete structure, unique glosses and no copied upstream slips',async()=>{
 const book=textbooks.find(b=>b.manifest.id==='active-calculus-single')!;
 const index=book.sections.findIndex(s=>s.id==='sec-2-7-implicit');
 expect(book.sections[index].editions.zh).toBeDefined();
 expect(book.sections[index].title.zh).toBe('隐函数的导数');
 const en=chapter(book,index,'en'),zh=chapter(book,index,'zh');
 const counts=(doc:typeof en)=>{
  const result:Record<string,number>={};
  for(const [tag] of elements(doc.tree))result[tag]=(result[tag]||0)+1;
  return result;
 };
 expect(counts(zh)).toEqual(counts(en));
 for(const tag of ['math','img','details'])expect(counts(zh)[tag],tag).toBeGreaterThan(0);
 const formulas=(doc:typeof en)=>[...elements(doc.tree)]
  .filter(([tag])=>tag==='math').map(([,a])=>JSON.stringify([a.id,a.tex,a.display])).sort();
 expect(formulas(zh)).toEqual(formulas(en));
 const runs:string[]=[];
 for(const node of elements(zh.tree)){
  for(const child of node.slice(2))if(typeof child==='string')runs.push(child);
 }
 const text=runs.join(' ');
 // Each glossed English term appears once, in the unit that introduces it.
 for(const gloss of ['（explicit function）','（vertical line test）','（implicit function）',
  '（folium of Descartes）','（implicit differentiation）']){
  expect(text.split(gloss).length-1,gloss).toBe(1);
 }
 for(const term of ['隐函数','显函数','垂直线检验','切线','斜率','链式法则','和法则','乘积法则','自然对数']){
  expect(text.split(term).length-1,term).toBeGreaterThan(1);
 }
 expect(text.split('单位圆').length-1,'单位圆').toBe(1);
 expect(runs.some(t=>/[ \t\u00a0\u3000][。；，！？：]/.test(t))).toBe(false);
 expect(runs.some(t=>/[A-Za-z]{2,}(?:\s+[A-Za-z]{2,}){2,}/
  .test(t.replace(/（[A-Za-z][A-Za-z ,.\-\/]*）/g,'')))).toBe(false);
 const {readFileSync}=await import('node:fs');
 const draft=JSON.parse(readFileSync('books/active-calculus-single/drafts/sec-2-7-implicit.json','utf8'));
 const markers=(s:string)=>(s.match(/⟦[\d.]+⟧|⟨\/?[\d.]+⟩/g)||[]).sort();
 const translations=new Map<string,string>();
 for(const unit of draft.units){
  expect(unit.zh,unit.i).toBeTruthy();
  expect(markers(unit.zh),unit.i).toEqual(markers(unit.en));
  if(translations.has(unit.en))expect(unit.zh,unit.i).toBe(translations.get(unit.en));
  else translations.set(unit.en,unit.zh);
 }
 expect(draft.units).toHaveLength(260);
 // Upstream writes "a quartic equation (degree 4) equation" and "Is is apparent", and one
 // sentence closes without a full stop; the Chinese states each once and does not copy the slips.
 const byId=new Map(draft.units.map((unit:{i:string;zh:string})=>[unit.i,unit.zh]));
 expect(byId.get('4.17.0.2.4.1')).toContain('四次方程（最高次数为 4）');
 expect(byId.get('4.17.0.2.4.1')).not.toMatch(/方程方程/);
 expect(byId.get('6.19.3.4')).toContain('从下面的图形可以清楚看出');
 expect(String(byId.get('6.19.3.5')).endsWith('。')).toBe(true);
 const {html}=renderEdition(book,index,'zh','zh-CN','/');
 expect(html).not.toMatch(/[⟦⟧⟨⟩]/);
 for(const leaked of ['Derivatives of functions given implicitly','Implicit Differentiation',
  'fails the vertical line test','a quartic equation','Is is apparent','Implicit differentiation enables us']){
  expect(html,leaked).not.toContain(leaked);
 }
 expect(html).not.toMatch(/katex-parse-error|mjx-merror/);
 const {parseFragment}=await import('parse5');
 const errors:string[]=[];
 parseFragment(html,{onParseError:error=>errors.push(error.code)});
 expect(errors).toEqual([]);
});

it('publishes the related-rates edition with complete structure, unique glosses and no copied upstream slips',async()=>{
 const book=textbooks.find(b=>b.manifest.id==='active-calculus-single')!;
 const index=book.sections.findIndex(s=>s.id==='sec-3-1-rel-rates');
 expect(book.sections[index].editions.zh).toBeDefined();
 expect(book.sections[index].title.zh).toBe('相关变化率');
 const en=chapter(book,index,'en'),zh=chapter(book,index,'zh');
 const counts=(doc:typeof en)=>{
  const result:Record<string,number>={};
  for(const [tag] of elements(doc.tree))result[tag]=(result[tag]||0)+1;
  return result;
 };
 expect(counts(zh)).toEqual(counts(en));
 for(const tag of ['math','img','details'])expect(counts(zh)[tag],tag).toBeGreaterThan(0);
 const formulas=(doc:typeof en)=>[...elements(doc.tree)]
  .filter(([tag])=>tag==='math').map(([,a])=>JSON.stringify([a.id,a.tex,a.display])).sort();
 expect(formulas(zh)).toEqual(formulas(en));
 const runs:string[]=[];
 for(const node of elements(zh.tree)){
  for(const child of node.slice(2))if(typeof child==='string')runs.push(child);
 }
 const text=runs.join(' ');
 // Each glossed English term appears once, in the unit that introduces it.
 for(const gloss of ['（related rates）','（right circular cone）','（instantaneous rate of change）',
  '（inverted circular cone，尖端朝下）','（similar triangles）','（angle of elevation）']){
  expect(text.split(gloss).length-1,gloss).toBe(1);
 }
 for(const term of ['相关变化率','相似三角形','仰角','瞬时变化率','链式法则','勾股定理','隐函数']){
  expect(text.split(term).length-1,term).toBeGreaterThan(1);
 }
 expect(text.split('直圆锥').length-1,'直圆锥').toBe(1);
 expect(runs.some(t=>/[ \t\u00a0\u3000][。；，！？：]/.test(t))).toBe(false);
 expect(runs.some(t=>/[A-Za-z]{2,}(?:\s+[A-Za-z]{2,}){2,}/
  .test(t.replace(/（[^（）]*）/g,'')))).toBe(false);
 const {readFileSync}=await import('node:fs');
 const draft=JSON.parse(readFileSync('books/active-calculus-single/drafts/sec-3-1-rel-rates.json','utf8'));
 const markers=(s:string)=>(s.match(/⟦[\d.]+⟧|⟨\/?[\d.]+⟩/g)||[]).sort();
 const translations=new Map<string,string>();
 for(const unit of draft.units){
  expect(unit.zh,unit.i).toBeTruthy();
  expect(markers(unit.zh),unit.i).toEqual(markers(unit.en));
  if(translations.has(unit.en))expect(unit.zh,unit.i).toBe(translations.get(unit.en));
  else translations.set(unit.en,unit.zh);
 }
 expect(draft.units).toHaveLength(348);
 // Upstream writes "that that the ratio", points at a cross reference whose only visible
 // text is "Section" and leaves three sentences without a full stop; the Chinese does not
 // copy any of those slips.
 const byId=new Map<string,string>(draft.units.map((unit:{i:string;zh:string})=>[unit.i,unit.zh]));
 expect(byId.get('4.13')).toContain('两个相似直角三角形');
 expect(byId.get('4.13')).not.toMatch(/的的|了了/);
 expect(byId.get('4.2.2.5')).toContain('关于隐函数求导的那一节');
 expect(byId.get('6.17.3.4')).toContain('，从而 ⟦11⟧。');
 expect(String(byId.get('6.17.3.4')).endsWith('。')).toBe(true);
 expect(byId.get('6.18.3.2')).toContain('于是 ⟦11⟧。');
 expect(byId.get('6.18.3.2')).toContain('求导，⟦15⟧。');
 const {html}=renderEdition(book,index,'zh','zh-CN','/');
 expect(html).not.toMatch(/[⟦⟧⟨⟩]/);
 for(const leaked of ['Related Rates Problems','Think about similar triangles',
  'A water tank has the shape of an inverted circular cone',
  'We begin by identifying which variables are changing','that that the ratio']){
  expect(html,leaked).not.toContain(leaked);
 }
 expect(html).not.toMatch(/katex-parse-error|mjx-merror/);
 const {parseFragment}=await import('parse5');
 const errors:string[]=[];
 parseFragment(html,{onParseError:error=>errors.push(error.code)});
 expect(errors).toEqual([]);
});

it('publishes the lhopital edition with complete structure, unique glosses and no copied upstream slips',async()=>{
 const book=textbooks.find(b=>b.manifest.id==='active-calculus-single')!;
 const index=book.sections.findIndex(s=>s.id==='sec-3-2-lhr');
 expect(book.sections[index].editions.zh).toBeDefined();
 expect(book.sections[index].title.zh).toBe('用导数求极限');
 const en=chapter(book,index,'en'),zh=chapter(book,index,'zh');
 const counts=(doc:typeof en)=>{
  const result:Record<string,number>={};
  for(const [tag] of elements(doc.tree))result[tag]=(result[tag]||0)+1;
  return result;
 };
 expect(counts(zh)).toEqual(counts(en));
 for(const tag of ['math','img','details'])expect(counts(zh)[tag],tag).toBeGreaterThan(0);
 const formulas=(doc:typeof en)=>[...elements(doc.tree)]
  .filter(([tag])=>tag==='math').map(([,a])=>JSON.stringify([a.id,a.tex,a.display])).sort();
 expect(formulas(zh)).toEqual(formulas(en));
 const runs:string[]=[];
 for(const node of elements(zh.tree)){
  for(const child of node.slice(2))if(typeof child==='string')runs.push(child);
 }
 const text=runs.join(' ');
 // Each glossed English term appears once, in the unit that introduces it.
 for(const gloss of ['（indeterminate form）',"（L'Hôpital's Rule）",'（infinity）',
  '（vertical asymptote）','（horizontal asymptote）','（end behavior）','（dominates）']){
  expect(text.split(gloss).length-1,gloss).toBe(1);
 }
 for(const term of ['洛必达法则','未定式','支配','竖直渐近线','水平渐近线','空洞','切线近似','有理函数','无穷']){
  expect(text.split(term).length-1,term).toBeGreaterThan(1);
 }
 // GLOSSARY fixes "hole" as 空洞 (§1.7 uses it nine times), so the edition must not drift
 // to a bare 洞 for the same English word.
 expect(/(?<!空)洞/.test(text),'hole keeps the standard term 空洞').toBe(false);
 expect(text.split('上凹').length-1,'上凹').toBe(1);
 expect(text.split('下凹').length-1,'下凹').toBe(1);
 expect(runs.some(t=>/[ \t\u00a0\u3000][。；，！？：]/.test(t))).toBe(false);
 expect(runs.some(t=>/[A-Za-z]{2,}(?:\s+[A-Za-z]{2,}){2,}/
  .test(t.replace(/（[^（）]*）/g,'')))).toBe(false);
 const {readFileSync}=await import('node:fs');
 const draft=JSON.parse(readFileSync('books/active-calculus-single/drafts/sec-3-2-lhr.json','utf8'));
 const markers=(s:string)=>(s.match(/⟦[\d.]+⟧|⟨\/?[\d.]+⟩/g)||[]).sort();
 const translations=new Map<string,string>();
 for(const unit of draft.units){
  expect(unit.zh,unit.i).toBeTruthy();
  expect(markers(unit.zh),unit.i).toEqual(markers(unit.en));
  if(translations.has(unit.en))expect(unit.zh,unit.i).toBe(translations.get(unit.en));
  else translations.set(unit.en,unit.zh);
 }
 expect(draft.units).toHaveLength(314);
 // Upstream writes "functions whose for which", leaves four sentences running on after a
 // displayed formula, and spells the rule "L'Hopital" in four exercise titles; the Chinese
 // states each case once, punctuated, and with a single rendered name for the rule.
 const byId=new Map<string,string>(draft.units.map((unit:{i:string;zh:string})=>[unit.i,unit.zh]));
 expect(byId.get('4.15.0.4.1.1')).toContain('设 ⟦1⟧ 与 ⟦3⟧ 是满足 ⟦5⟧ 且 ⟦7⟧ 的函数。利用右图计算');
 expect(byId.get('7.18.3.1.0.2.0')).toContain('如此得 ⟦11⟧ 代数化简后得 ⟦13⟧ 于是可知 ⟦15⟧');
 expect(byId.get('7.19.3.1.0.2.0')).toContain('我们看到 ⟦5⟧ 反复使用洛必达法则后');
 const ruleTitles=draft.units.filter((unit:{i:string;en:string})=>/L'Hopital/.test(unit.en));
 expect(ruleTitles.length).toBeGreaterThan(0);
 for(const unit of ruleTitles)expect(unit.zh).toContain('洛必达法则');
 const {html}=renderEdition(book,index,'zh','zh-CN','/');
 expect(html).not.toMatch(/[⟦⟧⟨⟩]/);
 for(const leaked of ['Applying L',"Limits involving",
  'are functions whose for which','By repeated application of LHR',
  'The formal name of the result is']){
  expect(html,leaked).not.toContain(leaked);
 }
 expect(html).not.toMatch(/katex-parse-error|mjx-merror/);
 const {parseFragment}=await import('parse5');
 const errors:string[]=[];
 parseFragment(html,{onParseError:error=>errors.push(error.code)});
 expect(errors).toEqual([]);
});

it('publishes the extreme-value tests edition with complete structure, unique glosses and no copied upstream slips',async()=>{
 const book=textbooks.find(b=>b.manifest.id==='active-calculus-single')!;
 const index=book.sections.findIndex(s=>s.id==='sec-3-3-tests');
 expect(book.sections[index].editions.zh).toBeDefined();
 expect(book.sections[index].title.zh).toBe('用导数识别极值');
 const en=chapter(book,index,'en'),zh=chapter(book,index,'zh');
 const counts=(doc:typeof en)=>{
  const result:Record<string,number>={};
  for(const [tag] of elements(doc.tree))result[tag]=(result[tag]||0)+1;
  return result;
 };
 expect(counts(zh)).toEqual(counts(en));
 for(const tag of ['math','img','details'])expect(counts(zh)[tag],tag).toBeGreaterThan(0);
 // The source ships a card-sort and match items; the reader keeps them as static lists.
 for(const kind of ['x-cardsort','x-match','x-premise','x-response']){
  const nodes=(doc:typeof en)=>[...elements(doc.tree)].filter(([,a])=>a.kind===kind).length;
  expect(nodes(zh),kind).toBeGreaterThan(0);
  expect(nodes(zh),kind+' parity').toBe(nodes(en));
 }
 const formulas=(doc:typeof en)=>[...elements(doc.tree)]
  .filter(([tag])=>tag==='math').map(([,a])=>JSON.stringify([a.id,a.tex,a.display])).sort();
 expect(formulas(zh)).toEqual(formulas(en));
 const runs:string[]=[];
 for(const node of elements(zh.tree)){
  for(const child of node.slice(2))if(typeof child==='string')runs.push(child);
 }
 const text=runs.join(' ');
 // Each glossed English term appears once, in the unit that introduces it.
 for(const gloss of ['（critical number）','（critical point）','（critical value）',
  '（first derivative test）','（sign chart）','（second derivative test）',
  '（local maximum）','（relative maximum）','（relative minimum）',
  '（global 或 absolute maximum）','（inflection point']){
  expect(text.split(gloss).length-1,gloss).toBe(1);
 }
 for(const term of ['临界数','临界点','拐点','上凹','下凹','符号表','一阶导数检验',
  '二阶导数检验','局部极大值','相对极小值','全局极大值','极值','无界增大']){
  expect(text.split(term).length-1,term).toBeGreaterThan(1);
 }
 // GLOSSARY fixes "corner point" as 角点 (§1.7 uses it), so the edition must not drift
 // to 尖点, which §1.4 reserves for a cusp.
 expect(text,'corner point keeps 角点').toContain('水平切线或角点');
 expect(text.split('尖点').length-1,'corner point never renders as 尖点').toBe(0);
 expect(runs.some(t=>/[ \t\u00a0\u3000][。；，！？：]/.test(t))).toBe(false);
 expect(runs.some(t=>/[A-Za-z]{2,}(?:\s+[A-Za-z]{2,}){2,}/
  .test(t.replace(/（[^（）]*）/g,'')))).toBe(false);
 const {readFileSync}=await import('node:fs');
 const draft=JSON.parse(readFileSync('books/active-calculus-single/drafts/sec-3-3-tests.json','utf8'));
 const markers=(s:string)=>(s.match(/⟦[\d.]+⟧|⟨\/?[\d.]+⟩/g)||[]).sort();
 const translations=new Map<string,string>();
 for(const unit of draft.units){
  expect(unit.zh,unit.i).toBeTruthy();
  expect(markers(unit.zh),unit.i).toEqual(markers(unit.en));
  if(translations.has(unit.en))expect(unit.zh,unit.i).toBe(translations.get(unit.en));
  else translations.set(unit.en,unit.zh);
 }
 expect(draft.units).toHaveLength(433);
 // Upstream writes "has as a local maximum" and "Is there is", leaves "(solutions to"
 // unclosed, spells "second dervitive", and drops the verb in "then the second derivative
 // of … as … increases"; the Chinese states each case once, closed and punctuated.
 const byId=new Map<string,string>(draft.units.map((unit:{i:string;zh:string})=>[unit.i,unit.zh]));
 expect(byId.get('4.10.0.3.1.1')).toContain('在每个临界数处取得局部极大值、局部极小值还是两者皆无');
 expect(byId.get('5.12.0.4.1.1')).toContain('函数 ⟦3⟧ 是有局部极大值、有局部极小值、两者皆无，还是无法判断');
 expect(byId.get('2.11.0.8.1.1')).toContain('都出现在使 ⟦7⟧ 为零或不存在的点 ⟦5⟧ 处');
 expect(byId.get('7.18.3.1.0.0.0')).toContain('（即 ⟦17⟧ 的解）');
 expect(byId.get('7.18.3.1.0.3.0')).toContain('⟦17⟧ 的二阶导数在 ⟦19⟧ 处最大');
 expect(String(byId.get('7.19.3.1.0.3.0')).startsWith('我们观察到 ⟦1⟧。')).toBe(true);
 // The converter emits "⟦27.0⟧ ." with a stray space before the period; the edition drops it.
 expect(byId.get('4.9.2.3')).toContain('⟨27⟩⟦27.0⟧。⟨/27⟩');
 const {html}=renderEdition(book,index,'zh','zh-CN','/');
 expect(html).not.toMatch(/[⟦⟧⟨⟩]/);
 for(const leaked of ['Drag each of the statements','Identify all values of',
  'True or false: every relative maximum','the only possible locations where the function',
  'has its largest second dervitive']){
  expect(html,leaked).not.toContain(leaked);
 }
 expect(html).not.toMatch(/katex-parse-error|mjx-merror/);
 const {parseFragment}=await import('parse5');
 const errors:string[]=[];
 parseFragment(html,{onParseError:error=>errors.push(error.code)});
 expect(errors).toEqual([]);
});

it('publishes the families-of-functions edition with complete structure, unique glosses and no copied upstream slips',async()=>{
 const book=textbooks.find(b=>b.manifest.id==='active-calculus-single')!;
 const index=book.sections.findIndex(s=>s.id==='sec-3-4-families');
 expect(book.sections[index].editions.zh).toBeDefined();
 expect(book.sections[index].title.zh).toBe('用导数描述函数族');
 const en=chapter(book,index,'en'),zh=chapter(book,index,'zh');
 const counts=(doc:typeof en)=>{
  const result:Record<string,number>={};
  for(const [tag] of elements(doc.tree))result[tag]=(result[tag]||0)+1;
  return result;
 };
 expect(counts(zh)).toEqual(counts(en));
 for(const tag of ['math','img','details','figcaption'])expect(counts(zh)[tag],tag).toBeGreaterThan(0);
 const formulas=(doc:typeof en)=>[...elements(doc.tree)]
  .filter(([tag])=>tag==='math').map(([,a])=>JSON.stringify([a.id,a.tex,a.display])).sort();
 expect(formulas(zh)).toEqual(formulas(en));
 const runs:string[]=[];
 for(const node of elements(zh.tree)){
  for(const child of node.slice(2))if(typeof child==='string')runs.push(child);
 }
 const text=runs.join(' ');
 // Each glossed English term appears once, in the unit that introduces it.
 for(const gloss of ['（parameters）','（phase shift）']){
  expect(text.split(gloss).length-1,gloss).toBe(1);
 }
 for(const term of ['参数','函数族','临界数','拐点','符号表','上凹','下凹','竖直渐近线',
  '水平渐近线','洛必达法则','局部极大值','相对极小值','无界增大','无界减小','未定式','开口']){
  expect(text.split(term).length-1,term).toBeGreaterThan(1);
 }
 // "family of functions" is already 函数族 from §3.1 and "sign chart" 符号表 from §3.3:
 // this edition must reuse them rather than coin a second rendering.
 expect(text).toContain('函数族');
 expect(text.split('函数家族').length-1,'no second rendering of family of functions').toBe(0);
 expect(runs.some(t=>/[ \t 　][。；，！？：]/.test(t))).toBe(false);
 expect(runs.some(t=>/[A-Za-z]{2,}(?:\s+[A-Za-z]{2,}){2,}/
  .test(t.replace(/（[^（）]*）/g,'')))).toBe(false);
 const {readFileSync}=await import('node:fs');
 const draft=JSON.parse(readFileSync('books/active-calculus-single/drafts/sec-3-4-families.json','utf8'));
 const markers=(s:string)=>(s.match(/⟦[\d.]+⟧|⟨\/?[\d.]+⟩/g)||[]).sort();
 const translations=new Map<string,string>();
 for(const unit of draft.units){
  expect(unit.zh,unit.i).toBeTruthy();
  expect(markers(unit.zh),unit.i).toEqual(markers(unit.en));
  if(translations.has(unit.en))expect(unit.zh,unit.i).toBe(translations.get(unit.en));
  else translations.set(unit.en,unit.zh);
 }
 expect(draft.units).toHaveLength(324);
 // Upstream abbreviates concavity as CCU/CCD without defining either, writes "concave up"
 // twice in one answer, leaves a stray "number", types the function name as "mq", drops the
 // circumflex in "L'Hopital" and splits "Moreover"; the edition spells each out once.
 const byId=new Map<string,string>(draft.units.map((unit:{i:string;zh:string})=>[unit.i,unit.zh]));
 expect(byId.get('4.4.0.4.3.1')).toContain('上凹');
 expect(byId.get('4.4.0.4.4.1')).toContain('下凹');
 expect(byId.get('4.6.0.3.3.1')).toContain('（译者注：原文两处均作 concave up');
 expect(byId.get('4.6.0.6.1.1')!.endsWith('⟦7⟧。')).toBe(true);
 expect(byId.get('6.13.3.1.0.2.0')).toContain('不在函数 q 的定义域内');
 expect(byId.get('6.13.3.1.0.1.0')).toContain('洛必达法则');
 expect(byId.get('6.14.3.1.0.1.0')).toContain('此外');
 for(const bad of ['CCU','CCD',"L'Hopital",'More over','domain of mq']){
  expect(text,'upstream slip '+bad).not.toContain(bad);
 }
 const {html}=renderEdition(book,index,'zh','zh-CN','/');
 expect(html).not.toMatch(/[⟦⟧⟨⟩]/);
 for(const leaked of ['Describing families of functions in terms of parameters',
  'Without using a graphing utility','Construct a first derivative sign chart',
  'Consider the two-parameter family of functions','How does changing the value of']){
  expect(html,leaked).not.toContain(leaked);
 }
 expect(html).not.toMatch(/katex-parse-error|mjx-merror/);
 const {parseFragment}=await import('parse5');
 const errors:string[]=[];
 parseFragment(html,{onParseError:error=>errors.push(error.code)});
 expect(errors).toEqual([]);
});


it('publishes the global-optimization edition with complete structure, reused terms and no copied upstream slips',async()=>{
 const book=textbooks.find(b=>b.manifest.id==='active-calculus-single')!;
 const index=book.sections.findIndex(s=>s.id==='sec-3-5-optimization');
 expect(book.sections[index].editions.zh).toBeDefined();
 expect(book.sections[index].title.zh).toBe('全局最优化');
 const en=chapter(book,index,'en'),zh=chapter(book,index,'zh');
 const counts=(doc:typeof en)=>{
  const result:Record<string,number>={};
  for(const [tag] of elements(doc.tree))result[tag]=(result[tag]||0)+1;
  return result;
 };
 expect(counts(zh)).toEqual(counts(en));
 for(const tag of ['math','img','details','summary'])expect(counts(zh)[tag],tag).toBeGreaterThan(0);
 // Every block kind survives in the same quantity, so no statement or solution is dropped.
 const kinds=(doc:typeof en)=>{
  const result:Record<string,number>={};
  for(const [,a] of elements(doc.tree))if(a.kind)result[a.kind]=(result[a.kind]||0)+1;
  return result;
 };
 expect(kinds(zh)).toEqual(kinds(en));
 for(const kind of ['statement','exercise','solution','answer','task','hint']){
  expect(kinds(zh)[kind],kind).toBeGreaterThan(0);
 }
 const formulas=(doc:typeof en)=>[...elements(doc.tree)]
  .filter(([tag])=>tag==='math').map(([,a])=>JSON.stringify([a.id,a.tex,a.display])).sort();
 expect(formulas(zh)).toEqual(formulas(en));
 // The upstream "h(x) to 0" is missing its backslash; TeX is never rewritten, so the broken
 // source must still be present verbatim in both editions rather than silently fixed here.
 const broken=(doc:typeof en)=>[...elements(doc.tree)]
  .filter(([,a])=>/to 0/.test(a.tex||'')).map(([,a])=>a.id).sort();
 expect(broken(zh),JSON.stringify(broken(en))).toEqual(broken(en));
 expect(broken(en)).toHaveLength(2);
 const runs:string[]=[];
 for(const node of elements(zh.tree)){
  for(const child of node.slice(2))if(typeof child==='string')runs.push(child);
 }
 const text=runs.join(' ');
 // Nothing is glossed in English on this page: 最值定理 and 尖峰函数 both name terms that the
 // library already carries elsewhere, and the gloss rule allows the English original only
 // where it is the single defining unit in the whole corpus.
 expect(text.match(/（[A-Za-z]/g),'no English gloss on this page').toBe(null);
 for(const term of ['全局最优化','绝对极大值','绝对极小值','全局极大值','全局极小值','局部极大值',
  '相对极大值','最值定理','尖峰函数','闭区间','临界数','一阶导数符号表','全局极值','上凹','下凹',
  '一阶导数','符号表']){
  expect(text.split(term).length-1,term).toBeGreaterThan(1);
 }
 expect(runs.some(t=>/[ \t 　][。；，！？：]/.test(t))).toBe(false);
 expect(runs.some(t=>/[A-Za-z]{2,}(?:\s+[A-Za-z]{2,}){2,}/
  .test(t.replace(/（[^（）]*）/g,'')))).toBe(false);
 const {readFileSync}=await import('node:fs');
 const draft=JSON.parse(readFileSync('books/active-calculus-single/drafts/sec-3-5-optimization.json','utf8'));
 const markers=(s:string)=>(s.match(/⟦[\d.]+⟧|⟨\/?[\d.]+⟩/g)||[]).sort();
 const translations=new Map<string,string>();
 for(const unit of draft.units){
  expect(unit.zh,unit.i).toBeTruthy();
  expect(markers(unit.zh),unit.i).toEqual(markers(unit.en));
  if(translations.has(unit.en))expect(unit.zh,unit.i).toBe(translations.get(unit.en));
  else translations.set(unit.en,unit.zh);
 }
 expect(draft.units).toHaveLength(399);
 // The section includes both ez-3-5.xml and its mirror ez-3-5-D.xml, so 63 English strings
 // arrive twice; the shared table must give each of them one Chinese rendering.
 const surges=draft.units.filter((unit:{en:string})=>/surge function/.test(unit.en));
 expect(surges).toHaveLength(2);
 expect(surges[0].zh).toBe('求尖峰函数在闭区间上的绝对极大值与绝对极小值');
 expect(surges[1].zh).toBe(surges[0].zh);
 const headings=draft.units.filter((unit:{en:string})=>/^Global Optimization?$/i.test(unit.en));
 expect(headings).toHaveLength(2);
 expect(new Set(headings.map((unit:{zh:string})=>unit.zh))).toEqual(new Set(['全局最优化']));
 const byId=new Map<string,string>(draft.units.map((unit:{i:string;zh:string})=>[unit.i,unit.zh]));
 // Upstream drops the verb in "we see that the 3 cm of wire that is used to form the
 // equilateral triangle"; the Chinese states the sentence once and closes it.
 expect(byId.get('5.2.2.2')).toContain('厘米的铁丝用来围成等边三角形');
 expect(byId.get('5.2.2.2')!.endsWith('。')).toBe(true);
 expect(byId.get('5.2.2.2')).not.toContain('的铁丝用来围成等边三角形的');
 // A relative maximum is a local one, so the emphasis pairs may move with the Chinese clause
 // order but must wrap the same words the English emphasises.
 expect(byId.get('2.2.0')).toContain('⟨11⟩位于 ⟦13⟧ 附近⟨/11⟩的所有 ⟦9⟧');
 expect(byId.get('2.2.0')).toContain('⟨1⟩相对⟨/1⟩极大值');
 expect(byId.get('2.2.0')).toContain('⟨15⟩全局⟨/15⟩极大值');
 expect(byId.get('2.2.0')).toContain('⟨21⟩所有⟨/21⟩');
 // The theorem keeps the GLOSSARY name 最值定理 without an English echo, and the mirrored
 // answer lists keep the two different English wordings apart.
 expect(byId.get('4.5.0')).toBe('最值定理');
 expect(byId.get('7.13.2.1.0.0.0')).toBe('所给信息不足。');
 expect(byId.get('7.13.2.1.0.3.0')).toBe('未提供足够信息。');
 expect(byId.get('8.7.2.1.0.0.0')).toBe(byId.get('7.13.2.1.0.0.0'));
 expect(byId.get('8.7.2.1.0.3.0')).toBe(byId.get('7.13.2.1.0.3.0'));
 // Upstream alternates "Absolute max" and "Absolute maximum"; the short answer form keeps the
 // short Chinese form so the two are still told apart on the page.
 const short=draft.units.filter((unit:{en:string})=>/^Absolute max /.test(unit.en));
 expect(short.length).toBeGreaterThan(0);
 for(const unit of short)expect(unit.zh,unit.i).toMatch(/绝对极大 |绝对极小 /);
 const long=draft.units.filter((unit:{en:string})=>/^Absolute maximum/.test(unit.en));
 expect(long.length).toBeGreaterThan(0);
 for(const unit of long)expect(unit.zh,unit.i).toContain('绝对极大值');
 // The converter emits "⟦1⟧ ," with a stray space before the comma in three answers; the
 // Chinese attaches its punctuation to the text instead.
 const stray=(unit:{en:string})=>(unit.en.match(/⟦[\d.]+⟧ ,/g)||[]).length;
 expect(draft.units.reduce((n:number,unit:{en:string})=>n+stray(unit),0)).toBe(3);
 expect(draft.units.some((unit:{zh:string})=>/⟦[\d.]+⟧\s+[，。；]/.test(unit.zh))).toBe(false);
 expect(byId.get('4.10.7.0')).toContain('在区间 ⟦1⟧ 上，有两个临界数');
 const {html}=renderEdition(book,index,'zh','zh-CN','/');
 expect(html).not.toMatch(/[⟦⟧⟨⟩]/);
 for(const leaked of ['Finding the absolute max and min','Not enough information is given',
  'The Extreme Value Theorem','Recall the difference between a relative maximum',
  'Global Optimization','we see that the','Always concave up','is always decreasing for']){
  expect(html,leaked).not.toContain(leaked);
 }
 expect(html).toContain('全局最优化');
 expect(html).toContain('最值定理告诉我们');
 expect(html).toContain('把一段长 20 厘米的铁丝剪成两段');
 expect(html).not.toMatch(/katex-parse-error|mjx-merror/);
 const {parseFragment}=await import('parse5');
 const errors:string[]=[];
 parseFragment(html,{onParseError:error=>errors.push(error.code)});
 expect(errors).toEqual([]);
});
