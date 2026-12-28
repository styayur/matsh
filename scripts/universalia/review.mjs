import {readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const rows=JSON.parse(readFileSync('dist/structures.json'));
const read=slug=>JSON.parse(readFileSync('dist/documents/'+slug+'.json'));
const reviewed=[
 ['P','y','a \\neq 0','p=x^{101} - x + 1','f(x) = \\exp(x + \\exp(-x^2))','\\epsilon','y=x','0','\\int_0^{365} d(t) dt',"1/2 \\cdot h^2 \\cdot f''(x_{n})",'f','x','L','c > 0','f(x) = \\sin^2(x)','[a,b]','k','v(t)','I','R','y=1','x','x=0','f(x) = x^n','f(x) = \\sqrt{(1 - x^2)^2}','x','-b','F(x)','y(1)',"f'(x) = 0",'x','x^n','8','[-1/2, 1/2]','g(x+h) = g(x) + h','\\gamma = 0','x=\\cos((k\\pi)/n)','14','f(x) = (1+x^2)^{-1}','u_0','y(x)=y_0 e^{-5x}','p','L','t=\\pi/2','h','a','x','x','x=1','f(x) = 1 / (1 + x^2)'],
 'Symbol Symbol NotEqual Equal Equal Symbol Equal Number Integral Dot Symbol Symbol Symbol Greater Equal ClosedInterval Symbol Apply Symbol Symbol Equal Symbol Equal Equal Equal Symbol Negate Apply Apply Equal Symbol Power Number ClosedInterval Equal Equal Equal Number Equal Subscript Equal Symbol Symbol Equal Symbol Symbol Symbol Symbol Equal Equal'.split(' '),
 'P y a px fx \\epsilon xy - d fhnx f x L c fx ab k tv I R y x x fnx fx x b Fx y fx x nx - - ghx \\gamma knx - fx u xy p L t h a x x x fx'.split(' ')
];
// Seed 217 on the 11,359 complete rows in 3f1a12c. Retain the same
// anchors when support for previously partial formulas changes ordering.
const anchors=[
 "integrals-ftc#math-416",
 "derivatives-derivatives#math-247",
 "precalc-exp-log-functions#math-16",
 "precalc-polynomial#math-169",
 "limits-limits-extensions#math-369",
 "limits-limits-extensions#math-23",
 "integrals-volumes-slice#math-202",
 "integrals-volumes-slice#math-205",
 "integrals-area-between-curves#math-102",
 "odes-euler#math-51",
 "integrals-area#math-250",
 "integrals-surface-area#math-119",
 "limits-limits#math-174",
 "basics-logical-expressions#math-18",
 "precalc-transformations#math-23",
 "integrals-arc-length#math-229",
 "derivatives-derivatives#math-48",
 "odes-odes#math-16",
 "limits-continuity#math-125",
 "integrals-volumes-slice#math-116",
 "integrals-center-of-mass#math-128",
 "precalc-plotting#math-272",
 "derivatives-linearization#math-256",
 "derivatives-derivatives#math-111",
 "derivatives-newtons-method#math-310",
 "precalc-rational-functions#math-153",
 "basics-logical-expressions#math-29",
 "integrals-ftc#math-213",
 "odes-odes#math-267",
 "derivatives-mean-value-theorem#math-270",
 "precalc-transformations#math-26",
 "precalc-polynomial#math-73",
 "precalc-exp-log-functions#math-150",
 "derivatives-taylor-series-polynomials#math-401",
 "derivatives-derivatives#math-257",
 "odes-differential-equations#math-104",
 "integrals-orthogonal-polynomials#math-188",
 "limits-intermediate-value-theorem#math-137",
 "precalc-plotting#math-24",
 "odes-differential-equations#math-40",
 "odes-euler#math-116",
 "precalc-polynomials-package#math-10",
 "limits-limits-extensions#math-76",
 "derivatives-mean-value-theorem#math-234",
 "derivatives-optimization#math-12",
 "derivatives-implicit-differentiation#math-185",
 "limits-continuity#math-116",
 "derivatives-first-second-derivatives#math-193",
 "integrals-arc-length#math-86",
 "precalc-plotting#math-26"
];
const byAnchor=new Map(rows.map(row=>[row[0]+'#'+row[1],row]));
const samples=reviewed[0].map((source,i)=>{
 const row=byAnchor.get(anchors[i]);
 assert(row,'missing reviewed anchor '+anchors[i]);
 const [slug,id,tex,ops,vars]=row;
 const ir=read(slug).en.units.find(u=>u.id===id).ir;
 assert.equal(ir.anchor,anchors[i]);
 assert.equal(tex,source);
 assert.equal(ops.split(' ')[0],reviewed[1][i]);
 assert.equal(vars.join('')||'-',reviewed[2][i]);
 assert.equal(ir.status,'complete');
 return {anchor:ir.anchor,source,ops,vars};
});
writeFileSync(process.argv[2]??'.cache/u-review.json',JSON.stringify({scope:'author review, root operator and free symbols only',seed:217,samples},null,2)+'\n');
console.log(samples.length,'reviewed');
