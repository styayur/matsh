import {readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const rows=JSON.parse(readFileSync('dist/structures.json'));
const read=slug=>JSON.parse(readFileSync('dist/documents/'+slug+'.json'));
const reviewed=[
 ['P','y','a \\neq 0','p=x^{101} - x + 1','f(x) = \\exp(x + \\exp(-x^2))','\\epsilon','y=x','0','\\int_0^{365} d(t) dt',"1/2 \\cdot h^2 \\cdot f''(x_{n})",'f','x','L','c > 0','f(x) = \\sin^2(x)','[a,b]','k','v(t)','I','R','y=1','x','x=0','f(x) = x^n','f(x) = \\sqrt{(1 - x^2)^2}','x','-b','F(x)','y(1)',"f'(x) = 0",'x','x^n','8','[-1/2, 1/2]','g(x+h) = g(x) + h','\\gamma = 0','x=\\cos((k\\pi)/n)','14','f(x) = (1+x^2)^{-1}','u_0','y(x)=y_0 e^{-5x}','p','L','t=\\pi/2','h','a','x','x','x=1','f(x) = 1 / (1 + x^2)'],
 'Symbol Symbol NotEqual Equal Equal Symbol Equal Number Integral Dot Symbol Symbol Symbol Greater Equal ClosedInterval Symbol Apply Symbol Symbol Equal Symbol Equal Equal Equal Symbol Negate Apply Apply Equal Symbol Power Number ClosedInterval Equal Equal Equal Number Equal Subscript Equal Symbol Symbol Equal Symbol Symbol Symbol Symbol Equal Equal'.split(' '),
 'P y a px fx \\epsilon xy - d fhnx f x L c fx ab k tv I R y x x fnx fx x b Fx y fx x nx - - ghx \\gamma knx - fx u xy p L t h a x x x fx'.split(' ')
];
let seed=217;
const samples=reviewed[0].map((source,i)=>{
 seed=(Math.imul(seed,1664525)+1013904223)>>>0;
 const [slug,id,tex,ops,vars]=rows[seed%rows.length];
 const ir=read(slug).en.units.find(u=>u.id===id).ir;
 assert.equal(tex,source);
 assert.equal(ops.split(' ')[0],reviewed[1][i]);
 assert.equal(vars.join('')||'-',reviewed[2][i]);
 assert.equal(ir.status,'complete');
 return {anchor:ir.anchor,source,ops,vars};
});
writeFileSync(process.argv[2]??'.cache/u-review.json',JSON.stringify({scope:'author review, root operator and free symbols only',seed:217,samples},null,2)+'\n');
console.log(samples.length,'reviewed');
