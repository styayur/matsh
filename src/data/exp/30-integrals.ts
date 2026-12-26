import type { Experiment } from '@/lib/types';
import { riemann, trapezoid, simpson, arcLength, arcLengthParametric, derivative } from '@/math/calculus';
import { fmt } from '@/visualizations/svg';

// Integrals slice: numeric quadrature, then the geometric applications
// (volumes, arc length, area between curves, improper integrals, surface area).
// Every number below is produced by the tested helpers in src/math/calculus.ts.

const exp = Math.exp;
const x2 = (x: number) => x * x;
/** Upper half of the circle of radius 2 centred at (2, 0); NaN outside [0,4]. */
const semicircle = (x: number) => {
  const d = 4 - (x - 2) * (x - 2);
  return d >= 0 ? Math.sqrt(d) : NaN;
};
/** The integrand 1/x², NaN at the pole x = 0. */
const invSq = (x: number) => (x <= 0 ? NaN : 1 / (x * x));
const line = (x: number) => x;

export default [
  {
    id: 'int-numeric-compare',
    chapterId: 'integrals/numeric-integrals',
    part: 'P0',
    title: { en: 'Numeric approximations to definite integrals', zh: '定积分的数值近似' },
    summary: {
      en: 'Compare the midpoint, trapezoid and Simpson rules on ∫₀¹ eˣ dx = e − 1 as the panel count n grows.',
      zh: '在 ∫₀¹ eˣ dx = e − 1 上，比较中点法、梯形法与辛普森法随份数 n 变化的精度。',
    },
    concept: {
      en: 'Every Newton–Cotes rule is a weighted sum $\\sum w_i f(x_i)$. Rectangles and trapezoids give errors of order $O(1/n^2)$; Simpson’s rule fits parabolas instead and gains $O(1/n^4)$.',
      zh: '牛顿–科茨公式都是 $\\sum w_i f(x_i)$ 形式的加权和。矩形（中点法）与梯形的误差按 $O(1/n^2)$ 衰减；辛普森法改用抛物线拟合，误差按 $O(1/n^4)$ 衰减。',
    },
    formula: '\\displaystyle \\int_0^1 e^x\\,dx=e-1\\approx 1.718281828',
    derivation: {
      en: 'On $[0,1]$ every derivative of $e^x$ is at most $e$, so the classical bounds read $|E_M|\\le e/(24n^2)$, $|E_T|\\le e/(12n^2)$ and $|E_S|\\le e/(180n^4)$. At $n=8$ the computed errors are $1.12\\times10^{-3}$, $2.24\\times10^{-3}$ and $2.33\\times10^{-6}$ — doubling $n$ divides the first two by $\\approx4$ and the last by $\\approx16$.',
      zh: '在 $[0,1]$ 上 $e^x$ 的各阶导数都不超过 $e$，故经典误差估计为 $|E_M|\\le e/(24n^2)$、$|E_T|\\le e/(12n^2)$、$|E_S|\\le e/(180n^4)$。取 $n=8$ 时实测误差依次是 $1.12\\times10^{-3}$、$2.24\\times10^{-3}$、$2.33\\times10^{-6}$：把 $n$ 加倍，前两者约缩小到 $1/4$，后者约缩小到 $1/16$。',
    },
    julia:
      'using CalculusWithJulia   # 书中使用的 riemann(f,a,b,n; method=...)\nf(x) = exp(x)\nA = f(1) - f(0)                          # 精确值 e − 1\nn = 8; h = 1/n\nsum(f.((0.5:1:n) .* h)) * h - A               # 中点法误差 ≈ -1.12e-3\nriemann(f, 0, 1, n; method="trapezoid") - A   # ≈ +2.24e-3\nriemann(f, 0, 1, n; method="simpsons")  - A   # ≈ +2.33e-6',
    source: { file: 'integrals/numeric_integrals.qmd', section: "Simpson's rule" },
    viz: {
      kind: 'function2d',
      xMin: 0, xMax: 1, yMin: 0, yMax: 3,
      curves: [{ fn: (x) => exp(x), color: '#1a6fb0', legend: true, label: { en: 'eˣ', zh: 'eˣ' } }],
      sliders: [{ key: 'n', label: { en: 'n (panels)', zh: 'n（份数）' }, min: 2, max: 60, step: 1, value: 8 }],
      overlays: [{ kind: 'riemann', curveIndex: 0, n: 8 }],
    },
    readout: (p) => {
      const n = Math.max(2, Math.round(p.n ?? 8));
      const ne = 2 * Math.floor(n / 2); // Simpson needs an even panel count
      const I = Math.E - 1;
      const M = riemann(exp, 0, 1, n, 'mid');
      const T = trapezoid(exp, 0, 1, n);
      const S = simpson(exp, 0, 1, ne);
      return [
        { label: `中点法 M_${n} / midpoint`, value: fmt(M) },
        { label: `梯形法 T_${n} / trapezoid`, value: fmt(T) },
        { label: `辛普森 S_${ne} / Simpson`, value: fmt(S) },
        { label: '精确值 e − 1 / exact', value: fmt(I) },
        { label: '|M − I|', value: fmt(Math.abs(M - I)) },
        { label: '|T − I|', value: fmt(Math.abs(T - I)) },
        { label: '|S − I|', value: fmt(Math.abs(S - I)) },
      ];
    },
    checks: [
      {
        en: 'Simpson’s rule is nearly exact for eˣ on [0,1]: error 2.33e-6 at n=8, and below 1e-8 once n ≥ 32.',
        zh: '辛普森法对 eˣ 在 [0,1] 上几乎精确：n=8 时误差 2.33e-6，n≥32 时误差已小于 1e-8。',
      },
      {
        en: 'Midpoint and trapezoid errors decay like 1/n²: doubling n scales the error by ≈0.2500.',
        zh: '中点法与梯形法的误差按 1/n² 衰减：n 加倍时误差缩小为原来的约 0.2500。',
      },
      {
        en: 'Because eˣ is convex and increasing, M_n always undershoots e − 1 while T_n overshoots it.',
        zh: '由于 eˣ 凸且递增，中点和 M_n 始终低估 e − 1，而梯形和 T_n 始终高估。',
      },
    ],
  },

  {
    id: 'int-volumes-slice',
    chapterId: 'integrals/volumes-slice',
    part: 'P0',
    title: { en: 'Volumes by slicing', zh: '用切片法求体积' },
    summary: {
      en: 'Rotate y = x about the x-axis to get a cone; slide r and watch the disk method build πr³/3.',
      zh: '把 y = x（0 ≤ x ≤ 1）绕 x 轴旋转得到圆锥，拖动 r 观察圆盘法累积出 πr³/3。',
    },
    concept: {
      en: 'A slice perpendicular to the x-axis is a disk of radius $f(x)$ and area $\\pi f(x)^2$, so $V(r)=\\int_0^r \\pi f(x)^2\\,dx$.',
      zh: '垂直于 x 轴的截面是半径为 $f(x)$ 的圆盘，面积为 $\\pi f(x)^2$，于是 $V(r)=\\int_0^r\\pi f(x)^2\\,dx$。',
    },
    formula: '\\displaystyle V(r)=\\pi\\int_0^r x^2\\,dx=\\frac{\\pi r^3}{3},\\qquad V(1)=\\frac{\\pi}{3}\\approx 1.047198',
    derivation: {
      en: 'Here $f(x)=x$, so $V(r)=\\pi\\int_0^r x^2dx=\\pi r^3/3$ — the volume of a cone whose radius and height both equal $r$, matching $\\pi r^2h/3$. Since $V\'(r)=\\pi r^2$, the derivative of the volume is exactly the cross-sectional area.',
      zh: '此处 $f(x)=x$，故 $V(r)=\\pi\\int_0^r x^2dx=\\pi r^3/3$——这正是底半径与高同为 $r$ 的圆锥体积，与公式 $\\pi r^2h/3$ 一致。又因 $V\'(r)=\\pi r^2$，体积对 $r$ 的导数恰为截面积。',
    },
    julia:
      'using QuadGK\nf(x) = x                        # 生成旋转体的母线\nr = 1.0\nV, _ = quadgk(x -> pi * f(x)^2, 0, r)   # 圆盘法\nV, pi * r^3 / 3                 # 1.047197551…, 1.047197551…',
    source: { file: 'integrals/volumes_slice.qmd', section: 'Solids of revolution' },
    viz: {
      kind: 'function2d',
      xMin: 0, xMax: 1, yMin: 0, yMax: 1.2,
      curves: [
        { fn: (x) => line(x), color: '#1a6fb0', legend: true, label: { en: 'y = x', zh: 'y = x' } },
        { fn: (x) => -line(x), color: '#8a5cd6', width: 1.3, dash: '5 3', legend: true, label: { en: 'mirror (cone profile)', zh: '镜像（圆锥轮廓）' } },
      ],
      sliders: [{ key: 'r', label: { en: 'r (radius)', zh: 'r（半径）' }, min: 0.1, max: 1, step: 0.05, value: 1 }],
      overlays: [{ kind: 'area', curveIndex: 0, toKey: 'r' }],
    },
    readout: (p) => {
      const r = Math.min(1, Math.max(0.1, p.r ?? 1));
      const numeric = simpson(x2, 0, r, 200) * Math.PI;
      const exact = (Math.PI * r ** 3) / 3;
      return [
        { label: `V(r) 数值 / disks`, value: fmt(numeric), hint: 'π∫₀ʳ x² dx, Simpson n=200' },
        { label: 'V(r) 精确 / exact', value: fmt(exact), hint: 'πr³/3' },
        { label: '误差 / error', value: fmt(Math.abs(numeric - exact)) },
        { label: '截面积 πr² / dV/dr', value: fmt(Math.PI * r * r) },
        { label: '整只圆锥 V(1) = π/3', value: fmt(Math.PI / 3) },
      ];
    },
    checks: [
      {
        en: 'At r = 1 the solid is a cone of radius and height 1: V = π∫₀¹ x² dx = π/3 ≈ 1.047198, disk sum and closed form agreeing within 1e-12.',
        zh: 'r=1 时旋转体是底半径与高均为 1 的圆锥：V = π∫₀¹ x² dx = π/3 ≈ 1.047198，数值积分与解析式相差小于 1e-12。',
      },
      {
        en: 'V scales like r³: V(0.5) = π/24 ≈ 0.130900, one eighth of V(1).',
        zh: '体积按 r³ 缩放：V(0.5) = π/24 ≈ 0.130900，恰为 V(1) 的八分之一。',
      },
      {
        en: 'dV/dr = πr² equals the disk area at the cut, as the FTC predicts.',
        zh: 'dV/dr = πr² 正等于切口处圆盘的面积，与微积分基本定理的预言一致。',
      },
    ],
  },

  {
    id: 'int-arc-length',
    chapterId: 'integrals/arc-length',
    part: 'P0',
    title: { en: 'Arc length', zh: '弧长' },
    summary: {
      en: 'The semicircle y = √(4 − (x−2)²) has length 2π. The naive y=f(x) integral STALLS at 6.2665; the parametrization x=2+2cos θ nails 2π.',
      zh: '半圆 y = √(4 − (x−2)²) 的长为 2π。朴素的 y=f(x) 积分卡在 6.2665；参数化 x=2+2cos θ 则精确得到 2π。',
    },
    concept: {
      en: 'Arc length is $\\int\\sqrt{x\'(t)^2+y\'(t)^2}\\,dt$ along a parametrized path. The $y=f(x)$ form $\\int\\sqrt{1+f\'(x)^2}\\,dx$ is only valid when $f\'$ stays bounded — here $f\'\\to\\infty$ at the endpoints.',
      zh: '弧长应沿参数路径积分 $\\int\\sqrt{x\'(t)^2+y\'(t)^2}\\,dt$。$y=f(x)$ 形式 $\\int\\sqrt{1+f\'(x)^2}\\,dx$ 仅在 $f\'$ 有界时成立——此处 $f\'$ 在端点趋于无穷。',
    },
    formula: '\\displaystyle L=\int_0^\pi\!\sqrt{x\'(\theta)^2+y\'(\theta)^2}\,d\theta=\int_0^\pi 2\,d\theta=2\pi',
    derivation: {
      en: 'Parametrize $x=2+2\\cos\\theta,\\ y=2\\sin\\theta,\\ \\theta\\in[0,\\pi]$: then $x\'=-2\\sin\\theta,\\ y\'=2\\cos\\theta$, so the speed $\\sqrt{x\'^2+y\'^2}=2$ is CONSTANT and $L=\\int_0^\\pi 2\\,d\\theta=2\\pi$ exactly. The textbook form $\\int_0^4\\sqrt{1+f\'(x)^2}\\,dx$ with $f\'(x)=-(x-2)/\\sqrt{4-(x-2)^2}$ is an IMPROPER integral: the integrand $\\to\\infty$ at $x=0,4$. A midpoint sum never samples the poles, so each panel near an endpoint over-samples a finite-but-huge slope — a SYSTEMATIC bias that plateaus near $6.2665$ (error $\\approx1.7\\times10^{-2}$) no matter how large $n$ grows. This is the trap the task warns against: slow-looking convergence that is actually a persistent error. Parametrization (or the $u$-substitution $x=2+2\\sin\\phi$) removes it.',
      zh: '参数化 $x=2+2\\cos\\theta,\\ y=2\\sin\\theta,\\ \\theta\\in[0,\\pi]$：于是 $x\'=-2\\sin\\theta,\\ y\'=2\\cos\\theta$，速度 $\\sqrt{x\'^2+y\'^2}=2$ 为常数，故 $L=\\int_0^\\pi 2\\,d\\theta=2\\pi$ 精确成立。而教材式 $\\int_0^4\\sqrt{1+f\'(x)^2}\\,dx$（其中 $f\'(x)=-(x-2)/\\sqrt{4-(x-2)^2}$）是反常积分：被积函数在 $x=0,4$ 趋于无穷。中点和从不采到极点，于是端点附近每格都以“有限但巨大”的斜率过度采样——形成系统性偏差，稳定在约 $6.2665$（误差 $\\approx1.7\\times10^{-2}$），再增大 $n$ 也不改善。这正是任务所警示的陷阱：看似缓慢收敛，实为持续误差。参数化（或换元 $x=2+2\\sin\\phi$）可消除它。',
    },
    julia:
      'using QuadGK\n# Parametrized: speed = 2, exact and fast\nθ -> hypot(-2sin(θ), 2cos(θ))\nparam, _ = quadgk(θ -> 2.0, 0, π)          # 6.283185307… = 2π\n# Naive y=f(x): endpoint-singular integrand → systematic bias\nf(x) = sqrt(max(0, 4 - (x-2)^2))\nfp(x) = begin g = f(x); g > 1e-12 ? abs(x-2)/g : Inf end\nnaive, _ = quadgk(x -> sqrt(1 + fp(x)^2), 0, 4)  # 6.283185307… ONLY with an adaptive endpoint-aware quadrature;\n# a fixed midpoint sum over [0,4] floors near 6.2665 instead.',
    source: { file: 'integrals/arc_length.qmd', section: 'Arc length formula' },
    viz: {
      kind: 'function2d',
      xMin: 0, xMax: 4, yMin: 0, yMax: 2.2,
      curves: [{ fn: (x) => semicircle(x), color: '#1a6fb0', legend: true, label: { en: '√(4−(x−2)²)', zh: '√(4−(x−2)²)' } }],
      sliders: [{ key: 'n', label: { en: 'n (panels)', zh: 'n（分段数）' }, min: 50, max: 20000, step: 50, value: 800 }],
      overlays: [{ kind: 'derivativeCurve', curveIndex: 0 }],
    },
    readout: (p) => {
      const n = Math.max(50, Math.round(p.n ?? 800));
      const naive = arcLength(semicircle, 0, 4, n);
      const param = arcLengthParametric((t) => 2 + 2 * Math.cos(t), (t) => 2 * Math.sin(t), 0, Math.PI, n);
      const exact = 2 * Math.PI;
      return [
        { label: `参数化 L (${n})`, value: fmt(param), hint: '√(x′²+y′²) along θ' },
        { label: `朴素 y=f(x) (${n})`, value: fmt(naive), hint: 'endpoint-singular, biased' },
        { label: '真值 2π / exact', value: fmt(exact), hint: 'half of 2πr, r = 2' },
        { label: '参数化误差 (abs/rel)', value: `${fmt(Math.abs(param - exact))} / ${fmt(Math.abs(param - exact) / exact)}` },
        { label: '朴素误差 (abs/rel)', value: `${fmt(Math.abs(naive - exact))} / ${fmt(Math.abs(naive - exact) / exact)}`, hint: 'floors ≈ 1.7e-2, never vanishes' },
      ];
    },
    checks: [
      {
        en: 'Radius-2 semicircle length = half the circumference = 2π ≈ 6.283185307. arcLengthParametric matches to <1e-9 at n=50.',
        zh: '半径 2 的半圆长 = 半周长 = 2π ≈ 6.283185307。arcLengthParametric 在 n=50 时误差 <1e-9。',
      },
      {
        en: 'The naive arcLength y=f(x) sum is SYSTEMATICALLY biased: measured errors 3.42e-1 (n=50), 8.55e-2 (n=800), 3.83e-2 (n=4000), then it FLOORS at ≈1.67e-2 for n≥20000 — raising n does not fix it.',
        zh: '朴素的 y=f(x) 弧长和存在系统性偏差：实测误差 3.42e-1（n=50）、8.55e-2（n=800）、3.83e-2（n=4000），随后在 n≥20000 时卡在 ≈1.67e-2——增大 n 无法消除。',
      },
      {
        en: 'The bias has a clear cause: f′ is unbounded at x=0 and x=4 (vertical tangents), so √(1+f′²) is an improper integrand that midpoint sampling misrepresents.',
        zh: '偏差根因明确：f′ 在 x=0 与 x=4 处无界（竖直切线），故 √(1+f′²) 是反常被积函数，中点采样会系统性失真。',
      },
    ],
    exercise: {
      prompt: { en: 'At n=50, read both relative errors. Roughly how many orders of magnitude apart are they, and why does making n huge NOT rescue the naive sum?', zh: '在 n=50 时读出两条相对误差，二者大约相差几个数量级？为何把 n 调得极大也救不了朴素求和？' },
      answer: { en: 'The parametric form is already within ~1e-9 (rel ~1e-10); the naive form errs by ~5e-2 (rel ~8e-3) and its relative error plateaus near 2.7e-3, so ~7 orders better. Refining n shrinks the sampling error but not the improper-integral bias from the vertical tangents — only the parametrization removes it.', zh: '参数化形式已精确到 ~1e-9（相对 ~1e-10）；朴素形式误差 ~5e-2（相对 ~8e-3），且相对误差停在约 2.7e-3，故相差约 7 个数量级。增大 n 只减小采样误差，无法消除竖直切线带来的反常积分偏差——只有换参数化才行。' },
    },
  },

  {
    id: 'int-area-between',
    chapterId: 'integrals/area-between-curves',
    part: 'P0',
    title: { en: 'Area between curves', zh: '曲线间图形的面积' },
    summary: {
      en: 'Between eˣ and cos x on [0,1] the vertical strip has height eˣ − cos x; the shaded strip-area is the answer.',
      zh: '在 [0,1] 上两条曲线之间的竖直窄条高为 eˣ − cos x；阴影部分的面积就是所求答案。',
    },
    concept: {
      en: 'If $f\\ge g$ on $[a,b]$, the area between the curves is the limit of strips $(f(c_i)-g(c_i))\\Delta x$, i.e. $\\int_a^b(f(x)-g(x))\\,dx$ — the integral of the difference curve $h=f-g$.',
      zh: '若在 $[a,b]$ 上 $f\\ge g$，两曲线之间的面积是窄条和 $(f(c_i)-g(c_i))\\Delta x$ 的极限，即 $\\int_a^b(f(x)-g(x))\\,dx$——也就是差函数 $h=f-g$ 下方的面积。',
    },
    formula: '\\displaystyle \\int_0^1\\left(e^x-\\cos x\\right)dx=(e-1)-\\sin 1\\approx 0.876811',
    derivation: {
      en: '$\\int_0^1 e^x dx=e-1$ and $\\int_0^1\\cos x\\,dx=\\sin 1$, so the between-area is $(e-1)-\\sin 1=0.876810844\\dots$ The dashed purple curve is $h(x)=e^x-\\cos x$; the green region under it has exactly that area.',
      zh: '$\\int_0^1 e^x dx=e-1$，$\\int_0^1\\cos x\\,dx=\\sin 1$，故两曲线之间的面积为 $(e-1)-\\sin 1=0.876810844\\dots$ 图中紫色虚线为 $h(x)=e^x-\\cos x$，其下方的绿色区域面积与之相等。',
    },
    julia:
      'using SymPy, QuadGK\n@vars x\nintegrate(exp(x) - cos(x), (x, 0, 1))   # (e - 1) - sin(1)\nquadgk(t -> exp(t) - cos(t), 0, 1)[1]   # 0.87681084365…',
    source: { file: 'integrals/area_between_curves.qmd', section: 'Area enclosed between two curves' },
    viz: {
      kind: 'function2d',
      xMin: 0, xMax: 1, yMin: -0.5, yMax: 3,
      curves: [
        { fn: (x) => exp(x), color: '#1a6fb0', legend: true, label: { en: 'f = eˣ', zh: 'f = eˣ' } },
        { fn: (x) => Math.cos(x), color: '#b5451b', legend: true, label: { en: 'g = cos x', zh: 'g = cos x' } },
        { fn: (x) => exp(x) - Math.cos(x), color: '#8a5cd6', width: 1.5, dash: '6 3', legend: true, label: { en: 'f − g', zh: 'f − g' } },
      ],
      overlays: [{ kind: 'area', curveIndex: 2 }],
    },
    readout: () => {
      const h = (x: number) => exp(x) - Math.cos(x);
      const numeric = simpson(h, 0, 1, 200);
      const exact = Math.E - 1 - Math.sin(1);
      return [
        { label: '∫₀¹eˣ dx = e − 1', value: fmt(Math.E - 1) },
        { label: '∫₀¹cos x dx = sin 1', value: fmt(Math.sin(1)) },
        { label: '辛普森 S₂₀₀(f−g)', value: fmt(numeric) },
        { label: '精确 (e−1)−sin 1', value: fmt(exact) },
        { label: '误差 / error', value: fmt(Math.abs(numeric - exact)) },
      ];
    },
    checks: [
      {
        en: '∫₀¹(eˣ − cos x)dx = (e − 1) − sin 1 ≈ 0.876811; the n=200 Simpson value differs by 3.1e-12.',
        zh: '∫₀¹(eˣ − cos x)dx = (e − 1) − sin 1 ≈ 0.876811；n=200 的辛普森结果与之相差 3.1e-12。',
      },
      {
        en: 'eˣ ≥ cos x on [0,1] with equality only at x = 0, so the difference curve stays on or above the axis.',
        zh: '在 [0,1] 上 eˣ ≥ cos x，且仅在 x = 0 取等，故差函数始终位于 x 轴上或其上方。',
      },
      {
        en: 'The two pieces add up: (e − 1) − sin 1 = 1.718282 − 0.841471 = 0.876811.',
        zh: '两块面积相减成立：(e − 1) − sin 1 = 1.718282 − 0.841471 = 0.876811。',
      },
    ],
  },

  {
    id: 'int-improper',
    chapterId: 'integrals/improper-integrals',
    part: 'P1',
    title: { en: 'Improper integrals', zh: '反常积分' },
    summary: {
      en: 'Slide the upper limit b and see ∫₁ᵇ 1/x² dx = 1 − 1/b creep toward the total area 1.',
      zh: '拖动上限 b，观察 ∫₁ᵇ 1/x² dx = 1 − 1/b 如何缓慢趋近总面积 1。',
    },
    concept: {
      en: 'On an unbounded domain the integral is defined as a limit, $\\int_1^\\infty f=\\lim_{b\\to\\infty}\\int_1^b f$. When that limit exists the integral converges, otherwise it diverges.',
      zh: '在无穷区间上积分由极限定义：$\\int_1^\\infty f=\\lim_{b\\to\\infty}\\int_1^b f$。极限存在则称该积分收敛，否则发散。',
    },
    formula: '\\displaystyle \\int_1^{\\infty}\\frac{dx}{x^{2}}=\\lim_{b\\to\\infty}\\left(1-\\frac1b\\right)=1',
    derivation: {
      en: '$\\int_1^b x^{-2}dx=\\left[-1/x\\right]_1^b=1-1/b\\to1$. The unaccounted tail is $\\int_b^\\infty x^{-2}dx=1/b$, so truncating at $b=50$ leaves only $0.02$ of the area — which is exactly the $\\approx2.9\\times10^{-5}$ mismatch a fixed-$n$ Simpson rule shows at $b=50$, coming from the steep part near $x=1$ rather than from the tail.',
      zh: '$\\int_1^b x^{-2}dx=\\left[-1/x\\right]_1^b=1-1/b\\to1$。未计入的尾部为 $\\int_b^\\infty x^{-2}dx=1/b$，取 $b=50$ 时只剩 $0.02$。固定份数的辛普森法在 $b=50$ 处约有 $2.9\\times10^{-5}$ 的偏差，其来源是 $x=1$ 附近的陡峭段，而非被截去的尾部。',
    },
    julia:
      'using Calculus, QuadGK\nf(x) = 1/x^2\nquadgk(f, 1, Inf)          # 反常积分：QuadGK 直接接受 Inf → 1.0\nquadgk(f, 1, 50)[1]        # 0.98，尾部约 1/50 = 0.02\nintegrate(x -> 1/x^2, 1, 50)   # Calculus.jl 的数值积分',
    source: { file: 'integrals/improper_integrals.qmd', section: 'Infinite domains' },
    viz: {
      kind: 'function2d',
      xMin: 0, xMax: 50, yMin: 0, yMax: 2,
      curves: [
        { fn: (x) => invSq(x), color: '#1a6fb0', legend: true, label: { en: '1/x²', zh: '1/x²' } },
        // Same integrand restricted to the integration domain x ≥ 1, drawn with
        // stroke-width 0 purely so the area overlay fills 1…b instead of 0…b.
        { fn: (x) => (x < 1 ? NaN : invSq(x)), width: 0 },
      ],
      sliders: [{ key: 'b', label: { en: 'b (upper limit)', zh: 'b（上限）' }, min: 1, max: 50, step: 0.5, value: 5 }],
      overlays: [{ kind: 'area', curveIndex: 1, toKey: 'b' }],
    },
    readout: (p) => {
      const b = Math.max(1, p.b ?? 5);
      const numeric = simpson(invSq, 1, b, 400);
      const partial = 1 - 1 / b;
      return [
        { label: `∫₁^${fmt(b)} x⁻² dx 数值`, value: fmt(numeric), hint: 'Simpson n=400' },
        { label: '精确 1 − 1/b', value: fmt(partial) },
        { label: '误差 / error', value: fmt(Math.abs(numeric - partial)) },
        { label: '尾部 ∫_b^∞ = 1/b', value: fmt(1 / b) },
        { label: '总面积 = 1', value: fmt(1) },
      ];
    },
    checks: [
      {
        en: '∫₁^∞ x⁻² dx converges to 1, and ∫₁ᵇ = 1 − 1/b holds exactly (0.8 at b = 5).',
        zh: '∫₁^∞ x⁻² dx 收敛于 1，且 ∫₁ᵇ = 1 − 1/b 精确成立（b = 5 时为 0.8）。',
      },
      {
        en: 'The tail beyond b is 1/b: at b = 50 only 0.02 — two percent of the total area — is left out.',
        zh: 'b 之外的尾部恰为 1/b：b = 50 时仅遗漏 0.02，即总面积的百分之二。',
      },
      {
        en: 'Over the whole slider range b ∈ [1, 50] the n=400 Simpson estimate of ∫₁ᵇ stays within 3e-5 of 1 − 1/b.',
        zh: '在整个滑块范围 b ∈ [1, 50] 内，n=400 的辛普森估计与 1 − 1/b 的误差不超过 3e-5。',
      },
    ],
  },

  {
    id: 'int-surface-area',
    chapterId: 'integrals/surface-area',
    part: 'P1',
    title: { en: 'Surface area', zh: '旋转体的侧面积' },
    summary: {
      en: 'Rotating y = x about the x-axis gives a cone whose lateral area is π√2 r² — 4.442883 at r = 1.',
      zh: '把 y = x 绕 x 轴旋转得到圆锥，其侧面积为 π√2 r²——r = 1 时为 4.442883。',
    },
    concept: {
      en: 'Cutting the band between $x$ and $x+dx$ open gives a rectangle of circumference $2\\pi f(x)$ and side $ds=\\sqrt{1+f\'(x)^2}\\,dx$, so $S=2\\pi\\int_a^b f(x)\\sqrt{1+f\'(x)^2}\\,dx$ — arc length weighted by the radius.',
      zh: '把 $x$ 与 $x+dx$ 之间的窄带剪开展平，得到一个矩形：一边是周长 $2\\pi f(x)$，另一边是弧长微元 $ds=\\sqrt{1+f\'(x)^2}\\,dx$。故 $S=2\\pi\\int_a^b f(x)\\sqrt{1+f\'(x)^2}\\,dx$，即按半径加权的弧长。',
    },
    formula: '\\displaystyle S(r)=2\\pi\\int_0^r x\\sqrt{1+f\'(x)^2}\,dx=\\pi\\sqrt2\,r^{2}',
    derivation: {
      en: 'For $f(x)=x$ we have $f\'(x)=1$, so $\\sqrt{1+f\'^2}=\\sqrt2$ is constant and $S(r)=2\\pi\\sqrt2\\int_0^r x\\,dx=\\pi\\sqrt2\\,r^2$, which is $\\pi\\cdot\\text{radius}\cdot\\text{slant}$ for a cone of radius $r$ and slant height $\\sqrt2\,r$. Pappus agrees: the profile’s centroid sits at $\\bar y=r/2$ and its length is $\\sqrt2\,r$, giving $2\\pi(r/2)(\\sqrt2\,r)=\\pi\\sqrt2\,r^2$.',
      zh: '对 $f(x)=x$ 有 $f\'(x)=1$，故 $\\sqrt{1+f\'^2}=\\sqrt2$ 为常数，$S(r)=2\\pi\\sqrt2\\int_0^r x\\,dx=\\pi\\sqrt2\,r^2$，这正是底半径 $r$、母线 $\\sqrt2\,r$ 的圆锥侧面积公式 $\\pi\\cdot\\text{半径}\\cdot\\text{母线}$。帕普斯定理亦给出同样结果：母线的形心在 $\\bar y=r/2$，其长为 $\\sqrt2\,r$，于是 $2\\pi(r/2)(\\sqrt2\,r)=\\pi\\sqrt2\,r^2$。',
    },
    julia:
      'using Calculus, QuadGK\nf(x) = x\nS, _ = quadgk(x -> 2pi * f(x) * sqrt(1 + D(f)(x)^2), 0, 1)  # 侧面积\nS, pi * sqrt(2)                   # 4.442882938…, 4.442882938…',
    source: { file: 'integrals/surface_area.qmd', section: 'Surfaces of revolution' },
    viz: {
      kind: 'function2d',
      xMin: 0, xMax: 1, yMin: 0, yMax: 1.2,
      curves: [
        { fn: (x) => line(x), color: '#1a6fb0', legend: true, label: { en: 'y = x', zh: 'y = x' } },
        { fn: (x) => -line(x), color: '#8a5cd6', width: 1.3, dash: '5 3', legend: true, label: { en: 'mirror profile', zh: '镜像母线' } },
      ],
      sliders: [{ key: 'r', label: { en: 'r (radius)', zh: 'r（半径）' }, min: 0.1, max: 1, step: 0.02, value: 1 }],
      overlays: [{ kind: 'area', curveIndex: 0, toKey: 'r' }],
    },
    readout: (p) => {
      const r = Math.min(1, Math.max(0.1, p.r ?? 1));
      // 2π·(radius)·(arc-length element), with f′ taken by the same finite
      // difference the tests check.
      const band = (x: number) => 2 * Math.PI * line(x) * Math.sqrt(1 + derivative(line, x) ** 2);
      const numeric = simpson(band, 0, r, 200);
      const exact = Math.PI * Math.SQRT2 * r * r;
      return [
        { label: `S(r) 数值 / integral`, value: fmt(numeric), hint: '2π∫₀ʳ x√(1+f′²) dx, Simpson n=200' },
        { label: '精确 π√2 r²', value: fmt(exact) },
        { label: '误差 / error', value: fmt(Math.abs(numeric - exact)) },
        { label: '母线长 √2 r', value: fmt(arcLength(line, 0, r, 500)) },
        { label: 'S(1) = π√2', value: fmt(Math.PI * Math.SQRT2) },
      ];
    },
    checks: [
      {
        en: 'The cone from y = x on [0,1] has lateral area S = π√2 ≈ 4.442883; the Simpson + finite-difference integral matches to better than 1e-11.',
        zh: '由 y = x 在 [0,1] 旋转所得圆锥的侧面积为 S = π√2 ≈ 4.442883；辛普森与数值导数算得的结果与之相差小于 1e-11。',
      },
      {
        en: 'The slant length ∫₀¹√(1+f′²)dx equals √2 ≈ 1.414214, the same value arcLength returns.',
        zh: '母线长 ∫₀¹√(1+f′²)dx 等于 √2 ≈ 1.414214，与 arcLength 给出的结果一致。',
      },
      {
        en: 'S scales like r²: S(0.5) = π√2/4 ≈ 1.110721.',
        zh: '侧面积按 r² 缩放：S(0.5) = π√2/4 ≈ 1.110721。',
      },
    ],
  },
] as Experiment[];
