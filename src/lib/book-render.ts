import checkpoints from '../universalia/checkpoints.json';
import {insert} from '../mathesis/insert';
import {formula} from '../mathesis/document';
import {annotate} from '../mathesis/render';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import katex from 'katex';
import { parseFragment } from 'parse5';
import type { BookPage } from './book';

// Insert only after annotation, so source hashes, ordinal anchors and saved
// student work stay tied to the upstream edition. Fail on stale corrections.
const corrections=[
 {slug:'basics-numbers-types',cell:'cell-7',match:'xvals = [0, 1/2, 1, 2, 4, 8]',
  zh:'图 1 的简化模型只画正数，竖线从 1/2 延伸到 7。实际的 Float64 正规数指数范围为 −1022 至 1023。2⁻¹⁰²³ 是次正规数，最小正次正规数为 2⁻¹⁰⁷⁴。',
  en:'Figure 1 shows only positive values in the toy model. The ticks run from 1/2 to 7. Normal Float64 values have exponents from −1022 to 1023. The value 2⁻¹⁰²³ is subnormal. The smallest positive subnormal is 2⁻¹⁰⁷⁴.'},
 {slug:'basics-numbers-types',cell:'cell-18',match:'(1//2)^(1//2)',
  zh:'表 1 有一处例外。数学上有理数的分母不能为零，但 Julia 的 <code>Rational</code> 还允许用 <code>1//0</code> 和 <code>-1//0</code> 表示正负无穷。<code>0//0</code> 会报错。',
  en:'One exception to Table 1 concerns infinity. Mathematical rationals have nonzero denominators, but Julia also allows <code>1//0</code> and <code>-1//0</code> as infinite <code>Rational</code> values. <code>0//0</code> raises an error.'},
 {slug:'basics-numbers-types',cell:'cell-45',match:'a₇ | a₆ | a₅ | a₄',
  zh:'两种写法都多列了一位。Int8 从左到右只有 a₇ 到 a₀ 八位，a₇ 本身就是符号位。',
  en:'Both options list an extra bit. An Int8 has eight bits, from a₇ on the left to a₀ on the right. The bit a₇ itself is the sign bit.'},
 {slug:'basics-numbers-types',cell:'cell-50',match:'10000000',
  zh:'求和到 2⁶ 即止。Int8 最大正数的符号位为 0，余下七位全为 1，所以 2⁰ + 2¹ + ⋯ + 2⁶ = 127。',
  en:'The sum ends at 2⁶. The largest positive Int8 has a zero sign bit and seven ones, so 2⁰ + 2¹ + ⋯ + 2⁶ = 127.'},
 {slug:'basics-ranges',cell:'cell-16',match:'x = [0, 2, 4, 6, 8, 10]',
  zh:'要列出从 0 到 100 的全部偶数，k 应从 0 取到 50。取到 5 时只得到下面列出的前六个数。',
  en:'To list all even numbers from 0 through 100, let k run from 0 through 50. Stopping at 5 gives just the first six numbers below.'},
 {slug:'precalc-julia-overview',cell:'cell-4',match:'Pkg.add("HQuadrature")',
  zh:'安装下方最后两个积分包时，请使用 Julia 注册表中的名称。按书末速查表，一维积分用 <code>Pkg.add("QuadGK")</code>，多维积分用 <code>Pkg.add("HCubature")</code>。',
  en:'For the last two packages below, use the names in the Julia registry. As in the quick reference, use <code>Pkg.add("QuadGK")</code> for one-dimensional integration and <code>Pkg.add("HCubature")</code> for multidimensional integration.'},
 {slug:'precalc-julia-overview',cell:'cell-11',match:'[1, 1//2, 1/3]',
  zh:'这里的 Float64 是元素类型，整个向量的类型是 <code>Vector{Float64}</code>。',
  en:'Float64 is the element type here. The vector itself has type <code>Vector{Float64}</code>.'},
 {slug:'precalc-julia-overview',cell:'cell-18',match:'@doc sign',
  zh:'取整时要包括等号。floor(x) 给出不大于 x 的最大整数，ceil(x) 给出不小于 x 的最小整数。对整数 3，两者都返回 3。',
  en:'Include equality when rounding. The floor of x is the greatest integer at most x. Its ceiling is the least integer at least x. Both return 3 when x is 3.'},
 {slug:'integrals-surface-area',cell:'cell-5',match:'plot(p1, p2)',
  zh:'图 4 下方的推导应取两半径的平均值 (r₁ + r₂)/2。设 s 为母线长，则圆台侧面积为 π(r₁ + r₂)s。两半径相同时，这个式子也给出圆柱的侧面积。',
  en:'In the derivation below Figure 4, use the mean radius (r₁ + r₂)/2. For slant height s, the lateral area of the frustum is π(r₁ + r₂)s. Equal radii give the lateral area of a cylinder.'},
 {slug:'integrals-surface-area',cell:'cell-13',match:'S(u,v) = [g(u), f(u)*cos(v), f(u)*sin(v)]',
  zh:'绕 x 轴旋转时，半径是 |f(u)|。图 7 中，圆的上下两半各扫出整个球面。若要求球面面积，只需取上半圆，例如让 u 从 −π/2 取到 π/2。',
  en:'For rotation about the x-axis the radius is |f(u)|. In Figure 7 each semicircle sweeps out the entire sphere. To find its area once, use just the upper semicircle, for example with u from −π/2 to π/2.'},
 {slug:'integrals-surface-area',cell:'cell-16',match:'r0, r1 = f(0), f(3/2)',
  zh:'由 f(x) = xˣ 可知，圆台另一端的半径是 (3/2)^(3/2)，约为 1.837。下方代码使用的正是这个值。',
  en:'Since f(x) = xˣ, the radius at the far end of the frustum is (3/2)^(3/2), about 1.837. The code below uses this value.'},
 {slug:'integrals-surface-area',cell:'cell-17',match:'sqrt(1 + (-1/x)^2)',
  zh:'1/x 的导数是 −1/x²。代码中应写 <code>sqrt(1 + (-1/x^2)^2)</code>。修正后的被积函数仍不小于 2π/x，因此表面积积分发散。',
  en:'The derivative of 1/x is −1/x². Use <code>sqrt(1 + (-1/x^2)^2)</code> in the code. The corrected integrand is at least 2π/x, so the surface area integral still diverges.'},
 {slug:'derivatives-related-rates',cell:'cell-4',match:'w(t) = 2 + 4*t',
  zh:'经过 t 秒，宽度增加了 4t 厘米。增长率恒为每秒 4 厘米。',
  en:'After t seconds the width has increased by 4t cm. Its rate of change stays at 4 cm per second.'},
 {slug:'derivatives-related-rates',cell:'cell-27',match:'v0 = 15',
  zh:'图 7 中，球在 t = 2 秒时到达正上方，此时角速度仍在增加。把 θ′ 写成分母为 (100 − x)² + y² 的形式再求导，得 θ″(2) = 5。角速度约在 2.021 秒达到最大。',
  en:'In Figure 7 the ball is directly overhead at t = 2 seconds, when the angular speed is still increasing. Write θ′ with denominator (100 − x)² + y² and differentiate to get θ″(2) = 5. The angular speed peaks at about 2.021 seconds.'},
 {slug:'derivatives-related-rates',cell:'cell-28',match:'answer = 3',
  zh:'回看习题前的滤杯例题，r₀ 是出口半径。若只有液体流出，且 v 表示正的流出速率，则液面和剩余体积都在下降，dh/dt = −(h₀/h)²v，dV/dt = −πr₀²v。',
  en:'In the coffee filter example before the questions, r₀ is the outlet radius. With no inflow and positive outflow speed v, both the level and remaining volume decrease. Thus dh/dt = −(h₀/h)²v and dV/dt = −πr₀²v.'},
 {slug:'integrals-center-of-mass',cell:'cell-4',match:'xs = range(-1, stop=1, length=n)',
  zh:'图 3 的代码用 21 个端点把 [−1, 1] 分成 20 段。计算质心横坐标的分子时，应把每个矩形的质量乘以它的中点横坐标 cᵢ。',
  en:'The code for Figure 3 uses 21 points to divide [−1, 1] into 20 intervals. In the numerator for the x-coordinate, multiply each rectangle’s mass by its midpoint coordinate cᵢ.'},
 {slug:'integrals-center-of-mass',cell:'cell-13',match:'solve(x/b + y/a ~ 1, y)',
  zh:'从 x/b + y/a = 1 解得斜边的方程 f(x) = a(1 − x/b)。代入 x = 0 和 x = b，分别得到 a 和 0。',
  en:'Solving x/b + y/a = 1 gives f(x) = a(1 − x/b) for the hypotenuse. Substituting x = 0 and x = b gives a and 0 respectively.'},
 {slug:'integrals-center-of-mass',cell:'cell-15',match:'1 .+ sin.(ts)',
  zh:'图 8 中挖去的小圆盘圆心为 (0, 1)，半径为 1，因此纵坐标从 0 到 2。下方的积分使用了这个范围。',
  en:'In Figure 8 the removed disk has center (0, 1) and radius 1. Its y-coordinates therefore range from 0 to 2, as in the integration below.'},
 {slug:'integrals-improper-integrals',cell:'cell-3',match:'limit(sympy.Si(M), M =&gt; oo)',
  zh:'Si(x) 的积分上限是 x。令 x 趋于正无穷，才得到下例的 I(0) = π/2。对 I(α) 的积分式求导时先取 α &gt; 0，这时指数衰减使导数的尾积分收敛。',
  en:'The upper limit in Si(x) is x. Letting x tend to infinity gives I(0) = π/2 in the next example. Differentiate the integral for I(α) with α &gt; 0, where exponential decay controls the tail of the derivative.'},
 {slug:'integrals-improper-integrals',cell:'cell-5',match:'integrate(1/x, (x, -1, 1))',
  zh:'下一例令 u = 1/x，故 dx = −du/u²。交换上下限后，应从 1 到 1/M 对 f(u)/u² 积分。原假设仍足够，因为可将它写成 u²f(u) 乘以单调趋于零的 1/u⁴，再用狄利克雷判别法。',
  en:'In the next example u = 1/x gives dx = −du/u². Reversing the limits gives the integral of f(u)/u² from 1 to 1/M. The hypothesis still suffices by the Dirichlet test. The integrals of u²f(u) are bounded and the factor 1/u⁴ decreases to zero.'},
 {slug:'integrals-improper-integrals',cell:'cell-7',match:'# integral test',
  zh:'这里取非负递减函数，部分和应从 a_N 加到 a_n。图 2 下方求和后的不等号写反了。左端点矩形给出上界，右端点矩形给出下界。积分收敛时用下界控制级数的尾和，积分发散时用上界判定级数发散。',
  en:'Take f nonnegative and decreasing, and sum the terms from a_N through a_n. Reverse the inequalities in the summed bound below Figure 2. Left endpoints give an upper sum and right endpoints a lower sum. A finite integral bounds the lower sum. An infinite integral forces the upper sum to diverge.'},
 {slug:'integrals-improper-integrals',cell:'cell-17',match:'$a=-1$',
  zh:'对 x = t/(1 − t²) 用商法则，得 dx/dt = (1 + t²)/(1 − t²)²。换元公式中分母漏了平方。这个导数在 −1 与 1 之间为正。',
  en:'The quotient rule for x = t/(1 − t²) gives dx/dt = (1 + t²)/(1 − t²)². The denominator in the substitution formula needs a square. This derivative is positive between −1 and 1.'},
 {slug:'integrals-numeric-integrals',cell:'cell-3',match:'range(a, b, length=n)',
  zh:'n 个小区间需要 n + 1 个分点。若采用注释里的 range 写法，请用 <code>range(a, b, length=n+1)</code>。',
  en:'For n subintervals you need n + 1 points. To use the alternative in the comment, write <code>range(a, b, length=n+1)</code>.'},
 {slug:'integrals-numeric-integrals',cell:'cell-6',match:'M = Ms[Symbol(method)}',
  zh:'下面选择方法的代码末尾括号写错了。正确写法是 <code>M = Ms[Symbol(method)]</code>。已经加载 CalculusWithJulia 时可直接使用包里的 riemann。',
  en:'The method lookup below has a mismatched bracket. Write <code>M = Ms[Symbol(method)]</code>. If you have loaded CalculusWithJulia, you can use its riemann function directly.'},
 {slug:'integrals-numeric-integrals',cell:'cell-16',match:'quadgk(f, -2, 2)',
  zh:'奇次项在对称区间上积分为零，因此精确值为 4。下方的误差估计约为 1.33 × 10⁻¹⁵，实际绝对误差约为 2.66 × 10⁻¹⁵。这里的估计不能当作严格上界。',
  en:'The odd powers integrate to zero on this symmetric interval, giving an exact result of 4. The reported error estimate is about 1.33 × 10⁻¹⁵. The actual absolute error is about 2.66 × 10⁻¹⁵, so the estimate is not a rigorous upper bound.'},
 {slug:'integrals-numeric-integrals',cell:'cell-29',match:'exp(-x)*sinpi(x)',
  zh:'图 3 由 <code>exp(-x)*sinpi(x)</code> 生成，指数是 −x。随着 x 增加，振幅逐渐减小。',
  en:'Figure 3 plots <code>exp(-x)*sinpi(x)</code>. The exponent is −x, so the amplitude decreases as x increases.'},
 {slug:'odes-euler',cell:'cell-15',match:'u = euler(F, x0, xn, y0, 10)',
  zh:'图 7 的方程是 y′ = sin(xy)，欧拉法取 n = 10。每步的步长为 (2 − 0)/10 = 0.2。',
  en:'Figure 7 uses y′ = sin(xy) and n = 10 Euler steps. Each step has length (2 − 0)/10 = 0.2.'},
 {slug:'odes-euler',cell:'cell-26',match:'euler_p(x0, xn, y0, yp0, 360)',
  zh:'以线性化模型的周期 T 为准，每周期取 20 步，四个周期共需 80 步。图 16 的代码实际取 360 步，相当于每周期 90 步。',
  en:'Using the period T of the linearized model, 20 steps per period would give 80 steps over four periods. Figure 16 uses 360 steps, or 90 per period.'},
 {slug:'odes-euler',cell:'cell-31',match:'F(y, x) = y * (1-2x)',
  zh:'这是关于 y 的一阶线性方程。移项后得到 y′ + (2x − 1)y = 0，系数只依赖 x。',
  en:'This equation is first-order and linear in y. In the form y′ + (2x − 1)y = 0, its coefficient depends only on x.'},
 {slug:'odes-euler',cell:'cell-33',match:'answ = 4',
  zh:'在这段欧拉–克罗默迭代里，<code>us[i+1]</code> 是新摆角。先用它计算正弦值，再更新角速度 <code>vs[i+1]</code>。',
  en:'In this Euler–Cromer update, <code>us[i+1]</code> is the new angle. Its sine is used to update the angular velocity <code>vs[i+1]</code>.'},
 {slug:'odes-odes',cell:'cell-2',match:'f(u, t) = -r*(u - Ta)',
  zh:'温差 U 可正可负。分离变量时，对非零温差用 log|U|，零温差给出恒温解。下面的唯一性证明中，两解之差满足 W′ = −rW，所以 W(t) = W(0)e⁻ʳᵗ。',
  en:'The temperature difference U can have either sign. For nonzero U, use log|U| when separating variables. Zero gives the equilibrium solution. In the uniqueness argument below, the difference satisfies W′ = −rW, so W(t) = W(0)e⁻ʳᵗ.'},
 {slug:'odes-odes',cell:'cell-12',match:'eqnh = D2(u)(x) ~ -(k/m)*u(x)',
  zh:'若 k 为正的弹簧常数，x 是相对平衡位置的有向位移，则回复力为 −kx。章首的弹簧方程也应写成 mx″ = −kx。下面释放时的初始位移为 −a，振幅为 a。',
  en:'With positive spring constant k and signed displacement x from equilibrium, the restoring force is −kx. The spring equation at the start of the chapter should also read mx″ = −kx. The example below starts at displacement −a with amplitude a.'},
 {slug:'odes-odes',cell:'cell-30',match:'answ = 4',
  zh:'根式在闭区间两端都有值，但端点处 u = 0，原方程中的 (1 − x)/u 无定义。因此微分方程解的最大区间是 (1 − √5, 1 + √5)。',
  en:'The square root is defined at both endpoints, but there u = 0 and the expression (1 − x)/u in the differential equation is undefined. The maximal solution interval is (1 − √5, 1 + √5).'},
 {slug:'odes-odes',cell:'cell-32',match:'1 + x^2 + u(x)^2 + x^2 * u(x)^2',
  zh:'这个初值问题的解在 x = 1 处没有定义。分离变量得 arctan(y) = π/4 + x + x³/3。右端在 0 和 1 之间就达到 π/2，解在此处趋于正无穷。越过该点再代入正切公式，得到的是另一支上的值。',
  en:'The solution of this initial value problem does not reach x = 1. Separation gives arctan(y) = π/4 + x + x³/3. The right side reaches π/2 between 0 and 1, where the solution tends to positive infinity. Evaluating the tangent formula beyond that point gives a value on a different branch.'},
 {slug:'odes-odes',cell:'cell-37',match:'answ = 1',
  zh:'沿用例题的变量名，含阻力的轨迹为 <code>yᵣ</code>，参数为希腊字母 γ。求无阻力极限可用 <code>limit(yᵣ, γ =&gt; 0; dir="+")</code>。取水平初速度非零，极限曲线为抛物线。',
  en:'The example stores the trajectory with drag in <code>yᵣ</code> and uses the Greek letter γ. To let drag approach zero from above, use <code>limit(yᵣ, γ =&gt; 0; dir="+")</code>. For nonzero initial horizontal velocity the limit is a parabola.'},
 {slug:'precalc-exp-log-functions',cell:'cell-4',match:'t2, t8 = 72/2, 72/8',
  zh:'用 72 除以年利率的百分数值，得到近似翻倍年数。年利率为 8% 时，72 ÷ 8 = 9。连续复利的精确年数为 log(2) ÷ 0.08，约 8.66 年。',
  en:'Divide 72 by the annual rate expressed as a percentage, omitting the percent sign to estimate the doubling time. At 8% per year, 72 ÷ 8 gives 9 years. For continuous compounding the exact time is log(2) ÷ 0.08, about 8.66 years.'},
 {slug:'precalc-exp-log-functions',cell:'cell-5',match:'2^(n/6)',
  zh:'浮点数能表示的范围更大，但仍有上限。例如 <code>2.0^1024</code> 超出 Float64 的有限范围，结果为 <code>Inf</code>。',
  en:'Floating-point arithmetic extends the range, but overflow is still possible. For example, <code>2.0^1024</code> exceeds the finite range of Float64 and returns <code>Inf</code>.'},
 {slug:'precalc-exp-log-functions',cell:'cell-10',match:'plot(log2, 1/5, 10',
  zh:'下面的实对数换底公式要求两个底数都为正且都不等于 1。以 1 为底的指数函数是常数，没有反函数。',
  en:'In the change-of-base formula below, both bases must be positive and different from 1. The exponential with base 1 is constant and has no inverse.'},
 {slug:'precalc-inversefunctions',cell:'cell-2',match:'f(x) = 2^x',
  zh:'竖直线检验判断每个 x 是否至多对应一个 y。水平线检验判断每个 y 是否至多对应一个 x，通过后才能在值域上定义反函数。',
  en:'The vertical line test checks whether each x has at most one y. The horizontal line test checks whether each y has at most one x, so that an inverse can be defined on the range.'},
 {slug:'precalc-inversefunctions',cell:'cell-3',match:'f(x) = x^2 + 2',
  zh:'上文对 y = x² 求解时，应先写成 x = ±√y，其中 y ≥ 0。限定 x ≥ 0 后只取正根或零。图 2 又将函数上移了 2，反函数为 √(x − 2)，定义域为 [2, ∞)。',
  en:'Solving y = x² above gives x = ±√y for y ≥ 0. Restricting x to nonnegative values leaves the principal square root. Figure 2 shifts the function up by 2, so its inverse is √(x − 2) on [2, ∞).'},
 {slug:'precalc-inversefunctions',cell:'cell-6',match:'tl(x) = f(c) + 1/(2 * sqrt(2))',
  zh:'图 5 中红色切线的斜率是蓝色切线斜率的倒数。蓝线斜率为 1/(2√2)，红线斜率为 2√2。倒数公式要求原斜率非零。',
  en:'In Figure 5, the red tangent has the reciprocal of the blue tangent’s slope. The blue slope is 1/(2√2) and the red slope is 2√2. The reciprocal formula requires a nonzero slope.'},
 {slug:'precalc-inversefunctions',cell:'cell-35',match:'f1(x) = x + 𝒅/𝒄',
  zh:'分式线性变换可逆的条件是 ad − bc ≠ 0，并须排除分母为零的输入。本题的四步分解还要求 c ≠ 0。若 c = 0 且 ad ≠ 0，直接对一次函数求逆即可。',
  en:'A fractional linear transformation is invertible when ad − bc ≠ 0, with inputs that make the denominator zero excluded. This four-step decomposition also requires c ≠ 0. If c = 0 and ad ≠ 0, invert the affine function directly.'},
 {slug:'derivatives-linearization',cell:'cell-7',match:'f(x) = log(1 + x)',
  zh:'图 3 的图例应为 log(1 + x)。这条曲线和图 2 的正弦曲线在原点有同一条切线 y = x。',
  en:'The legend in Figure 3 should read log(1 + x). This curve and the sine curve in Figure 2 share the tangent y = x at the origin.'},
 {slug:'derivatives-linearization',cell:'cell-21',match:'(1000 - approx₀)/approx₀',
  zh:'线性估计为 1030 立方厘米，即 1.03 升。若以 1 升的目标容积为基准，应计算 (1030 − 1000)/1000 = 3%。下方的负值表示目标比估算值小多少，分母是估算值。',
  en:'The linear estimate is 1030 cm³, or 1.03 liters. Relative to the one-liter target the increase is (1030 − 1000)/1000 = 3%. The negative value below measures how far the target falls short of the estimate, using the estimate as the denominator.'},
 {slug:'derivatives-linearization',cell:'cell-22',match:'rₑ = 6417',
  zh:'若以实际半径 rₐ 为基准，体积相对变化的一阶近似为 3Δᵣ/rₐ，约 1.83%。下方代码用的是估计半径 rₑ。紧接着的单摆例题中，摆球有质量，忽略的是摆杆的质量。',
  en:'Relative to the actual radius rₐ, the first-order estimate of the fractional change in volume is 3Δᵣ/rₐ, about 1.83%. The code below uses the estimated radius rₑ. In the pendulum example that follows, the bob has mass and the rod is treated as massless.'},
 {slug:'derivatives-linearization',cell:'cell-29',match:'x = Dual(0, 1)',
  zh:'这里在 0 处求正弦。<code>Dual(0, 1)</code> 的第二个参数是自变量对自身的导数。常量的导数取 0。于是 <code>sin(x)</code> 的两项分别是 sin(0) = 0 和 cos(0) × 1 = 1。',
  en:'Here sine is evaluated at 0. The second argument of <code>Dual(0, 1)</code> is the derivative of the variable with respect to itself. A constant has derivative 0. The two components of <code>sin(x)</code> are sin(0) = 0 and cos(0) × 1 = 1.'},
 {slug:'precalc-transformations',cell:'cell-16',match:'over(2) |&gt; scale(1/3)',
  zh:'图 8 的 <code>scale(1/3)</code> 用 x/3 替换 x，横向宽度变为原来的 3 倍。平移后的峰顶因此从 x = 2 移到 x = 6。',
  en:'In Figure 8, <code>scale(1/3)</code> replaces x with x/3, tripling the width of the graph. This moves the peak of the shifted function from x = 2 to x = 6.'},
 {slug:'precalc-transformations',cell:'cell-21',match:'c = 80',
  zh:'这里的程序把 2015 年 1 月 1 日记为第 1 天，所以 3 月 21 日和 9 月 23 日分别为第 80 和 266 天。若从 0 计数，应同时改成 79 和 265，两日的间隔不变。',
  en:'The code counts January 1, 2015 as day 1, so March 21 and September 23 are days 80 and 266. If January 1 is day 0, use 79 and 265 respectively. The interval stays the same.'},
 {slug:'precalc-transformations',cell:'cell-24',match:'bodymass = [3701, 4733, 5076]',
  zh:'图 13 的星形大小表示体重。第二只企鹅的体重在表 2 中为 3733，在绘图代码中为 4733。两者给出的缩放因子分别为 1 和 2。要复现这段绘图代码的结果，请取后者。',
  en:'In Figure 13 the star size represents body mass. The second penguin has a mass of 3733 in Table 2 and 4733 in the plot code. These yield scale factors of 1 and 2 respectively. Use the latter value to reproduce the plot code.'},
 {slug:'precalc-polynomials-package',cell:'cell-27',match:'abc[b]((xs .=&gt; [1,2,3])',
  zh:'一次项系数 b 漏了负号。经过 (1, 3)、(2, 1)、(3, 2) 的多项式是 p(x) = 1.5x² − 6.5x + 8。代入三个横坐标即可验算。',
  en:'The coefficient b is missing a minus sign. The polynomial through (1, 3), (2, 1) and (3, 2) is p(x) = 1.5x² − 6.5x + 8. Substitute the three x values to check.'},
 {slug:'alternatives-sciml',cell:'cell-9',match:'234.726 ns',
  zh:'看下面两次计时，NonlinearSolve 用了 234.726 纳秒，Roots 用了 63.121 纳秒。后者在这次记录中耗时更短。两者停止条件不同，不能据此断定哪个包通常更快。',
  en:'The recorded times below are 234.726 ns for NonlinearSolve and 63.121 ns for Roots. Roots took less time in this run. The stopping criteria differ, so this comparison cannot establish which package is generally faster.'},
 {slug:'alternatives-sciml',cell:'cell-14',match:'nextfloat(an[]) == ar',
  zh:'第一个输出是 false。这里的检验没有证实 ar 是 an[] 的下一个浮点数。后两项输出给出了各自的残差。',
  en:'The first result is false. This check does not establish that ar is the next floating-point value above an[]. The other two results are the residuals.'},
 {slug:'alternatives-sciml',cell:'cell-22',match:'op = Dict(x =&gt; 1.5, α =&gt; 1.0)',
  zh:'本例实际使用的初值是 x = 1.5，参数是 α = 1.0。',
  en:'The example uses x = 1.5 as the initial guess and α = 1.0 as the parameter.'},
 {slug:'alternatives-sciml',cell:'cell-30',match:'soln.objective',
  zh:'下方代码从 <code>soln.objective</code> 读取目标函数值。目标函数取面积的相反数，所以 −39.0625 对应的最大面积为 39.0625。',
  en:'The code reads the objective value from <code>soln.objective</code>. The objective is the negative of the area, so −39.0625 corresponds to a maximum area of 39.0625.'},
 {slug:'alternatives-sciml',cell:'cell-56',match:'vol_sphere(2)',
  zh:'换成极坐标后仍要保留前面的系数 2。这里的积分只算了上半球。半径为 2 时，上半球体积为 16π/3，整个球的体积为 32π/3。',
  en:'Keep the factor of 2 when changing to polar coordinates. The integral below covers only the upper hemisphere. At radius 2 its volume is 16π/3, so the whole sphere has volume 32π/3.'},
 {slug:'alternatives-sciml',cell:'cell-57',match:'function G(uv)',
  zh:'旋转公式中多了一个逗号。第二个坐标是 u sin(α) + v cos(α)，与下方代码一致。',
  en:'The rotation formula has an extra comma. Its second coordinate is u sin(α) + v cos(α), as in the code below.'},
 {slug:'alternatives-symbolics',cell:'cell-11',match:'typeof(sin(x))',
  zh:'本版示例中，加法、乘法和正弦表达式打印出的 Julia 类型相同。要查看它们各自调用的运算，可用下文的 <code>operation</code>。',
  en:'In this edition the sum, product and sine expression print the same Julia type. Use <code>operation</code>, introduced below, to identify each operation.'},
 {slug:'alternatives-symbolics',cell:'cell-18',match:'symtype(x / x^2)',
  zh:'看下方输出的最后两项。<code>x/x</code> 的推断类型是 Int64，<code>x / x^2</code> 的推断类型是 Real。',
  en:'Read the last two entries in the output below. The inferred type is Int64 for <code>x/x</code> and Real for <code>x / x^2</code>.'},
 {slug:'alternatives-symbolics',cell:'cell-46',match:'vcat(r, [d[k]',
  zh:'字典中键 1 对应的值已经是常数项 a₀。这里用 <code>vcat</code> 把余项 0 放在了最前面，因此 12 个输出里只有后 11 个是这个十次多项式的系数。',
  en:'The entry for key 1 already holds the constant term a₀. Here <code>vcat</code> puts the zero remainder first. The last 11 of the 12 entries are the coefficients of this degree-10 polynomial.'},
 {slug:'alternatives-symbolics',cell:'cell-80',match:'integrate(ex, x, RischMethod())',
  zh:'下方两种方法都给出了原函数。里施法的结果减去规则法的结果等于常数 −1/24。对任一结果求导，都得到 cos(5x) sin(x)。',
  en:'Both methods below return antiderivatives. The Risch result minus the rule-based result is the constant −1/24. Differentiating either gives cos(5x) sin(x).'},
 {slug:'integrals-integration-by-parts',cell:'cell-5',match:'integrate(cos(x)^10, x)',
  zh:'上文降幂到一次时，余弦的原函数应为 sin(x) + C。对 sin(x) 求导即可得到 cos(x)。',
  en:'When the reduction reaches the first power, the antiderivative of cos(x) is sin(x) + C. Differentiate sin(x) to check the sign.'},
 {slug:'integrals-integration-by-parts',cell:'cell-6',match:'ti, tj = pi/3, pi/3+0.1',
  zh:'图 2 的绘图代码取角度步长 0.1 弧度，矩形高度为 sin(tⱼ)。下文的黎曼和示例取步长 π/8，高度为 sin(tᵢ)。',
  en:'The code for Figure 2 uses a step of 0.1 radians and a rectangle of height sin(tⱼ). The Riemann sum example below uses a step of π/8 and height sin(tᵢ).'},
 {slug:'integrals-integration-by-parts',cell:'cell-10',match:'quadgk(xy′, 0, 2pi)',
  zh:'图 3 的曲线从 (1, 0) 走到 (1, −2π)。下方的 38.2001 是沿整段曲线的积分 ∫x dy。若沿 x = 1 竖直返回起点，须再加 2π 才得到这条闭合路径围成的面积。若只求曲线与横轴围成的面积，积分应在曲线再次与横轴相交时结束。',
  en:'The curve in Figure 3 runs from (1, 0) to (1, −2π). The value 38.2001 below is the integral ∫x dy along the full arc. Closing the path vertically along x = 1 adds 2π to that integral. For the area bounded by the curve and the x-axis alone, stop at the next crossing of the x-axis.'},
 {slug:'derivatives-lhospitals-rule',cell:'cell-7',match:'function lhopitals_picture_graph(n)',
  zh:'这里用的是 0/0 型法则。设 x 从右侧趋于 c 时 f(x) 和 g(x) 都趋于 0，两函数在 (c, b) 内可导且 g′(x) 处处非零。若 f′(x)/g′(x) 的右极限为 L，则 f(x)/g(x) 的右极限也为 L。证明中除以 g′(ξ) 正用到了非零条件。',
  en:'For the 0/0 rule, assume f(x) and g(x) both tend to 0 as x approaches c from the right. Both functions must be differentiable on (c, b), with g′(x) nonzero throughout. If f′(x)/g′(x) tends to L from the right, so does f(x)/g(x). The proof uses the nonzero condition when dividing by g′(ξ).'},
 {slug:'derivatives-lhospitals-rule',cell:'cell-13',match:'limit(u(x)/v(x), x =&gt; oo)',
  zh:'上例中，充分大的 x 满足 u(x)/v(x) = exp(−sin x)。沿 x = π/2 + 2nπ 和 x = 3π/2 + 2nπ，原商分别取 1/e 和 e，故没有极限。分母导数在这两列上都等于零，不能直接使用洛必达法则。',
  en:'For all sufficiently large x, u(x)/v(x) = exp(−sin x). At x = π/2 + 2nπ and x = 3π/2 + 2nπ the ratio is 1/e and e, respectively, so it has no limit. The denominator derivative vanishes along both sequences, preventing direct application of the rule.'},
 {slug:'derivatives-lhospitals-rule',cell:'cell-14',match:'lh_choices = [',
  zh:'上文列举的幂指型未定式应包括 0⁰、1^∞ 和 ∞⁰。正底数和指数都趋于正无穷时，幂必然趋于正无穷。',
  en:'The indeterminate power forms are 0⁰, 1^∞ and ∞⁰. If both the base and the exponent tend to positive infinity, the power also tends to positive infinity.'},
 {slug:'basics-logical-expressions',cell:'cell-19',match:'(x - 5 &lt; -7) || (x - 5 &gt; 7)',
  zh:'Julia 的按位与 <code>&amp;</code> 和乘法同级，按位或 <code>|</code> 和加法同级。下面用到的短路或 <code>||</code> 优先级低于比较运算。',
  en:'In Julia, bitwise AND <code>&amp;</code> has the precedence of multiplication. Bitwise OR <code>|</code> has the precedence of addition. The short-circuit OR <code>||</code> below has lower precedence than comparisons.'},
 {slug:'basics-logical-expressions',cell:'cell-43',match:'Inf &lt; 3.0',
  zh:'请分别计算每个选项里的两条比较，找出两条比较都返回 false 的选项。若把两条比较先做逻辑与，两个选项都会得到 false。',
  en:'Evaluate each comparison separately and pick the option where both comparisons return false. Combining each pair with logical AND would give false for both options.'},
 {slug:'odes-differential-equations',cell:'cell-6',match:'p = (k=1/2, b=2)',
  zh:'图 3 的代码设 k = 1/2，图注写的是 k = 1/3。与图 2 的代码相比，这一段同时改变了两个参数。',
  en:'The code for Figure 3 sets k = 1/2. The caption gives k = 1/3. Compared with the code for Figure 2, both parameters changed.'},
 {slug:'odes-differential-equations',cell:'cell-16',match:'p = (g=9.8, γ=1/4)',
  zh:'上文写作 k 的阻力系数在轨迹方程代码中记作 γ。图 8 取 γ = 1/4。',
  en:'The trajectory code calls the drag coefficient γ. The preceding paragraph calls it k. Figure 8 uses γ = 1/4.'},
 {slug:'derivatives-curve-sketching',cell:'cell-14',match:'170 * sin(2*pi*60*t)',
  zh:'图 8 和图 9 中的 V(t) 表示插座两端的交流电压。峰值为 170 伏，有效值为 170/√2 伏，约合 120 伏。',
  en:'V(t) in Figures 8 and 9 represents the AC voltage across the outlet. Its peak is 170 volts and its root mean square value is 170/√2 volts, about 120 volts.'},
 {slug:'derivatives-curve-sketching',cell:'cell-19',match:'plot(ex, 50, 300)',
  zh:'图 10 的绘图范围是 [50, 300]，其中包含 x = 100e 处的极大值。后文使用更大范围 [75, 1500] 的是图 11。',
  en:'Figure 10 uses [50, 300], which includes the maximum at x = 100e. The wider interval [75, 1500] belongs to Figure 11.'},
 {slug:'derivatives-curve-sketching',cell:'cell-33',match:'plot(f, -1, 2.5, legend=false)',
  zh:'图 13 的代码使用区间 [−1, 2.5]。按图注写的上界 1.25 绘制，就看不到 x = 2 处的零点。',
  en:'The code for Figure 13 uses [−1, 2.5]. The upper bound of 1.25 printed in the caption would hide the root at x = 2.'},
 {slug:'derivatives-curve-sketching',cell:'cell-40',match:'answer = 2',
  zh:'这里加密采样是为了减小直线插值误差。对二阶连续可导的函数，在长度为 h 的区间上，误差上界为 h² max|f″|/8。曲率还取决于斜率，公式为 |f″|/(1 + f′²)^(3/2)。',
  en:'Finer sampling helps control linear interpolation error. For a twice continuously differentiable function on an interval of length h, the error is at most h² max|f″|/8. Curvature also depends on slope and equals |f″|/(1 + f′²)^(3/2).'},
 {slug:'integrals-twelve-qs',cell:'cell-15',match:'scatter!(p, [-1/(4a₀)], [1],',
  zh:'图 6 把菱形标在高度 1。将图中的 a = 7/8 代入下方的形心积分，得到纵坐标 2791/3136 ≈ 0.890。',
  en:'Figure 6 places the diamond at height 1. With a = 7/8 as in the figure, the centroid integral below gives a height of 2791/3136 ≈ 0.890.'},
 {slug:'integrals-twelve-qs',cell:'cell-20',match:'mid = a₀/2 + q₀/2',
  zh:'图 8 标出了弦 PQ 的中点。它的横坐标是 −1/(4a)，纵坐标是两端点高度的平均值，比图注提到的纵截距大 1/(8a²)。',
  en:'Figure 8 marks the midpoint of chord PQ at x = −1/(4a). Its height is the mean of the endpoint heights, which exceeds the y-intercept mentioned in the caption by 1/(8a²).'},
 {slug:'alternatives-plotly-plotting',cell:'cell-3',match:'var trace1 = {',
  zh:'这段 JavaScript 用花括号创建对象，用方括号创建数组。若要得到可传给 JSON 解析器的文本，可在执行这段代码后调用 <code>JSON.stringify(trace1)</code>。',
  en:'This JavaScript example uses braces for an object and brackets for arrays. After running it, call <code>JSON.stringify(trace1)</code> to produce text that a JSON parser can read.'},
 {slug:'alternatives-plotly-plotting',cell:'cell-20',match:'type="scatter", mode="line"',
  zh:'第一个数据系列绘制矩形轮廓。Plotly 的折线模式写作 <code>mode="lines"</code>，末尾有 s。',
  en:'The first trace draws the outline of a rectangle. Use <code>mode="lines"</code> with a final s to draw it as a line in Plotly.'},
 {slug:'alternatives-plotly-plotting',cell:'cell-27',match:'vs = range(0, pi, length=25)',
  zh:'这里的方位角只从 0 变到 π，图中只会出现半个环面。要画完整环面，可用 <code>vs = range(0, 2pi, length=49)</code> 保持原来的角度步长。',
  en:'The azimuth runs from 0 to π, so the plot covers half the torus. Use <code>vs = range(0, 2pi, length=49)</code> to draw the full torus at the same angular spacing.'},
 {slug:'integrals-mean-value-theorem',cell:'cell-6',match:'v_0 t + a',
  zh:'第一项中，代入上下限前的原函数是 v₀u + au²/2。对 u 从 0 到 t 积分，位移为 v₀t + at²/2 = t(v₀ + vₜ)/2。速度始终非负时，这也是路程。',
  en:'In the first choice the antiderivative is v₀u + au²/2. Evaluating it from 0 to t gives the displacement v₀t + at²/2 = t(v₀ + vₜ)/2. This also gives the distance traveled if the velocity stays nonnegative.'},
 {slug:'integrals-partial-fractions',cell:'cell-7',match:'integrate(A*x/((a*x)^2 + 1)^4, x)',
  zh:'上文配方时，平移不改变二次项系数。若 a ≠ 0，取 d = b/(2a)，则 a(x−d)² + b(x−d) + c = ax² + c − b²/(4a)。',
  en:'In the preceding calculation, shifting the variable leaves the leading coefficient unchanged. For a ≠ 0, set d = b/(2a). Then a(x−d)² + b(x−d) + c = ax² + c − b²/(4a).'},
 {slug:'integrals-partial-fractions',cell:'cell-27',match:'x - 2\\\\alpha x',
  zh:'第一项漏写了首项的平方。实数 x、α、β 对应的两个共轭因子的积是 (x−α)² + β² = x² − 2αx + α² + β²。',
  en:'The first choice drops the square on x. For real x, α and β the conjugate factors multiply to (x−α)² + β² = x² − 2αx + α² + β².'},
 {slug:'integrals-area-between-curves',cell:'cell-70',match:'ys = [0, 1.2, 2, 3]',
  zh:'题面第二个顶点是 (1, 1/2)，原代码写成 (1, 1.2)。沿竖直对角线分成两个三角形，高均为 1。按题面面积为 5/2，按代码为 1.8。',
  en:'The second vertex is (1, 1/2) in the question and (1, 1.2) in the code. The vertical diagonal divides the polygon into two triangles of height 1. The areas are 5/2 for the question and 1.8 for the code.'},
 {slug:'limits-continuity',cell:'cell-18',match:'f(2.00001)',
  zh:'这个单元用邻近点作近似。x≠2 时约去 x−2 得 x+2，因此保持连续所需的精确值是 4。',
  en:'This cell samples a nearby point. Cancelling x−2 for x≠2 gives x+2, so the exact value for continuity is 4.'},
 {slug:'basics-numbers-types',cell:'cell-52',match:'bitstring(2.0^(-1023))[2:12], bitstring(2.0^(1024))[2:12]',
  zh:'Float64 正规数的无偏指数为 −1022 至 1023。指数域全零表示零或次正规数，全一表示无穷或 NaN。下例的 2⁻¹⁰²³ 是次正规数，2¹⁰²⁴ 在默认舍入下溢出为正无穷。题目中的 x 是 11 位全一的编码值 2047。',
  en:'Normal Float64 values have unbiased exponents from −1022 to 1023. An all-zero exponent field encodes zero or a subnormal, and all ones indicates infinity or NaN. Here 2⁻¹⁰²³ is subnormal and 2¹⁰²⁴ overflows to positive infinity under default rounding. The requested x is the all-ones field value 2047.'},
 {slug:'basics-calculator',cell:'cell-35',match:'2 * (pi/2) * pi',
  zh:'第二项代码计算的是 π²。上文提出的第一种读法是 <code>2 * (pi^2) * pi</code>，即 2π³ ≈ 62.01255。Julia 对原表达式的读法仍与第四项相同。',
  en:'The second entry evaluates to π². The first alternative in the text is <code>2 * (pi^2) * pi</code>, or 2π³ ≈ 62.01255. Julia still interprets the original expression as the fourth entry.'},
 {slug:'basics-calculator',cell:'cell-23',match:'(60 - 50) / 60 * 100',
  zh:'题面现价为 55 美元，降幅应以原价为分母，(60 − 55) / 60 = 1/12，约为 8.33%。下方两段原书代码都使用了 50 美元，第二段还改用了现价作分母。',
  en:'The question gives a new price of $55. Relative to the original price the decrease is (60 − 55) / 60 = 1/12, about 8.33%. Both code cells below use $50. The second also divides by the new price.'},
 {slug:'basics-logical-expressions',cell:'cell-18',match:'!(A &amp;&amp; B) == !A || !B',
  zh:'Julia 先比较相等性，再做逻辑或。直接验证德摩根律时请写 <code>!(A &amp;&amp; B) == (!A || !B)</code>，并检查四种布尔组合。',
  en:'Julia compares for equality before logical OR. To compare the two sides of De Morgan’s law directly, use <code>!(A &amp;&amp; B) == (!A || !B)</code> and check all four Boolean pairs.'}
];

