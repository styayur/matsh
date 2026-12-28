import {expect,it} from 'vitest';
import {executeProgram} from '../src/universalia/program';
import {analyze,notebook} from '../src/universalia/reactive';

const op=(name:string,...args:unknown[])=>['call',name,...args];
const arrow=(body:unknown)=>['->','x',['block',body]];
const integrate=(fn:unknown,a:number,b:number)=>executeProgram(op('quadgk',fn,a,b)) as number[];

it('distinguishes a direct irrational argument from its rounded numerical product',()=>{
 const rounded=op('*',1,'π');
 const x=['toplevel',['=',['tuple','a','b'],['tuple','pi',rounded]],
  ['=',op('f','t'),op('sin','t')],
  ['tuple',op('sin','pi'),op('tan','π'),op('f','a'),op('sin','b'),op('sin',rounded)]];
 expect(executeProgram(x)).toEqual([0,0,0,Math.sin(Math.PI),Math.sin(Math.PI)]);
});

it('checks quadrature against closed forms and rejects a pole and unbounded callbacks',()=>{
 const [area,error]=integrate('sin',0,Math.PI);
 expect(area).toBeCloseTo(2,14);
 expect(error).toBeGreaterThan(0);
 expect(error).toBeLessThan(Math.sqrt(Number.EPSILON)*area);
 expect(integrate('sin',Math.PI,0)[0]).toBeCloseTo(-2,14);
 expect(integrate(arrow(op('exp',op('cos','x'))),-Math.PI,Math.PI)[0]).toBeCloseTo(7.954926521012846,11);
 for(const body of [arrow(op('/',1,'x')),arrow(op('sqrt','x')),arrow(op('exp',op('*',100,'x'))),
  'eval','include','rand','constructor',['->','x',['vect','x']]]){
  expect(()=>integrate(body,-1,1)).toThrow();
 }
 expect(()=>integrate('sin',0,Infinity)).toThrow();
 expect(()=>integrate('sin',0,1e7)).toThrow();
});

it('integrates reproducible polynomials with changing interval, degree and coefficients',()=>{
 let state=2026;
 const draw=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/2**32);
 for(let i=0;i<64;i++){
  const a=draw()-1,b=draw()+.5,k=Math.floor(draw()*13)+1,c=draw();
  const y=arrow(op('+',2,op('*',c,op('^','x',k))));
  const exact=2*(b-a)+c*(b**(k+1)-a**(k+1))/(k+1);
  expect(integrate(y,a,b)[0]).toBeCloseTo(exact,11);
 }
});

it('keeps closures lexical, limits host calls and recomputes captured values',()=>{
 const block=['let',['block',['=','m',3],['=',op('f','x'),op('*','m','x')],['=','m',4],op('map','f',['vect',1,2])]];
 expect(executeProgram(block)).toEqual([4,8]);
 expect(()=>executeProgram(['toplevel',block,op('f',2)])).toThrow();
 expect(executeProgram(op('filter',arrow(op('>', 'x',2)),op(':',1,5)))).toEqual([3,4,5]);
 expect(executeProgram(op('prod','abs',['vect',-1,2,-3]))).toBe(6);
 expect(executeProgram(op('mapreduce','abs2','+',op(':',1,4)))).toBe(30);
 for(const body of [op('map','open',['vect',1]),op('filter','sqrt',['vect',4]),
  op('mapreduce','abs','eval',['vect',1]),op('map',arrow(op('getfield','x')),['vect',1])]){
  expect(()=>executeProgram(body)).toThrow();
 }
 const run=notebook();
 const input=(m:number)=>[{id:'m',ast:['=','m',m]},{id:'x',ast:['=','x',7]},
  {id:'A',ast:op('quadgk',arrow(op('*','x','m')),0,1)}];
 expect(run(input(2))[2]).toMatchObject({requires:['m'],value:[expect.closeTo(1),expect.any(Number)]});
 expect(run(input(4))[2]).toMatchObject({requires:['m'],value:[expect.closeTo(2),expect.any(Number)]});
});

it('tracks both matrix axes and destructured generator variables without leaking them',()=>{
 const ast=['comprehension',['generator',op('-', 'i','j'),['=','i',op(':',1,2)],['=','j',op(':',1,3)]]];
 expect(executeProgram(ast)).toEqual([[0,-1,-2],[1,0,-1]]);
 expect(analyze(ast).reads).not.toContain('i');
 expect(analyze(ast).reads).not.toContain('j');
 const dot=['generator',op('*','a','b'),['=',['tuple','a','b'],op('zip','xs','ys')]];
 expect(analyze(dot).reads.filter(s=>/^[a-z]+$/.test(s))).toEqual(['xs','ys']);
 expect(executeProgram(['hcat',['vect',1,2],['vect',3,4]])).toEqual([[1,3],[2,4]]);
 expect(()=>executeProgram(['hcat',['vect',1,2],['vect',3]])).toThrow();
 expect(()=>executeProgram(['comprehension',['generator','i',['=','i',op(':',1,17)],['=','j',op(':',1,2)]]])).toThrow();
 expect(()=>executeProgram(['comprehension',['generator','i',['=','i',op(':',1,2)],['=','i',op(':',1,2)]]])).toThrow();
});
