// Supplementary scalar-editor checks. They do not enter the ProgramIR gate.
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {expect,it} from 'vitest';
import {classify} from '../src/mathesis/document';
import {compute} from '../src/mathesis/compute';
import goals from './fixtures/whole-cells.json';

// The derivative at 4472 bounds the positive twelfth-root displacement
// from above. Evaluating the polynomial difference as integers avoids
// cancellation and establishes a bound sharper than the printed example.
const residual=3987n**12n+4365n**12n-4472n**12n;
const upper=Number(residual)/Number(12n*4472n**11n);
const lower=upper/(1+upper/4472)**11;
// The second central moment of ten independent Bernoulli trials with
// success probability 1/4, enumerated by the number of successes.
const variance=[1,10,45,120,210,252,210,120,45,10,1]
 .reduce((s,count,k)=>s+count*3**(10-k)*(k-2.5)**2,0)/4**10;
const calculator='basics-calculator',numbers='basics-numbers-types';
const checks:[string,number,string,number,number][]=[
 [calculator,9,'bias of the quick temperature conversion at room temperature',2-20/5,0],
 [calculator,12,'triangular sum by pairing the endpoints',5*6/2,0],
 [calculator,13,'left-associative division as a reciprocal factorial',1/720,1e-18],
 [calculator,14,'swapping base and exponent changes the order',64-81,0],
 [calculator,19,'mixed precedence by a common denominator',46863/15625,1e-15],
 [calculator,22,'percentage error against a nonintegral reference',700/493,1e-14],
 [calculator,25,'discrete marginal cost by a first difference',2*100+1,0],
 [calculator,26,'average cost as variable and fixed shares',100+1/10,1e-13],
 [calculator,39,'right-triangle hypotenuse by a scaled norm',Math.hypot(11,12),1e-14],
 [calculator,40,'binomial standard deviation by exact outcome counts',Math.sqrt(variance),1e-14],
 [calculator,42,'parallel resistance by product over sum',200/30,1e-14],
 [calculator,51,'nonzero residual of a near-integer twelfth root',(lower+upper)/2,3e-12],
 [numbers,11,'binary64 spacing around three tenths',2**-54,0],
 [numbers,40,'zeptosecond scale by decimal exponents',10**-21,2e-37],
 ['precalc-polynomial-roots',58,'coefficient sum bound for polynomial roots',41/16,0],
 ['integrals-area-between-curves',57,'density conversion cubes the length factor',17270000/393**3,1e-15],
];

it.each(checks)('%s#cell-%i · %s',(slug,id,_goal,reference,tolerance)=>{
 const html=readFileSync('books/julia/en/'+slug+'.html','utf8');
 const tag='id="cell-'+id+'"';
 expect(html.includes(tag)).toBe(true);
 const source=html.slice(html.indexOf(tag)).match(/^id="cell-\d+"><pre class="julia" [^>]*><code>([^<]+)<\/code>/)?.[1];
 expect(source).toBeTruthy();
 const hash=createHash('sha256').update(source!).digest('hex');
 expect(goals.some(g=>g.sha256===hash)).toBe(false);
 const cell=classify(source!,0,'cell-'+id);
 expect(cell.grade).toBe('translated');
 expect(cell.program).toBeUndefined();
 const values=cell.reason==='Julia Base'?[cell.outputs[0].value]:cell.references!;
 const src=cell.expression??cell.converted!;
 const result=compute({op:'value',src,x:1,a:0,b:1});
 expect(result.status).toBe('ok');
 const actual=Number(result.value.split(/\s+/)[1]);
 for(const v of [...values,actual]){
  expect(typeof v).toBe('number');
  expect(Math.abs(Number(v)-reference)).toBeLessThanOrEqual(tolerance);
 }
});
