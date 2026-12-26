import type { Experiment } from '@/lib/types';
import { derivative, firstDerivative, newton } from '@/math/calculus';
import { fmt } from '@/visualizations/svg';

// Limits (chapter “Limits”, “Continuity”, “Limits, issues, extensions of the
// concept”, “Implications of continuity”) plus the precalculus bridge
// (“Function transformations”, “The inverse of a function”). Every model below
// returns a non-finite value exactly where the formula itself is undefined, so
// curvePaths breaks the stroke there instead of drawing across a hole, a jump or
// an asymptote. Readouts are computed with the same primitives the Vitest suite
// verifies (derivative / firstDerivative / newton) and rendered with fmt.

/** f(x) = sin(x)/x — the book’s motivating example; 0/0 at x = 0. */
const sinc = (x: number) => (x === 0 ? NaN : Math.sin(x) / x);

/** g(x) = (x² − 1)/(x − 1) = x + 1 for x ≠ 1, hole at x = 1. */
const removable = (x: number) => (x === 1 ? NaN : (x * x - 1) / (x - 1));

/** The sign step |x|/x: left limit −1, right limit +1, undefined at 0. */
const step = (x: number) => (x === 0 ? NaN : x < 0 ? -1 : 1);

/** 1/x — undefined at 0, one-sided limits ±∞. */
const reciprocal = (x: number) => (x === 0 ? NaN : 1 / x);

/** 1/x restricted to the drawn band so no stroke hugs the frame at the pole. */
const reciprocalView = (x: number) => {
  const y = reciprocal(x);
  return !Number.isFinite(y) || Math.abs(y) > 4 ? NaN : y;
};

/** IVT model f(x) = x³ + x − 1: f(0) = −1 and f(1) = 1 with f′ > 0. */
const cubic = (x: number) => x ** 3 + x - 1;
const cubicSlope = (x: number) => 3 * x * x + 1;

/** ln x with its domain guard (undefined for x ≤ 0). */
const ln = (x: number) => (x > 0 ? Math.log(x) : NaN);

/** eˣ and ln x, each drawn only while it lies inside the y ∈ [−3, 3] window. */
const expView = (x: number) => (Math.exp(x) > 3 ? NaN : Math.exp(x));
const lnView = (x: number) => {
  const y = ln(x);
  return !Number.isFinite(y) || y < -3 ? NaN : y;
};

/** a·sin(b(x − h)) + k; the fallbacks keep the curve finite with no params. */
const sineTransform = (x: number, p: Record<string, number>) =>
  (p.a ?? 1) * Math.sin((p.b ?? 1) * (x - (p.h ?? 0))) + (p.k ?? 0);

