import type { Experiment } from '@/lib/types';
import { derivative, firstDerivative, secondDerivative } from '@/math/calculus';
import { fmt } from '@/visualizations/svg';

// Derivatives chapter. Same shape as 00-core.ts: bilingual prose, real math in
// the curves, a readout computed by the tested calculus layer, a faithful Julia
// snippet, and numeric checks that were verified against src/math/calculus.ts.

/** f(x) = x³ − 3x: local max at (−1, 2), local min at (1, −2), f′ = 3x² − 3. */
const cubic = (x: number) => x ** 3 - 3 * x;
/** f(x) = x³: strictly increasing, yet with a horizontal tangent at 0. */
const cube = (x: number) => x ** 3;
/** Area of a circle of radius r. */
const disk = (r: number) => Math.PI * r * r;
/** Forward difference quotient of sin — deliberately not the tested helper. */
const forwardSin = (x: number, h: number) => (h > 0 ? (Math.sin(x + h) - Math.sin(x)) / h : NaN);
/** Central difference quotient of sin. */
const centralSin = (x: number, h: number) =>
  h > 0 ? (Math.sin(x + h) - Math.sin(x - h)) / (2 * h) : NaN;

export default [
  {
    id: 'der-derivative-as-function',
    chapterId: 'derivatives/derivatives',
    part: 'P0',
    title: { en: 'The derivative', zh: '导数' },
    summary: {
      en: 'Slide x₀: the slope of the red tangent line traces out the green dashed curve f′.',
      zh: '拖动 x₀：红色切线的斜率逐点描出绿色虚线，也就是导函数 f′。',
    },
    concept: {
      en: 'The derivative is itself a function: for every $x$ where $f\'(x)=\\lim_{h\\to 0}\\frac{f(x+h)-f(x)}{h}$ exists, it stores the slope of the tangent line at $x$. For $f(x)=x^3-3x$ that function is $f\'(x)=3x^2-3$.',
      zh: '导数本身就是一个函数：只要 $f\'(x)=\\lim_{h\\to 0}\\frac{f(x+h)-f(x)}{h}$ 存在，它就记录 $x$ 处切线的斜率。对 $f(x)=x^3-3x$，这个函数是 $f\'(x)=3x^2-3$。',
    },
    formula: "f'(x)=\\lim_{h\\to 0}\\frac{f(x+h)-f(x)}{h},\\qquad f(x)=x^3-3x\\ \\Rightarrow\\ f'(x)=3x^2-3",
    derivation: {
      en: 'The difference quotient simplifies exactly: $\\frac{(x+h)^3-3(x+h)-(x^3-3x)}{h}=3x^2-3+3xh+h^2$, and the last two terms vanish as $h\\to 0$.',
      zh: '差商可以精确化简：$\\frac{(x+h)^3-3(x+h)-(x^3-3x)}{h}=3x^2-3+3xh+h^2$，当 $h\\to 0$ 时后两项消失。',
    },
    julia: 'using Calculus, Plots\nf(x) = x^3 - 3x\nD(f)(0.5)                        # 切线斜率 f′(0.5) = -2.25\nd(x) = 3x^2 - 3                  # 解析得到的导函数\nplot(f, -2.6, 2.6)\nplot!(d, -2.6, 2.6; linestyle=:dash)',
    source: { file: 'derivatives/derivatives.qmd', section: 'The derivative' },
    viz: {
      kind: 'function2d',
      xMin: -2.6, xMax: 2.6, yMin: -5, yMax: 5,
      curves: [{ fn: (x) => cubic(x), color: '#1a6fb0', legend: true, label: { en: 'f(x)=x³−3x', zh: 'f(x)=x³−3x' } }],
      sliders: [{ key: 'x0', label: { en: 'x₀', zh: 'x₀' }, min: -2.5, max: 2.5, step: 0.05, value: 0.5 }],
      overlays: [
        { kind: 'tangent', fromKey: 'x0', curveIndex: 0 },
        { kind: 'derivativeCurve', curveIndex: 0 },
      ],
    },
    readout: (p) => {
      const slope = derivative(cubic, p.x0);
      const exact = 3 * p.x0 * p.x0 - 3;
      return [
        { label: 'f(x₀)', value: fmt(cubic(p.x0)) },
        { label: '切线斜率 f′(x₀) / tangent slope', value: fmt(slope) },
        { label: '解析值 3x₀²−3 / exact', value: fmt(exact) },
        { label: '两者之差 / |diff|', value: fmt(Math.abs(slope - exact)) },
      ];
    },
    checks: [
      {
        en: 'The plotted tangent uses derivative(f,x₀); it equals 3x₀²−3 to within 5e-10 over the whole slider.',
        zh: '图中切线的斜率取自 derivative(f,x₀)，在整个滑块范围内与 3x₀²−3 的差不超过 5e-10。',
      },
    ],
    exercise: {
      prompt: {
        en: 'For which x₀ is the tangent to f(x)=x³−3x horizontal, and what is f there?',
        zh: '在哪些 x₀ 处，f(x)=x³−3x 的切线是水平的？该处的函数值是多少？',
      },
      answer: {
        en: 'f′(x)=3x²−3=0 gives x₀=±1, with f(−1)=2 and f(1)=−2.',
        zh: '由 f′(x)=3x²−3=0 得 x₀=±1，相应地 f(−1)=2、f(1)=−2。',
      },
    },
  },

  {
    id: 'der-numeric-derivatives',
    chapterId: 'derivatives/numeric-derivatives',
    part: 'P0',
    title: { en: 'Computing derivatives in Julia', zh: '用 Julia 计算导数' },
    summary: {
      en: 'Approximate (sin x)′ = cos x with a forward and a central difference, and watch the errors as h changes.',
      zh: '用前向差分与中心差分近似 (sin x)′ = cos x，观察误差随步长 h 的变化。',
    },
    concept: {
      en: 'Freezing the limit at a small nonzero $h$ gives the forward difference $\\frac{f(x+h)-f(x)}{h}$ with error $O(h)$. The symmetric central difference $\\frac{f(x+h)-f(x-h)}{2h}$ cancels the $h f\'\'(x)/2$ term, leaving $O(h^2)$ — but shrink $h$ too far and round-off in the subtractive numerator takes over.',
      zh: '把极限固定在很小但不为零的 $h$ 上，就得到前向差分 $\\frac{f(x+h)-f(x)}{h}$，误差为 $O(h)$。对称的中心差分 $\\frac{f(x+h)-f(x-h)}{2h}$ 消去了 $h f\'\'(x)/2$ 这一项，误差降为 $O(h^2)$；不过 $h$ 取得过小，分子相减带来的舍入误差就会占上风。',
    },
    formula: "f'(x)\\approx\\underbrace{\\frac{f(x+h)-f(x)}{h}}_{O(h)}\\quad\\text{vs.}\\quad f'(x)\\approx\\underbrace{\\frac{f(x+h)-f(x-h)}{2h}}_{O(h^2)}",
    derivation: {
      en: 'Taylor expanding, $f(x\\pm h)=f\\pm h\\,f^{\\prime}+\\frac{h^2}{2}f^{\\prime\\prime}\\pm\\frac{h^3}{6}f^{\\prime\\prime\\prime}$, so the forward quotient carries the leading error $\\frac{h}{2}f^{\\prime\\prime}(x)$ while the central quotient keeps only $\\frac{h^2}{6}f^{\\prime\\prime\\prime}(x)$. With $f=\\sin$, $x=1$, $h=0.1$: errors $0.0429$ versus $0.000900$.',
      zh: '由泰勒展开 $f(x\\pm h)=f\\pm h\\,f^{\\prime}+\\frac{h^2}{2}f^{\\prime\\prime}\\pm\\frac{h^3}{6}f^{\\prime\\prime\\prime}$ 可知，前向差分的误差主项为 $\\frac{h}{2}f^{\\prime\\prime}(x)$，中心差分只剩下 $\\frac{h^2}{6}f^{\\prime\\prime\\prime}(x)$。取 $f=\\sin$、$x=1$、$h=0.1$，两者误差分别为 $0.0429$ 与 $0.000900$。',
    },
    julia: 'f(x) = sin(x); x = 1.0; h = 0.1\nfwd = (f(x+h) - f(x)) / h            # 0.49736…\nctr = (f(x+h) - f(x-h)) / (2h)       # 0.53940…\nabs(fwd - cos(x)), abs(ctr - cos(x)) # 4.29e-2 与 9.00e-4\nusing ForwardDiff\nForwardDiff.derivative(f, x)         # 自动微分：不必挑步长',
    source: { file: 'derivatives/numeric_derivatives.qmd', section: 'Approximate derivatives' },
    viz: {
      kind: 'function2d',
      xMin: 0, xMax: 6.3, yMin: -1.5, yMax: 1.5,
      curves: [
        {
          fn: (x) => Math.cos(x),
          color: '#9aa3ad',
          width: 1.4,
          dash: '6 4',
          legend: true,
          label: { en: 'cos x (exact)', zh: 'cos x（精确值）' },
        },
        {
          fn: (x, p) => forwardSin(x, p.h),
          color: '#b5451b',
          legend: true,
          label: { en: 'forward difference', zh: '前向差分' },
        },
        {
          fn: (x, p) => centralSin(x, p.h),
          color: '#2e7d4f',
          legend: true,
          label: { en: 'central difference', zh: '中心差分' },
        },
      ],
      sliders: [{ key: 'h', label: { en: 'h (step)', zh: 'h（步长）' }, min: 0.001, max: 0.4, step: 0.001, value: 0.1 }],
    },
    readout: (p) => {
      const h = p.h;
      const true1 = Math.cos(1);
      const fwd = forwardSin(1, h);
      const ctr = centralSin(1, h);
      const ef = Math.abs(fwd - true1);
      const ec = Math.abs(ctr - true1);
      return [
        { label: '前向差分 (sin(1+h)−sin 1)/h', value: fmt(fwd) },
        { label: '其误差 / forward error', value: fmt(ef) },
        { label: '中心差分 (sin(1+h)−sin(1−h))/2h', value: fmt(ctr) },
        { label: '其误差 / central error', value: fmt(ec) },
        { label: '误差比 fwd/central', value: fmt(ef / ec) },
        { label: '精确 cos 1 / helper 值', value: `${fmt(true1)} · ${fmt(derivative(Math.sin, 1))}` },
      ];
    },
    checks: [
      {
        en: 'At x=1 the central-difference error is 12–4700× smaller than the forward one for every h in [0.001, 0.4].',
        zh: '在 x=1 处，对 h∈[0.001, 0.4] 的每个取值，中心差分的误差都比前向差分小 12 至 4700 倍。',
      },
      {
        en: 'Halving h roughly halves the forward error but quarters the central error (O(h) vs O(h²)).',
        zh: '把 h 减半，前向差分的误差约变为原来的一半，中心差分的误差约变为原来的四分之一（即 O(h) 与 O(h²) 之分）。',
      },
    ],
    exercise: {
      prompt: {
        en: 'With h = 0.05, read off both errors at x = 1. Which rule of thumb from the text does this confirm?',
        zh: '取 h = 0.05，读出 x = 1 处两个差分的误差。这与文中提到的哪条经验规律相符？',
      },
      answer: {
        en: 'Forward error ≈ 2.13e-2, central error ≈ 2.25e-4 — about 94× better, so for this smooth f the central difference wins at any fixed h; the text’s 1e-8 (forward) and 1e-6 (central) choices reflect the same hierarchy.',
        zh: '前向误差约 2.13e-2，中心误差约 2.25e-4，相差约 94 倍：对这个光滑函数，在同一 h 下中心差分总是更优；文中推荐的前向 1e-8、中心 1e-6 也正是同一量级关系的体现。',
      },
    },
  },

  {
    id: 'der-first-second',
    chapterId: 'derivatives/first-second-derivatives',
    part: 'P0',
    title: { en: 'The first and second derivatives', zh: '一阶导数与二阶导数' },
    summary: {
      en: 'For f(x)=x³−3x the dashed curve f′=3x²−3 vanishes exactly where f peaks and dips; f″ says which.',
      zh: '对 f(x)=x³−3x，虚线所示的 f′=3x²−3 恰在峰、谷处为零；再由 f″ 判断是峰还是谷。',
    },
    concept: {
      en: 'Fermat’s theorem puts relative extrema at critical points where $f\'=0$. The second derivative test then classifies them: a critical point with $f\'\'(c)<0$ is a relative maximum, one with $f\'\'(c)>0$ a relative minimum, and the test is inconclusive when $f\'\'(c)=0$.',
      zh: '费马定理指出极值只可能出现在 $f\'=0$ 的临界点。二阶导数判别法进一步分类：若临界点处 $f\'\'(c)<0$ 则为极大，$f\'\'(c)>0$ 则为极小；当 $f\'\'(c)=0$ 时判别法失效。',
    },
    formula: 'f\'(x)=3x^2-3=0\\Rightarrow x=\\pm1,\\qquad f\'\'(x)=6x:\\ f\'\'(-1)=-6<0,\\ f\'\'(1)=6>0',
    derivation: {
      en: 'Here $f\'(x)=3x^2-3$ and $f\'\'(x)=6x$. At $x=-1$: $f\'=0$, $f\'\'=-6<0$ — a relative maximum of value $f(-1)=2$. At $x=1$: $f\'=0$, $f\'\'=6>0$ — a relative minimum $f(1)=-2$. $x^3$ shows why the first-derivative sign change, not mere vanishing, is the real test.',
      zh: '本例中 $f\'(x)=3x^2-3$、$f\'\'(x)=6x$。在 $x=-1$：$f\'=0$ 而 $f\'\'=-6<0$，取得极大值 $f(-1)=2$；在 $x=1$：$f\'=0$ 而 $f\'\'=6>0$，取得极小值 $f(1)=-2$。$x^3$ 这个反例说明：真正的判据是一阶导数变号，而不只是它为零。',
    },
    julia: 'using Calculus, Roots\nf(x) = x^3 - 3x\nfind_zeros(D(f), -2.6, 2.6)   # 临界点: -1.0, 1.0\nD(f, 2)(-1)                  # f″(-1) = -6 → 极大\nD(f, 2)(1)                   # f″(1)  =  6 → 极小',
    source: { file: 'derivatives/first_second_derivatives.qmd', section: 'Second derivative test' },
    viz: {
      kind: 'function2d',
      xMin: -2.6, xMax: 2.6, yMin: -5, yMax: 5,
      curves: [{ fn: (x) => cubic(x), color: '#1a6fb0', legend: true, label: { en: 'f(x)=x³−3x', zh: 'f(x)=x³−3x' } }],
      sliders: [{ key: 'x0', label: { en: 'x₀', zh: 'x₀' }, min: -2.5, max: 2.5, step: 0.05, value: 1.5 }],
      points: [
        { x: -1, label: { en: 'max', zh: '极大' } },
        { x: 1, label: { en: 'min', zh: '极小' } },
      ],
      overlays: [
        { kind: 'derivativeCurve', curveIndex: 0 },
        { kind: 'tangent', fromKey: 'x0', curveIndex: 0 },
      ],
    },
    readout: (p) => {
      const d1 = firstDerivative(cubic, p.x0);
      const d2 = secondDerivative(cubic, p.x0);
      return [
        { label: 'f(x₀)', value: fmt(cubic(p.x0)) },
        { label: "f'(x₀) = derivative", value: fmt(d1) },
        { label: "f''(x₀) = secondDerivative", value: fmt(d2) },
        { label: '单调性 / monotone', value: d1 > 0 ? '递增 increasing' : d1 < 0 ? '递减 decreasing' : '临界 critical' },
        { label: '凹凸性 / concavity', value: d2 > 0 ? '凹向上 concave up' : d2 < 0 ? '凹向下 concave down' : '—' },
      ];
    },
    checks: [
      {
        en: 'f′(x)=3x²−3 vanishes at x=±1 (numerically |f′|<1e-10); f″(−1)=−6<0 marks the maximum f(−1)=2, f″(1)=6>0 the minimum f(1)=−2.',
        zh: 'f′(x)=3x²−3 在 x=±1 处为零（数值上 |f′|<1e-10）；f″(−1)=−6<0 对应极大值 f(−1)=2，f″(1)=6>0 对应极小值 f(1)=−2。',
      },
    ],
    exercise: {
      prompt: {
        en: 'Slide x₀ to 0. What do f′(0) and f″(0) say, and why is x=0 neither a max nor a min of x³−3x?',
        zh: '把 x₀ 拖到 0。f′(0) 与 f″(0) 分别说明什么？为什么 x=0 既不是 x³−3x 的极大也不是极小？',
      },
      answer: {
        en: 'f′(0)=−3≠0 and f″(0)=0: x=0 is not a critical point of x³−3x at all (the function is decreasing through it). The critical points are x=±1. For f(x)=x³, by contrast, x=0 is critical with f″(0)=0 — the second derivative test is inconclusive there.',
        zh: 'f′(0)=−3≠0 且 f″(0)=0：x=0 根本不是 x³−3x 的临界点（函数在此处递减）。真正的临界点是 x=±1。相比之下，对 f(x)=x³，x=0 确为临界点且 f″(0)=0，此时二阶导数判别法失效。',
      },
    },
  },

  {
    id: 'der-concavity-inflection',
    chapterId: 'derivatives/curve-sketching',
    part: 'P0',
    title: { en: 'Curve sketching', zh: '曲线草图' },
    summary: {
      en: 'Sketch sin x on [0,2π] from its signs: f′=cos x (dashed) and f″=−sin x flip at the extrema and at the inflection x=π.',
      zh: '仅凭符号就能画出 sin x 在 [0,2π] 上的草图：f′=cos x（虚线）在极值处变号，f″=−sin x 在拐点 x=π 处变号。',
    },
    concept: {
      en: 'A sketch collects the intercepts, the relative extrema (zeros of $f\'$ where it changes sign) and the concavity. $f$ is concave up where $f\'\'>0$ and concave down where $f\'\'<0$; a point where the concavity changes is an inflection point, found among the zeros of $f\'\'$.',
      zh: '作草图时要汇集截距、相对极值（$f\'$ 的变号零点）以及凹凸性：$f\'\' > 0$ 处曲线凹向上，$f\'\' < 0$ 处凹向下；凹凸性改变的点称为拐点，可在 $f\'\'$ 的零点中找到。',
    },
    formula: "f(x)=\\sin x:\\quad f''(x)=-\\sin x\\begin{cases}<0,&0<x<\\pi\\\\[3pt]>0,&\\pi<x<2\\pi\\end{cases}",
    derivation: {
      en: 'For $f=\\sin$ the second derivative is $-\\sin x$, which is negative on $(0,\\pi)$ (the hump is concave down) and positive on $(\\pi,2\\pi)$. At $x=\\pi\\approx 3.14159$ it is $0$ and changes sign, so $(\\pi,0)$ is the inflection point.',
      zh: '对 $f=\\sin$，二阶导数为 $-\\sin x$：在 $(0,\\pi)$ 上为负（隆起部分是凹向下的），在 $(\\pi,2\\pi)$ 上为正。在 $x=\\pi\\approx 3.14159$ 处它等于 $0$ 且变号，故 $(\\pi,0)$ 是拐点。',
    },
    julia: 'using CalculusWithJulia\nf(x) = sin(x)\ng2(x) = D(f, 2)(x)               # f″(x) = -sin(x)\nsign_chart(g2, 0, 2pi)           # 符号: (0,pi) 负，(pi,2pi) 正\nfind_zeros(g2, 0, 2pi)           # 0, pi, 2pi —— 内部拐点为 pi',
    source: { file: 'derivatives/curve_sketching.qmd', section: 'Inflection points' },
    viz: {
      kind: 'function2d',
      xMin: 0, xMax: 6.283, yMin: -1.6, yMax: 1.6,
      curves: [{ fn: (x) => Math.sin(x), color: '#1a6fb0', legend: true, label: { en: 'f(x)=sin x', zh: 'f(x)=sin x' } }],
      sliders: [{ key: 'x0', label: { en: 'x₀', zh: 'x₀' }, min: 0, max: 6.28, step: 0.02, value: 1 }],
      points: [{ x: Math.PI, label: { en: 'inflection', zh: '拐点' } }],
      overlays: [
        { kind: 'derivativeCurve', curveIndex: 0 },
        { kind: 'tangent', fromKey: 'x0', curveIndex: 0 },
      ],
    },
    readout: (p) => {
      const d2 = secondDerivative(Math.sin, p.x0);
      const shape = Math.abs(d2) < 1e-2 ? '拐点附近 near inflection' : d2 < 0 ? '凹向下 concave down' : '凹向上 concave up';
      return [
        { label: 'f(x₀) = sin x₀', value: fmt(Math.sin(p.x0)) },
        { label: "f'(x₀) = derivative", value: fmt(derivative(Math.sin, p.x0)) },
        { label: "f''(x₀) = secondDerivative", value: fmt(d2) },
        { label: '精确 −sin x₀ / exact', value: fmt(-Math.sin(p.x0)) },
        { label: '凹凸性 / concavity', value: shape },
      ];
    },
    checks: [
      {
        en: 'sin has an inflection point at x=π≈3.14159: secondDerivative(sin,π) is −9.22e-13 (i.e. 0) and the concavity changes from down on (0,π) to up on (π,2π).',
        zh: 'sin 在 x=π≈3.14159 处有拐点：secondDerivative(sin,π) 为 −9.22e-13（即为 0），且凹凸性由 (0,π) 上的凹向下变为 (π,2π) 上的凹向上。',
      },
      {
        en: 'The sign of f″ tracks −sin x everywhere on (0,2π) (max deviation under 4e-8).',
        zh: '在 (0,2π) 上，f″ 的符号始终与 −sin x 一致（数值偏差不超过 4e-8）。',
      },
    ],
    exercise: {
      prompt: {
        en: 'Without looking at the curve: where is sin x increasing and concave down at once?',
        zh: '先别看曲线：sin x 在哪些区间上同时满足递增且凹向下？',
      },
      answer: {
        en: 'Where cos x > 0 and −sin x < 0, i.e. x ∈ (0, π/2) on this window: rising while bending downward. The four sign combinations give the eight pieces of a full sketch over [0, 2π].',
        zh: '即 cos x > 0 且 −sin x < 0 之处，在本窗口内是 x ∈ (0, π/2)：曲线上升却向下弯。四种符号组合正好拼出 [0, 2π] 上完整草图的各段。',
      },
    },
  },

  {
    id: 'der-mean-value',
    chapterId: 'derivatives/mean-value-theorem',
    part: 'P0',
    title: { en: 'Implications of Differentiability', zh: '可导性的推论' },
    summary: {
      en: 'Drag a and b, then hunt for a c whose tangent is parallel to the secant — the mean value theorem promises one.',
      zh: '拖动 a 与 b，再寻找切线与割线平行的 c——中值定理保证这样的 c 一定存在。',
    },
    concept: {
      en: 'If $f$ is continuous on $[a,b]$ and differentiable on $(a,b)$, the mean value theorem yields a $c\\in(a,b)$ with $f\'(c)=\\frac{f(b)-f(a)}{b-a}$: some tangent line is parallel to the secant. It is an existence guarantee, not a recipe.',
      zh: '若 $f$ 在 $[a,b]$ 上连续、在 $(a,b)$ 上可导，则中值定理保证存在 $c\\in(a,b)$ 使 $f\'(c)=\\frac{f(b)-f(a)}{b-a}$，即某条切线与割线平行。它只断言存在性，并不给出求法。',
    },
    formula: "\\exists\\, c\\in(a,b):\\quad f'(c)=\\frac{f(b)-f(a)}{b-a}",
    derivation: {
      en: 'Apply Rolle’s theorem to $g(x)=f(x)-\\big(f(a)+\\frac{f(b)-f(a)}{b-a}(x-a)\\big)$, the function minus its own secant line. For $f(x)=x^3$, $a=-1$, $b=2$: the secant slope is $\\frac{8-(-1)}{3}=3$, and $f\'(c)=3c^2=3$ gives $c=\\pm1$ — only $c=1$ lies inside the open interval $(-1,2)$.',
      zh: '对 $g(x)=f(x)-\\big(f(a)+\\frac{f(b)-f(a)}{b-a}(x-a)\\big)$（即原函数减去它自己的割线）使用罗尔定理即可。取 $f(x)=x^3$、$a=-1$、$b=2$：割线斜率为 $\\frac{8-(-1)}{3}=3$，而 $f\'(c)=3c^2=3$ 给出 $c=\\pm1$，其中只有 $c=1$ 落在开区间 $(-1,2)$ 内。',
    },
    julia: 'using Calculus, Roots, Plots\nf(x) = x^3\na, b = -1, 2\nm = (f(b) - f(a)) / (b - a)             # 割线斜率 = 3\nfind_zeros(x -> D(f)(x) - m, (a, b))    # c = -1, 1（开区间内是 1）\nplot(f, -1.4, 2.4)\nplot!([(a,f(a)), (b,f(b))]; line=:dash) # 割线\nplot!(tangent(f, 1), 0, 2)',
    source: { file: 'derivatives/mean_value_theorem.qmd', section: 'The mean value theorem' },
    viz: {
      kind: 'function2d',
      xMin: -1.4, xMax: 2.4, yMin: -2, yMax: 9,
      curves: [{ fn: (x) => cube(x), color: '#1a6fb0', legend: true, label: { en: 'f(x)=x³', zh: 'f(x)=x³' } }],
      sliders: [
        { key: 'a', label: { en: 'a', zh: 'a' }, min: -1.4, max: 1, step: 0.05, value: -1 },
        { key: 'b', label: { en: 'b', zh: 'b' }, min: 0.5, max: 2.4, step: 0.05, value: 2 },
        { key: 'c', label: { en: 'c', zh: 'c' }, min: -1.4, max: 2.4, step: 0.05, value: 1 },
      ],
      overlays: [
        { kind: 'secant', fromKey: 'a', toKey: 'b', curveIndex: 0 },
        { kind: 'tangent', fromKey: 'c', curveIndex: 0 },
      ],
    },
    readout: (p) => {
      const sec = p.b !== p.a ? (cube(p.b) - cube(p.a)) / (p.b - p.a) : NaN;
      const dc = firstDerivative(cube, p.c);
      // For f = x³:  f'(c) = (b³−a³)/(b−a) = a²+ab+b²  ⇒  c = √((a²+ab+b²)/3).
      const cStar = Math.sqrt(Math.max(0, (p.a * p.a + p.a * p.b + p.b * p.b) / 3));
      return [
        { label: '割线斜率 / secant slope', value: fmt(sec) },
        { label: "f'(c) = derivative", value: fmt(dc) },
        { label: '差 / |f′(c) − secant|', value: fmt(Math.abs(dc - sec)) },
        { label: 'x³ 的解 c* = √((a²+ab+b²)/3)', value: fmt(cStar) },
      ];
    },
    checks: [
      {
        en: 'For a=−1, b=2 the secant slope is exactly 3 and f′(1)=3 (within 5e-12), so the tangent at c=1 is parallel to the secant.',
        zh: '当 a=−1、b=2 时割线斜率恰为 3，且 f′(1)=3（误差小于 5e-12），故 c=1 处的切线与割线平行。',
      },
      {
        en: 'For f=x³ the matching c is √((a²+ab+b²)/3); at a=−1, b=2 that is c=1 (the other root −1 is the endpoint a).',
        zh: '对 f=x³，满足条件的 c 为 √((a²+ab+b²)/3)；a=−1、b=2 时得到 c=1（另一个根 −1 正是区间端点 a）。',
      },
    ],
    exercise: {
      prompt: {
        en: 'Set a=−1.4, b=1. Is there any c in (a,b) with f′(c) equal to the secant slope? Where?',
        zh: '取 a=−1.4、b=1。开区间 (a,b) 内是否存在使 f′(c) 等于割线斜率的 c？它在何处？',
      },
      answer: {
        en: 'Yes: the secant slope is (1−(−2.744))/2.4 = 1.56, and 3c²=1.56 gives c ≈ ±0.721; both lie in (−1.4, 1), so this cubic offers two parallel tangents.',
        zh: '存在：割线斜率为 (1−(−2.744))/2.4 = 1.56，由 3c²=1.56 得 c ≈ ±0.721，两个值都落在 (−1.4, 1) 内，因此这条三次曲线给出两条平行切线。',
      },
    },
  },

  {
    id: 'der-related-rates',
    chapterId: 'derivatives/related-rates',
    part: 'P0',
    title: { en: 'Related rates', zh: '相关变化率' },
    summary: {
      en: 'A circle’s area A=πr² grows through its radius: with dr/dt = 1 the tangent slope of A(r) is dA/dt = 2πr.',
      zh: '圆的面积 A=πr² 随半径而变：当 dr/dt = 1 时，A(r) 图像的切线斜率就是 dA/dt = 2πr。',
    },
    concept: {
      en: 'Related-rate problems link quantities by an equation, so their time rates are linked too. With $A=\\pi r^2$ and $r=r(t)$ the chain rule gives $\\frac{dA}{dt}=2\\pi r\\,\\frac{dr}{dt}$: the same $r$ at which you measure, the bigger the growth of the area.',
      zh: '相关变化率问题先用等式把几个量联系起来，于是它们对时间的变化率也联系起来。设 $A=\\pi r^2$ 而 $r=r(t)$，由链式法则得 $\\frac{dA}{dt}=2\\pi r\\,\\frac{dr}{dt}$：半径越大，面积的增长就越快。',
    },
    formula: 'A=\\pi r^2\\ \\Rightarrow\\ \\frac{dA}{dt}=2\\pi r\\,\\frac{dr}{dt}',
    derivation: {
      en: 'Differentiating $A(r(t))=\\pi r(t)^2$ with respect to $t$ gives $\\frac{dA}{dt}=2\\pi r\\,\\frac{dr}{dt}$. Taking $\\frac{dr}{dt}=1$, at $r=2$ this is $4\\pi\\approx 12.566$; and since $\\frac{d^2A}{dr^2}=2\\pi>0$, the area grows faster the bigger the circle already is.',
      zh: '对 $A(r(t))=\\pi r(t)^2$ 关于 $t$ 求导得 $\\frac{dA}{dt}=2\\pi r\\,\\frac{dr}{dt}$。取 $\\frac{dr}{dt}=1$，在 $r=2$ 处即为 $4\\pi\\approx 12.566$；又 $\\frac{d^2A}{dr^2}=2\\pi>0$，可见半径越大，面积增长得越急。',
    },
    julia: 'using Calculus\nA(r) = pi * r^2        # 半径为 r 的圆面积\nr(t) = t               # 取 dr/dt = 1\nD(A ∘ r)(2)            # dA/dt = 4π ≈ 12.566\n# 链式法则：dA/dt = 2πr · dr/dt\n# 书中例题：r=10、dr/dt=1 时 dA/dt = 20π',
    source: { file: 'derivatives/related_rates.qmd', section: 'Questions' },
    viz: {
      kind: 'function2d',
      xMin: 0, xMax: 4, yMin: 0, yMax: 55,
      curves: [{ fn: (x) => disk(x), color: '#1a6fb0', legend: true, label: { en: 'A(r)=πr²', zh: 'A(r)=πr²' } }],
      sliders: [{ key: 'r', label: { en: 'r', zh: 'r（半径）' }, min: 0, max: 4, step: 0.05, value: 2 }],
      overlays: [{ kind: 'tangent', fromKey: 'r', curveIndex: 0 }],
    },
    readout: (p) => {
      const dA = derivative(disk, p.r);
      const exact = 2 * Math.PI * p.r;
      return [
        { label: 'r', value: fmt(p.r) },
        { label: 'A = πr²', value: fmt(disk(p.r)) },
        { label: 'dA/dt（dr/dt=1，数值）', value: fmt(dA) },
        { label: '精确 2πr / exact', value: fmt(exact) },
        { label: 'd²A/dr² = secondDerivative', value: fmt(secondDerivative(disk, p.r)) },
      ];
    },
    checks: [
      {
        en: 'dA/dt = 2πr·(dr/dt): at r=2 with dr/dt=1 the value is 4π ≈ 12.566 (matches derivative(A,r) to 1e-4).',
        zh: 'dA/dt = 2πr·(dr/dt)：当 r=2、dr/dt=1 时值为 4π ≈ 12.566，与 derivative(A,r) 的结果在 1e-4 内一致。',
      },
      {
        en: 'The tangent slope agrees with 2πr and d²A/dr² with 2π over the whole slider, and A(4)=16π≈50.27 fits the window.',
        zh: '在整个滑块范围内，切线斜率与 2πr、d²A/dr² 与 2π 都与解析式吻合；且 A(4)=16π≈50.27 落在绘图窗口之内。',
      },
    ],
    exercise: {
      prompt: {
        en: 'The book’s ripple problem: a circle grows at 1 foot per second. How fast is the enclosed area changing when r = 10 ft?',
        zh: '原书中的水波问题：某个圆的半径以每秒 1 英尺的速度增大。当 r = 10 英尺时，所围面积的变化有多快？',
      },
      answer: {
        en: 'dA/dt = 2πr·dr/dt = 2π·10·1 = 20π ≈ 62.83 square feet per second.',
        zh: 'dA/dt = 2πr·dr/dt = 2π·10·1 = 20π ≈ 62.83 平方英尺/秒。',
      },
    },
  },
] as Experiment[];