export function sourceHTML(page: BookPage, lang: 'zh'|'en') {
  const html = readFileSync('books/julia/'+lang+'/'+page.slug+'.html','utf8').replaceAll('\r\n','\n');
  if (createHash('sha256').update(html).digest('hex') !== page[lang].sha256) throw Error('Source changed '+page.file);
  return html;
}

// Keep TeX available for copy/search and ship accessible, static MathML.
export function renderBody(page: BookPage, lang: 'zh'|'en', prefix='') {
  let count = 0;
  const label = lang === 'en' ? 'Julia source' : 'Julia 源码';
  // Keep results and illustrations in the text, including with scripting disabled.
  const source=sourceHTML(page,lang);
  let html = annotate(source).replace(
    /(<div class="code-cell" id="cell-\d+">)(<pre class="julia" [^>]+>[\s\S]*?<\/pre>)/g,
    '$1<details><summary>'+label+'</summary>$2</details>');
  html = html.replace(/(<p id="para-1"><a href="\.\.\/common-code\/">[^<]+<\/a><\/p>)\s*(<p id="para-2">(?:本节使用以下附加包：|This section uses these add-on packages:)<\/p>)\s*(<div class="code-cell" id="cell-1"><details><summary>[^<]+<\/summary>)/,
    (_,link,description,cell)=>cell.replace(/<summary>.*<\/summary>/,
      '<summary>'+(lang==='en'?'Julia setup':'Julia 环境与依赖')+'</summary>')+link+description);
  html=html.replace(/<div class="code-cell" id="(cell-\d+)">/g,(marker,id)=>{
    const key=page.slug+'#'+id;
    const item=checkpoints[key as keyof typeof checkpoints];
    if(!item)return marker;
    const note=item[lang].replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
    return marker.slice(0,-1)+' data-checkpoint="'+item.index+'" data-concept="'+item.concept+'" data-guidance="'+note+'">';
  });
  for(const fix of corrections){
    if(page.slug!==fix.slug)continue;
    const marker='<div class="code-cell" id="'+fix.cell+'">';
    const cell=source.split(marker)[1]?.split('</div>')[0];
    if(!cell?.includes(fix.match)||!html.includes(marker))throw Error('Recheck erratum '+page.slug+'#'+fix.cell);
    if(fix.slug==='integrals-area-between-curves'&&
       !source.split(marker)[0].split('<h5').at(-1)?.includes('P_2 = (1, 1/2)'))throw Error('Recheck polygon vertices');
    if(fix.cell==='cell-23'&&(!source.includes(lang==='en'?'60 dollars is now 55 dollars':'60 美元的药现在卖 55 美元')||
       !source.split('id="cell-24"')[1]?.split('</div>')[0].includes('(60 - 50)/50 * 100')))throw Error('Recheck discount example');
    const note='<aside role="note" id="erratum-'+fix.cell+'"><strong>Matsh · '+(lang==='en'?'Correction':'勘误')+'</strong>　'+fix[lang]+'</aside>';
    html=html.replace(marker,()=>note+marker);
  }
  // Two source badges became empty anchors when the artwork was replaced by attribution links.
  html=html.replace(/<a href="(https:\/\/mybinder\.org\/v2\/[^"]+)"><\/a>/g,
    '<a href="$1">'+(lang==='en'?'Open Binder':'打开 Binder')+' ↗</a> · ');
  if (prefix) html = html.replace(/( id="| href="#)/g, '$1'+prefix);
  html = html.replace(/<span id="([^"]+)" class="math (inline|display)">([\s\S]*?)<\/span>/g,
    (_, id:string, mode:string, encoded:string) => {
      const node=parseFragment(encoded).childNodes[0];
      if (!node || !('value' in node)) throw Error(page.file+' '+id);
      const tex=node.value;
      const math = katex.renderToString(tex,{displayMode:mode==='display',output:'mathml',strict:'ignore',trust:false,throwOnError:true});
      count++;
      const expr=formula(tex).expression;
      const data=expr&&!id.includes('math-note-')?' data-expression="'+expr+'"':'';
      return '<a class="formula '+mode+'"'+data+' href="#'+id+'" id="'+id+'" title="'+encoded.replaceAll('"','&quot;')+'">'+math+'</a>';
    });
  if(count!==page[lang].formulas)throw Error('Formula loss '+page.file+' '+count);
  return insert(html,page.slug,lang==='en',prefix);
}
