import {it,expect} from 'vitest';
import programs from '../src/universalia/programs.json';
import {executeProgram,agrees} from '../src/universalia/program';
import {calculate} from '../src/universalia/kernel';
import {mathIR,migrateIR} from '../src/universalia/ir';
import {toMathJSON} from '../src/universalia/convert';

it('executes every accepted AST and compares its value with the Julia interpreter',()=>{
 for(const {ast,ref} of Object.values(programs)){
  const result=JSON.parse(calculate('program',JSON.stringify([ast])));
  expect(agrees(result,ref),JSON.stringify(ast)).toBe(true);
 }
});
it('keeps integer powers and the four-root cancellation regression reproducible',()=>{
 const power=(x:number,n:number)=>executeProgram(['call','^',x,n]);
 const x=5.999999999999992;
 expect(power(x,4)).toBe((x*x)*(x*x));
 expect(power(-2,15)).toBe(-32768);
 expect(power(-2,16)).toBe(65536);
 expect(power(-2,-3)).toBe(-.125);
 expect(power(9,.5)).toBe(3);
 expect(power(3,0)).toBe(1);
 for(const [base,n] of [[0,0],[0,-1],[2,17],[-4,.5],[1024,16]])expect(()=>power(base,n)).toThrow();
 // (x-1)(x-2)(x-4)(x-6), expanded as in curve_sketching.qmd.
 const call=(op:string,...args:unknown[])=>['call',op,...args];
 const term=(a:number,n:number)=>call('*',a,call('^','x',n));
 const f=call('+',call('-',call('+',call('-',call('^','x',4),term(13,3)),term(56,2)),call('*',92,'x')),48);
 const roots=executeProgram(['toplevel',['=',call('f','x'),['block',f]],call('find_zeros','f',-10,10)]);
 expect(roots).toEqual([0.9999999999999992,2.0000000000000018,3.999999999999997,5.999999999999992]);
 expect(agrees(roots,[1,2,4,6])).toBe(true);
});
it('isolates locals, evaluates tuple swaps and broadcasts, and only takes the selected branch',()=>{
 const run=(...args:unknown[])=>executeProgram(['toplevel',...args]);
 expect(run(['=', ['tuple','a','b'],['tuple',1,2]],['=',['tuple','a','b'],['tuple','b','a']],['tuple','a','b'])).toEqual([2,1]);
 expect(run(['=',['call','f','x'],['block',['call','^','x',2]]],['=','x',9],['call','f',2],['tuple','x',['call','f',3]])).toEqual([9,9]);
 expect(run(['call','.+',['call',':',1,3],2])).toEqual([3,4,5]);
 expect(run(['if',true,1,['call','/',0,0]])).toBe(1);
 for(const node of ['a',['call','eval',1],['call','include',1],['call','constructor',1],['macrocall','@time',1],
  ['call','/',1,0],['call',':',0,1e9],['call','^',10,1000],['ref',['vect',5],0]])expect(()=>run(node)).toThrow();
 expect(()=>run(['=',['call','f','x'],['call','f','x']],['call','f',1])).toThrow();
});
it('scopes bounded generators and pins cross-cell dependencies to the previous source',async()=>{
 const {classify}=await import('../src/mathesis/document');
 const code=classify('x = x^2',1,'cell','x = 3');
 const body=classify('height(w) = (20  - 2*w)/2',1,'cell');
 expect(body.reason).toBe('program');
 expect(executeProgram(body.program!.ast)).toBe(9.5);
 const changed=classify('height(w) = (20  - 2*w)/2 + unbound',1,'cell');
 expect(changed.program).toBeUndefined();
 expect(changed.grade).not.toBe('translated');
 expect(code.program?.previous).toMatch(/^[a-f0-9]{64}$/);
 expect(executeProgram(code.program!.ast)).toBe(9);
 for(const prev of [undefined,'x = 4','x = 3\ninclude("local")'])expect(classify('x = x^2',1,'cell',prev).program).toBeUndefined();
 const loop=['generator',['call','*','x','x'],['=','x',['call',':',1,3]]];
 expect(executeProgram(['call','sum',loop])).toBe(14);
 expect(executeProgram(['toplevel',['=','x',7],['comprehension',loop],'x'])).toBe(7);
 expect(()=>executeProgram(['comprehension',['generator','x',['=','x',['call',':',1,257]]]])).toThrow();
 expect(()=>executeProgram(['comprehension',['generator','x',['=','x',['call','read',1]]]])).toThrow();
});
it('distinguishes syntax, ambiguity, scoped assumptions and ordered matrix products',()=>{
 expect(migrateIR({schema:1,source:'f(x)',anchor:'sec#a'}).semantics.confidence).toBe('ambiguous');
 expect(mathIR('2+3','a').semantics).toMatchObject({confidence:'determined',sort:'scalar'});
 expect(mathIR('x_i','a').semantics.risks).toContain('index-or-label');
 const m={role:'variable',sort:'matrix'} as const;
 const ab=mathIR('AB','a',{A:m,B:m}),ba=mathIR('BA','a',{A:m,B:m});
 expect(ab.tree).not.toEqual(ba.tree);
 expect(toMathJSON(ab)).toEqual(['Multiply','A','B']);
 expect(toMathJSON(mathIR('x^2+1','a'))).toEqual(['Add',['Power','x',2],1]);
 expect(()=>toMathJSON(mathIR('f(x)','a'))).toThrow();
 expect(ab.semantics).toMatchObject({sort:'matrix',confidence:'inferred'});
 expect(mathIR('\\sqrt{z}','a',{z:{role:'variable',sort:'complex'}}).semantics.risks).toContain('complex-branch');
 const scoped=mathIR('\\sum_{i=1}^n i','a',{i:m});
 expect(scoped.dependencies).toEqual(['n']);
 expect(scoped.semantics.bindings[0].shadowing).toBe(true);
});