export default [
  {
    id: 'lim-limit-intuitive',
    chapterId: 'limits/limits',
    part: 'P0',
    title: { en: 'Sliding into a limit: sin x / x', zh: '滑动逼近极限：sin x / x' },
    summary: {
      en: 'Slide x₀ toward 0 through the book’s own picture of f(x) = sin(x)/x: the values gather at 1 even though f(0) is undefined.',
      zh: '在原书 f(x) = sin(x)/x 的图像上把 x₀ 滑向 0：函数值不断聚向 1，尽管 f(0) 本身没有定义。',
    },
    concept: {
      en: 'The chapter “Limits” builds the idea graphically: as $x$ nears $0$ the values of $\\sin(x)/x$ near a single number, $L=1$. The formula is meaningless at $x=0$ (it reads $0/0$), yet the limit exists — the hole is *removable*. Since $\\sin 0 = 0$, the quotient is precisely the difference quotient $\\frac{\\sin x - \\sin 0}{x - 0}$, so this limit is also the derivative of $\\sin$ at $0$.',
      zh: '原书 “Limits” 一章先从图形引入极限：当 $x$ 趋近 $0$ 时，$\\sin(x)/x$ 的取值趋近唯一个数 $L=1$。该式在 $x=0$ 处毫无意义（它是 $0/0$），但极限仍然存在——这个破洞是“可去”的。又因为 $\\sin 0=0$，这个商恰好就是差商 $\\frac{\\sin x-\\sin 0}{x-0}$，所以该极限同时也正是 $\\sin$ 在 $0$ 处的导数。',
    },
    formula: '\\displaystyle \\lim_{x\\to 0}\\frac{\\sin x}{x}=1,\\qquad f(0)=\\frac{0}{0}\\ \\text{undefined}',
    derivation: {
      en: 'For $0<x<\\pi/2$ the geometric squeeze gives $\\cos x\\le\\frac{\\sin x}{x}\\le 1$, and $\\cos x\\to 1$, so the limit is $1$. Numerically $\\left|\\frac{\\sin x}{x}-1\\right|\\approx \\frac{x^2}{6}$, which is why halving $x_0$ cuts the error by four.',
      zh: '当 $0<x<\\pi/2$ 时，由几何夹逼可得 $\\cos x\\le\\frac{\\sin x}{x}\\le 1$，而 $\\cos x\\to 1$，故极限为 $1$。数值上 $\\left|\\frac{\\sin x}{x}-1\\right|\\approx\\frac{x^2}{6}$，这就是把 $x_0$ 减半误差便缩小到四分之一的原因。',
    },
    julia: `using SymPy                     # 原书此节使用 SymPy（另有 Richardson 做数值极限）
@vars x
limit(sin(x)/x, x, 0)                    # 1
[sin(x)/x for x in [1e-1, 1e-3, 1e-5]]   # 数值趋势：0.998334…, 1.0, 1.0`,
    source: { file: 'limits/limits.qmd', section: 'Graphical approaches to limits' },
    viz: {
      kind: 'function2d',
      xMin: -8, xMax: 8, yMin: -0.5, yMax: 1.2,
      curves: [
        {
          fn: (x) => sinc(x),
          color: '#1a6fb0',
          legend: true,
          label: { en: 'f(x) = sin x / x', zh: 'f(x) = sin x / x' },
        },
      ],
      sliders: [{ key: 'x0', label: { en: 'x₀', zh: 'x₀' }, min: -8, max: 8, step: 0.05, value: 0.5 }],
      // The hole at x = 0: the curve itself returns NaN there, so the stroke breaks.
      points: [{ x: 0, label: { en: 'hole (removable)', zh: '可去间断点' }, draggable: false }],
      overlays: [{ kind: 'tangent', fromKey: 'x0', curveIndex: 0 }],
    },
    readout: (p) => [
      { label: 'f(x₀) = sin x₀ / x₀', value: fmt(sinc(p.x0)) },
      { label: '|f(x₀) − 1|', value: fmt(Math.abs(sinc(p.x0) - 1)) },
      { label: 'f(−x₀) 另一侧 / other side', value: fmt(sinc(-p.x0)) },
      { label: '(sin)′(0) 即此极限 / equals limit', value: fmt(derivative(Math.sin, 0)) },
    ],
    checks: [
      {
        en: 'lim of sin x / x as x → 0 is 1; the value at 0 is undefined, and the discontinuity is removable.',
        zh: 'x→0 时 sin x / x 的极限为 1；函数在 0 处无定义，该间断点是可去的。',
      },
      {
        en: 'sin(−x)/(−x) = sin(x)/x, so the left and right limits coincide at every x₀.',
        zh: '由 sin(−x)/(−x) = sin(x)/x，左右两侧在任何 x₀ 处的取值都相同。',
      },
      {
        en: 'At x₀ = 0.05 the value is 0.99958 (error 4.166e−4 ≈ x₀²/6).',
        zh: '当 x₀ = 0.05 时函数值为 0.99958，误差 4.166e−4，约等于 x₀²/6。',
      },
    ],
  },

  {
    id: 'lim-continuity-removable',
    chapterId: 'limits/continuity',
    part: 'P0',
    title: { en: 'Removable hole: (x² − 1)/(x − 1)', zh: '可去破洞：(x² − 1)/(x − 1)' },
    summary: {
      en: 'Cancel the factor and the graph becomes a straight line with one point punched out at x = 1.',
      zh: '约去公因子后图像就是一条直线，只是在 x = 1 处被挖去了一个点。',
    },
    concept: {
      en: 'In “Continuity” a point $c$ is a *removable singularity* when $f$ fails to be continuous at $c$ but becomes continuous once $f(c)$ is redefined as $\\lim_{x\\to c}f(x)$. Here $g(x)=\\frac{x^2-1}{x-1}$ agrees with $x+1$ at every $x\\neq 1$, so the missing value can be filled in by the limit.',
      zh: '在 “Continuity” 一节中，若 $f$ 在 $c$ 处不连续，但把 $f(c)$ 重新定义为 $\\lim_{x\\to c}f(x)$ 之后就连续，则称 $c$ 为 $f$ 的可去奇点。此处 $g(x)=\\frac{x^2-1}{x-1}$ 在所有 $x\\neq 1$ 处都与 $x+1$ 相等，因此缺掉的那个值正好可以用极限补上。',
    },
    formula: '\\displaystyle \\frac{x^2-1}{x-1}=\\frac{(x-1)(x+1)}{x-1}=x+1\\quad(x\\neq 1)',
    derivation: {
      en: 'Factoring gives $g(x)=x+1$ for $x\\neq 1$, hence $\\lim_{x\\to 1}g(x)=2$. Direct substitution gives $\\frac{0}{0}$, an indeterminate form: $g$ has no value at $1$, only a limit. Assigning $g(1):=2$ makes $g$ continuous everywhere.',
      zh: '因式分解得 $x\\neq 1$ 时 $g(x)=x+1$，于是 $\\lim_{x\\to 1}g(x)=2$。而直接代入得到 $\\frac{0}{0}$ 这一不定式：$g$ 在 $1$ 处没有函数值，只有极限。只要规定 $g(1):=2$，$g$ 就在处处连续。',
    },
    julia: `using SymPy
@vars x
g(x) = (x^2 - 1)/(x - 1)
simplify((x^2 - 1)/(x - 1))   # x + 1
limit(g, x, 1)                # 2，而 g(1) = 0.0/0.0 = NaN`,
    source: { file: 'limits/continuity.qmd', section: 'Examples of discontinuity' },
    viz: {
      kind: 'function2d',
      xMin: -2, xMax: 4, yMin: -2, yMax: 5,
      curves: [
        {
          fn: (x) => removable(x),
          color: '#1a6fb0',
          legend: true,
          label: { en: 'x² − 1 / (x − 1)', zh: 'x² − 1 / (x − 1)' },
        },
        {
          fn: (x) => x + 1,
          color: '#999999',
          width: 1.2,
          dash: '5 3',
          legend: true,
          label: { en: 'y = x + 1 (extension)', zh: 'y = x + 1（补充后的直线）' },
        },
      ],
      sliders: [{ key: 'x0', label: { en: 'x₀', zh: 'x₀' }, min: -2, max: 4, step: 0.05, value: 2 }],
      points: [{ x: 1, label: { en: 'hole', zh: '破洞' }, draggable: false }],
      overlays: [{ kind: 'tangent', fromKey: 'x0', curveIndex: 0 }],
    },
    readout: (p) => {
      const d = 1e-3;
      const left = removable(1 - d);
      const right = removable(1 + d);
      const slope = p.x0 === 1 ? NaN : derivative(removable, p.x0);
      return [
        { label: 'g(x₀)', value: fmt(removable(p.x0)) },
        { label: 'x₀ + 1', value: fmt(p.x0 + 1) },
        { label: '|g(x₀) − (x₀ + 1)|', value: fmt(Math.abs(removable(p.x0) - (p.x0 + 1))) },
        { label: 'g(1−0.001) / g(1+0.001)', value: fmt(left) + ' / ' + fmt(right) },
        { label: '双边平均 ≈ lim / two-sided', value: fmt((left + right) / 2) },
        { label: "g′(x₀) 数值 / numeric", value: Number.isFinite(slope) ? fmt(slope) : '无定义 / none' },
      ];
    },
    checks: [
      {
        en: 'g(x) = x + 1 for every x ≠ 1, so lim of g as x → 1 is 2, while g(1) = 0/0 has no value.',
        zh: '当 x ≠ 1 时恒有 g(x) = x + 1，故 x→1 时 g 的极限为 2，而 g(1) = 0/0 没有取值。',
      },
      {
        en: 'g(0.999) = 1.999 and g(1.001) = 2.001: the two sides approach the same number.',
        zh: 'g(0.999) = 1.999 且 g(1.001) = 2.001：两侧趋近于同一个数。',
      },
      {
        en: 'Defining g(1) := 2 makes g continuous at 1 — the discontinuity was removable.',
        zh: '若补充定义 g(1) := 2，则 g 在 1 处连续——该间断是可去的。',
      },
    ],
    exercise: {
      prompt: {
        en: 'Which value must be assigned to g(1) so that g becomes continuous at x = 1?',
        zh: '应当把 g(1) 规定为多少，才能让 g 在 x = 1 处连续？',
      },
      answer: { en: '2, the value of the simplified form x + 1 at x = 1.', zh: '取 2，即化简式 x + 1 在 x = 1 处的值。' },
    },
  },

  {
    id: 'lim-jump-asymptote',
    chapterId: 'limits/limits-extensions',
    part: 'P0',
    title: { en: 'Jump vs. infinite discontinuity', zh: '跳跃间断与无穷间断' },
    summary: {
      en: 'Compare |x|/x, which jumps between two finite one-sided limits, with 1/x, which blows past every bound.',
      zh: '对比 |x|/x（左右极限存在但不相等的跳跃）与 1/x（无限增大的无穷间断）。',
    },
    concept: {
      en: '“Limits, issues, extensions of the concept” adds one-sided limits to sort out the failures. A *jump* has both one-sided limits but unequal ones, as $\\frac{|x|}{x}$ does at $0$ ($-1$ from the left, $+1$ from the right). An *infinite* discontinuity has one-sided limits that are $\\pm\\infty$, as $\\frac1x$ does at $0$: no finite $L$ can be approached.',
      zh: '“Limits, issues, extensions of the concept” 一节引入单侧极限来给各种失效情形分类。*跳跃*间断的左右极限都存在却不相等，例如 $\\frac{|x|}{x}$ 在 $0$ 处（左为 $-1$，右为 $+1$）；*无穷*间断的单侧极限为 $\\pm\\infty$，例如 $\\frac1x$ 在 $0$ 处：任何有限的 $L$ 都无法被逼近。',
    },
    formula: '\\displaystyle \\lim_{x\\to 0^-}\\frac{|x|}{x}=-1\\neq 1=\\lim_{x\\to 0^+}\\frac{|x|}{x},\\qquad \\lim_{x\\to 0^+}\\frac1x=+\\infty',
    derivation: {
      en: 'For $x<0$, $|x|=-x$ so $\\frac{|x|}{x}=-1$; for $x>0$ it is $1$. Both one-sided limits exist and differ, so the two-sided limit does not exist. For $\\frac1x$, taking $x=\\delta$ gives $\\frac1\\delta$ and $x=-\\delta$ gives $-\\frac1\\delta$; as $\\delta\\to 0$ these leave every bounded interval, so $\\frac1x$ has neither a finite limit nor an infinite limit that agrees on both sides.',
      zh: '当 $x<0$ 时 $|x|=-x$，故 $\\frac{|x|}{x}=-1$；当 $x>0$ 时其值为 $1$。左右极限都存在但不相等，因此双侧极限不存在。对 $\\frac1x$，取 $x=\\delta$ 得 $\\frac1\\delta$，取 $x=-\\delta$ 得 $-\\frac1\\delta$；当 $\\delta\\to 0$ 时二者会冲出任何有界区间，所以 $\\frac1x$ 在 $0$ 处既无有限极限，两侧也谈不上同一无穷。',
    },
    julia: `using SymPy
@vars x
f(x) = abs(x)/x
limit(f, x, 0, dir = "-")     # -1（左极限）
limit(f, x, 0, dir = "+")     #  1（右极限）
limit(1/x, x, 0, dir = "+")   # +Inf：极限不存在`,
    source: { file: 'limits/limits_extensions.qmd', section: 'Right and left limits' },
    viz: {
      kind: 'function2d',
      xMin: -4, xMax: 4, yMin: -4, yMax: 4,
      curves: [
        {
          fn: (x) => step(x),
          color: '#2e7d4f',
          width: 2,
          dash: '6 3',
          legend: true,
          label: { en: '|x| / x (jump)', zh: '|x| / x（跳跃）' },
        },
        {
          fn: (x) => reciprocalView(x),
          color: '#1a6fb0',
          legend: true,
          label: { en: '1 / x (pole)', zh: '1 / x（无穷间断）' },
        },
      ],
      sliders: [{ key: 'x0', label: { en: 'x₀', zh: 'x₀' }, min: -4, max: 4, step: 0.05, value: 1.5 }],
      overlays: [{ kind: 'tangent', fromKey: 'x0', curveIndex: 1 }],
    },
    readout: (p) => {
      const d = 1e-2;
      const slope = p.x0 === 0 ? NaN : firstDerivative(reciprocal, p.x0);
      return [
        { label: '|x₀| / x₀', value: fmt(step(p.x0)) },
        { label: '1 / x₀', value: fmt(reciprocal(p.x0)) },
        { label: '1/(+0.01) / 1/(−0.01)', value: fmt(reciprocal(d)) + ' / ' + fmt(reciprocal(-d)) },
        { label: '斜率 数值 / 精确 slope', value: fmt(slope) + ' / ' + fmt(p.x0 === 0 ? NaN : -1 / (p.x0 * p.x0)) },
        { label: '跳跃幅度 jump', value: fmt(step(0.05) - step(-0.05)) },
      ];
    },
    checks: [
      {
        en: '1/x has no finite limit at 0: 1/0.01 = 100 while 1/−0.01 = −100 (an infinite discontinuity).',
        zh: '1/x 在 0 处没有有限极限：1/0.01 = 100，而 1/(−0.01) = −100（无穷间断）。',
      },
      {
        en: 'The step |x|/x jumps from −1 on the left to +1 on the right; both one-sided limits exist but differ, so no limit exists.',
        zh: '|x|/x 从左侧的 −1 跳到右侧的 +1；两侧单侧极限都存在但不相等，故极限不存在。',
      },
      {
        en: 'Away from 0 the slope of 1/x is −1/x₀², matching the numerical derivative — the failure is isolated at 0.',
        zh: '在 0 以外，1/x 的斜率为 −1/x₀²，与数值导数一致——问题只出在 x = 0 处。',
      },
    ],
  },

  {
    id: 'lim-ivt-root',
    chapterId: 'limits/intermediate-value-theorem',
    part: 'P0',
    title: { en: 'IVT: a continuous f must hit 0', zh: '介值定理：连续函数必过零点' },
    summary: {
      en: 'f(x) = x³ + x − 1 changes sign on [0, 1], so continuity forces a root; Newton finds it.',
      zh: 'f(x) = x³ + x − 1 在 [0, 1] 上变号，连续性便保证了零点的存在；牛顿法把它求出来。',
    },
    concept: {
      en: '“Implications of continuity” is the chapter on the Intermediate Value Theorem: if $f$ is continuous on $[a,b]$ and $m$ lies between $f(a)$ and $f(b)$, some $c\\in(a,b)$ has $f(c)=m$. With $f(x)=x^3+x-1$, $f(0)=-1$ and $f(1)=1$, so $0$ is attained; the book pairs this guarantee with bracketed zero-finding (`find_zero(f, (a, b))`).',
      zh: '“Implications of continuity” 一章讲介值定理：若 $f$ 在 $[a,b]$ 上连续，且 $m$ 介于 $f(a)$ 与 $f(b)$ 之间，则必存在 $c\\in(a,b)$ 使 $f(c)=m$。取 $f(x)=x^3+x-1$，有 $f(0)=-1$、$f(1)=1$，因此 $0$ 一定被取到；原书把这一存在性保证与区间二分式的求根（`find_zero(f, (a, b))`）配套介绍。',
    },
    formula: '\\displaystyle f(0)=-1<0<f(1)=1\\ \\Rightarrow\\ \\exists\\,c\\in(0,1):\\ f(c)=0',
    derivation: {
      en: '$f$ is a polynomial, hence continuous, and $f\'(x)=3x^2+1\\ge 1>0$, so $f$ strictly increases and the root is unique: $c\\approx 0.6823278$. Newton’s iteration $x_{n+1}=x_n-\\frac{x_n^3+x_n-1}{3x_n^2+1}$ converges to it from any starting point in $[0,1]$.',
      zh: '$f$ 是多项式，故连续；又 $f\'(x)=3x^2+1\\ge 1>0$，所以 $f$ 严格递增，零点唯一，为 $c\\approx 0.6823278$。牛顿迭代 $x_{n+1}=x_n-\\frac{x_n^3+x_n-1}{3x_n^2+1}$ 从 $[0,1]$ 中任何起点都会收敛到它。',
    },
    julia: `using Roots
f(x) = x^3 + x - 1
f(0), f(1)              # (-1, 1)：区间端点异号
c = find_zero(f, (0, 1))    # 0.682327803828019…
f(c)                    # 约 0`,
    source: { file: 'limits/intermediate_value_theorem.qmd', section: 'Intermediate Value Theorem' },
    viz: {
      kind: 'function2d',
      xMin: -0.2, xMax: 1.2, yMin: -2, yMax: 2,
      curves: [
        {
          fn: (x) => cubic(x),
          color: '#1a6fb0',
          legend: true,
          label: { en: 'x³ + x − 1', zh: 'x³ + x − 1' },
        },
        {
          fn: () => 0,
          color: '#b5451b',
          width: 1.2,
          dash: '5 3',
          legend: true,
          label: { en: 'y = 0 (target value)', zh: 'y = 0（目标值）' },
        },
      ],
      sliders: [{ key: 'x0', label: { en: 'x₀', zh: 'x₀（起点）' }, min: 0, max: 1, step: 0.01, value: 0.5 }],
      overlays: [{ kind: 'newtonSteps', fromKey: 'x0', curveIndex: 0, count: 5 }],
    },
    readout: (p) => {
      const y = cubic(p.x0);
      const { root, converged } = newton(cubic, cubicSlope, p.x0, 40);
      return [
        { label: 'f(x₀) = x₀³ + x₀ − 1', value: fmt(y) },
        { label: '符号 / sign', value: y < 0 ? '< 0（负）' : y > 0 ? '> 0（正）' : '= 0' },
        { label: 'f(0) · f(1)', value: fmt(cubic(0) * cubic(1)) },
        { label: '零点 c / root', value: root !== undefined ? fmt(root, 9) : '—' },
        { label: 'f(c)', value: fmt(root !== undefined ? cubic(root) : NaN) },
        { label: '收敛 / converged', value: converged ? '✓' : '✗' },
      ];
    },
    checks: [
      {
        en: 'f(0) = −1 and f(1) = 1 with f continuous, so some c in (0,1) has f(c) = 0; c ≈ 0.6823278.',
        zh: 'f(0) = −1、f(1) = 1 且 f 连续，故区间 (0,1) 内必有 c 使 f(c) = 0；c ≈ 0.6823278。',
      },
      {
        en: 'The root is unique: f′(x) = 3x² + 1 ≥ 1 > 0, so f is strictly increasing.',
        zh: '零点是唯一的：因为 f′(x) = 3x² + 1 ≥ 1 > 0，f 严格递增。',
      },
      {
        en: 'f(0.6823278) ≈ −9.2e−9, so the quoted 7-digit root leaves |f| below 1e−8.',
        zh: 'f(0.6823278) ≈ −9.2e−9，按 7 位有效数字取值时 |f| 小于 1e−8。',
      },
    ],
    exercise: {
      prompt: {
        en: 'Can the IVT conclusion fail if f is not continuous? Test f(x) = 1/x on [−1, 1] for the value 0.',
        zh: '如果 f 不连续，介值定理的结论是否就不成立？请以 f(x) = 1/x 在 [−1, 1] 上考察值 0。',
      },
      answer: {
        en: 'Yes — 1/x takes −1 and 1 but never 0; continuity (and a closed interval) is essential.',
        zh: '会不成立——1/x 能取到 −1 与 1，却永远取不到 0；连续性（以及闭区间）是定理的关键条件。',
      },
    },
  },

  {
    id: 'precalc-transformations',
    chapterId: 'precalc/transformations',
    part: 'P0',
    title: { en: 'Four knobs on a sine: a, b, h, k', zh: '正弦曲线的四个旋钮：a、b、h、k' },
    summary: {
      en: 'Stretch, squeeze, slide and lift a·sin(b(x − h)) + k against the untouched sin x.',
      zh: '相对于原样的 sin x，对 a·sin(b(x − h)) + k 进行伸缩、平移与上下移动。',
    },
    concept: {
      en: '“Function transformations” tabulates shifting and scaling graphs: $k+f(x)$ moves the graph up $k$ units, $f(x-h)$ moves it right $h$, and multiplying the input by $b$ compresses the period to $\\frac{2\\pi}{b}$ while multiplying the output by $a$ scales the amplitude to $|a|$. The book uses exactly this shape $b\\sin(d(x-c))+a$ when modelling periodic data such as the length of a day.',
      zh: '“Function transformations” 一节用表格总结了图形的平移与伸缩：$k+f(x)$ 把图像上移 $k$ 个单位，$f(x-h)$ 把图像右移 $h$，自变量乘以 $b$ 使周期压缩为 $\\frac{2\\pi}{b}$，函数值乘以 $a$ 使振幅变为 $|a|$。原书在建模白昼长度这类周期性数据时，用的正是 $b\\sin(d(x-c))+a$ 这一形式。',
    },
    formula: 'y=a\\,\\sin\\!\\bigl(b(x-h)\\bigr)+k,\\qquad \\text{amplitude }|a|,\\ \\text{period }\\frac{2\\pi}{b}',
    derivation: {
      en: 'The sine term ranges over $[-1,1]$, so $y$ ranges over $[k-|a|,\\,k+|a|]$: midline $y=k$, amplitude $|a|$ (a negative $a$ reflects the wave in its midline). One cycle needs $b(x-h)$ to grow by $2\\pi$, i.e. $x$ by $\\frac{2\\pi}{b}$. At $x=h$ the curve crosses the midline with slope $ab$.',
      zh: '正弦项取值于 $[-1,1]$，故 $y$ 取值于 $[k-|a|,\\,k+|a|]$：中线为 $y=k$，振幅为 $|a|$（$a$ 为负时图像关于中线翻转）。完成一个周期需要 $b(x-h)$ 增加 $2\\pi$，即 $x$ 增加 $\\frac{2\\pi}{b}$。曲线在 $x=h$ 处穿过中线，该处斜率为 $ab$。',
    },
    julia: `using Plots
a, b, h, k = 1.5, 2.0, 0.5, -0.5
f(x) = a*sin(b*(x - h)) + k
plot(f, -2π, 2π; label="a·sin(b(x−h))+k")
plot!(sin, -2π, 2π; label="sin")     # 基准曲线
# 振幅 |a|、周期 2π/b、中线 y = k、水平平移 h`,
    source: { file: 'precalc/transformations.qmd', section: 'Shifting and scaling graphs' },
    viz: {
      kind: 'function2d',
      xMin: -6.5, xMax: 6.5, yMin: -4, yMax: 4,
      curves: [
        {
          fn: (x) => Math.sin(x),
          color: '#999999',
          width: 1.2,
          dash: '5 3',
          legend: true,
          label: { en: 'y = sin x (base)', zh: 'y = sin x（基准）' },
        },
        {
          fn: (x, p) => sineTransform(x, p),
          color: '#1a6fb0',
          width: 2,
          legend: true,
          label: { en: 'a·sin(b(x − h)) + k', zh: 'a·sin(b(x − h)) + k' },
        },
      ],
      sliders: [
        { key: 'a', label: { en: 'a (amplitude)', zh: 'a（振幅）' }, min: -3, max: 3, step: 0.1, value: 1 },
        { key: 'b', label: { en: 'b (frequency)', zh: 'b（频率）' }, min: 0.5, max: 4, step: 0.1, value: 1 },
        { key: 'h', label: { en: 'h (shift)', zh: 'h（水平平移）' }, min: -3, max: 3, step: 0.1, value: 0 },
        { key: 'k', label: { en: 'k (midline)', zh: 'k（中线）' }, min: -2, max: 2, step: 0.1, value: 0 },
      ],
    },
    readout: (p) => {
      const f = (x: number) => sineTransform(x, p);
      const slope = derivative(f, p.h);
      return [
        { label: '振幅 / amplitude |a|', value: fmt(Math.abs(p.a)) },
        { label: '周期 / period 2π/b', value: fmt((2 * Math.PI) / p.b) },
        { label: '水平平移 / shift h', value: fmt(p.h) },
        { label: '中线 / midline k', value: fmt(p.k) },
        { label: 'f(h)（应为 k）', value: fmt(f(p.h)) },
        { label: "f′(h) 数值 / a·b", value: fmt(slope) + ' / ' + fmt(p.a * p.b) },
      ];
    },
    checks: [
      {
        en: 'The graph has amplitude |a|, period 2π/b, midline y = k, and it is sin x shifted right by h.',
        zh: '图像振幅为 |a|、周期为 2π/b、中线为 y = k，且由 sin x 向右平移 h 得到。',
      },
      {
        en: 'At x = h the transformed curve equals k and its slope there is a·b (chain rule).',
        zh: '在 x = h 处变换后的曲线值等于 k，该处斜率为 a·b（链式法则）。',
      },
      {
        en: 'Range is [k − |a|, k + |a|]: doubling a doubles the height, changing a’s sign only reflects the wave.',
        zh: '值域为 [k − |a|, k + |a|]：a 加倍则高度加倍，改变 a 的符号只是让波形关于中线翻转。',
      },
    ],
  },

  {
    id: 'precalc-inverse',
    chapterId: 'precalc/inversefunctions',
    part: 'P0',
    title: { en: 'Mirror images: eˣ and ln x', zh: '镜像对称：eˣ 与 ln x' },
    summary: {
      en: 'Each function undoes the other, and their graphs are reflections across the line y = x.',
      zh: '两个函数互为反函数，它们的图像关于直线 y = x 对称。',
    },
    concept: {
      en: '“The inverse of a function” states that $f^{-1}\\circ f$ and $f\\circ f^{-1}$ are identity functions (on possibly different domains) and that the graph of $f^{-1}$ is the graph of $f$ flipped around the line $y=x$ — the book plots `identity` as a dashed reference line for exactly this reason. For $f=\\exp$ the inverse is $\\ln$, defined only for positive inputs, so $\\exp(\\ln x)=x$ needs $x>0$ while $\\ln(\\exp x)=x$ holds for every real $x$.',
      zh: '“The inverse of a function” 一节指出：$f^{-1}\\circ f$ 与 $f\\circ f^{-1}$ 都是恒等函数（定义域可能不同），而 $f^{-1}$ 的图像就是把 $f$ 的图像沿直线 $y=x$ 翻折得到的——原书为此特意用虚线画出 `identity`。对 $f=\\exp$ 而言其反函数是 $\\ln$，后者只对正实数有定义，所以 $\\exp(\\ln x)=x$ 需要 $x>0$，而 $\\ln(\\exp x)=x$ 对一切实数 $x$ 成立。',
    },
    formula: '\\displaystyle \\ln(e^x)=x\\ (x\\in\\mathbb{R}),\\qquad e^{\\ln x}=x\\ (x>0)',
    derivation: {
      en: 'Writing $y=e^x$ as $x=\\ln y$ swaps the coordinates, so $(x_0,e^{x_0})$ on $e^x$ becomes $(e^{x_0},x_0)$ on $\\ln x$ — a reflection across $y=x$. Differentiating $\\ln(e^x)=x$ gives $\\ln\'(e^x)\\cdot e^x=1$, the inverse-function-theorem identity used in the readout.',
      zh: '把 $y=e^x$ 改写为 $x=\\ln y$ 就是交换坐标，于是 $e^x$ 上的点 $(x_0,e^{x_0})$ 变为 $\\ln x$ 上的 $(e^{x_0},x_0)$——这正是关于 $y=x$ 的镜像。对 $\\ln(e^x)=x$ 求导得 $\\ln\'(e^x)\\cdot e^x=1$，即实时计算中使用的那个反函数求导恒等式。',
    },
    julia: `using Plots
plot(exp, -3, log(3); label="eˣ")
plot!(log, exp(-3), 3; label="ln x")
plot!(identity; line=(:gray, 1, :dash))   # y = x，原书用的辅助线
exp(log(2)), log(exp(2))                  # 2.0, 2.0`,
    source: { file: 'precalc/inversefunctions.qmd', section: 'The graph of the inverse function' },
    viz: {
      kind: 'function2d',
      xMin: -3, xMax: 3, yMin: -3, yMax: 3,
      curves: [
        {
          fn: (x) => expView(x),
          color: '#1a6fb0',
          legend: true,
          label: { en: 'y = eˣ', zh: 'y = eˣ' },
        },
        {
          fn: (x) => lnView(x),
          color: '#2e7d4f',
          legend: true,
          label: { en: 'y = ln x', zh: 'y = ln x' },
        },
        {
          fn: (x) => x,
          color: '#999999',
          width: 1.2,
          dash: '5 3',
          legend: true,
          label: { en: 'y = x (mirror)', zh: 'y = x（对称轴）' },
        },
      ],
      sliders: [{ key: 'x0', label: { en: 'x₀', zh: 'x₀' }, min: 0.05, max: 3, step: 0.05, value: 1.5 }],
      overlays: [{ kind: 'tangent', fromKey: 'x0', curveIndex: 0 }],
    },
    readout: (p) => {
      const ex = Math.exp(p.x0);
      const slopeProduct = derivative(Math.exp, p.x0) * derivative(ln, ex);
      return [
        { label: 'e^{x₀}', value: fmt(ex) },
        { label: 'ln(e^{x₀})', value: fmt(ln(ex)) },
        { label: 'x₀', value: fmt(p.x0) },
        { label: 'ln(x₀)', value: fmt(ln(p.x0)) },
        { label: 'e^{ln(x₀)}', value: fmt(Math.exp(ln(p.x0))) },
        { label: '(eˣ)′·(ln)′(e^{x₀})', value: fmt(slopeProduct, 8) },
      ];
    },
    checks: [
      {
        en: 'ln(exp x) = x for every real x and exp(ln x) = x for x > 0; the site’s values agree to machine precision.',
        zh: '对一切实数 x 有 ln(exp x) = x，对 x > 0 有 exp(ln x) = x；页面上显示的数值在机器精度内一致。',
      },
      {
        en: 'The two graphs are mirror images across y = x: (x₀, e^{x₀}) pairs with (e^{x₀}, x₀).',
        zh: '两条曲线关于 y = x 成镜像：点 (x₀, e^{x₀}) 与点 (e^{x₀}, x₀) 互相对应。',
      },
      {
        en: 'The slopes multiply to 1: (eˣ)′ at x₀ times (ln)′ at e^{x₀} equals e^{x₀}·(1/e^{x₀}) = 1.',
        zh: '两处斜率之积为 1：eˣ 在 x₀ 处的导数乘以 ln 在 e^{x₀} 处的导数，即 e^{x₀}·(1/e^{x₀}) = 1。',
      },
    ],
  },
] as Experiment[];
