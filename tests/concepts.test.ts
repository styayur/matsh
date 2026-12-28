import {it,expect} from 'vitest';
import {fields} from '../src/universalia/books';
import {prepare,grade} from '../src/universalia/study';

// Recompute keys from the question data. For qualitative questions the
// expected invariant follows from the argument given beside the model.
const expected:Record<string,Record<string,number>>={
 calculus:{
  spring:2**2,fall:9.8/2*(2**2-1),brake:4/4,momentum:(3-2)/2,cone:(2/2)**2,
  disk:2**5,shell:2*3*3,centroid:(6**3/3)/(6**2/2)-3,inertia:3**3/3,
  pressure:10*3,cable:5/2,average:1/(1/3),arc:2**2+3**2,curvature:1/2,
  elasticity:1/(2-1),marginal:2*Math.sqrt(4),ladder:3/Math.sqrt(25-9),
  direction:-(2*3+2*4)/5,saddle:2-2*2**2,polar:3**3/6,washers:3**2-2**2
 },
 linear:{
  dot:3/2,cross:2*1-1*1,volume:-(2*2*3),shear:1*1-0,basis:1,dual:2-2,
  column:1,leftnull:0,row:2/2,null:3-1,wedge:0,hodge:-(-2*2),tensor:1,
  strain:(2-2)/2,quadratic:Math.max(3,1),eigen:2-1,svd:1**2+2**2,
  qr:(2-1)**2+(0-1)**2,normal:(5+1)/2,ridge:4/2,truss:3*2
 },
 probability:{
  odds:.75/.25,bern:.5*(1-.5),bin:3*.5**3,geo:1/.25-1,poisson:2*Math.exp(-2)/Math.exp(-2),
  arrivals:1-Math.exp(0),exp:1/2,weibull:2*2,normal:0,cauchy:0,uniform:6**2/12,
  bayes:3/(1+3),joint:.5,union:2*.5-(1-.5**2),cov:2*2*.5,standard:(2*Math.sqrt(25))**2,
  interval:2*1.96*2/Math.sqrt(16),test:Math.sqrt(9)/2,bias:.5**2,likelihood:2,entropy:.5/.5
 },
 complex:{
  modulus:3**2+1,argument:Math.atan2(1,1)/Math.PI,conjugate:-1,rotation:Math.cos(2*Math.PI),
  square:2*1,cube:2**3-3*2,inverse:-1/(1+1),mobius:-1,expmap:2*Math.PI/Math.PI,logmap:0,
  root:0,euler:Math.sin(Math.PI/2),sine:0,cosine:Math.cosh(0),cr:-2*3,harmonic:6-6,
  scale:4*(1+1),residue:1/(-1-1),circle:2*Math.PI/Math.PI,cauchy:0,geometric:1/.25
 },
 ode:{
  growth:1/2,half:Math.log2(8),cool:20+60,mix:5,logistic:10/2,drag:10-7,quadratic:Math.sqrt(1),
  empty:2*Math.sqrt(4),charge:1/2,forcing:1,linear:1.5-1/2,unique:(4-2)**2/4,blowup:1/(1/3),
  harmonic:2/Math.sqrt(4),damped:1+3**2,critical:1-1,resonance:1/2,orbit:Math.hypot(1,0),
  saddle:1**2*1,fast:2/8,phase:2
 },
 numerical:{
  rounding:1/.5,balance:Math.cbrt(2/2),forward:3,backward:1-0**3,richardson:2**4,
  newton:2-(4-2)/4,fixed:1/(1+1)**2,residual:.03/.01,linear:1.5/3,lagrange:3*(3-3)/2,
  hermite:3*.5**2-2*.5**3,runge:Math.sqrt(1/25),trap:(.5-1/3)/(.375-1/3),
  mid:(.5-1/3)/(1/3-.25),simpson:4+1,euler:1/2,implicit:0,rk:4+1,relax:(1-1.5)**2,
  conditioning:(1.1+1)/.1,mc:.25/.025**2
 }
};
it('checks every authored concept key separately from the plotted formula',()=>{
 for(const field of fields){
  const keys=expected[field.id];
  expect(Object.keys(keys).sort()).toEqual(field.lessons.map(l=>l.id).sort());
  for(const lesson of field.lessons){
   const reference=keys[lesson.id];
   expect(lesson.answer,lesson.id).toBeCloseTo(reference,11);
   expect(grade(String(reference),lesson.answer),lesson.id).toBe('correct');
   expect(grade(String(reference+1),lesson.answer),lesson.id).not.toBe('correct');
   expect(grade('1/0',lesson.answer),lesson.id).toBe('invalid');
  }
 }
});
it('uses both components of the gradient and rejects the missing-factor answer',()=>{
 const lesson=fields.flatMap(f=>f.lessons).find(l=>l.id==='direction')!;
 const model=prepare(lesson.expression);
 for(let n=2;n<=8;n++)expect(model(n).y).toBeCloseTo(2*(n/4)*.6+2*.8,12);
 expect(grade('-2',lesson.answer)).not.toBe('correct');
});
