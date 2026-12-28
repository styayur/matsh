import {expect,it} from 'vitest';
import {executeProgram} from '../src/universalia/program';
import {notebook} from '../src/universalia/reactive';
import {mathIR} from '../src/universalia/ir';
import {assessChain,diagnose,tasks} from '../src/universalia/assessment';
import {checkSteps,equationStep} from '../src/symbolic/rational';
import {gradeCheckpoint} from '../src/universalia/checkpoint';
import {family,parseTrace} from '../scripts/universalia/inventory.mjs';

const call=(op:string,...xs:unknown[])=>['call',op,...xs];
const fn=(body:unknown)=>['=',call('f','x'),['block',body]];
const slope=(n:number,x:number)=>['slope','f',n,x];
const root=(f:unknown,l:number,r:number)=>call('find_zero',f,['tuple',l,r]);
it('preserves adjacent sine values and the cancellation error in the textbook forward quotient',()=>{
 const x=Math.PI/4,h=1e-16;
 const sin=(t:number)=>executeProgram(call('sin',t)) as number;
 const cos=(t:number)=>executeProgram(call('cos',t)) as number;
 expect(sin(x)).toBe(.7071067811865475);
 expect(sin(x+h)).toBe(.7071067811865476);
 expect(Math.abs((sin(x+h)-sin(x))/h-cos(x))).toBe(.40311624343860897);
 expect(sin(-1)).toBe(-.8414709848078965);
 expect(cos(-1)).toBe(.5403023058681398);
 expect(sin(Number.MIN_VALUE)).toBe(Number.MIN_VALUE);
 expect(cos(2**-28)).toBe(1);
});
it('brackets only converged roots, rejects a sign-changing pole and invalid callbacks',()=>{
 expect(executeProgram(root('sin',3,4))).toBeCloseTo(Math.PI,14);
 expect(executeProgram(root('sin',0,2))).toBe(0);
 const arrow=(body:unknown)=>['->','x',body];
 for(const args of [root(arrow(call('/',1,call('-','x',.13))),-1,1),root('cos',1,0),
  root('sqrt',-1,1),root('sin',1,3),root('open',-1,2),root(arrow(['if',call('<','x',0),-1,1]),-1,1)])
  expect(()=>executeProgram(args)).toThrow();
});
it('propagates second derivatives in captured expressions and invalidates changed captures',()=>{
 const run=notebook();
 const cells=(p:number)=>[{id:'p',ast:['=','a',p]},
  {id:'g',ast:fn(call('exp',call('*','a',call('^','x',2))))},
  {id:'d',ast:['tuple',slope(1,1),slope(2,1)]}];
 expect(run(cells(1)).at(-1)?.value).toEqual([2*Math.E,6*Math.E]);
 expect(run(cells(2)).at(-1)).toMatchObject({value:[4*Math.exp(2),20*Math.exp(2)]});
 for(const body of [call('/','x','x'),call('log','x'),call('abs','x'),call('sqrt','x'),call('rand',1)])
  expect(()=>executeProgram(['toplevel',fn(body),slope(1,0)])).toThrow();
 expect(()=>executeProgram(['toplevel',fn('x'),slope(3,2)])).toThrow();
});
it('regularizes split endpoint integrals and shares work across all calls',()=>{
 const singular=['->','x',call('/',1,call('sqrt',call('abs','x')))];
 const integral=(f:unknown,...xs:number[])=>executeProgram(call('quadgk',f,...xs)) as number[];
 expect(integral(singular,-1,0,1)[0]).toBeCloseTo(4,12);
 expect(integral(singular,1,0,-1)[0]).toBeCloseTo(-4,12);
 expect(()=>integral(singular,0,1,-1)).toThrow();
 expect(()=>integral(['->','x',call('/',1,'x')],0,1)).toThrow();
 const step=fn(['if',call('<','x',2),1,2]);
 expect(executeProgram(['toplevel',step,call('first',call('quadgk','f',0,3))])).toBeCloseTo(4,12);
 const many=(n:number)=>['comprehension',['generator',call('first',call('quadgk','identity',0,1)),['=','i',call(':',1,n)]]];
 expect(executeProgram(many(100))).toHaveLength(100);
 expect(()=>executeProgram(many(150))).toThrow();
 expect(executeProgram(['ref',call(':',1,4,7),'end'])).toEqual(5);
 expect(executeProgram(call('/', ['vect',4,6],2))).toEqual([2,3]);
});
it('differentiates real self powers and nonzero absolute values on the selected branch',()=>{
 const self=fn(call('^','x','x'));
 expect(executeProgram(['toplevel',self,slope(2,1)])).toBeCloseTo(2,14);
 expect(()=>executeProgram(['toplevel',self,slope(1,-1)])).toThrow();
 expect(executeProgram(['toplevel',fn(call('abs',call('-',1,call('sqrt','x')))),slope(1,4)])).toEqual(.25);
});
it('honors the question tolerance and never accepts malformed targets',()=>{
 const pair=executeProgram(['question',call('round',2.5),.125]);
 expect(gradeCheckpoint(pair,2.125)).toBe('match');
 expect(gradeCheckpoint(pair,2.126)).toBe('high');
 expect(gradeCheckpoint(pair,1.874)).toBe('low');
 for(const value of [[1,-1],[1],[true,1],[1,Infinity],null])expect(gradeCheckpoint(value,1)).toBe('invalid');
 expect(gradeCheckpoint([3,0],NaN)).toBe('invalid');
 expect(()=>executeProgram(['question',3,-1])).toThrow();
 expect(()=>executeProgram(call('factorial',18))).toThrow();
});
it('counts neither variable renames nor parameter changes as a new review family',()=>{
 expect(family(['=','v',call('+',1,2)])).toBe(family(['=','x',call('+',47,3)]));
 expect(family(call('+',1,2))).not.toBe(family(call('*',1,2)));
 const solve=(name:string,x:string,l:number,r:number)=>['toplevel',
  ['=',call(name,x),call('-',call('exp',x),call('^',x,4))],root(name,l,r)];
 expect(family(solve('f','x',-10,0))).toBe(family(solve('g','y',0,5)));
 expect(()=>parseTrace('bad',1)).toThrow();
});
it('proves real set equality with holes, multiplicities and irrational roots',()=>{
 expect(checkSteps('x/x',['x^2/x^2'])).toMatchObject({status:'exact'});
 expect(checkSteps('x/x',['(x-1)/(x-1)'])).toMatchObject({status:'conditional'});
 expect(equationStep(['x^2-2','0'],['(x^2-2)^2*(x^2+1)','0'])).toBe('exact');
 expect(equationStep(['x^2-2','0'],['x^2-3','0'])).toBe('extra');
 expect(equationStep(['x/x','1'],['1','1'])).toBe('domain');
 expect(equationStep(['sin(x)','0'],['x','0'])).toBe('unknown');
 const t=tasks.find(t=>t.equation?.[0]==='x^2-x-6')!;
 const incorrect='(x+2)*(x-3)=0 => x=3 => {-2,3}';
 expect(assessChain(t,'x^2-x=6 => (x-3)*(x+2)=0 => {3,-2}').result).toBe('correct');
 expect(assessChain(t,incorrect)).toEqual({result:'retry',step:2,reason:'missing'});
 expect(diagnose(t,incorrect,assessChain(t,incorrect))).toBe('missing');
 expect(assessChain(tasks.find(t=>t.equation?.[1]==='2')!,'x+1=2 => {}')).toEqual({result:'domain',step:1});
});
it('checks rational constant domains and propagates dimensions through roots and powers',()=>{
 for(const [src,risk] of [['1/(0.1+0.2-0.3)','zero-denominator'],['\\ln(2-3)','real-log-domain'],
  ['\\arccos(4/3)','inverse-trig-domain'],['0^{2-2}','zero-power-domain'],['\\sqrt{1-2}','negative-real-radicand']])
  expect(mathIR(src,'').semantics.risks,src).toContain(risk);
 const x={role:'variable',sort:'scalar',dimension:'m'} as const;
 expect(mathIR('\\sqrt{x^2}','',{x}).semantics.dimensions).toEqual({m:1});
 expect(mathIR('\\ln(x)','',{x}).semantics.risks).toContain('dimensioned-function-argument');
 expect(mathIR('2^x','',{x}).semantics.risks).toContain('dimensioned-exponent');
});
it('retains polynomial type through arithmetic, evaluation and coefficient extraction',()=>{
 const p=['=', 'p',call('fromroots',['vect',2,2,1,-1])];
 const run=(...body:unknown[])=>executeProgram(['toplevel',p,...body]);
 expect(run(call('coeffs','p'))).toEqual([-4,4,3,-4,1]);
 expect(run(call('degree','p'))).toBe(4);
 expect(run(call('p',3))).toBe(8);
 expect(run(call('+','p',call('-','p')))).toEqual([0]);
 expect(run(call('^',call('variable'),2))).toEqual([0,0,1]);
 expect(()=>run(call('^','p',5))).toThrow();
 expect(()=>run(call('Polynomial',['vect',1,.5]))).toThrow();
 expect(()=>run(call('degree',call('-','p','p')))).toThrow();
 expect(()=>run(call('p',1.5))).toThrow();
});
it('bounds scalar-start secants and rejects unresolved or flat problems',()=>{
 const seek=(body:unknown,x:number)=>executeProgram(call('find_zero',['->','x',body],x));
 expect(seek(call('-',call('log','x'),2),8)).toBeCloseTo(Math.exp(2),12);
 for(const expr of [3,call('+',call('^','x',2),1),call('/',1,'x')])
  expect(()=>seek(expr,1)).toThrow();
});
