import type { Experiment } from '@/lib/types';
import { riemann, derivative, simpson, newton, taylorCoeffs } from '@/math/calculus';
import { fmt } from '@/visualizations/svg';

// Core vertical slice. Each entry is fully data-driven: bilingual text, real
// computed visuals, a readout from the tested math layer, a faithful Julia
// snippet, and a citation to the actual upstream chapter.

const x2 = (x: number) => x * x;

export default [
  {
    id: 'secant-to-tangent',
    chapterId: 'derivatives/derivatives',
    part: 'P0',
    title: { en: 'Secant line → tangent line', zh: '割线逼近切线' },
    summary: {
      en: 'Slide the two points together and watch the secant slope approach the tangent slope.',
      zh: '把两个点逐渐靠拢，观察割线斜率如何逼近切线斜率。',
    },
    concept: {
      en: 'The slope of a secant line through $(a,f(a))$ and $(b,f(b))$ is the difference quotient. Letting $b\\to a$ gives the derivative, the slope of the tangent line.',
      zh: '过点 $(a,f(a))$ 与 $(b,f(b))$ 的割线斜率即差商。令 $b\\to a$ 便得到导数，也就是切线的斜率。',
    },
    formula: '\\displaystyle f\'(a)=\\lim_{b\\to a}\\frac{f(b)-f(a)}{b-a}',
    derivation: {
      en: 'For $f(x)=x^2$ the difference quotient is $\\frac{b^2-a^2}{b-a}=a+b$, which tends to $2a$ as $b\\to a$. This is the derivative $f\'(a)=2a$.',
      zh: '对 $f(x)=x^2$，差商为 $\\frac{b^2-a^2}{b-a}=a+b$，当 $b\\to a$ 时趋于 $2a$，即导数 $f\'(a)=2a$。',
    },
    julia: "# Calculus.jl 提供差商与导数\nusing Calculus\nf(x) = x^2\n(a, b) = (1.0, 1.5)\n(b - a == 0) ? NaN : (f(b) - f(a)) / (b - a)   # 割线斜率\nD(f)(a)                                          # 导数 f'(1) = 2",
    source: { file: 'derivatives/derivatives.qmd', section: 'The slope of the secant line' },
    viz: {
      kind: 'function2d',
      xMin: -1, xMax: 4, yMin: -1, yMax: 10,
      curves: [{ fn: (x) => x2(x), color: '#1a6fb0', legend: true, label: { en: 'f(x)=x²', zh: 'f(x)=x²' } }],
      sliders: [
        { key: 'a', label: { en: 'a', zh: 'a' }, min: -1, max: 3.5, step: 0.1, value: 1 },
        { key: 'b', label: { en: 'b', zh: 'b' }, min: -0.5, max: 4, step: 0.1, value: 2.5 },
      ],
      overlays: [
        { kind: 'secant', fromKey: 'a', toKey: 'b', curveIndex: 0 },
        { kind: 'tangent', fromKey: 'a', curveIndex: 0 },
      ],
    },
    readout: (p) => {
      const sec = p.b !== p.a ? (x2(p.b) - x2(p.a)) / (p.b - p.a) : NaN;
      const tan = derivative(x2, p.a);
      const gap = Number.isFinite(sec) ? sec - tan : NaN;
      return [
        { label: '割线斜率 / secant (approx)', value: fmt(sec) },
        { label: '切线斜率 f′(a) / tangent (exact)', value: fmt(tan) },
        { label: 'b − a', value: fmt(p.b - p.a) },
        { label: '逼近误差 / secant−tangent', value: fmt(gap) },
      ];
    },
    checks: [
      { en: 'Difference quotient equals a+b exactly for f(x)=x², so secant−tangent = b−a → 0.', zh: '对 f(x)=x²，差商精确等于 a+b，因此割线−切线 = b−a → 0。' },
      { en: 'Caveat: bringing b→a improves the slope, but a general f evaluated numerically would eventually lose accuracy as b−a underflows; here f is exact so no such floor.', zh: '提醒：b→a 会让斜率更准，但一般函数用数值差商时 b−a 过小反而会因舍入而失准；此处 f 精确，无此下限。' },
    ],
    exercise: {
      prompt: { en: 'Set a=1. As b approaches 1, the secant slope approaches which number, and what is it for b=1.1?', zh: '设 a=1。当 b 趋近 1 时割线斜率趋近哪个数？b=1.1 时又等于多少？' },
      answer: { en: 'It approaches f′(1)=2. For b=1.1 the secant slope is a+b=2.1.', zh: '趋近 f′(1)=2；b=1.1 时割线斜率为 a+b=2.1。' },
    },
  },

  {
    id: 'riemann-sums',
    chapterId: 'integrals/area',
    part: 'P0',
    title: { en: 'Riemann sums & area', zh: '黎曼和与面积' },
    summary: {
      en: 'Increase the number of rectangles and see the approximation converge to the true area.',
      zh: '增加矩形个数，观察近似值收敛到真实面积。',
    },
    concept: {
      en: 'The definite integral is the limit of Riemann sums $\\sum f(x_i^*)\\,\\Delta x$. The midpoint rule converges as $O(1/n^2)$.',
      zh: '定积分是黎曼和 $\\sum f(x_i^*)\\,\\Delta x$ 的极限。中点法以 $O(1/n^2)$ 收敛。',
    },
    formula: '\\displaystyle \\int_a^b f(x)\\,dx=\\lim_{n\\to\\infty}\\sum_{i=1}^{n} f(x_i^*)\\,\\Delta x',
    derivation: {
      en: '$\\int_0^2 x^2\\,dx=\\tfrac{8}{3}$. With $n$ midpoint panels the error shrinks like $1/n^2$.',
      zh: '$\\int_0^2 x^2\\,dx=\\tfrac{8}{3}$。使用 $n$ 个中点小区间时，误差按 $1/n^2$ 缩小。',
    },
    julia: 'using Calculus\nf(x) = x^2\nn = 20\na, b = 0, 2\nh = (b - a) / n\nmid = sum(f.(a .+ (0.5:1:n) .* h)) * h   # 中点黎曼和\nintegrate(f, a, b)                         # 8/3',
    source: { file: 'integrals/area.qmd', section: 'Approximating areas' },
    viz: {
      kind: 'function2d',
      xMin: 0, xMax: 2, yMin: 0, yMax: 4.5,
      curves: [{ fn: (x) => x2(x), color: '#1a6fb0', legend: true, label: { en: 'f(x)=x²', zh: 'f(x)=x²' } }],
      sliders: [{ key: 'n', label: { en: 'n', zh: 'n（个数）' }, min: 1, max: 80, step: 1, value: 8 }],
      overlays: [{ kind: 'riemann', fromKey: 'a', toKey: 'b', curveIndex: 0, count: 'n', n: 8 }],
    },
    readout: (p) => {
      const approx = riemann(x2, 0, 2, Math.round(p.n), 'mid');
      const exact = 8 / 3;
      const abs = Math.abs(approx - exact);
      return [
        { label: '中点和 / midpoint sum', value: fmt(approx) },
        { label: '精确值 / exact (8/3)', value: fmt(exact) },
        { label: '绝对误差 / abs err', value: fmt(abs) },
        { label: '相对误差 / rel err', value: fmt(abs / exact) },
      ];
    },
    checks: [
      { en: 'Midpoint sum of x² on [0,2] → 8/3; error shrinks like 1/n² (halving the step quarters the error).', zh: 'x² 在 [0,2] 的中点和趋于 8/3；误差按 1/n² 缩小（步长减半，误差约为四分之一）。' },
      { en: 'Failure case: the same rule on a sharply peaked or discontinuous integrand converges slowly and can under-resolve spikes between panels — refine n before trusting the area.', zh: '反例：同一方法对尖峰或不连续被积函数收敛缓慢，可能漏掉小区间内的尖峰——相信面积前先增大 n。' },
    ],
    exercise: {
      prompt: { en: 'With n=8, what does the midpoint estimate give for ∫₀² x² dx, and how many panels are needed for the absolute error to drop below 1e-3?', zh: '取 n=8 时，∫₀² x² dx 的中点估计是多少？要让绝对误差小于 1e-3，需要多少个小区间？' },
      answer: { en: 'n=8 gives ≈2.671875 (error ≈2.45e-2). Since error ≈ 1/(6n²) for x² on [0,2], n≥21 pushes it below 1e-3.', zh: 'n=8 约为 2.671875（误差 ≈2.45e-2）。对 x² 在 [0,2]，误差约 1/(6n²)，故 n≥21 可降到 1e-3 以下。' },
    },
  },

  {
    id: 'newtons-method',
    chapterId: 'derivatives/newtons-method',
    part: 'P0',
    title: { en: "Newton's method", zh: '牛顿迭代法' },
    summary: {
      en: 'Drag the starting point x₀ through the book’s own example x⁵ − x − 1.',
      zh: '拖动起点 x₀，演示原书中的例子 x⁵ − x − 1。',
    },
    concept: {
      en: 'Newton’s method iterates $x_{n+1}=x_n-\\frac{f(x_n)}{f\'(x_n)}$. Convergence depends on the initial guess.',
      zh: '牛顿法迭代 $x_{n+1}=x_n-\\frac{f(x_n)}{f\'(x_n)}$。是否收敛取决于初值选取。',
    },
    formula: 'x_{n+1}=x_n-\\frac{f(x_n)}{f\'(x_n)}',
    derivation: {
      en: 'For $f(x)=x^5-x-1$, the derivative is $f\'(x)=5x^4-1$ (power rule: $5x^{5-1}-1$). The real root is $x^*\\approx 1.16730$. *Erratum:* the original textbook\'s JSXGraph listing (and this page\'s earlier version) wrote $f\'(x)=4x^4-1$; that is incorrect. Newton still *appears* to converge with the wrong slope because a true root is a fixed point of $x-f/f\'$ for any nonzero $f\'$ — but the iterate trajectory $0.85\\to1.72\\to1.43\\to1.25\\to1.18\\to\\cdots$ shown here uses the correct derivative.',
      zh: '对 $f(x)=x^5-x-1$，其导数为 $f\'(x)=5x^4-1$（幂法则：$5x^{5-1}-1$）。实根为 $x^*\\approx 1.16730$。*勘误：* 原书 JSXGraph 程序（以及本页早期版本）曾将 $f\'(x)$ 误写为 $4x^4-1$，这是错误的。用错误的斜率时牛顿法看似仍会收敛，是因为只要 $f\'\\neq 0$，真实根都是迭代 $x-f/f\'$ 的不动点——但此处展示的迭代轨迹 $0.85\\to1.72\\to1.43\\to1.25\\to1.18\\to\\cdots$ 使用的是正确导数。',
    },
    julia: 'f(x)  = x^5 - x - 1\nfp(x) = 5x^4 - 1        # power rule; the book\'s figure had an erratum (4x^4 - 1)\nx = 0.85\nxs = [x]\nfor i in 1:8\n    global x = x - f(x)/fp(x)\n    push!(xs, x)\nend\nx, f(x)   # ≈ 1.1673039782614187, ~0',
    source: { file: 'derivatives/newtons_method.qmd', section: "Newton's method" },
    viz: {
      kind: 'function2d',
      xMin: -1.6, xMax: 1.8, yMin: -5, yMax: 5,
      curves: [{ fn: (x) => x ** 5 - x - 1, color: '#1a6fb0', legend: true, label: { en: 'x⁵−x−1', zh: 'x⁵−x−1' } }],
      sliders: [{ key: 'x0', label: { en: 'x₀', zh: 'x₀' }, min: -1.5, max: 1.7, step: 0.01, value: 0.85 }],
      overlays: [{ kind: 'newtonSteps', fromKey: 'x0', curveIndex: 0, count: 5 }],
    },
    readout: (p) => {
      const { xs, root, converged } = newton((x) => x ** 5 - x - 1, (x) => 5 * x ** 4 - 1, p.x0, 12);
      const traj = xs.slice(0, 6).map((v) => fmt(v, 5)).join(' → ');
      return [
        { label: '迭代次数 / iters', value: String(xs.length - 1) },
        { label: 'x* ', value: fmt(root ?? NaN) },
        { label: 'f(x*)', value: fmt(root !== undefined ? root ** 5 - root - 1 : NaN) },
        { label: '收敛 / converged', value: converged ? '✓' : '✗' },
        { label: '轨迹 / iterates', value: traj },
      ];
    },
    checks: [
      { en: 'Correct derivative f′(x)=5x⁴−1. Root ≈ 1.1673039782614187; every iterate matches the analytic Newton map; f(root) within 1e-9 of 0.', zh: '正确导数 f′(x)=5x⁴−1。根 ≈ 1.1673039782614187；每步迭代与解析牛顿映射一致；f(根) 与 0 相差小于 1e-9。' },
      { en: 'Failure modes shown by tests: a zero derivative (f′=0) stops the map immediately (no convergence claimed); x³−2x+2 from x₀=0 falls into a 0↔1 two-cycle and never converges.', zh: '测试覆盖的失败情形：导数为零（f′=0）时迭代立即停止（不谎称收敛）；x³−2x+2 从 x₀=0 出发会陷入 0↔1 的二周期循环而永不收敛。' },
    ],
    exercise: {
      prompt: { en: 'Drag x₀ toward −1. Does the iteration still reach the positive root, and what happens if you start exactly where f′(x)=0?', zh: '把 x₀ 拖向 −1。迭代还能到达正根吗？若从 f′(x)=0 的点起步会怎样？' },
      answer: { en: 'From many negative starts it can overshoot or head to a different basin; starting where f′(x)=5x⁴−1=0 (x=±(1/5)^{1/4}) makes the step divide by zero, so the map halts without converging.', zh: '从许多负初值出发可能越界或落入另一个吸引域；从 f′(x)=5x⁴−1=0（即 x=±(1/5)^{1/4}）起步会除以零，迭代不收敛即停止。' },
    },
  },

  {
    id: 'taylor-polynomials',
    chapterId: 'derivatives/taylor-series-polynomials',
    part: 'P1',
    title: { en: 'Taylor polynomials', zh: '泰勒多项式' },
    summary: {
      en: 'Raise the degree and watch eˣ come into focus near the expansion point.',
      zh: '提高阶数，观察 eˣ 在展开点附近逐渐被逼近。',
    },
    concept: {
      en: 'The degree-$n$ Taylor polynomial $\\sum_{k=0}^n \\frac{f^{(k)}(a)}{k!}(x-a)^k$ matches $f$ to order $n$ at $a$.',
      zh: ' $n$ 阶泰勒多项式 $\\sum_{k=0}^n \\frac{f^{(k)}(a)}{k!}(x-a)^k$ 在 $a$ 处与 $f$ 匹配到 $n$ 阶。',
    },
    formula: 'T_n(x)=\\sum_{k=0}^{n}\\frac{f^{(k)}(a)}{k!}(x-a)^k',
    derivation: {
      en: 'For $f=e^x$, $a=0$: coefficients are $1/k!$. The more terms, the wider the interval where $T_n\\approx e^x$.',
      zh: '对 $f=e^x$、$a=0$：系数为 $1/k!$。项数越多，$T_n\\approx e^x$ 成立的区间越宽。',
    },
    julia: 'using SymPy\n@vars x\nf = exp(x)\n[taylor(f, x, 0, k).coeffs[k+1] for k in 0:5]   # 1,1,1/2,1/6,…',
    source: { file: 'derivatives/taylor_series_polynomials.qmd', section: 'Taylor polynomials' },
    viz: {
      kind: 'function2d',
      xMin: -3, xMax: 3, yMin: -1, yMax: 12,
      curves: [{ fn: (x) => Math.exp(x), color: '#1a6fb0', legend: true, label: { en: 'eˣ', zh: 'eˣ' } }],
      sliders: [{ key: 'order', label: { en: 'n', zh: 'n（阶数）' }, min: 0, max: 6, step: 1, value: 3 }],
      overlays: [{ kind: 'taylorPoly', fromKey: 'a', count: 'order', curveIndex: 0 }],
    },
    readout: (p) => {
      const c = taylorCoeffs(Math.exp, 0, Math.round(p.order));
      const poly1 = c.reduce((acc, ck, k) => acc + ck * Math.pow(1 - 0, k), 0);
      const abs = Math.abs(poly1 - Math.E);
      return [
        { label: `T_${Math.round(p.order)}(1)`, value: fmt(poly1) },
        { label: 'e (exact)', value: fmt(Math.E) },
        { label: '绝对误差 / abs err', value: fmt(abs) },
        { label: '相对误差 / rel err', value: fmt(abs / Math.E) },
      ];
    },
    checks: [
      { en: 'Coefficients match 1/k!; T_n(1) → e. Each added order roughly divides the error by the next integer.', zh: '系数与 1/k! 一致；T_n(1) 趋于 e。每增加一阶，误差大致再除以下一个整数。' },
      { en: 'Counterexample: for eˣ the Taylor series converges everywhere, but for 1/(1−x) (coeffs 1+x+x²+…) it only matches inside |x|<1 — more terms outside the radius make it worse.', zh: '反例：eˣ 的泰勒级数处处收敛，但 1/(1−x)（系数 1+x+x²+…）只在 |x|<1 内成立——超出收敛半径，项数越多越糟。' },
    ],
    exercise: {
      prompt: { en: 'At what order does T_n(1) approximate e to within a relative error of 1e-4?', zh: '泰勒展开到几阶时，T_n(1) 对 e 的相对误差可降到 1e-4 以内？' },
      answer: { en: 'n=6 already gives a relative error below 2e-3; reaching 1e-4 needs roughly n=8 (limited here to n≤6, so raise the slider cap to see it).', zh: 'n=6 的相对误差已低于 2e-3；要到 1e-4 大约需 n=8（此处上限为 n≤6，需提高滑块上限才能看到）。' },
    },
  },

  {
    id: 'integral-as-accumulation',
    chapterId: 'integrals/ftc',
    part: 'P0',
    title: { en: 'Accumulation & the FTC', zh: '累积函数与微积分基本定理' },
    summary: {
      en: 'The area swept out by f(x)=cos x builds F(x)=∫₀ˣcos; its tangent slope equals f.',
      zh: 'f(x)=cos x 扫过的面积累积为 F(x)=∫₀ˣcos；其切线斜率恰好等于 f。',
    },
    concept: {
      en: 'The first fundamental theorem: if $F(x)=\\int_a^x f(t)\\,dt$ then $F\'(x)=f(x)$.',
      zh: '微积分第一基本定理：若 $F(x)=\\int_a^x f(t)\\,dt$，则 $F\'(x)=f(x)$。',
    },
    formula: '\\frac{d}{dx}\\int_a^x f(t)\\,dt=f(x)',
    derivation: {
      en: 'Here $f(x)=\\cos x$, so $F(x)=\\int_0^x\\cos t\\,dt=\\sin x$. The tangent slope of $F$ at $x_0$ is $\\cos x_0=f(x_0)$.',
      zh: '此处 $f(x)=\\cos x$，故 $F(x)=\\int_0^x\\cos t\\,dt=\\sin x$。$F$ 在 $x_0$ 处的切线斜率为 $\\cos x_0=f(x_0)$。',
    },
    julia: 'using Calculus\nf(t) = cos(t)\nF(x) = integrate(f, 0, x)      # = sin(x)\nF(1.0), sin(1.0)               # match\nD(x -> integrate(f, 0, x))(1.0) # ≈ cos(1)',
    source: { file: 'integrals/ftc.qmd', section: 'Fundamental theorem' },
    viz: {
      kind: 'function2d',
      xMin: 0, xMax: 6.28, yMin: -1.5, yMax: 2,
      curves: [
        { fn: (x) => Math.sin(x), color: '#1a6fb0', legend: true, label: { en: 'F(x)=∫₀ˣcos', zh: 'F(x)=∫₀ˣcos' } },
        { fn: (x) => Math.cos(x), color: '#b5451b', width: 1.4, dash: '5 3', legend: true, label: { en: 'f(x)=cos x', zh: 'f(x)=cos x' } },
      ],
      sliders: [{ key: 'x0', label: { en: 'x₀', zh: 'x₀' }, min: 0, max: 6.28, step: 0.02, value: 1 }],
      overlays: [{ kind: 'tangent', fromKey: 'x0', curveIndex: 0 }],
    },
    readout: (p) => {
      const slopeF = derivative((x) => simpson(Math.cos, 0, x, 200), p.x0);
      const exact = Math.cos(p.x0);
      const abs = Math.abs(slopeF - exact);
      return [
        { label: 'F(x₀)=∫₀ˣcos', value: fmt(Math.sin(p.x0)) },
        { label: "F'(x₀) (numeric)", value: fmt(slopeF) },
        { label: 'f(x₀)=cos x₀ (exact)', value: fmt(exact) },
        { label: '绝对误差 / abs err', value: fmt(abs) },
        { label: '相对误差 / rel err', value: exact !== 0 ? fmt(abs / Math.abs(exact)) : '—' },
      ];
    },
    checks: [
      { en: "F'(x₀) ≈ cos(x₀) = f(x₀) to ~1e-3 — the derivative of the accumulation function recovers f.", zh: "F'(x₀) ≈ cos(x₀) = f(x₀)，误差约 1e-3——累积函数的导数还原出 f。" },
      { en: 'Hypothesis check: the FTC needs f continuous. If f had a jump, F would still be continuous but F′ would fail to exist at that point.', zh: '条件检查：微积分基本定理要求 f 连续。若 f 有跳跃，F 仍连续，但在该点 F′ 不存在。' },
    ],
    exercise: {
      prompt: { en: 'At x₀ where cos x₀ = 0, what must the tangent slope of F be, and what does F look like there?', zh: '在 cos x₀ = 0 的点，F 的切线斜率应是多少？那里 F 呈现什么形态？' },
      answer: { en: 'The slope equals cos x₀ = 0, so F has a horizontal tangent — its extrema (sin reaches ±1) sit exactly where f crosses zero.', zh: '斜率等于 cos x₀ = 0，故 F 有水平切线——F 的极值（sin 取到 ±1）正好落在 f 穿过零处。' },
    },
  },

  {
    id: 'local-linearization',
    chapterId: 'derivatives/linearization',
    part: 'P0',
    title: { en: 'Local linearization', zh: '局部线性化' },
    summary: {
      en: 'Near a point a differentiable curve looks like its tangent line — zoom by shrinking the window.',
      zh: '在某点附近，可导曲线看起来就像它的切线——缩小观察窗口即可放大这一效应。',
    },
    concept: {
      en: 'The linearization of $f$ at $a$ is $L(x)=f(a)+f\'(a)(x-a)$, the best affine approximation near $a$.',
      zh: '$f$ 在 $a$ 处的线性化为 $L(x)=f(a)+f\'(a)(x-a)$，是 $a$ 附近最佳的一次近似。',
    },
    formula: 'L(x)=f(a)+f\'(a)(x-a)',
    derivation: {
      en: 'Take $f(x)=\\ln x$, $a=1$: $L(x)=0+1\\cdot(x-1)=x-1$. The error $|f(x)-L(x)|$ falls quadratically as $x\\to a$.',
      zh: '取 $f(x)=\\ln x$、$a=1$：$L(x)=0+1\\cdot(x-1)=x-1$。误差 $|f(x)-L(x)|$ 随 $x\\to a$ 二次衰减。',
    },
    julia: 'f(x) = log(x); a = 1.0\nL(x) = f(a) + D(f)(a)*(x - a)   # D(f)(1) = 1\nf(1.1), L(1.1)                   # 0.0953…, 0.1',
    source: { file: 'derivatives/linearization.qmd', section: 'Linearization' },
    viz: {
      kind: 'function2d',
      xMin: 0.1, xMax: 3, yMin: -2, yMax: 2,
      curves: [{ fn: (x) => Math.log(x), color: '#1a6fb0', legend: true, label: { en: 'ln x', zh: 'ln x' } }],
      sliders: [
        { key: 'a', label: { en: 'a', zh: 'a' }, min: 0.3, max: 2.8, step: 0.05, value: 1 },
        { key: 'w', label: { en: 'window ±', zh: '窗口 ±' }, min: 0.02, max: 1.4, step: 0.02, value: 0.6 },
      ],
      overlays: [{ kind: 'tangent', fromKey: 'a', curveIndex: 0 }],
    },
    readout: (p) => {
      const fa = Math.log(p.a);
      const m = 1 / p.a;
      const x = p.a + p.w;
      const L = fa + m * (x - p.a);
      return [
        { label: "f'(a)=1/a", value: fmt(m) },
        { label: `f(${fmt(x)})`, value: fmt(Math.log(x)) },
        { label: `L(${fmt(x)})`, value: fmt(L) },
        { label: '误差 / error', value: fmt(Math.abs(Math.log(x) - L)) },
      ];
    },
    checks: [{ en: 'L(x)=x-1 for f=ln x, a=1; error ~O((x-a)²).', zh: 'f=ln x、a=1 时 L(x)=x-1；误差约为 O((x-a)²)。' }],
  },

  {
    id: 'surface-paraboloid-saddle',
    chapterId: 'differentiable_vector_calculus/scalar-functions',
    part: 'P2',
    title: { en: 'Quadric surfaces', zh: '二次曲面' },
    summary: {
      en: 'Rotate a 3D graph of z = a(x² − y²): a saddle whose curvature flips sign with a.',
      zh: '旋转 z = a(x² − y²) 的三维图像：这是一个鞍面，其弯曲方向随 a 变号。',
    },
    concept: {
      en: 'A function of two variables $z=f(x,y)$ graphs as a surface. The saddle $x^2-y^2$ has a critical point that is neither a max nor a min.',
      zh: '二元函数 $z=f(x,y)$ 的图像是一张曲面。鞍面 $x^2-y^2$ 的临界点既非极大也非极小。',
    },
    formula: 'z=a\\,(x^2-y^2)',
    julia: 'using Plots\na = 1.0\nxs = ys = -2:0.1:2\nsurface(xs, ys, (x,y) -> a*(x^2 - y^2))',
    source: { file: 'differentiable_vector_calculus/scalar_functions.qmd', section: 'Surfaces' },
    viz: {
      kind: 'surface3d',
      xMin: -2, xMax: 2, yMin: -2, yMax: 2, resolution: 48,
      z: (x, y, p) => (p.a ?? 1) * (x * x - y * y),
      sliders: [{ key: 'a', label: { en: 'a', zh: 'a' }, min: -2, max: 2, step: 0.1, value: 1 }],
    },
  },

  {
    id: 'gradient-vector-field',
    chapterId: 'differentiable_vector_calculus/vector-fields',
    part: 'P2',
    title: { en: 'Gradient as a vector field', zh: '梯度向量场' },
    summary: {
      en: 'Arrows show ∇f for f = x² + y², always pointing uphill and perpendicular to level sets.',
      zh: '箭头展示 f = x² + y² 的梯度 ∇f，始终指向上升方向且垂直于等高线。',
    },
    concept: {
      en: '$\\nabla f=(f_x,f_y)$ points in the direction of steepest increase and is orthogonal to the contour lines of $f$.',
      zh: '$\\nabla f=(f_x,f_y)$ 指向变化最快的方向，并与 $f$ 的等高线正交。',
    },
    formula: '\\nabla f=\\left(\\frac{\\partial f}{\\partial x},\\frac{\\partial f}{\\partial y}\\right)',
    julia: 'f((x,y)) = x^2 + y^2\nusing ForwardDiff\n∇(p) = ForwardDiff.gradient(f, collect(p))\n# at (1,1) → [2, 2]',
    source: { file: 'differentiable_vector_calculus/vector_fields.qmd', section: 'Gradient fields' },
    viz: {
      kind: 'vectorField',
      xMin: -2, xMax: 2, yMin: -2, yMax: 2, grid: 12,
      field: (x, y): [number, number] => [2 * x, 2 * y],
    },
    readout: () => [],
  },
] as Experiment[];
