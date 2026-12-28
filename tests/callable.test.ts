import {expect,it} from 'vitest';
import {executeProgram as run} from '../src/universalia/program';
import {notebook} from '../src/universalia/reactive';

it('invalidates callable defaults after changing a previous binding',()=>{
 const evaluate=notebook();
 const cells=(n:number)=>[
  {id:'scalar',ast:['=','a',n]},
  {id:'function',ast:['=',['call','f','x'],['defaults',['call','*','x','b'],['named','b','a']]]},
  {id:'value',ast:['probe',['call','f',3]]}
 ];
 expect(evaluate(cells(2))[2].value).toBe(6);
 expect(evaluate(cells(2))[2].cached).toBe(true);
 expect(evaluate(cells(5))[2].value).toBe(15);
 expect(()=>run(['toplevel',cells(2)[1].ast,['call','f',3,['named','c',5]]])).toThrow();
});
it('computes distinct samples and fails closed on incompatible data or cost',()=>{
 const table=run(['curve',-1,1,['->','x',['call','^','x',2]]]) as number[][];
 expect(table).toHaveLength(17);
 expect(table[8]).toEqual([0,0]);
 expect(table[12]).toEqual([.5,.25]);
 expect(()=>run(['points',['vect',1],['vect',1,2]])).toThrow();
 expect(()=>run(['curve',-1,1,['->','x',['call','/',1,'x']]])).toThrow();
 expect(()=>run(['repeatouter',['vect',1,2],129])).toThrow();
 expect(()=>run(['call','dot',['vect',1,2],['vect',3]])).toThrow();
 expect(()=>run(['probe',['call','eval',1]])).toThrow();
});
it('retains an even stationary root at zero and refuses a sign-changing pole',()=>{
 const f=['=',['call','f','x'],['call','*',['call','^','x',3],['call','exp',['call','-','x']]]];
 const roots=run(['toplevel',f,['call','find_zeros',['->','t',['slope','f',1,'t']],-5,10]]) as number[];
 expect(roots).toHaveLength(2);
 expect(roots[0]).toBe(0);
 expect(roots[1]).toBeCloseTo(3,12);
 expect(()=>run(['call','find_zeros',['->','x',['call','/',1,['call','-','x',.2]]],0,1])).toThrow();
});
