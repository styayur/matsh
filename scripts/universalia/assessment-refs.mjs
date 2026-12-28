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
// Alternative constructions for the second set. Each pair holds an
// independent result followed by a concrete misconception or calculation
// error for regression tests. Never derive one from the other.
const mat=JSON.stringify;
const bin=[0,1];
const bits=bin.flatMap(i=>bin.map(j=>[i,j,i^j]));
const delay=t=>t>1?(t-1)**2:0;
import {furtherChecks} from './further-refs.mjs';
const generated={
 ...furtherChecks,
 'excluded-solution':['{'+[1].filter(x=>x!==1&&(x*x-1)/(x-1)===2)+'}','{1}'],
 'ellipse-slope':[String(-1/(2*Math.sqrt(5-1))),'1/4'], // y=sqrt(5−x²)/2
 'log-moment':[String(-1/(1+1)**2),'1/4'], // differentiate 1/(a+1) at a=1
 'sliding-bounds':['2*x+2*x^3-1-x','x^2-x'], // differentiate x²+x⁴/2−x−x²/2
 'sinc-extension':['1-x^2/(2*3)+x^4/(2*3*4*5)','1-x^2/2+x^4/24'],
 'telescoping-tail':['1/'+(3-1),'1'], // surviving first reciprocal divided by the pole separation
 'constant-mode':[String(2)+'/6','2/3'], // basis P₂=(3x²−1)/2
 'corner-derivative':[String(Math.sqrt(1)/1===Math.sqrt(1)/-1),'true'],
 'frobenius':[String(dot([1,-2],[1,-2])+dot([3,1],[3,1])),'3'],
 'triangular-inverse':[mat([[1,-2,2*3],[0,1,-3],[0,0,1]]),'[[1,-2,0],[0,1,-3],[0,0,1]]'],
 'translation-determinant':[String(4*(-5)-(-3)*6),'4'],
 'consistent-system':[String(2*1===3),'true'],
 'characteristic':['(x-3)*(x-2)-1','x^2-5*x+6'],
 'orthogonal-remainder':[mat([2,0,1].map((x,i)=>x-[1,1,0][i])),'[1,1,0]'],
 'tensor-order':[mat([1,2].map(x=>[3,4].map(y=>x*y))),'[[3,6],[4,8]]'],
 'matrix-commutator':[mat([[1-0,0],[0,0-1]]),'[[0,0],[0,0]]'],
 'without-replacement':[(3*2)+'/'+(5*4),'9/25'],
 'mixture-spread':[String(1+(.5*.5)*(2+2)**2),'1'],
 'markov-return':[(3*3+1*2)+'/16','9/16'],
 'competing-clocks':['2/'+(2+3),'3/5'], // first mark in the superposed process
 'bootstrap-absence':[(2*2*2)+'/'+(3*3*3),'2/3'],
 'disjoint-indicators':[String(0-.5*.25),'0'],
 'pairwise-mutual':[String(bits.filter(v=>v.every(x=>x===0)).length/4===.125),'true'],
 'triangle-condition':[String((.5+1)/2),'1/4'],
 'double-pole':[String(3*Math.exp(0)),'1'],
 'principal-product':[String(Math.PI===2*Math.atan2(-1,0)),'true'],
 'contour-index':[String((-4*Math.PI)/(2*Math.PI)),'2'],
 'harmonic-mate':[String(2*2*3),'-12'],
 'exponential-period':['{'+[-1,0,1].map(k=>2*k)+'}','{-3,-2,-1,0,1,2,3}'],
 'unit-power':[mat([(-1)**(20/4),0]),'[1,0]'],
 'cauchy-derivative':[String(4*3/2),'12'],
 'complex-geometric':['[4/5,2/5]','[4/5,-2/5]'], // (1+i/2) times the even-power sum 4/5
 'euler-exponents':['{'+[2-1,2+1]+'}','{0,3}'], // (r−2)²=1
 'integrating-factor':[String(1/2+1/4),'1/2'], // exp(−x)+exp(−2x)
 'reciprocal-flow':['1/'+(1+2**2),'1/3'],
 'delayed-start':[String(delay(0)===0&&delay(1)===0&&[-1,0,1,2].every(x=>2*Math.max(x-1,0)===2*Math.sqrt(delay(x)))),'false'],
 'saddle-rates':['{'+[(1+Math.sqrt(1+24))/2,(1-Math.sqrt(1+24))/2]+'}','{-3,2}'],
 'two-boundaries':['x*(x-2)*(x+2)','x^3-2*x'],
 'pendulum-invariant':[String((3**2+4*1**2)/2),'5'],
 'annihilator':['x*x+1','x^2-4*x+3'], // (1−D)^−2 f=f+2f′+3f″ on quadratics
 'secant-point':['4/3','3/2'], // weights 2/3 and 1/3 on samples 1 and 2
 'central-defect':[String(6/6),'3'], // f‴(1)/3!
 'diagonal-condition':[String(4*2),'2'],
 'pivot-exchange':[String([.1,2,-3].map(Math.abs).indexOf(3)+1),'2'],
 'jacobi-radius':[String(Math.sqrt(2*1/(4*2))),'1/4'], // square of iteration matrix is scalar
 'implicit-step':[String(1/(1+6*.5)),'-2'],
 'hermite-jet':['1+2*x*(x-1)^2-x^2*(x-1)','1+2*x-2*x^2'], // Hermite endpoint derivative basis
 'panel-exactness':[String(((-2+1)/2+(1+7))===3*(7-2)/2),'false']
};
/** @type {Record<string,string>} */
export const misconceptions={
 ...Object.fromEntries(Object.entries(generated).map(([id,[,v]])=>[id,v])),
 'removable-hole':'0','integral-substitution':'7/3','dual-coordinate':'[1,1]',
 'singular-stretch':'25','order-maximum':'1/2','poisson-empty':'2',
 'simple-pole':'1/3','unit-rotation':'[[0,1],[-1,0]]','ode-primitives':'x^3-x+1',
 'ode-jerk':'x^3+2*x^2+1','extrapolate':'1','interpolation-weight':'x*(x-3)/2',
 'primitive-family':'x^3/3-x','root-domain':'[-2,3]','corner-sides':'[1,1]',
 'radical-extraneous':'{0,3}','chain-rule':'3*(x^2+1)^2','simpson-cubic':'1/2',
 'residual-bound':'0.18','bayes-screen':'9/10','continuous-atom':'2',
 'sample-variance':'14/9','normal-ci':'[6.08,13.92]','regression-coefficients':'[3/2,1/2]',
 'jordan-square':'[[4,1],[0,4]]','principal-square':'[0,-3]','ode-initial':'4*x^2-3*x+4',
 'critical-points':'{2}','tangent-polynomial':'3*x','project-line':'[[1,1],[1,1]]',
 'null-coordinate':'[2,1,1]','conditional-coin':'1/4','coupling':'[0,0.6]',
 'mobius-value':'[0,-1]','square-jacobian':'[[2,4],[-4,2]]','forced-ode':'x^2',
 'logistic-fixed':'{1,3}','damping-step':'(0,0.5]','rounding-cancellation':'1'
};
export const references={
 ...Object.fromEntries(Object.entries(generated).map(([id,[v]])=>[id,v])),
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
