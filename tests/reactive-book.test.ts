import {expect,it} from 'vitest';
import {notebook,analyze} from '../src/universalia/reactive';
import {importFragment,alignmentKey} from '../src/universalia/book-ir';
import {calculate} from '../src/universalia/kernel';

it('sorts forward references and invalidates only affected results',()=>{
 const run=notebook();
 const cells=(a:number)=>[
  {id:'y',ast:['call','f',3]},
  {id:'def',ast:['=',['call','f','x'],['call','*','a','x']]},
  {id:'param',ast:['=','a',a]},
  {id:'other',ast:['call','sum',['vect',2,3]]}
 ];
 expect(run(cells(2)).map(c=>c.id)).toEqual(['param','def','y','other']);
 expect(run(cells(2)).every(c=>c.cached)).toBe(true);
 const changed=run(cells(4));
 expect(changed.map(c=>c.cached)).toEqual([undefined,undefined,undefined,true]);
 expect(changed[2].value).toBe(12);
 expect(JSON.parse(calculate('notebook',JSON.stringify([cells(3)])))[2].value).toBe(9);
 expect(analyze(['comprehension',['generator',['call','+','x','a'],['=','x','xs']]]).reads).not.toContain('x');
});
it('reports cycles, collisions and downstream errors and recovers',()=>{
 const run=notebook();
 const cells=[{id:'a',ast:['=','x','y']},{id:'b',ast:['=','y','x']},{id:'c',ast:['call','abs','y']}];
 expect(run(cells).map(c=>c.status)).toEqual(['cycle','cycle','blocked']);
 expect(run([...cells,{id:'d',ast:['=','x',0]}]).filter(c=>c.status==='duplicate')).toHaveLength(2);
 expect(run([{id:'bad',ast:['=','y',['call','open',0]]},cells[2]]).at(-1)?.status).toBe('blocked');
 expect(run([{id:'ok',ast:['=','y',-2]},cells[2]]).at(-1)?.value).toBe(2);
 expect(()=>analyze(['=',['ref','a',1],4])).toThrow();
});
const origin={book:'test',chapter:'test',language:'en',revision:'1',source:'sample',license:'MIT'};
it('shares a chapter contract and ignores notebook output',()=>{
 const md=importFragment(origin,'markdown','## Section\n$$x+1$$\n'+'```julia\nx=0\n```');
 expect(md.blocks.map(b=>b.kind)).toEqual(['heading','math','cell']);
 const n=importFragment(origin,'ipynb',JSON.stringify({nbformat:4,cells:[{id:'c',cell_type:'code',source:['x=0'],outputs:[{value:45}]}]}));
 expect(n.blocks).toEqual([{id:'c',kind:'cell',source:'x=0'}]);
 const parse=(x:string)=>importFragment(origin,'html','<p id="p">Text</p><math id="m">'+x+'</math>');
 expect(alignmentKey(parse('x'))).not.toBe(alignmentKey(parse('y')));
 expect(()=>importFragment(origin,'html','<script>1</script>')).toThrow();
 expect(()=>importFragment(origin,'html','<p id="p">a</p><p id="p">b</p>')).toThrow();
 expect(()=>importFragment(origin,'markdown','$$\nx')).toThrow();
});

it('bounds local loops and preserves matrix orientation',()=>{
 const A=['vcat',['row',1,2],['row',3,4]];
 const run=(ast:unknown)=>JSON.parse(calculate('program',JSON.stringify([ast])));
 expect(run(['call','*',A,A])).toEqual([[7,10],[15,22]]);
 expect(run(['call','*',A,['vect',3,2]])).toEqual([7,17]);
 expect(run(['ref',A,2,1])).toEqual(3);
 expect(()=>run(['call','*',A,['vect',3]])).toThrow();
 const loop=['for',['=','i',['call',':',1,'n']],['block',['=','s',['call','+','s','i']]]];
 const sum=(n:number)=>run(['toplevel',['=',['call','f','n'],['block',['=','s',0],loop,'s']],['call','f',n]]);
 expect(sum(10)).toBe(55);
 expect(()=>sum(10000)).toThrow();
});

it('replays the scalar Julia 1.10 Xoshiro stream and rejects bulk draws',()=>{
 const run=(n:number)=>JSON.parse(calculate('program',JSON.stringify([['call','rand',n]])));
 const stream=[0.6130883764078672,0.29860394428623516,0.5469095551510708,0.5992772814984603,
  0.1294399173969164,0.31496587563922573,0.6849522112495114];
 expect(run(7)).toEqual(stream);
 expect(run(3)).toEqual(stream.slice(0,3));
 expect(()=>run(8)).toThrow();
 expect(calculate('program',JSON.stringify([['&&',false,['call','error']]]))).toBe('false');
});

it('includes destructured bindings in the dependency graph',()=>{
 const run=notebook();
 const rows=run([{id:'slope',ast:['=',['tuple','m','b'],['tuple',2,3]]},
  {id:'value',ast:['call','+',['call','*','m',2],'b']}]);
 expect(rows[1]).toMatchObject({requires:['slope'],status:'ok',value:7});
});

it('tracks every owner in a chained assignment',()=>{
 const run=notebook();
 expect(run([{id:'a',ast:['=','x',['=','y',4]]},{id:'v',ast:['call','+','x','y']}])[1].value).toBe(8);
});
