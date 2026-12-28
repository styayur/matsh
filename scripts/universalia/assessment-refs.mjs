// Independent derivations for the structured problems. No imports of task data or grader.
// Polynomial equalities here follow by matching coefficients in the indicated basis.
const roots=Math.sqrt(12/3);
const dot=(v,w)=>v.reduce((s,x,i)=>s+x*w[i],0);
const u=[1,1], projection=u.map(x=>u.map(y=>x*y/dot(u,u)));
const a=[1,2,0],b=[0,1,-1];
const cross=a.map((_,i)=>a[(i+1)%3]*b[(i+2)%3]-a[(i+2)%3]*b[(i+1)%3]);
const coins=['H','T'].flatMap(x=>['H','T'].map(y=>x+y)).filter(s=>s.includes('H'));
// Ten equally weighted atoms. Fix A to the first 7, enumerate every 6-element B.
// Mixtures preserve the marginals and sweep the interval between the extrema.
const overlap=[];
for(let mask=0;mask<1024;mask++){
 const atoms=Array.from({length:10},(_,i)=>Number((mask&(1<<i))!==0));
 if(atoms.reduce((x,y)=>x+y)===6)overlap.push(atoms.slice(0,7).reduce((x,y)=>x+y)/10);
}
function divide(x,y,u,v){return [(x*u+y*v)/(u*u+v*v),(y*u-x*v)/(u*u+v*v)]}
const derivative=[2*1,2*2]; // multiplication by 2z, columns 2z and 2iz
const [re,im]=derivative;
// For y = a + bx + cx², compare powers in y - y' = x² from highest to lowest.
// Any nonzero term above degree 2 would survive on the left.
const c=1,slope=2*c,constant=slope;
export const references={
 'removable-hole':String(2*2), // derivative of x² at 2
 'integral-substitution':'14/12', // integrate x + 2x³ + x⁵
 'dual-coordinate':JSON.stringify([3,-2].map(x=>x/(3-2))),
 'singular-stretch':String(Math.sqrt(3**2+4**2)),
 'order-maximum':'1/'+(2**3),
 'poisson-empty':String(1/Math.exp(2)),
 'simple-pole':'1/'+(2*1-5), // derivative of expanded denominator
 'unit-rotation':JSON.stringify([[0,-1],[1,0]]), // (a,b) maps to (-b,a)
 'ode-primitives':'x*(x-1)*(x+1)',
 'ode-jerk':'1+2*x^2/2+6*x^3/6',
 'extrapolate':String(7-(7-4)/(1-.25)),
 'interpolation-weight':'1.5*x-0.5*x^2',
 'primitive-family':'x*(x^2-3)/3+C', // powers 2 and 0 integrate to powers 3 and 1
 'root-domain':'(-2,3]', // x+2>0 and 3-x>=0
 'corner-sides':'['+[-1,1].map(x=>Math.abs(x)/x)+']',
 'radical-extraneous':'{'+[0,3].filter(x=>Math.sqrt(x+1)===x-1)+'}',
 'chain-rule':'6*x^5+12*x^3+6*x', // differentiate the binomial expansion
 'simpson-cubic':String(1/(3+1)),
 'residual-bound':String(.06/3),
 'bayes-screen':(1*90)+'/'+(1*90+99*5),
 'continuous-atom':String(2*(.25-.25)),
 'sample-variance':((1-2)**2+(1-4)**2+(2-4)**2)+'/6',
 'normal-ci':JSON.stringify([-1,1].map(sign=>10+sign*1.96*Math.sqrt(4/16))),
 'regression-coefficients':JSON.stringify([(5*6-3*9)/6,(3*9-3*6)/6]), // normal equations
 'jordan-square':JSON.stringify([[2,1],[0,2]].map(v=>[[2,0],[1,2]].map(w=>dot(v,w)))),
 'principal-square':JSON.stringify([0,Math.sqrt(9)]),
 'ode-initial':'4-3*x+4*x^2/2',
 'critical-points':'{'+[roots,-roots]+'}',
 'tangent-polynomial':'1+3*(x-1)',
 'project-line':JSON.stringify(projection),
 'null-coordinate':JSON.stringify(cross.map(x=>x/cross[2])),
 'conditional-coin':String(coins.filter(s=>s==='HH').length/coins.length),
 'coupling':'['+Math.min(...overlap)+','+Math.max(...overlap)+']',
 'mobius-value':JSON.stringify(divide(1,1,1,-1)),
 'square-jacobian':JSON.stringify([[re,-im],[im,re]]),
 'forced-ode':constant+'+'+slope+'*x+'+c+'*x^2',
 'logistic-fixed':'{3,0,1}', // exactly the three distinct linear factors
 'damping-step':'('+(1-1)/4+','+(1+1)/4+')', // solve -1 < 1-4h < 1
 'rounding-cancellation':String(Number((1n<<53n)+1n)-Number(1n<<53n))
};
