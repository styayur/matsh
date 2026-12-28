import {compareAnswer} from './answer';
import {compareRational} from '../symbolic/rational';

type Kind='polynomial'|'set'|'interval'|'vector'|'matrix'|'real';
export type Task={id:string;field:string;level:number;kind:Kind;answer:string;zh:string;en:string;why:[string,string];tolerance?:string;probability?:boolean;family?:boolean;concept?:string};
export const tasks:Task[]=[
 {id:'critical-points',field:'calculus',level:2,kind:'set',answer:'{-2,2}',zh:'求实函数 x³−12x 的全部驻点横坐标。',en:'Find every real stationary abscissa of x³−12x.',why:['令 3x²−12=0，导数在其余实数处非零。','The derivative 3x²−12 vanishes precisely at these two points.']},
 {id:'tangent-polynomial',field:'calculus',level:1,kind:'polynomial',answer:'3*x-2',zh:'写出 x³ 在 x=1 处的一阶泰勒多项式。',en:'Give the first Taylor polynomial of x³ at x=1.',why:['函数值为 1，斜率为 3，故得 1+3(x−1)。','The value is 1 and the slope is 3, giving 1+3(x−1).']},
 {id:'project-line',field:'linear',level:2,kind:'matrix',answer:'[[0.5,0.5],[0.5,0.5]]',zh:'写出欧氏平面上向直线 y=x 正交投影的标准矩阵。',en:'Give the standard matrix for orthogonal projection onto y=x in the Euclidean plane.',why:['投影把两个坐标都换成它们的平均值。','The image has both coordinates equal to their mean.']},
 {id:'null-coordinate',field:'linear',level:1,kind:'vector',answer:'[-2,1,1]',zh:'求实向量 (a,b,1)，使它与 (1,2,0)、(0,1,−1) 都正交。',en:'Find the real vector (a,b,1) orthogonal to (1,2,0) and (0,1,−1).',why:['两式为 a+2b=0 和 b−1=0。','The dot products give a+2b=0 and b−1=0.']},
 {id:'conditional-coin',field:'probability',level:1,kind:'real',answer:'1/3',probability:true,tolerance:'1e-10',zh:'独立掷两次公平硬币，已知至少一次正面。两次都是正面的概率是多少？',en:'Two independent fair tosses give at least one head. What is the conditional probability of two heads?',why:['条件下 HH、HT、TH 仍等可能。','HH, HT and TH remain equally likely.']},
 {id:'coupling',probability:true,field:'probability',level:3,kind:'interval',answer:'[0.3,0.6]',zh:'已知 P(A)=0.7，P(B)=0.6，未假设独立。求 P(A∩B) 所有可取值。',en:'Given P(A)=0.7 and P(B)=0.6, without independence, give the attainable interval for P(A∩B).',why:['并集概率不超过 1，交集概率不超过 0.6。在两端点的联合分布间混合可取遍中间值。','Bound the union by 1 and the intersection by 0.6. Mixtures of the endpoint laws attain the interior.']},
 {id:'mobius-value',field:'complex',level:1,kind:'vector',answer:'[0,1]',zh:'将 (1+i)/(1−i) 表示为 [实部,虚部]。',en:'Express (1+i)/(1−i) as [real part, imaginary part].',why:['分子分母同乘 1+i，得到 2i/2。','Multiply both parts by 1+i to obtain 2i/2.']},
 {id:'square-jacobian',field:'complex',level:2,kind:'matrix',answer:'[[2,-4],[4,2]]',zh:'按实部、虚部排列，求 z² 在 1+2i 的实雅可比矩阵。',en:'Find the real Jacobian of z² at 1+2i in real, imaginary order.',why:['对 (x²−y²,2xy) 分别求偏导。','Differentiate (x²−y²,2xy) with respect to x and y.']},
 {id:'forced-ode',field:'ode',level:2,kind:'polynomial',answer:'x^2+2*x+2',zh:'求 y′=y−x² 的多项式解。',en:'Find the polynomial solution of y′=y−x².',why:['代入二次式比较系数，齐次项 C exp(x) 只能取 C=0。','Match coefficients of a quadratic. The homogeneous term C exp(x) requires C=0.']},
 {id:'logistic-fixed',field:'ode',level:2,kind:'set',answer:'{0,1,3}',zh:'对 y′=y(1−y)(3−y)，列出所有实平衡点。',en:'List all real equilibria of y′=y(1−y)(3−y).',why:['常数解要求右端为零。','Constant solutions require a zero of the right side.']},
 {id:'damping-step',field:'numerical',level:2,kind:'interval',answer:'(0,0.5)',zh:'对 y′=−4y 求显式欧拉法使每个非零解的绝对值严格减小的正步长区间。',en:'For y′=−4y, which positive explicit Euler steps strictly reduce the magnitude of every nonzero state?',why:['需要 |1−4h|<1，两个端点均排除。','Require |1−4h|<1. Neither endpoint contracts.']},
 {id:'rounding-cancellation',field:'numerical',level:3,kind:'real',answer:'0',zh:'IEEE 二进制双精度就近舍入，平局取偶。逐步求 (2⁵³+1)−2⁵³ 的浮点结果。',en:'In binary64 with nearest-even rounding after each operation, evaluate (2⁵³+1)−2⁵³.',why:['加法结果在相邻浮点数正中，舍入到 2⁵³。','The sum is a midpoint and rounds to 2⁵³.']},
 {id:'primitive-family',field:'calculus',level:2,kind:'polynomial',family:true,answer:'x^3/3-x+C',zh:'在实轴上写出 x²−1 的全部原函数，末尾用 +C。',en:'Find all antiderivatives of x²−1 on the real line. End with +C.',why:['逐项积分后求导核对。实轴是连通区间，只需一个任意常数。','Integrate termwise and differentiate to check. On a connected interval one arbitrary constant suffices.']},
 {id:'root-domain',field:'calculus',level:2,kind:'interval',answer:'(-2,3]',zh:'求 √(3−x)/√(x+2) 的实定义域。',en:'Find the real domain of √(3−x)/√(x+2).',why:['分母根号内必须严格为正，分子可以为零。','The denominator requires x+2>0. The numerator permits zero.']},
 {id:'corner-sides',field:'calculus',level:2,kind:'vector',answer:'[-1,1]',zh:'对 f(x)=|x|/x，依次写出在零点的左、右极限。',en:'For f(x)=|x|/x give the left and right limits at zero in that order.',why:['分别取负数和正数化去绝对值。两侧不同，双侧极限不存在。','Resolve the absolute value on each side. Distinct limits rule out a two-sided limit.']},
 {id:'radical-extraneous',field:'calculus',level:2,kind:'set',answer:'{3}',zh:'求 √(x+1)=x−1 的实解集。',en:'Solve √(x+1)=x−1 over the reals. Enter a set.',why:['平方得 x(x−3)=0。原式要求 x≥1，舍去 0。','Squaring gives x(x−3)=0. The original equation requires x≥1, excluding zero.']},
 {id:'chain-rule',field:'calculus',level:1,kind:'polynomial',answer:'6*x*(x^2+1)^2',zh:'对 (1+x²)³ 求导。',en:'Differentiate (1+x²)³.',why:['外层幂函数的导数为 3(1+x²)²，再乘内层导数 2x。','Multiply the outer derivative 3(1+x²)² by the inner derivative 2x.']},
 {id:'simpson-cubic',field:'numerical',level:2,kind:'real',answer:'1/4',zh:'对 x³ 在 [0,1] 上用单次辛普森公式积分，给出精确值。',en:'Use one Simpson panel for x³ on [0,1]. Give the exact result.',why:['三个读数按 1、4、1 加权，再除以 6。三次多项式积分无截断误差。','Weight the three values by 1, 4, 1 and divide by six. Cubics are integrated exactly.']},
 {id:'residual-bound',field:'numerical',level:3,kind:'real',answer:'1/50',zh:'区间内有根 r 且 |f′|≥3。若同区间内 |f(a)|=0.06，中值定理给出 |a−r| 的最小通用上界是多少？',en:'On an interval containing a and a root r, |f′|≥3 and |f(a)|=0.06. Give the sharp universal upper bound for |a−r|.',why:['由中值定理得 3|a−r|≤0.06。斜率为 3 的直线可取等号。','The mean value theorem gives 3|a−r|≤0.06. A line of slope 3 attains equality.']},
 {id:'bayes-screen',field:'probability',level:2,kind:'real',answer:'2/13',probability:true,concept:'conditional',zh:'一批零件中 1% 有缺陷。检测对缺陷件报阳的概率为 90%，对合格件误报的概率为 5%。阳性件有缺陷的概率是多少？给出分数。',en:'Of all parts 1% are defective. The test flags 90% of defects and 5% of good parts. Give the exact probability that a flagged part is defective.',why:['每 2000 件中，预计真阳性 18 件、假阳性 99 件。取 18/117。','Per 2000 parts expect 18 true and 99 false flags. Divide 18 by 117.']},
 {id:'continuous-atom',field:'probability',level:1,kind:'real',answer:'0',probability:true,concept:'density',zh:'X 在 [0,1/2] 上均匀分布。P(X=1/4) 是多少？',en:'X is uniform on [0,1/2]. What is P(X=1/4)?',why:['密度为 2，但单点长度为零。','The density is 2, but a singleton has zero length.']},
 {id:'sample-variance',field:'probability',level:1,kind:'real',answer:'7/3',concept:'variance',zh:'对样本 1, 2, 4 求分母为 n−1 的样本方差，给出分数。',en:'For 1, 2, 4 compute the exact sample variance with denominator n−1.',why:['均值为 7/3，离差平方和 14/3，除以 2。','The mean is 7/3. Divide the sum of squared deviations 14/3 by two.']},
 {id:'normal-ci',field:'probability',level:2,kind:'interval',answer:'[9.02,10.98]',concept:'confidence',zh:'独立正态样本均值为 10，n=16，总体标准差已知为 2。用临界值 1.96 写出闭置信区间。',en:'An iid normal sample has mean 10 and n=16. Population SD is 2. Use critical value 1.96 to give the closed confidence interval.',why:['标准误为 2/4，区间半宽为 0.98。','The standard error is 2/4 and the margin is 0.98.']},
 {id:'regression-coefficients',field:'linear',level:2,kind:'vector',answer:'[1/2,3/2]',concept:'regression',zh:'给定 (0,1),(1,1),(2,4)，求最小二乘直线的 [截距,斜率]。',en:'Fit a least squares line to (0,1),(1,1),(2,4). Give [intercept,slope].',why:['横纵均值为 1 和 2。离差乘积和 3 除以横向离差平方和 2，直线经过均值点。','The means are 1 and 2. Divide the cross sum 3 by the horizontal sum of squares 2 and pass the line through the means.']},
 {id:'jordan-square',field:'linear',level:2,kind:'matrix',answer:'[[4,4],[0,4]]',zh:'写出矩阵 [[2,1],[0,2]] 的平方。',en:'Square the matrix [[2,1],[0,2]].',why:['分解为 2I+N，其中 N²=0，展开得到 4I+4N。','Write 2I+N with N²=0 and expand to get 4I+4N.']},
 {id:'principal-square',field:'complex',level:2,kind:'vector',answer:'[0,3]',zh:'采用辐角 (−π,π]，将 −9 的主平方根写成 [实部,虚部]。',en:'With argument in (−π,π], write the principal square root of −9 as [real,imaginary].',why:['模开平方，辐角 π 减半。−3i 是另一个根。','Take the square root of the modulus and halve the argument π. The other root is −3i.']},
 {id:'ode-initial',field:'ode',level:2,kind:'polynomial',answer:'2*x^2-3*x+4',zh:'求初值问题 y″=4，y(0)=4，y′(0)=−3 的解。',en:'Solve y″=4 with y(0)=4 and y′(0)=−3.',why:['积分两次，斜率初值确定一次项，函数初值确定常数项。','Integrate twice. Initial velocity fixes the linear coefficient and initial position fixes the constant.']}
];

export function assess(task:Task,input:string):'correct'|'retry'|'invalid'|'domain'|'unknown'|'constant'{
 if(!input||input.length>160)return 'invalid';
 const s=input.trim().replaceAll('−','-');
 if(!s)return 'invalid';
 try{
  if(task.kind==='polynomial'){
   const suffix=/\s*\+\s*[cC]$/;
   if(task.family&&!suffix.test(s))return 'constant';
   const strip=(v:string)=>task.family?v.replace(suffix,''):v;
   const evidence=compareRational(strip(s),strip(task.answer),task.family);
   return evidence==='exact'?'correct':evidence==='conditional'?'domain':evidence==='different'?'retry':'unknown';
  }
  return compareAnswer(task.kind,s,task.answer,task.tolerance,task.probability)?'correct':'retry';
 }catch{return 'invalid'}
}
