import type { Experiment } from '@/lib/types';
import { divergence2d, curl2d } from '@/math/calculus';
import { fmt } from '@/visualizations/svg';

// Advanced batch: infinite series (geometric, p-series, sequence → e), a
// parametric curve (cycloid), a polar curve (rose), and a planar vector field
// (rotation) whose divergence and curl are computed with the tested math layer.
// All numbers below were verified numerically against the same primitives the
// Vitest suite exercises.

// Rotation field F(x,y) = (−y, x): used by both the vector field plot and the
// divergence/curl readout so the displayed values come from the real functions.
const rot = (x: number, y: number): [number, number] => [-y, x];

export default [
  {
    id: 'adv-geometric-series',
    chapterId: 'limits/sequences-series',
    part: 'P1',
    title: { en: 'Sequences and series: geometric series', zh: '数列与级数：几何级数' },
    summary: {
      en: 'Add the terms 1 + r + r² + … and watch the partial sums settle at 1/(1−r) whenever |r|<1.',
      zh: '逐项累加 1 + r + r² + …，只要 |r|<1，部分和便逐渐稳定在 1/(1−r)。',
    },
    concept: {
      en: 'The geometric series $\\sum_{k=0}^{\\infty} r^{k}$ converges to $\\frac{1}{1-r}$ exactly when $|r|<1$; otherwise the partial sums diverge.',
      zh: '几何级数 $\\sum_{k=0}^{\\infty} r^{k}$ 当且仅当 $|r|<1$ 时收敛于 $\\frac{1}{1-r}$，否则部分和发散。',
    },
    formula: '\\displaystyle \\sum_{k=0}^{\\infty} r^{k}=\\frac{1}{1-r},\\quad |r|<1',
    derivation: {
      en: 'The finite sum is $\\sum_{k=0}^{n} r^{k}=\\frac{1-r^{n+1}}{1-r}$. As $n\\to\\infty$, $r^{n+1}\\to 0$ for $|r|<1$, leaving $\\frac{1}{1-r}$. For $r=0.5$ this is $2$.',
      zh: '有限和为 $\\sum_{k=0}^{n} r^{k}=\\frac{1-r^{n+1}}{1-r}$。当 $n\\to\\infty$ 且 $|r|<1$ 时 $r^{n+1}\\to 0$，剩下 $\\frac{1}{1-r}$。取 $r=0.5$ 得 $2$。',
    },
    julia: '# 几何级数 Σ r^k = 1/(1−r)，|r|<1\nr = 0.5\npartial(n) = sum(r^k for k in 0:n)\npartial(60)     # ≈ 2.000000\n1 / (1 - r)     # 精确极限 = 2',
    source: { file: 'limits/sequences_series.qmd', section: 'Example: the geometric series' },
    viz: {
      kind: 'sequence',
      term: (n, p) => Math.pow(p.r, n),
      partial: true,
      nMin: 0,
      nMax: 60,
      yMin: 0,
      yMax: 6,
      limit: undefined,
      sliders: [
        { key: 'r', label: { en: 'r', zh: 'r（公比）' }, min: -0.8, max: 0.9, step: 0.05, value: 0.5 },
      ],
    },
    readout: (p) => {
      let partial = 0;
      for (let k = 0; k <= 60; k++) partial += Math.pow(p.r, k);
      const limit = Math.abs(p.r) < 1 ? 1 / (1 - p.r) : NaN;
      return [
        { label: '部分和 S₆₀ / partial sum', value: fmt(partial) },
        { label: '极限 1/(1−r) / limit', value: fmt(limit) },
        { label: '误差 / error', value: fmt(Math.abs(partial - limit)) },
      ];
    },
    checks: [
      { en: 'For r=0.5 the partial sum → 1/(1−0.5)=2.', zh: '当 r=0.5 时部分和趋于 1/(1−0.5)=2。' },
    ],
    exercise: {
      prompt: { en: 'What value does S₆₀ approach when r=0.9? Why must |r|<1?', zh: '当 r=0.9 时 S₆₀ 趋近何值？为什么必须 |r|<1？' },
      answer: { en: '1/(1−0.9)=10; convergence needs rⁿ→0, which holds only for |r|<1.', zh: '1/(1−0.9)=10；收敛要求 rⁿ→0，仅当 |r|<1 时成立。' },
    },
  },

  {
    id: 'adv-series-convergence',
    chapterId: 'limits/sequences-series',
    part: 'P1',
    title: { en: 'Sequences and series: the p-series Σ 1/k²', zh: '数列与级数：p-级数 Σ 1/k²' },
    summary: {
      en: 'Sum 1/k² term by term; the partial sums creep toward the Basel value π²/6.',
      zh: '逐项累加 1/k²，部分和缓慢逼近巴塞尔问题的答案 π²/6。',
    },
    concept: {
      en: 'The p-series $\\sum_{k=1}^{\\infty}\\frac{1}{k^{p}}$ converges for $p>1$. The case $p=2$ sums to $\\frac{\\pi^{2}}{6}\\approx 1.644934$ (the Basel problem).',
      zh: 'p-级数 $\\sum_{k=1}^{\\infty}\\frac{1}{k^{p}}$ 在 $p>1$ 时收敛。$p=2$ 的情形和为 $\\frac{\\pi^{2}}{6}\\approx 1.644934$（巴塞尔问题）。',
    },
    formula: '\\displaystyle \\sum_{k=1}^{\\infty}\\frac{1}{k^{2}}=\\frac{\\pi^{2}}{6}\\approx 1.644934',
    derivation: {
      en: 'The $n$-th partial sum $\\sum_{k=1}^{n}\\frac{1}{k^{2}}$ approaches $\\pi^{2}/6$ slowly (error ~1/n). With $n=80$ the sum is ≈ 1.632512, about 0.0124 short of $\\pi^{2}/6$.',
      zh: '$n$ 项部分和 $\\sum_{k=1}^{n}\\frac{1}{k^{2}}$ 以缓慢的速度（误差约 1/n）趋于 $\\pi^{2}/6$。取 $n=80$ 时和约为 1.632512，比 $\\pi^{2}/6$ 小约 0.0124。',
    },
    julia: 'using SymPy\n@vars k\nsummation(1/k^2, (k, 1, oo))      # = pi^2/6\nsum(1.0/i^2 for i in 1:80)        # 部分和 ≈ 1.632512',
    source: { file: 'limits/sequences_series.qmd', section: 'Series' },
    viz: {
      kind: 'sequence',
      term: (n) => 1 / (n * n),
      partial: true,
      nMin: 1,
      nMax: 80,
      yMin: 1,
      yMax: 1.7,
      limit: Math.PI * Math.PI / 6,
    },
    readout: () => {
      let s = 0;
      for (let k = 1; k <= 80; k++) s += 1 / (k * k);
      const lim = Math.PI * Math.PI / 6;
      return [
        { label: '部分和 S₈₀ / partial sum', value: fmt(s) },
        { label: 'π²/6', value: fmt(lim) },
        { label: '误差 / error', value: fmt(Math.abs(s - lim)) },
      ];
    },
    checks: [
      { en: 'Σ 1/k² converges to π²/6 ≈ 1.644934.', zh: 'Σ 1/k² 收敛于 π²/6 ≈ 1.644934。' },
    ],
  },

  {
    id: 'adv-sequences-limit',
    chapterId: 'limits/sequences-series',
    part: 'P1',
    title: { en: 'Sequences and series: (1+1/n)ⁿ → e', zh: '数列与级数：(1+1/n)ⁿ → e' },
    summary: {
      en: 'Plot the sequence (1+1/n)ⁿ; it climbs monotonically and crowds in on e.',
      zh: '绘制数列 (1+1/n)ⁿ，它单调上升并逐渐贴近 e。',
    },
    concept: {
      en: 'The sequence $a_n=\\left(1+\\tfrac{1}{n}\\right)^{n}$ is increasing and bounded, so it converges; its limit defines Euler’s number $e\\approx 2.71828$.',
      zh: '数列 $a_n=\\left(1+\\tfrac{1}{n}\\right)^{n}$ 单调递增且有界，故必收敛；其极限正是自然常数 $e\\approx 2.71828$。',
    },
    formula: '\\displaystyle \\lim_{n\\to\\infty}\\left(1+\\frac{1}{n}\\right)^{n}=e',
    derivation: {
      en: 'At $n=60$, $a_{60}=(1+1/60)^{60}\\approx 2.69597$, already close to $e\\approx 2.71828$; the gap $e-a_n$ shrinks like $\\frac{e}{2n}$.',
      zh: '当 $n=60$ 时 $a_{60}=(1+1/60)^{60}\\approx 2.69597$，已相当接近 $e\\approx 2.71828$；差值 $e-a_n$ 按 $\\frac{e}{2n}$ 缩小。',
    },
    julia: 'a(n) = (1 + 1/n)^n\na(60)         # ≈ 2.695970\nFloat64(e)    # e ≈ 2.718282',
    source: { file: 'limits/sequences_series.qmd', section: 'Some limit theorems for sequences' },
    viz: {
      kind: 'sequence',
      term: (n) => Math.pow(1 + 1 / n, n),
      partial: false,
      nMin: 1,
      nMax: 60,
      yMin: 2,
      yMax: 2.8,
      limit: Math.E,
    },
    readout: () => {
      const a = Math.pow(1 + 1 / 60, 60);
      return [
        { label: 'a₆₀ = (1+1/60)⁶⁰', value: fmt(a) },
        { label: 'e', value: fmt(Math.E) },
        { label: '误差 / error', value: fmt(Math.abs(a - Math.E)) },
      ];
    },
    checks: [
      { en: '(1+1/n)ⁿ → e ≈ 2.71828 as n grows.', zh: 'n 增大时 (1+1/n)ⁿ 趋于 e ≈ 2.71828。' },
    ],
  },

  {
    id: 'adv-parametric-cycloid',
    chapterId: 'differentiable_vector_calculus/vector-valued-functions',
    part: 'P1',
    title: { en: 'Vector-valued functions: the cycloid', zh: '向量值函数：摆线' },
    summary: {
      en: 'A point on a rolling wheel traces x = t − sin t, y = 1 − cos t. Slide t along one arch.',
      zh: '滚动车轮上的一点描出 x = t − sin t、y = 1 − cos t。滑动 t，沿着一拱移动。',
    },
    concept: {
      en: 'A vector-valued function $\\mathbf{r}(t)=(x(t),y(t))$ traces a plane curve. The cycloid is the path of a point on a circle of radius 1 rolling along the x-axis.',
      zh: '向量值函数 $\\mathbf{r}(t)=(x(t),y(t))$ 描绘一条平面曲线。摆线是半径为 1 的圆沿 x 轴滚动时，圆上一点的轨迹。',
    },
    formula: 'x=t-\\sin t,\\quad y=1-\\cos t',
    derivation: {
      en: 'At $t=\\pi$ the point is at the top of the arch: $(\\pi-\\sin\\pi,\\;1-\\cos\\pi)=(\\pi,2)$. Since $1-\\cos t\\le 2$, the maximum height is $2$; $y$ returns to $0$ at $t=2\\pi$, so one arch spans $x\\in[0,2\\pi]$.',
      zh: '当 $t=\\pi$ 时点位于拱顶：$(\\pi-\\sin\\pi,\\;1-\\cos\\pi)=(\\pi,2)$。因 $1-\\cos t\\le 2$，最大高度为 $2$；$t=2\\pi$ 时 $y$ 回到 $0$，故一拱横跨 $x\\in[0,2\\pi]$。',
    },
    julia: 'using Plots\ncycloid(t) = (t - sin(t), 1 - cos(t))\nts = 0:0.01:2π\nplot(first.(cycloid.(ts)), last.(cycloid.(ts));\n     aspect_ratio=1, label="摆线")\n# t=π → (π, 2)；最高 y=2；一拱宽度 2π',
    source: { file: 'differentiable_vector_calculus/vector_valued_functions.qmd', section: 'Definition' },
    viz: {
      kind: 'parametric',
      tMin: 0,
      tMax: 2 * Math.PI,
      x: (t) => t - Math.sin(t),
      y: (t) => 1 - Math.cos(t),
      xMin: 0,
      xMax: 2 * Math.PI,
      yMin: 0,
      yMax: 2.3,
      sliders: [
        { key: 't0', label: { en: 't', zh: 't（参数）' }, min: 0, max: 2 * Math.PI, step: 0.05, value: Math.PI },
      ],
    },
    readout: (p) => {
      const t = p.t0;
      return [
        { label: 'x(t) = t − sin t', value: fmt(t - Math.sin(t)) },
        { label: 'y(t) = 1 − cos t', value: fmt(1 - Math.cos(t)) },
        { label: '最大高度 / max y', value: '2' },
        { label: '一拱宽度 / arch', value: fmt(2 * Math.PI) },
      ];
    },
    checks: [
      {
        en: 'At t=π the point is (π, 2); maximum y=2; one arch has width 2π ≈ 6.283.',
        zh: 't=π 时点为 (π, 2)；最大 y=2；一拱宽度为 2π ≈ 6.283。',
      },
    ],
  },

  {
    id: 'adv-polar-rose',
    chapterId: 'differentiable_vector_calculus/polar-coordinates',
    part: 'P1',
    title: { en: 'Polar coordinates and curves: the rose', zh: '极坐标与曲线：玫瑰线' },
    summary: {
      en: 'The polar curve r = cos(kθ) draws a rose. Change k and count the petals.',
      zh: '极坐标曲线 r = cos(kθ) 画出玫瑰线。改变 k，数一数花瓣的数目。',
    },
    concept: {
      en: 'A polar curve is given by $r=f(\\theta)$. For $r=\\cos(k\\theta)$ with integer $k$, the rose has $k$ petals when $k$ is odd and $2k$ petals when $k$ is even.',
      zh: '极坐标曲线由 $r=f(\\theta)$ 给出。当 $r=\\cos(k\\theta)$ 且 $k$ 为整数时，$k$ 为奇数则有 $k$ 片花瓣，$k$ 为偶数则有 $2k$ 片花瓣。',
    },
    formula: 'r=\\cos(k\\theta)',
    derivation: {
      en: 'For $k=3$ (odd) the curve closes after one turn $\\theta\\in[0,2\\pi]$ and traces 3 petals; for an even $k$ such as $4$ each lobe is drawn twice as $\\theta$ runs $0\\to 2\\pi$, giving $2k=8$ distinct petals.',
      zh: '$k=3$（奇数）时曲线在 $\\theta\\in[0,2\\pi]$ 一周内闭合，画出 3 片花瓣；当 $k$ 为偶数（如 4）时，$\\theta$ 从 $0$ 到 $2\\pi$ 每瓣被画两次，共 $2k=8$ 片不同花瓣。',
    },
    julia: 'using Plots\nk = 3\nθ = 0:0.01:2π\nr(θ) = cos(k * θ)\nplot(θ, r.(θ); st=:polar, aspect_ratio=1, label="r=cos(3θ)")\n# k 为奇数 → k 片花瓣；偶数 → 2k 片',
    source: { file: 'differentiable_vector_calculus/polar_coordinates.qmd', section: 'Parameterizing curves using polar coordinates' },
    viz: {
      kind: 'polar',
      thetaMin: 0,
      thetaMax: 2 * Math.PI,
      r: (th, p) => Math.cos(p.k * th),
      span: 1.2,
      sliders: [
        { key: 'k', label: { en: 'k', zh: 'k（花瓣参数）' }, min: 2, max: 6, step: 1, value: 3 },
      ],
    },
    readout: (p) => {
      const k = Math.round(p.k);
      const petals = k % 2 === 1 ? k : 2 * k;
      return [
        { label: 'k', value: String(k) },
        { label: '花瓣数 / petals', value: String(petals) },
        { label: '规则 / rule', value: k % 2 === 1 ? '奇数 → k' : '偶数 → 2k' },
      ];
    },
    checks: [
      { en: 'r=cos(kθ): odd k → k petals, even k → 2k petals.', zh: 'r=cos(kθ)：k 为奇数 → k 片花瓣，k 为偶数 → 2k 片花瓣。' },
    ],
  },

  {
    id: 'adv-div-grad-curl',
    chapterId: 'integral_vector_calculus/div-grad-curl',
    part: 'P2',
    title: { en: 'The gradient, divergence, and curl', zh: '梯度、散度与旋度' },
    summary: {
      en: 'A rigid rotation field F = (−y, x). Its arrows swirl but neither spread nor compress.',
      zh: '刚体旋转场 F = (−y, x)。箭头绕圈旋转，却既不向外扩散，也不向内挤压。',
    },
    concept: {
      en: 'Divergence $\\nabla\\cdot\\mathbf{F}=\partial_x P+\partial_y Q$ measures spreading; the scalar curl $\\nabla\\times\\mathbf{F}=\partial_x Q-\partial_y P$ measures rotation. A pure rotation has zero divergence.',
      zh: '散度 $\\nabla\\cdot\\mathbf{F}=\partial_x P+\partial_y Q$ 度量扩散程度；标量旋度 $\\nabla\\times\\mathbf{F}=\partial_x Q-\partial_y P$ 度量旋转。纯旋转场的散度为零。',
    },
    formula: '\\mathbf{F}(x,y)=(-y,\\,x),\\quad \\nabla\\cdot\\mathbf{F}=0,\\quad \\nabla\\times\\mathbf{F}=2',
    derivation: {
      en: 'Here $P=-y$, $Q=x$. So $\\partial_x P=0$, $\\partial_y Q=0$ giving $\\nabla\\cdot\\mathbf{F}=0$, while $\\partial_x Q=1$, $\\partial_y P=-1$ giving $\\nabla\\times\\mathbf{F}=1-(-1)=2$, the same everywhere.',
      zh: '此处 $P=-y$、$Q=x$。故 $\\partial_x P=0$、$\\partial_y Q=0$，得 $\\nabla\\cdot\\mathbf{F}=0$；而 $\\partial_x Q=1$、$\\partial_y P=-1$，得 $\\nabla\\times\\mathbf{F}=1-(-1)=2$，处处相同。',
    },
    julia: 'using SymPy\n@vars x y\nP = -y; Q = x\ndiff(P, x) + diff(Q, y)   # 散度 = 0\ndiff(Q, x) - diff(P, y)   # 旋度 = 2',
    source: { file: 'integral_vector_calculus/div_grad_curl.qmd', section: 'The divergence' },
    viz: {
      kind: 'vectorField',
      xMin: -2,
      xMax: 2,
      yMin: -2,
      yMax: 2,
      grid: 12,
      field: rot,
    },
    readout: () => {
      const d = divergence2d(rot, 1, 1);
      const c = curl2d(rot, 1, 1);
      return [
        { label: '散度 ∇·F at (1,1)', value: fmt(d) },
        { label: '旋度 ∇×F at (1,1)', value: fmt(c) },
        { label: '理论值 / exact', value: 'div = 0, curl = 2' },
      ];
    },
    checks: [
      { en: 'F=(−y, x): div F = 0 and curl F = 2 everywhere.', zh: 'F=(−y, x)：处处有 div F = 0 且 curl F = 2。' },
    ],
  },
] as Experiment[];
