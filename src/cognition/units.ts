import type {Loc} from '@/lib/types';
export const l=(zh:string,en:string):Loc=>({zh,en});
interface Lesson {
  title:Loc; needs:string[]; intro:Loc; picture:Loc; formula:string; numbers:string;
  theorem:Loc; equivalent:Loc; confusion:Loc; application:Loc; example:number;
  questions:[Loc,boolean,Loc][];
}
// Original lessons. Source connections follow the corresponding chapter IDs
// and experiments in graph.ts. The worked questions use only the given models.
export const units:Record<string,Lesson>={
  function:{
    title:l('输入与函数值','Inputs and values'), needs:[],example:2,
    intro:l('把一个输入交给规则，先检查它能不能进入。比如路程除以时间得到平均速率，时间为零时这个问题没有意义。','Before evaluating a rule, ask if the input is allowed. Distance divided by elapsed time gives average speed only for positive duration.'),
    picture:l('沿竖线找图上的点。空心点表示这一处被排除。','Look along a vertical line. An open circle can mark an excluded input.'),
    formula:'f(x) = (x²−1)/(x−1) = x+1, x ≠ 1',numbers:'f(0.9)=1.9 · f(1.1)=2.1',
    theorem:l('约去的因子必须非零。','Cancel only a nonzero factor.'),equivalent:l('分式与直线在原定义域上相等','The fraction agrees with the line on its original domain'),
    confusion:l('约分不补洞','Cancellation leaves the hole'),application:l('平均速率','Average speed'),
    questions:[[l('原式在 1 处有值吗？','Does the fraction have a value at 1?'),false,l('先代入分母。','Check the denominator first.')],[l('在 2 处原式等于 3 吗？','Does it equal 3 at 2?'),true,l('2−1 非零。','2−1 is nonzero.')]]
  },
  limit:{
    title:l('靠近一个点','Approach a point'),needs:['function'],example:2,
    intro:l('把手指从两边滑向空心点。只要两侧的高度都能任意接近同一数，极限就存在。单看中心点无法作答。','Trace both sides toward a hole. A limit exists if both sides approach the same finite height arbitrarily closely. The center alone cannot decide it.'),
    picture:l('把目标高度上下的窄带逐渐收紧。','Narrow a horizontal band around the target height.'),
    formula:'0 < |x−1| < ε ⇒ |(x+1)−2| < ε', numbers:'1.99 → 1.999 · 2.001 ← 2.01',
    theorem:l('两侧有限极限存在且相等，等价于双侧有限极限存在。','Equal finite one-sided limits give the two-sided limit.'),
    equivalent:l('双侧趋近','Two-sided approach'),confusion:l('极限与点值','Limit versus value'),application:l('传感器缺测','Missing sensor samples'),
    questions:[[l('上例去掉 x=1 后，极限仍为 2 吗？','Does removing x=1 leave the limit 2?'),true,l('只考虑离中心距离大于零的点。','Keep only nonzero distances.')],[l('左趋近 1、右趋近 2，双侧极限存在吗？','Left limit 1, right limit 2. Is there a limit?'),false,l('比较两侧高度。','Compare both sides.')]]
  },
  continuity:{
    title:l('接上缺口','Closing a gap'),needs:['limit'],example:0,
    intro:l('给刚才的空心点补上高度 2，邻近输出与点值吻合。如果补成 5，左右趋势没有变，但函数仍不连续。','Fill the hole at height 2. Nearby outputs now approach the assigned value. Filling it at 5 would leave the same limit and break continuity.'),
    picture:l('实心点落在两侧靠近的高度上。','The filled point meets both branches.'),
    formula:'lim f(x) = f(a)  (x → a)',numbers:'|−0.01| = |0.01| = 0.01',
    theorem:l('可导必连续，反过来不成立。','Differentiability implies continuity. The converse fails.'),equivalent:l('极限等于点值','Limit equals value'),confusion:l('连续与光滑','Continuous versus smooth'),application:l('连续位移','Continuous motion'),
    questions:[[l('|x| 在 0 连续吗？','Is |x| continuous at zero?'),true,l('左右的高度都趋零。','Both sides approach zero.')],[l('左右高度相同，斜率也必须相同吗？','Must matching heights imply matching slopes?'),false,l('画出 V 形。','Sketch a V.')]]
  },
  slope:{
    title:l('把平均变化变成瞬时变化','From average to instantaneous change'),needs:['continuity'],example:1,
    intro:l('若位置以秒的平方增长，第一秒末读到 1 米。再等 h 秒，新增路程是 2h+h² 米。除以这段时间后再令它缩短。','Suppose position in metres is time in seconds squared. At one second it is one metre. Over the next h seconds it grows by 2h+h² metres. Divide before shrinking the time.'),
    picture:l('割线的一端固定在 (1,1)，另一端移近它。','Hold one endpoint at (1,1) and move the other toward it.'),
    formula:'[(1+h)²−1]/h = 2+h → 2',numbers:'h = 0.1 → 2.1 m/s · h = −0.1 → 1.9 m/s',
    theorem:l('内点可导且有局部极值时导数为零。逆命题不成立。','A differentiable interior extremum has zero derivative. The converse fails.'),equivalent:l('切线斜率与导数','Tangent slope and derivative'),confusion:l('驻点与极值','Stationarity versus extremum'),application:l('瞬时速度','Velocity'),
    questions:[[l('上面在 1 秒的速度为 2 m/s 吗？','Is the speed at one second 2 m/s?'),true,l('让 h 从两侧趋零。','Let h approach zero from both sides.')],[l('x³ 在 0 有局部最小值吗？','Does x³ have a local minimum at zero?'),false,l('试试负输入。','Try a negative input.')]]
  },
  area:{
    title:l('把小变化加起来','Adding small changes'),needs:['limit'],example:3,
    intro:l('先以 2 m/s 向前走一秒，再以 1 m/s 后退一秒。总路程 3 米，终点只比起点多出 1 米。积分累积的是带方向的速度。','Walk forward for one second at 2 m/s, then back for one second at 1 m/s. You travel 3 m but end only 1 m ahead. Integrating velocity accumulates direction.'),
    picture:l('横轴以下的矩形从总和里减去。','Rectangles below the axis subtract from the sum.'),
    formula:'Δs = ∫ v(t) dt',numbers:'2 × 1 + (−1) × 1 = 1 m',
    theorem:l('连续函数的累积积分对上限求导，得到该函数。','Differentiate the accumulation of a continuous function to recover it.'),equivalent:l('净变化与有向面积','Net change and signed area'),confusion:l('位移与路程','Displacement versus distance'),application:l('里程累计','Travel distance'),
    questions:[[l('回程也使位移增加吗？','Does walking back increase forward displacement?'),false,l('先标速度正负。','Mark the sign of velocity.')],[l('积分速度的绝对值能得到路程吗？','Does integrating speed give distance?'),true,l('两个矩形都取正高。','Use positive heights for both rectangles.')]]
  },
  series:{
    title:l('局部近似的边界','How local is local?'),needs:['slope'],example:4,
    intro:l('在 0 附近用几何级数逼近 1/(1−x)。误差来自尚未加入的尾项。输入翻倍时，尾项可能从缩小变为增大。','Approximate 1/(1−x) near zero with a geometric series. The omitted tail controls the error. Doubling the input can turn shrinking terms into growing ones.'),
    picture:l('观察部分和能否停在固定高度附近。','Watch whether partial sums settle.'),
    formula:'1+x+⋯+xⁿ = (1−xⁿ⁺¹)/(1−x), x ≠ 1',numbers:'x=0.5 → 1, 1.5, 1.75, …',
    theorem:l('几何级数在 |x|<1 时收敛。','The geometric series converges for |x|<1.'),equivalent:l('尾项与截断误差','Tail and truncation error'),confusion:l('多项式与无穷和','Polynomial versus infinite sum'),application:l('局部近似','Local approximation'),
    questions:[[l('x=2 时幂级数仍收敛吗？','Does the series converge at x=2?'),false,l('通项是否趋零？','Do the terms vanish?')],[l('x=1/2 时和是 2 吗？','Is the sum 2 at x=1/2?'),true,l('先求有限和再取极限。','Take the limit of the finite sum.')]]
  },
  evolution:{
    title:l('从斜率预测下一步','Predict a step'),needs:['slope','area'],example:5,
    intro:l('水温比室温高 10 度，每分钟降温速率为温差的十分之一。先用当前速率估计下一分钟，再用新的温差重算。','Water is 10 degrees above ambient. The cooling rate per minute is one tenth of the gap. Take a step using the current rate, then recompute.'),
    picture:l('每一小段沿当前切线走。','Follow the current tangent for one step.'),
    formula:'u′ = −0.1u, u(t+h) ≈ u(t)(1−0.1h)',numbers:'10 → 9 → 8.1 °C',
    theorem:l('光滑解的一步欧拉局部误差通常为二阶。','For a smooth solution Euler local error is O(h²).'),equivalent:l('斜率场与局部方向','Slope field and local directions'),confusion:l('离散步与连续解','Step versus continuous solution'),application:l('冷却','Cooling'),
    questions:[[l('第一步是 9 度温差吗？','Is the first estimated gap 9 degrees?'),true,l('用 h=1。','Take h=1.')],[l('每分钟都恰好减少 1 度吗？','Is the loss exactly one degree every minute?'),false,l('温差正在变化。','The gap changes.')]]
  },
  field:{
    title:l('沿哪个方向上升？','Which way is uphill?'),needs:['slope'],example:1,
    intro:l('把高度看作位置的函数。先往东测坡，再往北测坡。两个分量组合起来，告诉我们在当前位置沿哪个方向上升最快。','Measure height as a function of position. Take the slope east, then north. Together the components identify steepest ascent at a regular point.'),
    picture:l('梯度箭头垂直于光滑等高线。','A nonzero gradient is normal to its level curve.'),
    formula:'f=x²+y², ∇f=(2x,2y)',numbers:'(1,2) → (2,4)',
    theorem:l('沿单位向量 u 的方向导数等于梯度与 u 的点积（函数须可微）。','For differentiable f, the derivative along a unit vector is the gradient dot that vector.'),equivalent:l('偏导数组成梯度','Partial derivatives form a gradient'),confusion:l('方向与大小','Direction versus magnitude'),application:l('地形','Terrain'),
    questions:[[l('在 (1,2) 向东的变化率为 2 吗？','At (1,2) is the eastward rate 2?'),true,l('取第一分量。','Take the first component.')],[l('原点的梯度能指出唯一上坡方向吗？','At the origin does the gradient specify a unique uphill direction?'),false,l('把原点代入梯度。','Evaluate the gradient there.')]]
  }
};
