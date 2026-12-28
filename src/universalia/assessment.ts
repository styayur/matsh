import {compareAnswer,explainDifference,solutions} from './answer';
import {equationStep,checkSteps,compareRational,residual,counterexample} from '../symbolic/rational';
import {furtherTasks} from './further-tasks';
import {advancedTasks} from './advanced-tasks';

type Kind='polynomial'|'set'|'interval'|'vector'|'matrix'|'real'|'truth';
export type Task={id:string;field:string;level:number;kind:Kind;answer:string;zh:string;en:string;why:[string,string];tolerance?:string;probability?:boolean;family?:boolean;concept?:string;ode?:[number[],string,number[]];equation?:[string,string];hint?:[string,string]};
export const tasks:Task[]=[
 ...advancedTasks,
 {id:'removable-hole',concept:'limit',field:'calculus',level:1,kind:'real',answer:'4',zh:'求 (x²−4)/(x−2) 在 x 趋于 2 时的极限。',en:'Find the limit of (x²−4)/(x−2) as x tends to 2.',hint:['分解平方差，保留 x≠2。','Factor the difference of squares with x≠2.'],why:['在去心邻域内商等于 x+2，延拓值为 4。','On the punctured neighborhood the quotient is x+2, with extension value 4.']},
 {id:'integral-substitution',concept:'substitution',field:'calculus',level:2,kind:'real',answer:'7/6',zh:'计算 x(1+x²)² 在 [0,1] 上的积分。',en:'Integrate x(1+x²)² from 0 to 1.',hint:['换元后别忘记改上下限。','Transform both bounds.'],why:['取 u=1+x²，积分化为 u² 在 [1,2] 上积分的一半。','Set u=1+x² and integrate half of u² from 1 to 2.']},
 {id:'dual-coordinate',concept:'linear-dual',field:'linear',level:2,kind:'vector',answer:'[3,-2]',zh:'基为 (1,1),(2,3)。求提取第一坐标的行向量。',en:'For the basis (1,1),(2,3), give the row extracting the first coordinate.',hint:['它在两个基向量上的值分别为 1 和 0。','Its values on the basis are 1 and 0.'],why:['求解 a+b=1 与 2a+3b=0 得 a=3，b=−2。','Solve a+b=1 and 2a+3b=0.']},
 {id:'singular-stretch',concept:'linear-svd',field:'linear',level:2,kind:'real',answer:'5',zh:'实行矩阵 [3,4] 作用于单位向量时，输出绝对值的最大值是多少？',en:'What is the largest absolute output of the real row [3,4] on a unit vector?',hint:['使用柯西不等式。','Apply Cauchy–Schwarz.'],why:['行向量的长度为 5，取同向单位向量即取等号。','The row norm is 5 and alignment attains it.']},
 {id:'order-maximum',concept:'order-stat',field:'probability',probability:true,level:2,kind:'real',answer:'1/8',zh:'三个独立 [0,1] 均匀变量的最大值不超过 1/2 的概率是多少？',en:'For three independent uniform draws on [0,1], find the probability that their maximum is at most 1/2.',hint:['将最大值的事件写成交集。','Express the event as an intersection.'],why:['三个值均需不超过 1/2，概率相乘。','All three draws must be at most 1/2. Multiply their probabilities.']},
 {id:'poisson-empty',concept:'probability-poisson',field:'probability',probability:true,level:1,kind:'real',answer:'0.1353352832366127',tolerance:'0.00005',zh:'一个时间窗内的到达次数服从均值为 2 的泊松分布。求无到达概率，保留四位小数。',en:'The number of arrivals in a window is Poisson with mean 2. Give the probability of no arrivals to four decimal places.',hint:['取 k=0。','Set k=0.'],why:['概率质量函数在零处为 exp(−2)。','Evaluate the mass function at zero to obtain exp(−2).']},
 {id:'simple-pole',concept:'complex-residue',field:'complex',level:2,kind:'real',answer:'-1/3',zh:'求 1/[(z−1)(z−4)] 在 z=1 的留数。',en:'Find the residue of 1/[(z−1)(z−4)] at z=1.',hint:['先乘 z−1。','Multiply by z−1 first.'],why:['消去一次因子后取极限 1/(1−4)。','Cancel the simple factor and take the limit 1/(1−4).']},
 {id:'unit-rotation',concept:'complex-rotation',field:'complex',level:1,kind:'matrix',answer:'[[0,-1],[1,0]]',zh:'在实基 (1,i) 下写出乘以 i 的矩阵。',en:'Give the matrix of multiplication by i in the real basis (1,i).',hint:['根据基向量的像填列。','Use the images of basis vectors as columns.'],why:['1 映到 i，i 映到 −1。','The basis maps to i and −1.']},
 {id:'ode-primitives',concept:'ode-linear',field:'ode',level:2,kind:'polynomial',answer:'x^3-x',ode:[[0,1],'3*x^2-1',[0]],zh:'求 y′=3x²−1 且 y(0)=0 的解。',en:'Solve y′=3x²−1 with y(0)=0.',hint:['初值决定积分常数。','The initial value fixes the constant.'],why:['积分得 x³−x+C，代入零点得 C=0。','Integrate to get x³−x+C and impose C=0.']},
 {id:'ode-jerk',concept:'ode',field:'ode',level:3,kind:'polynomial',answer:'x^3+x^2+1',ode:[[0,0,0,1],'6',[1,0,2]],zh:'质点的三阶位置导数恒为 6。初始位置、速度、加速度依次为 1、0、2，求位置多项式。',en:'A particle has constant jerk 6 and initial position, speed along the axis and acceleration 1, 0 and 2. Find its position polynomial.',hint:['先恢复加速度。','Recover the acceleration first.'],why:['加速度 6x+2，速度 3x²+2x，再积分并加上 1。','Acceleration is 6x+2 and velocity is 3x²+2x. Integrate and add 1.']},
 {id:'extrapolate',concept:'numerical-richardson',field:'numerical',level:2,kind:'real',answer:'3',zh:'已知 D(h)=L+ch²，D(1)=7，D(1/2)=4。求 L。',en:'Given D(h)=L+ch² with D(1)=7 and D(1/2)=4, recover L.',hint:['消去 c。','Eliminate c.'],why:['计算 [4D(1/2)−D(1)]/3。','Form [4D(1/2)−D(1)]/3.']},
 {id:'interpolation-weight',concept:'numerical-lagrange',field:'numerical',level:2,kind:'polynomial',answer:'x*(3-x)/2',zh:'对节点 0、1、3，求节点 1 对应的拉格朗日基多项式。',en:'For the nodes 0, 1 and 3, find the Lagrange basis polynomial associated with 1.',hint:['另两个节点必须是根。','The other two nodes must be roots.'],why:['将 x(x−3) 除以它在 1 的值 −2。','Divide x(x−3) by its value −2 at 1.']},
 {id:'critical-points',hint:['横切线要求一阶导数为零。','Set the slope to zero.'],concept:'optimum',field:'calculus',level:2,kind:'set',answer:'{-2,2}',zh:'求实函数 x³−12x 的全部驻点横坐标。',en:'Find every real stationary abscissa of x³−12x.',why:['令 3x²−12=0，导数在其余实数处非零。','The derivative 3x²−12 vanishes precisely at these two points.']},
 {id:'tangent-polynomial',hint:['找到切点和斜率，再写点斜式。','Use the point and slope at the expansion center.'],concept:'linearization',field:'calculus',level:1,kind:'polynomial',answer:'3*x-2',zh:'写出 x³ 在 x=1 处的一阶泰勒多项式。',en:'Give the first Taylor polynomial of x³ at x=1.',why:['函数值为 1，斜率为 3，故得 1+3(x−1)。','The value is 1 and the slope is 3, giving 1+3(x−1).']},
 {id:'project-line',hint:['先把方向向量归一化，再取外积。','Normalize a direction vector, then take its outer product.'],concept:'linear-column',field:'linear',level:2,kind:'matrix',answer:'[[0.5,0.5],[0.5,0.5]]',zh:'写出欧氏平面上向直线 y=x 正交投影的标准矩阵。',en:'Give the standard matrix for orthogonal projection onto y=x in the Euclidean plane.',why:['投影把两个坐标都换成它们的平均值。','The image has both coordinates equal to their mean.']},
 {id:'null-coordinate',hint:['把正交条件分别写成内积为零。','Set each dot product equal to zero.'],concept:'linear-null',field:'linear',level:1,kind:'vector',answer:'[-2,1,1]',zh:'求实向量 (a,b,1)，使它与 (1,2,0)、(0,1,−1) 都正交。',en:'Find the real vector (a,b,1) orthogonal to (1,2,0) and (0,1,−1).',why:['两式为 a+2b=0 和 b−1=0。','The dot products give a+2b=0 and b−1=0.']},
 {id:'conditional-coin',hint:['删去与已知事件矛盾的结果。','Discard outcomes inconsistent with the given event.'],concept:'conditional',field:'probability',level:1,kind:'real',answer:'1/3',probability:true,tolerance:'1e-10',zh:'独立掷两次公平硬币，已知至少一次正面。两次都是正面的概率是多少？',en:'Two independent fair tosses give at least one head. What is the conditional probability of two heads?',why:['条件下 HH、HT、TH 仍等可能。','HH, HT and TH remain equally likely.']},
 {id:'coupling',hint:['求并集的概率，考虑两事件嵌套时的上界。','Bound the union and consider nested events.'],concept:'events',probability:true,field:'probability',level:3,kind:'interval',answer:'[0.3,0.6]',zh:'已知 P(A)=0.7，P(B)=0.6，未假设独立。求 P(A∩B) 所有可取值。',en:'Given P(A)=0.7 and P(B)=0.6, without independence, give the attainable interval for P(A∩B).',why:['并集概率不超过 1，交集概率不超过 0.6。在两端点的联合分布间混合可取遍中间值。','Bound the union by 1 and the intersection by 0.6. Mixtures of the endpoint laws attain the interior.']},
 {id:'mobius-value',hint:['分母可以通过共轭化为实数。','Use the conjugate to make the denominator real.'],concept:'complex-conjugate',field:'complex',level:1,kind:'vector',answer:'[0,1]',zh:'将 (1+i)/(1−i) 表示为 [实部,虚部]。',en:'Express (1+i)/(1−i) as [real part, imaginary part].',why:['分子分母同乘 1+i，得到 2i/2。','Multiply both parts by 1+i to obtain 2i/2.']},
 {id:'square-jacobian',hint:['先展开 (x+iy)²，按实部、虚部分行。','Expand (x+iy)² and put the real and imaginary derivatives in separate rows.'],concept:'complex-cr',field:'complex',level:2,kind:'matrix',answer:'[[2,-4],[4,2]]',zh:'按实部、虚部排列，求 z² 在 1+2i 的实雅可比矩阵。',en:'Find the real Jacobian of z² at 1+2i in real, imaginary order.',why:['对 (x²−y²,2xy) 分别求偏导。','Differentiate (x²−y²,2xy) with respect to x and y.']},
 {id:'forced-ode',hint:['比较最高次项，再逐次降低次数。','Match the leading term and work down in degree.'],ode:[[-1,1],'-x^2',[]],concept:'ode-forcing',field:'ode',level:2,kind:'polynomial',answer:'x^2+2*x+2',zh:'求 y′=y−x² 的多项式解。',en:'Find the polynomial solution of y′=y−x².',why:['代入二次式比较系数，齐次项 C exp(x) 只能取 C=0。','Match coefficients of a quadratic. The homogeneous term C exp(x) requires C=0.']},
 {id:'logistic-fixed',hint:['把常数函数代入方程。','Substitute a constant function.'],concept:'ode-phase',field:'ode',level:2,kind:'set',answer:'{0,1,3}',zh:'对 y′=y(1−y)(3−y)，列出所有实平衡点。',en:'List all real equilibria of y′=y(1−y)(3−y).',why:['常数解要求右端为零。','Constant solutions require a zero of the right side.']},
 {id:'damping-step',hint:['考察一步后的放大因子。','Find the amplification factor for one step.'],concept:'numerical-euler',field:'numerical',level:2,kind:'interval',answer:'(0,0.5)',zh:'对 y′=−4y 求显式欧拉法使每个非零解的绝对值严格减小的正步长区间。',en:'For y′=−4y, which positive explicit Euler steps strictly reduce the magnitude of every nonzero state?',why:['需要 |1−4h|<1，两个端点均排除。','Require |1−4h|<1. Neither endpoint contracts.']},
 {id:'rounding-cancellation',hint:['先求这个量级相邻浮点数之间的距离。','Find the spacing of adjacent floating-point numbers at this magnitude.'],concept:'numerical-rounding',field:'numerical',level:3,kind:'real',answer:'0',zh:'IEEE 二进制双精度就近舍入，平局取偶。逐步求 (2⁵³+1)−2⁵³ 的浮点结果。',en:'In binary64 with nearest-even rounding after each operation, evaluate (2⁵³+1)−2⁵³.',why:['加法结果在相邻浮点数正中，舍入到 2⁵³。','The sum is a midpoint and rounds to 2⁵³.']},
 {id:'primitive-family',hint:['求导检查幂次，保留任意常数。','Differentiate to check the powers and keep the arbitrary constant.'],concept:'ftc',field:'calculus',level:2,kind:'polynomial',family:true,answer:'x^3/3-x+C',zh:'在实轴上写出 x²−1 的全部原函数，末尾用 +C。',en:'Find all antiderivatives of x²−1 on the real line. End with +C.',why:['逐项积分后求导核对。实轴是连通区间，只需一个任意常数。','Integrate termwise and differentiate to check. On a connected interval one arbitrary constant suffices.']},
 {id:'root-domain',hint:['分别写出两个根式的约束，注意分母。','Write the constraints for both radicals and check the denominator.'],concept:'function',field:'calculus',level:2,kind:'interval',answer:'(-2,3]',zh:'求 √(3−x)/√(x+2) 的实定义域。',en:'Find the real domain of √(3−x)/√(x+2).',why:['分母根号内必须严格为正，分子可以为零。','The denominator requires x+2>0. The numerator permits zero.']},
 {id:'corner-sides',hint:['分别在正半轴和负半轴去掉绝对值。','Resolve the absolute value on each half-axis.'],concept:'limit',field:'calculus',level:2,kind:'vector',answer:'[-1,1]',zh:'对 f(x)=|x|/x，依次写出在零点的左、右极限。',en:'For f(x)=|x|/x give the left and right limits at zero in that order.',why:['分别取负数和正数化去绝对值。两侧不同，双侧极限不存在。','Resolve the absolute value on each side. Distinct limits rule out a two-sided limit.']},
 {id:'radical-extraneous',hint:['先检查右端的符号再平方。','Check the sign on the right before squaring.'],concept:'polynomial',field:'calculus',level:2,kind:'set',answer:'{3}',zh:'求 √(x+1)=x−1 的实解集。',en:'Solve √(x+1)=x−1 over the reals. Enter a set.',why:['平方得 x(x−3)=0。原式要求 x≥1，舍去 0。','Squaring gives x(x−3)=0. The original equation requires x≥1, excluding zero.']},
 {id:'chain-rule',hint:['外层是三次幂，内层也是函数。','Identify the inner function before differentiating the outer cube.'],concept:'derivative',field:'calculus',level:1,kind:'polynomial',answer:'6*x*(x^2+1)^2',zh:'对 (1+x²)³ 求导。',en:'Differentiate (1+x²)³.',why:['外层幂函数的导数为 3(1+x²)²，再乘内层导数 2x。','Multiply the outer derivative 3(1+x²)² by the inner derivative 2x.']},
 {id:'simpson-cubic',hint:['写出两个端点和中点的函数值。','Evaluate the two endpoints and the midpoint.'],concept:'numerical-simpson',field:'numerical',level:2,kind:'real',answer:'1/4',zh:'对 x³ 在 [0,1] 上用单次辛普森公式积分，给出精确值。',en:'Use one Simpson panel for x³ on [0,1]. Give the exact result.',why:['三个读数按 1、4、1 加权，再除以 6。三次多项式积分无截断误差。','Weight the three values by 1, 4, 1 and divide by six. Cubics are integrated exactly.']},
 {id:'residual-bound',hint:['把函数值之差与根的距离联系起来。','Relate the difference in values to the distance from the root.'],concept:'mvt',field:'numerical',level:3,kind:'real',answer:'1/50',zh:'区间内有根 r 且 |f′|≥3。若同区间内 |f(a)|=0.06，中值定理给出 |a−r| 的最小通用上界是多少？',en:'On an interval containing a and a root r, |f′|≥3 and |f(a)|=0.06. Give the sharp universal upper bound for |a−r|.',why:['由中值定理得 3|a−r|≤0.06。斜率为 3 的直线可取等号。','The mean value theorem gives 3|a−r|≤0.06. A line of slope 3 attains equality.']},
 {id:'bayes-screen',hint:['先列出真阳性和假阳性两条路径。','Include both true and false positive paths.'],field:'probability',level:2,kind:'real',answer:'2/13',probability:true,concept:'conditional',zh:'一批零件中 1% 有缺陷。检测对缺陷件报阳的概率为 90%，对合格件误报的概率为 5%。阳性件有缺陷的概率是多少？给出分数。',en:'Of all parts 1% are defective. The test flags 90% of defects and 5% of good parts. Give the exact probability that a flagged part is defective.',why:['每 2000 件中，预计真阳性 18 件、假阳性 99 件。取 18/117。','Per 2000 parts expect 18 true and 99 false flags. Divide 18 by 117.']},
 {id:'continuous-atom',hint:['单点在实轴上占多长？','What is the length of a singleton?'],field:'probability',level:1,kind:'real',answer:'0',probability:true,concept:'density',zh:'X 在 [0,1/2] 上均匀分布。P(X=1/4) 是多少？',en:'X is uniform on [0,1/2]. What is P(X=1/4)?',why:['密度为 2，但单点长度为零。','The density is 2, but a singleton has zero length.']},
 {id:'sample-variance',hint:['先计算离差平方和，再检查分母。','Compute the squared deviations before choosing a divisor.'],field:'probability',level:1,kind:'real',answer:'7/3',concept:'variance',zh:'对样本 1, 2, 4 求分母为 n−1 的样本方差，给出分数。',en:'For 1, 2, 4 compute the exact sample variance with denominator n−1.',why:['均值为 7/3，离差平方和 14/3，除以 2。','The mean is 7/3. Divide the sum of squared deviations 14/3 by two.']},
 {id:'normal-ci',hint:['半宽由临界值乘以标准误得到。','Multiply the critical value by the standard error.'],field:'probability',level:2,kind:'interval',answer:'[9.02,10.98]',concept:'confidence',zh:'独立正态样本均值为 10，n=16，总体标准差已知为 2。用临界值 1.96 写出闭置信区间。',en:'An iid normal sample has mean 10 and n=16. Population SD is 2. Use critical value 1.96 to give the closed confidence interval.',why:['标准误为 2/4，区间半宽为 0.98。','The standard error is 2/4 and the margin is 0.98.']},
 {id:'regression-coefficients',hint:['先求斜率，拟合直线经过样本中心。','Find the slope, then pass the line through the sample center.'],field:'linear',level:2,kind:'vector',answer:'[1/2,3/2]',concept:'regression',zh:'给定 (0,1),(1,1),(2,4)，求最小二乘直线的 [截距,斜率]。',en:'Fit a least squares line to (0,1),(1,1),(2,4). Give [intercept,slope].',why:['横纵均值为 1 和 2。离差乘积和 3 除以横向离差平方和 2，直线经过均值点。','The means are 1 and 2. Divide the cross sum 3 by the horizontal sum of squares 2 and pass the line through the means.']},
 {id:'jordan-square',hint:['分离标量矩阵和严格上三角部分。','Separate the scalar matrix from the strictly upper triangular part.'],concept:'linear-eigen',field:'linear',level:2,kind:'matrix',answer:'[[4,4],[0,4]]',zh:'写出矩阵 [[2,1],[0,2]] 的平方。',en:'Square the matrix [[2,1],[0,2]].',why:['分解为 2I+N，其中 N²=0，展开得到 4I+4N。','Write 2I+N with N²=0 and expand to get 4I+4N.']},
 {id:'principal-square',hint:['先固定主辐角，再将辐角减半。','Choose the principal argument before halving it.'],concept:'complex-root',field:'complex',level:2,kind:'vector',answer:'[0,3]',zh:'采用辐角 (−π,π]，将 −9 的主平方根写成 [实部,虚部]。',en:'With argument in (−π,π], write the principal square root of −9 as [real,imaginary].',why:['模开平方，辐角 π 减半。−3i 是另一个根。','Take the square root of the modulus and halve the argument π. The other root is −3i.']},
 {id:'ode-initial',hint:['先积分得到速度，利用导数初值。','Integrate once and apply the initial velocity.'],ode:[[0,0,1],'4',[4,-3]],concept:'ode',field:'ode',level:2,kind:'polynomial',answer:'2*x^2-3*x+4',zh:'求初值问题 y″=4，y(0)=4，y′(0)=−3 的解。',en:'Solve y″=4 with y(0)=4 and y′(0)=−3.',why:['积分两次，斜率初值确定一次项，函数初值确定常数项。','Integrate twice. Initial velocity fixes the linear coefficient and initial position fixes the constant.']},
 ...furtherTasks
];

