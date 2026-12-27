import type {Loc} from '@/lib/types';
import {l} from '@/cognition/units';

export type Subject = 'vectors'|'algebra'|'ode'|'statistics'|'complex'|'numerics';
export interface Study {
 course:Subject; id:string; title:Loc; field:Loc; question:Loc; tex:string;
 argument:Loc; caution:Loc; task:Loc; solution:Loc;
 needs:string[]; related:string[]; sources:string[];
 knob:Loc; result:Loc; min:number; max:number; start:number; value:(x:number)=>number;
}
export const studies:Study[]=[
 {
 course:'algebra',id:'projection',title:l('最近点与正交投影','Nearest points and orthogonal projection'),field:l('线性代数','Linear algebra'),
 needs:['slope'],related:['field'],sources:['ila'],
 question:l('点 b=(3,1) 到过原点、方向为 u=(1,2) 的直线有多远？沿直线滑动点 tu。横轴是系数 t，纵轴是距离的平方。先猜最低点在哪一侧。','How far is b=(3,1) from the line through the origin along u=(1,2)? Slide tu along the line. Predict which side of zero minimizes squared distance.'),
 tex:String.raw`\begin{aligned}\|b-tu\|^2&=(3-t)^2+(1-2t)^2\\&=5(t-1)^2+5\end{aligned}`,
 argument:l('配方得 t=1，最近点是 (1,2)。残差 (2,−1) 与 u 正交。一般地，把平方展开再对 t 求导，得 t=(b·u)/(u·u)。投影矩阵 P=uuᵀ/(uᵀu)，所以 P²=P，投影一次后再做没有变化。','Completing the square gives t=1 and nearest point (1,2). The residual (2,−1) is orthogonal to u. In general, expand the square and differentiate in t to obtain t=(b·u)/(u·u). The matrix P=uuᵀ/(uᵀu) satisfies P²=P, so applying it again changes nothing.'),
 caution:l('方向不能是零向量。直接取 b·u 只在 u 已归一时普遍成立。','A direction must be nonzero. Using b·u alone as the coefficient works in general only for unit u.'),
 task:l('将 u 改成 (2,4)，距离和最优系数怎样变？','Replace u by (2,4). What happens to the distance and optimal coefficient?'),
 solution:l('直线未变，距离仍是 √5。新系数为 10/20=1/2，乘上新方向仍得 (1,2)。','The line is unchanged, so the distance stays √5. The new coefficient is 10/20=1/2, giving the same point (1,2).'),
 knob:l('系数 t','Coefficient t'),result:l('距离平方','Squared distance'),min:-3,max:5,start:0,value:t=>(3-t)**2+(1-2*t)**2
 },
 {
 course:'vectors',id:'flux',title:l('用通量理解散度','Divergence through flux'),field:l('多元微积分与向量分析','Multivariable and vector calculus'),
 needs:['area','field','projection'],related:['slope'],sources:['stax'],
 question:l('设速度场 F=(x,2y)。边长 a 的正方形 [0,a]² 内有净流出吗？沿边界取外法向，把速度向外法向投影后乘以边长。','Consider F=(x,2y) on [0,a]². Is there net outward flow? Project the velocity on the outward unit normal before integrating along each edge.'),
 tex:String.raw`\begin{aligned}\oint_{\partial D}F\cdot n\,ds&=a^2+2a^2\\&=\iint_D(1+2)\,dA\end{aligned}`,
 argument:l('左边与下边的法向分量为零。右边法向为 (1,0)，分量恒为 a，上边为 (0,1)，分量是 2a。积分后总通量是 3a²。另一方面散度为 ∂x/∂x+∂(2y)/∂y=3。把区域细分，相邻小格的公共边方向相反，内部流量恰好抵消。','Normal velocity vanishes on the left and bottom. On the right the normal (1,0) gives a constant a. The top normal (0,1) gives 2a. Integration yields 3a². The divergence is 1+2=3. Subdivision explains the agreement because adjacent cells give opposite normals to each shared edge.'),
 caution:l('这里只核对光滑场的一个例子。把法向换成切向会计算环流。场在内部有奇点时不能直接套用散度公式。','This checks one smooth field. Tangents give circulation. Interior singularities require separate treatment.'),
 task:l('如果把正方形平移到 [1,1+a]²，净通量会变吗？','Translate the square to [1,1+a]². Does net flux change?'),
 solution:l('对边相减给出 (1+a)−1=a 和 2(1+a)−2=2a。每组乘以 a，和仍为 3a²。','Differences on opposite sides are (1+a)−1=a and 2(1+a)−2=2a. Multiply each by a to recover 3a².'),
 knob:l('边长 a','Side a'),result:l('净通量','Net flux'),min:1,max:12,start:2,value:a=>a*a+a*(2*a)
 },
 {
 course:'ode',id:'forcing',title:l('恒定输入与积分因子','Constant input and an integrating factor'),field:l('常微分方程','Ordinary differential equations'),
 needs:['evolution','area'],related:['limit'],sources:['ocw'],
 question:l('水箱起初不含盐。每分钟输入 6 g 盐，均匀混合后每分钟以当前含盐量的一半为流出速率。等体积进出时，盐会一直积累下去吗？','A well-mixed tank starts with no salt. Salt enters at 6 g/min and leaves at half the current mass per minute. Equal volume flows keep the volume fixed. Can the salt mass grow indefinitely?'),
 tex:String.raw`m'+\tfrac12 m=6,\qquad (e^{t/2}m)'=6e^{t/2}`,
 argument:l('乘以 e^(t/2) 后，左边正好是乘积导数。从 0 积到 t 得 e^(t/2)m=12(e^(t/2)−1)，于是 m=12(1−e^(−t/2))。长期极限 12 g 恰使流出速率等于输入。','Multiplication by e^(t/2) produces a product derivative. Integration from 0 to t gives e^(t/2)m=12(e^(t/2)−1), hence m=12(1−e^(−t/2)). At the limiting mass 12 g the input and output rates agree.'),
 caution:l('流出速率取决于瞬时浓度。液位变化或混合不均时，这个常系数模型失效。','Outflow depends on instantaneous concentration. Variable volume or uneven mixing breaks the constant-coefficient model.'),
 task:l('若初始含盐量为 18 g，多久会降至 15 g？','With 18 g initially, when does the mass reach 15 g?'),
 solution:l('初始偏差为 6 g，解为 12+6e^(−t/2)。偏差减半给出 t=2 ln 2 分钟。','The initial excess is 6 g, so m=12+6e^(−t/2). Halving the excess takes 2 ln 2 minutes.'),
 knob:l('时间 t（分钟）','Time t (min)'),result:l('含盐量（克）','Mass (g)'),min:0,max:16,start:2,value:t=>-12*Math.expm1(-t/2)
 },
 {
 course:'statistics',id:'sampling',title:l('样本比例的波动','Sampling variability of a proportion'),field:l('概率论与数理统计','Probability and statistics'),
 needs:['function','limit'],related:['series'],sources:['ims','random','siegrist'],
 question:l('每次试验独立，以 1/4 的概率成功。用 n 次试验的成功比例估计这个概率，怎样把典型波动减半？图上显示理论标准差。','Independent trials succeed with probability 1/4. Estimate it by the proportion of successes in n trials. How can we halve the typical fluctuation? The plot shows the theoretical standard deviation.'),
 tex:String.raw`\begin{aligned}\hat p&=\frac1n\sum_i X_i,\quad E\hat p=p\\\mathrm{Var}(\hat p)&=\frac{p(1-p)}{n}\end{aligned}`,
 argument:l('指示变量只取 0 和 1，所以 X²=X，方差为 p−p²。独立性使不同次的协方差为零。求和得到 n p(1−p)，除以 n² 得比例的方差。再开方才是标准差。','An indicator satisfies X²=X, so its variance is p−p². Independence makes cross covariances vanish. The sum has variance np(1−p). Divide by n² for the proportion and take the square root for its standard deviation.'),
 caution:l('标准差是重复抽样的尺度，单次误差可以更大。相关样本需要加上协方差项。','This is a scale across repeated samples. A single error can be larger. Correlated samples need covariance terms.'),
 task:l('比较 n=4 和 n=16，再考虑把同一次结果抄写 16 遍。','Compare n=4 and n=16, then consider copying one trial 16 times.'),
 solution:l('独立时标准差从 √3/8 降到 √3/16。重复抄写的均值就是原变量，标准差仍为 √3/4。','With independence the standard deviation drops from √3/8 to √3/16. Repeating a single value leaves the mean equal to that indicator with standard deviation √3/4.'),
 knob:l('样本量 n','Sample size n'),result:l('标准差','Standard deviation'),min:1,max:64,start:4,value:n=>Math.sqrt(.25*.75/n)
 },
 {
 course:'complex',id:'rotation',title:l('复乘法与旋转','Rotation by complex multiplication'),field:l('复变函数','Complex analysis'),
 needs:['function','projection'],related:['slope'],sources:['lebl'],
 question:l('从 z=1+i 开始，每次乘 w=cos(π/6)+i sin(π/6)。横轴是次数 k，观察实轴投影怎样变化。为什么十二次后回到起点？','Start at z=1+i and repeatedly multiply by w=cos(π/6)+i sin(π/6). Follow the real projection after k multiplications. Why return after twelve steps?'),
 tex:String.raw`\Re(zw^k)=\cos(k\pi/6)-\sin(k\pi/6)`,
 argument:l('展开 (x+iy)(c+is)，实部为 cx−sy，虚部为 sx+cy。这正是旋转矩阵，c²+s²=1 保证模长不变。由角和公式归纳得 wᵏ 的辐角为 kπ/6（模 2π）。映射 f(z)=wz 的差商对每个非零增量都等于 w。','Expand (x+iy)(c+is). The components cx−sy and sx+cy give a rotation, with c²+s²=1 preserving length. The addition identities give argument kπ/6 modulo 2π by induction. For f(z)=wz every nonzero difference quotient equals w.'),
 caution:l('保长不足以推出复可微。共轭也保长，但沿实轴和虚轴的差商不同。','Length preservation does not imply complex differentiability. Conjugation also preserves length.'),
 task:l('用两个增量证明共轭函数在零点没有复导数。','Show with two increments that conjugation has no complex derivative at zero.'),
 solution:l('取非零实数 h。增量 h 的差商为 h/h=1，增量 ih 的差商为 −ih/(ih)=−1。两方向极限不一致。','For real h≠0 the quotient is h/h=1. Along ih it is −ih/(ih)=−1. The directional limits disagree.'),
 knob:l('次数 k','Steps k'),result:l('实部','Real part'),min:0,max:24,start:3,value:k=>Math.cos(k*Math.PI/6)-Math.sin(k*Math.PI/6)
 },
 {
 course:'numerics',id:'cancellation',title:l('相近数相减与有效位','Cancellation and significant digits'),field:l('数值分析','Numerical analysis'),
 needs:['limit','slope'],related:['series'],sources:['fnc'],
 question:l('取 h=10⁻ᵏ，考察平方根函数在 1 处的向前差商。先预测缩小步长的效果，再对比直接式和有理化的结果。','Set h=10⁻ᵏ in the forward difference of the square root at 1. Predict what smaller steps do, then compare direct and rationalized evaluation.'),
 tex:String.raw`\frac{\sqrt{1+h}-1}{h}=\frac{1}{\sqrt{1+h}+1}\quad(h>0)`,
 argument:l('分子分母同乘共轭，左边的两个接近 1 的数不再相减。右边趋向 1/2。用双精度直接计算时，舍入引入的绝对误差会被除以 h 放大。图为直接式，读数另给稳定式。','Multiply by the conjugate to avoid subtracting nearly equal numbers. The right side tends to 1/2. In binary64 the direct quotient magnifies absolute rounding error by division by h. The plotted direct result is paired with the stable value.'),
 caution:l('两式在实数域相等，浮点运算次序会改变结果。稳定式也有舍入和截断误差。','Real arithmetic gives equality. The order of floating point operations matters. Even the stable expression has rounding and discretization error.'),
 task:l('在 k=18 时直接式为何给出零？这表示导数为零吗？','Why is the direct value zero at k=18? Is the derivative zero?'),
 solution:l('1 附近向上的间距是 2⁻⁵²。10⁻¹⁸ 小于其一半，故 1+h 舍入为 1，分子变为 0。极限仍为 1/2。','The next number above 1 is spaced by 2⁻⁵². Since 10⁻¹⁸ is less than half that spacing, 1+h rounds to 1. The numerator becomes zero while the limit remains 1/2.'),
 knob:l('指数 k','Exponent k'),result:l('直接差商','Direct quotient'),min:1,max:18,start:8,value:k=>{const h=10**(-k);return (Math.sqrt(1+h)-1)/h}
 }
];
export function stable(k:number){return 1/(Math.sqrt(1+10**(-k))+1)}
export function readStudy(s:Study,k:number){
 if(!Number.isInteger(k)||k<s.min||k>s.max)throw new RangeError('invalid control');
 return s.value(k);
}
