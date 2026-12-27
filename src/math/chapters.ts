import { compile } from '@/math/expr';
import { trace } from '@/algorithms/forward';
import { euler,riemann,gradient } from '@/math/calculus';
import type { Loc } from '@/lib/types';

const pair=(zh:string,en:string):Loc=>({zh,en});
export const lessons=[
 {slug:'basics-ranges',topic:'range', expression:'x^2', variable:'x', domain:'[0, 1]', graphic:'precalc-transformations',
  goal:pair('区间有几段，数表有几行？','How many rows are needed to span an interval?'),
  derivation:'x_{k+1}=k/n,\\quad 0\\le k\\le n,\\qquad f.(x)_{k+1}=(k/n)^2',
  why:pair('在 Julia 输入 x = range(0,1,length=n+1)，再计算 x .^ 2。相邻输入相差 1/n。若想把时间划成四段，必须在起点和终点之间再记录三次。拖动 n，核对中间行的横坐标。','In Julia try x = range(0,1,length=n+1), then x .^ 2. Four time intervals need three interior readings and two endpoints. Change n and inspect the middle input.'),
  trap:pair('length=4 只得到三段。步长 0.3 从零出发也不会命中 1。浮点数显示的末位会有舍入。','length=4 gives three intervals. Steps of 0.3 from zero miss 1. Displayed digits may be rounded.')},
 {slug:'limits-limits',topic:'limit',expression:'sin(x)/x',variable:'x',domain:'[−1,1] ∖ {0}',graphic:'lim-limit-intuitive',
  goal:pair('空点两侧能否得到同一个极限？','Can the values agree across a hole?'),
  derivation:'0<|h|<\\pi/2\\quad\\Rightarrow\\quad\\cos h\\le\\sin h/h\\le1',
  why:pair('令 h=1/n。单位圆里，内接三角形、扇形与外切三角形面积的比较给出夹逼不等式。右侧趋于 1，左侧因余弦连续也趋于 1。比值是偶函数，负半轴也成立。角度须用弧度。','Set h=1/n in radians. Compare the areas of the inner triangle, sector and outer triangle in the unit circle. The lower bound tends to 1 by continuity. Even symmetry handles negative h.'),
  trap:pair('中间一行没有值。若改为 |x|/x，单看右边也会得到 1，左极限却是 −1。有限样本不能替代夹逼证明。','The center has no value. For |x|/x the right side also gives 1 but the left limit is −1. Samples cannot replace the squeeze argument.')},
 {slug:'derivatives-derivatives',topic:'slope',expression:'x^2',variable:'x',domain:'ℝ',graphic:'secant-to-tangent',
  goal:pair('在 x=1 处，割线怎样变成速度读数？','How does a secant approach the velocity at x=1?'),
  derivation:'\\frac{(1+h)^2-1}{h}=2+h\\quad(h\\ne0),\\qquad L(x)=1+2(x-1)',
  why:pair('把 x 当作秒，位移为 x² 米。取 h=1/n，两个时刻的平均速度是割线斜率。相邻两侧的割线斜率分别为 2−h 和 2+h，中点给出切线斜率 2 m/s。比较切线和曲线，高度差恰为 h²。','Read x in seconds and displacement in meters. With h=1/n the left and right secants have slopes 2−h and 2+h. Their mean is the tangent slope, 2 m/s. The height gap to the tangent is exactly h².'),
  trap:pair('不能先代 h=0。对 |x| 在零点作中心差分也会得到 0，但两侧斜率相反，导数不存在。','Do not substitute h=0 in the quotient. At zero the centered difference for |x| gives 0 despite unequal one-sided slopes.')},
 {slug:'integrals-area',topic:'area',expression:'x^2',variable:'x',domain:'[0, 1]',graphic:'riemann-sums',
  goal:pair('中点矩形漏了多少面积？','How much area do midpoint rectangles miss?'),
  derivation:'\\int_{m-h/2}^{m+h/2}x^2\\,dx=hm^2+h^3/12,\\quad I-M_n=1/(12n^2)',
  why:pair('把每段写成 x=m+u，展开平方。线性项在中点两侧抵消，常数项给出矩形，剩余的 u² 积分为 h³/12。取 h=1/n 并相加。若曲线是流量，面积就是累积体积。','Set x=m+u on each panel. The linear term cancels by symmetry. The constant gives the rectangle, leaving the integral of u², namely h³/12. Add n panels with h=1/n. For a flow rate, this area measures volume.'),
  trap:pair('这里下估来自凸性。把函数取负就会高估。有向积分也可能为零，例如奇函数在对称区间上的积分。','Convexity causes the underestimate. Negating the function reverses the error. Signed area can even cancel for an odd function on a symmetric interval.')},
 {slug:'limits-sequences-series',topic:'series',expression:'0.75^x',variable:'k',domain:'ℕ₀',graphic:'adv-geometric-series',
  goal:pair('增加一项，尾和缩小多少？','What fraction of the tail survives another term?'),
  derivation:'S_n=\\sum_{k=0}^{n-1}r^k,\\quad (1-r)S_n=1-r^n,\\quad S-S_n=\\frac{r^n}{1-r}',
  why:pair('让后一排格子比前一排短四分之一。把和式乘以 r 再相减，中间项逐个抵消。取 r=3/4，极限是 4，n 项后还差 4(3/4)ⁿ。数表给出每一块的宽度。','Each strip is a quarter shorter than its predecessor. Subtract the shifted sum to cancel interior terms. For r=3/4 the limit is 4, and the missing length after n terms is 4(3/4)ⁿ. The table shows strip lengths.'),
  trap:pair('无穷和要求 |r|<1。r=−1 时部分和在 1 和 0 之间跳动。末项接近零也不够，调和级数就是反例。','The infinite sum requires |r|<1. For r=−1 the sums alternate between 1 and 0. Vanishing terms alone do not suffice, as the harmonic series shows.')},
 {slug:'derivatives-related-rates',topic:'field',expression:'x^2+1',variable:'x',domain:'y = 1',graphic:'gradient-vector-field',
  goal:pair('沿 y=1 的温度变化能代表最陡方向吗？','Is the rate along y=1 the steepest rise?'),
  derivation:'T=x^2+y^2,\\quad \\nabla T=(2x,2y),\\quad \\dot T=2x\\dot x+2y\\dot y',
  why:pair('等温线是同心圆。令观察点为 (1/n,1)，温度图上的截线是抛物线。沿水平方向的单位速度只测到 2x。由柯西不等式，单位方向上的最大变化率是梯度长度，方向垂直于所在圆。','Level sets are concentric circles. At (1/n,1) the horizontal slice is a parabola. Unit horizontal motion measures only 2x. Cauchy–Schwarz gives the gradient norm as the largest unit directional rate, normal to the circle.'),
  trap:pair('梯度不是标量。若沿圆周运动，温度不变，梯度仍可非零。原点梯度为零，不能将它单位化。','The gradient is a vector. Circular motion gives zero change even with nonzero gradient. The zero gradient at the origin has no unit direction.')},
 {slug:'odes-euler',topic:'ode',expression:'exp(x)',variable:'t',domain:'[0, 1]',graphic:'mv-ode-euler-heun',
  goal:pair('为什么欧拉折线落在指数曲线下方？','Why does the Euler polygon lie below the exponential?'),
  derivation:'y\\prime=y,\\quad y(0)=1,\\quad h=1/n,\\quad y_{k+1}=(1+h)y_k',
  why:pair('每一步冻结左端点的增长速度，沿切线前进。指数曲线严格凸，且 1+h 小于 exp(h)，逐步相乘可知终点 (1+h)ⁿ 小于 e。把 n 加倍，比较两次的终点误差。','Freeze the growth rate at each left endpoint and advance along its tangent. Strict convexity gives 1+h below exp(h), so multiplying n steps yields an endpoint below e. Double n and compare endpoint errors.'),
  trap:pair('不能把这条误差方向推广到所有方程。若 y′=−3y，步长为 1 会让数值解乘以 −2，而真解衰减。','The sign of the error is not universal. For a decaying solution of y′=−3y a step of 1 multiplies the numerical state by −2.')},
] as const;
export type Topic=typeof lessons[number]['topic'];
export function investigate(topic:Topic,n:number){
 if(!Number.isInteger(n)||n<1||n>64)throw new RangeError('n');
 const lesson=lessons.find(l=>l.topic===topic);
 if(!lesson)throw new RangeError('topic');
 const expr=compile(lesson.expression);
 const h=1/n;
 let at=h,reference=1,estimate=1;
 let xs=Array.from({length:n+1},(_,i)=>i/n),symbol='Δx';
 switch(topic){
  case 'range':estimate=expr.fn(h);reference=h*h;symbol='f(1/n)';break;
  case 'limit':xs=[-h,0,h];estimate=expr.fn(h);symbol='sinc(h)';break;
  case 'slope':at=1;xs=[1-h,1,1+h];reference=trace(expr.graph,1).at(-1)!.d;estimate=(expr.fn(1+h)-expr.fn(1))/h;symbol='Δf/Δx';break;
  case 'area':at=h/2;xs=[at,(Math.floor((n-1)/2)+.5)*h,1-at];reference=1/3;estimate=riemann(expr.fn,0,1,n);symbol='Mₙ';break;
  case 'series':at=n-1;xs=Array.from({length:n},(_,i)=>i);reference=4;estimate=Array.from({length:n},(_,k)=>expr.fn(k)).reduce((a,b)=>a+b);symbol='Sₙ';break;
  case 'field':xs=[0,h,1];reference=2*Math.hypot(h,1);estimate=Math.hypot(...gradient((x,y)=>x*x+y*y,h,1));symbol='‖∇T‖';break;
  case 'ode':xs=[0,Math.floor(n/2)*h,1];at=1;reference=expr.fn(1);estimate=euler((_t,y)=>y,0,1,h,n).at(-1)![1];symbol='yₙ';break;
 }
 const rows=[...new Set(xs)].map(x=>({x,y:expr.fn(x)}));
 return {lesson,n,at,rows,symbol,estimate,reference,error:Math.abs(reference-estimate)};
}