export function assess(task:Task,input:string):'correct'|'retry'|'invalid'|'domain'|'unknown'|'constant'|'initial'{
 if(!input||input.length>160)return 'invalid';
 const s=input.trim().replaceAll('−','-');
 if(!s)return 'invalid';
 try{
  if(task.kind==='polynomial'){
   const suffix=/\s*\+\s*[cC]$/;
   if(task.family&&!suffix.test(s))return 'constant';
   const strip=(v:string)=>task.family?v.replace(suffix,''):v;
   const evidence=task.ode?residual(s,...task.ode):compareRational(strip(s),strip(task.answer),task.family);
   return evidence==='exact'?'correct':evidence==='initial'?'initial':evidence==='conditional'?'domain':evidence==='different'?'retry':'unknown';
  }
  if(task.kind==='set'&&task.equation){
   const proof=solutions(s,task.equation);
   if(proof==='unknown'||proof==='infinite')return 'unknown';
   if(proof==='domain')return 'domain';
   return proof==='exact'?'correct':'retry';
  }
  return compareAnswer(task.kind,s,task.answer,task.tolerance,task.probability)?'correct':'retry';
 }catch{return 'invalid'}
}

// Check equality of successive student expressions independently of
// whether the final expression solves the task. No proof of an arbitrary premise.
export function assessChain(task:Task,input:string){
 if(task.kind==='set'&&task.equation&&input.includes('=>')){
  if(input.length>160)return {result:'invalid' as const};
  const steps=input.replaceAll('−','-').split('=>').map(s=>s.trim());
  const answer=steps.pop()!;
  if(steps.length>12||!answer)return {result:'invalid' as const};
  let prior=task.equation;
  for(const [i,line] of steps.entries()){
   const parts=line.split('=');
   if(parts.length!==2||parts.some(s=>!s.trim()))return {result:'invalid' as const,step:i+1};
   const next:[string,string]=[parts[0],parts[1]];
   const reason=equationStep(prior,next);
   if(reason==='unknown'||reason==='domain')return {result:reason,step:i+1} as const;
   if(reason!=='exact')return {result:'retry',step:i+1,reason} as const;
   prior=next;
  }
  return {result:assess(task,answer)};
 }
 if(task.kind!=='polynomial'||task.family||!input.includes('=>'))return {result:assess(task,input)};
 if(input.length>160)return {result:'invalid' as const};
 const [first,...steps]=input.replaceAll('−','-').split('=>').map(s=>s.trim());
 const {status,index}=checkSteps(first,steps);
 if(status!=='exact')return {result:status==='conditional'?'domain' as const:status==='different'?'retry' as const:'unknown' as const,step:index+1};
 return {result:assess(task,steps.at(-1)!)};
}

export function diagnose(task:Task,input:string,verdict:ReturnType<typeof assessChain>){
 if(verdict.result!=='retry'&&verdict.result!=='domain')return;
 const s=input.trim().replaceAll('−','-');
 if(task.kind!=='polynomial'){
  if(verdict.result==='domain')return;
  if('reason' in verdict)return verdict.reason;
  const answer=task.kind==='set'&&task.equation?s.split('=>').at(-1)!.trim():s;
  return explainDifference(task.kind,answer,task.answer,task.probability);
 }
 if(task.family)return;
 const expr=s.split('=>').map(t=>t.trim());
 const index='step' in verdict?verdict.step:undefined;
 if(index)return counterexample(expr[index-1],expr[index]);
 // An ODE can have more than one solution. A mismatch against one
 // representative is not a counterexample to the differential equation.
 if(task.ode)return;
 return counterexample(expr.at(-1)!,task.answer);
}
