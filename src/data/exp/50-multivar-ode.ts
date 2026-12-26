import type { Experiment } from '@/lib/types';
import {
  gradient,
  directionalDerivative,
  simpson,
  euler,
  heun,
  derivative,
} from '@/math/calculus';
import { fmt } from '@/visualizations/svg';

// Multivariable calculus + ODEs. Nothing here draws a 3-D object: every panel
// is a *one-dimensional slice* of a surface, or a polygonal approximation of an
// integral curve, computed live in the browser by the tested math layer. Each
// concept text says so explicitly, because the slice — not the surface — is
// what the reader is allowed to infer numbers from.

/** f(x,y) = x² + y² — the book's running example for scalar functions. */
const fRing = (x: number, y: number) => x * x + y * y;
/** f(x,y) = x² + 2y² — elliptic level sets, gradient (2, 4) at (1, 1). */
const fEll = (x: number, y: number) => x * x + 2 * y * y;
/** Exact solution of y' = x − y, y(0) = 1. */
const ivpY = (x: number) => x - 1 + 2 * Math.exp(-x);
/** Explicit Euler map for y' = y: y_{k+1} = (1 + h)·y_k. */
const eulerStep = (x: number, n: number) => {
  if (!(x >= 0) || x > 3) return NaN; // the IVP interval only
  const h = 3 / n;
  const k = Math.min(n - 1, Math.floor(x / h));
  return Math.pow(1 + h, k) * (1 + (x - k * h));
};
/** Heun map for y' = y: y_{k+1} = (1 + h + h²/2)·y_k, segment slope y_k(1 + h/2). */
const heunStep = (x: number, n: number) => {
  if (!(x >= 0) || x > 3) return NaN;
  const h = 3 / n;
  const q = 1 + h + (h * h) / 2;
  const k = Math.min(n - 1, Math.floor(x / h));
  return Math.pow(q, k) * (1 + (1 + h / 2) * (x - k * h));
};

export default [
  {
    id: 'mv-tangent-plane',
    chapterId: 'differentiable_vector_calculus/scalar-functions',
    part: 'P2',
    title: { en: 'Tangent plane seen as a slice', zh: '把切平面看成切片' },
    summary: {
      en: 'Cut z = x² + y² and its tangent plane at (1,1) with a vertical plane: the two cuts are a parabola and its tangent line.',
      zh: '用竖直平面去截 z = x² + y² 以及它在 (1,1) 处的切平面：两条截线恰好是一条抛物线和它的切线。',
    },
    concept: {
      en: 'This panel is not the surface. It shows the univariate slice $h(t)=f(1+t,1)$ of $f(x,y)=x^2+y^2$, computed in the browser along the path $\\gamma(t)=\\langle 1+t,\\,1\\rangle$. By the chain rule $(f\\circ\\gamma)\'(0)=\\nabla f(1,1)\\cdot\\langle 1,0\\rangle=f_x(1,1)=2$, so cutting the tangent plane with the same vertical plane $y=1$ yields exactly the line $L(t)=2+2t$. Drag $t_0$: the slice\'s own tangent has slope $f_x(1+t_0,1)$, which equals the plane\'s slope $2$ only at the tangency.',
      zh: '这幅图并不是曲面本身，而是浏览器沿路径 $\\gamma(t)=\\langle 1+t,\\,1\\rangle$ 实时算出的切片函数 $h(t)=f(1+t,1)$。由链式法则，$(f\\circ\\gamma)\'(0)=\\nabla f(1,1)\\cdot\\langle 1,0\\rangle=f_x(1,1)=2$，因此用同一个竖直平面 $y=1$ 去截切平面，得到的截线正是直线 $L(t)=2+2t$。拖动 $t_0$ 可见：切片自身的切线斜率为 $f_x(1+t_0,1)$，只有在切点处才等于平面的斜率 $2$。',
    },
    formula: 'z=f(a,b)+f_x(a,b)(x-a)+f_y(a,b)(y-b)',
    derivation: {
      en: '$h(t)=(1+t)^2+1^2=2+2t+t^2$, while the plane $z=2+2(x-1)+2(y-1)$ restricted to $x=1+t,\\ y=1$ gives $L(t)=2+2t$. Hence $h(t)-L(t)=t^2$, which is $\\mathcal{o}(|\\vec h|)$ as required by the book\'s definition of differentiable.',
      zh: '$h(t)=(1+t)^2+1^2=2+2t+t^2$；而切平面 $z=2+2(x-1)+2(y-1)$ 限制在 $x=1+t,\\ y=1$ 上就是 $L(t)=2+2t$。两者之差 $h(t)-L(t)=t^2$，恰好满足书中对“可微”的要求：它是 $\\mathcal{o}(\\|\\vec h\\|)$。',
    },
    julia:
      'using Calculus\nf(x,y) = x^2 + y^2\nfx = D(f, 1)(1.0, 1.0)   # f_x(1,1) = 2\nfy = D(f, 2)(1.0, 1.0)   # f_y(1,1) = 2\nh(t) = f(1+t, 1)         # 沿 x 方向的切片 = 2 + 2t + t²\nL(t) = f(1,1) + fx*t     # 切平面的截线   = 2 + 2t\nh(0.5) - L(0.5)          # 0.25 = t²',
    source: { file: 'differentiable_vector_calculus/scalar_functions.qmd', section: 'Partial derivatives and the gradient' },
    viz: {
      kind: 'function2d',
      xMin: -1.5, xMax: 1.5, yMin: -1.5, yMax: 8,
      curves: [
        { fn: (x) => fRing(1 + x, 1), color: '#1a6fb0', legend: true, label: { en: 'h(t)=f(1+t,1)', zh: 'h(t)=f(1+t,1)' } },
        { fn: (x) => 2 + 2 * x, color: '#b5451b', width: 1.4, dash: '5 3', legend: true, label: { en: 'L(t)=2+2t', zh: 'L(t)=2+2t' } },
      ],
      sliders: [{ key: 't', label: { en: 't₀', zh: 't₀（切片参数）' }, min: -1.5, max: 1.5, step: 0.05, value: 0 }],
      // Tangency of the two cuts: h(0) = L(0) = f(1,1) = 2.
      points: [{ x: 0, y: 2, label: { en: 'tangency (0, 2)', zh: '切点 (0, 2)' } }],
      overlays: [{ kind: 'tangent', fromKey: 't', curveIndex: 0 }],
    },
    readout: (p) => {
      const t = p.t ?? 0;
      const [fx, fy] = gradient(fRing, 1, 1);
      const surface = fRing(1 + t, 1);
      const plane = fRing(1, 1) + fx * t;
      return [
        { label: 'f(1,1)', value: fmt(fRing(1, 1)) },
        { label: '∇f(1,1)', value: `(${fmt(fx)}, ${fmt(fy)})` },
        { label: '平面截线 L(t₀) / plane', value: fmt(plane) },
        { label: '曲面切片 h(t₀) / surface', value: fmt(surface) },
        { label: 'h(t₀) − L(t₀) = t₀²', value: fmt(surface - plane) },
        { label: "切片斜率 h'(t₀)", value: fmt(derivative((s: number) => fRing(1 + s, 1), t)) },
      ];
    },
    checks: [
      {
        en: '∇f(1,1) = (2,2): the slice has h(0) = f(1,1) = 2 and h′(0) = f_x(1,1) = 2, so L(t) = 2 + 2t is tangent to it at t = 0.',
        zh: '∇f(1,1) = (2,2)：切片满足 h(0) = f(1,1) = 2 且 h′(0) = f_x(1,1) = 2，故直线 L(t) = 2+2t 在 t = 0 处与切片相切。',
      },
      {
        en: 'h(t) − L(t) = t² exactly (e.g. 2.25 at t = ±1.5), so surface and tangent plane agree to first order.',
        zh: 'h(t) − L(t) 恰好等于 t²（如 t = ±1.5 时为 2.25），故曲面与切平面在切点处一阶吻合。',
      },
    ],
  },

  {
    id: 'mv-directional-derivative',
    chapterId: 'differentiable_vector_calculus/scalar-functions',
    part: 'P2',
    title: { en: 'Directional derivative', zh: '方向导数' },
    summary: {
      en: 'Rotate the walk direction φ and read the slope of the slice g(t) = f(P + t·u) — it is ∇f · u.',
      zh: '旋转行走方向 φ，读出切片 g(t) = f(P + t·u) 的斜率——它等于 ∇f · u。',
    },
    concept: {
      en: 'Again only a slice is drawn: the surface $z=f(x,y)$ lives in 3-D, and the browser plots the composition $g=(f\\circ\\gamma)(t)=f(1+t\\cos\\varphi,\\,1+t\\sin\\varphi)$ along the straight path $\\gamma(t)=C+t\\hat u$. The chain rule gives $g\'(t)=\\nabla f(\\gamma(t))\\cdot\\hat u$, the *directional derivative*; at $t=0$ it is $\\nabla f(1,1)\\cdot\\hat u$. Because that is a dot product with a unit vector, the largest slope is $|\\nabla f|=\\sqrt{20}\\approx 4.4721$, reached when $\\hat u$ points along $\\nabla f$ (the uphill direction), and the slope is $0$ when $\\hat u$ is tangent to a level curve.',
      zh: '这里画的同样只是切片：曲面 $z=f(x,y)$ 在三维空间中，浏览器绘制的是沿直线路径 $\\gamma(t)=C+t\\hat u$ 的复合函数 $g(t)=f(1+t\\cos\\varphi,\\,1+t\\sin\\varphi)$。由链式法则 $g\'(t)=\\nabla f(\\gamma(t))\\cdot\\hat u$，即*方向导数*；在 $t=0$ 处为 $\\nabla f(1,1)\\cdot\\hat u$。由于它是与单位向量的点积，最大斜率为 $|\\nabla f|=\\sqrt{20}\\approx 4.4721$，在 $\\hat u$ 指向 $\\nabla f$（最陡上升方向）时取得；当 $\\hat u$ 沿等高线方向时斜率为 $0$。',
    },
    formula: 'D_{\\hat u}f(C)=\\nabla f(C)\\cdot\\hat u,\\qquad \\max_{|\\hat u|=1}D_{\\hat u}f=\\|\\nabla f\\|',
    derivation: {
      en: 'For $f=x^2+2y^2$ at $C=(1,1)$: $\\nabla f=\\langle 2,4\\rangle$, so $g\'(0)=2\\cos\\varphi+4\\sin\\varphi$ — $2$ along the $x$-axis, $4$ along the $y$-axis, and $\\sqrt{2^2+4^2}=\\sqrt{20}$ at $\\varphi=\\arctan 2\\approx 1.1071$.',
      zh: '对 $f=x^2+2y^2$ 在 $C=(1,1)$ 处：$\\nabla f=\\langle 2,4\\rangle$，故 $g\'(0)=2\\cos\\varphi+4\\sin\\varphi$——沿 $x$ 轴为 $2$，沿 $y$ 轴为 $4$，在 $\\varphi=\\arctan 2\\approx 1.1071$ 处取得最大值 $\\sqrt{2^2+4^2}=\\sqrt{20}$。',
    },
    julia:
      'using ForwardDiff\nf(v) = v[1]^2 + 2v[2]^2\nC = [1.0, 1.0]\n∇f = ForwardDiff.gradient(f, C)        # [2, 4]\nu(φ) = [cos(φ), sin(φ)]                # 单位方向\ng(t, φ) = f(C + t * u(φ))              # 切片 f∘γ\nForwardDiff.derivative(t -> g(t, 0.5), 0.0)   # = ∇f·u(0.5)\nnorm(∇f)                               # √20 ≈ 4.4721（最大方向导数）',
    source: { file: 'differentiable_vector_calculus/scalar_functions.qmd', section: 'Directional Derivatives' },
    viz: {
      kind: 'function2d',
      xMin: -1.5, xMax: 1.5, yMin: -0.5, yMax: 14,
      curves: [
        {
          fn: (t, p) => {
            const c = Math.cos(p.phi ?? 0);
            const s = Math.sin(p.phi ?? 0);
            return fEll(1 + t * c, 1 + t * s);
          },
          color: '#1a6fb0',
          legend: true,
          label: { en: 'g(t)=f(P+t·u)', zh: 'g(t)=f(P+t·u)' },
        },
      ],
      sliders: [
        { key: 'phi', label: { en: 'φ', zh: 'φ（方向）' }, min: 0, max: 6.283, step: 0.01, value: 0 },
        { key: 'T', label: { en: 't₀', zh: 't₀（切点）' }, min: -1.5, max: 1.5, step: 0.05, value: 0 },
      ],
      overlays: [{ kind: 'tangent', fromKey: 'T', curveIndex: 0 }],
    },
    readout: (p) => {
      const phi = p.phi ?? 0;
      const t0 = p.T ?? 0;
      const c = Math.cos(phi);
      const s = Math.sin(phi);
      const [gx, gy] = gradient(fEll, 1, 1);
      const [hx, hy] = gradient(fEll, 1 + t0 * c, 1 + t0 * s);
      return [
        { label: '∇f(1,1)', value: `(${fmt(gx)}, ${fmt(gy)})` },
        { label: '|∇f(1,1)| = √20', value: fmt(Math.hypot(gx, gy)) },
        { label: 'u = (cos φ, sin φ)', value: `(${fmt(c)}, ${fmt(s)})` },
        { label: 'D_u f 在 P（t=0）', value: fmt(directionalDerivative(fEll, 1, 1, c, s)) },
        { label: `D_u f 在 γ(t₀)=(${fmt(1 + t0 * c)}, ${fmt(1 + t0 * s)})`, value: fmt(directionalDerivative(fEll, 1 + t0 * c, 1 + t0 * s, c, s)) },
        { label: '∇f(γ(t₀))·u（对照）', value: fmt(hx * c + hy * s) },
      ];
    },
    checks: [
      {
        en: '∇f(1,1) = (2,4); the maximum directional derivative is |∇f| = √20 ≈ 4.4721, attained along ∇f (φ = atan2(4,2) ≈ 1.1071).',
        zh: '∇f(1,1) = (2,4)；方向导数的最大值为 |∇f| = √20 ≈ 4.4721，沿 ∇f 方向（φ = atan2(4,2) ≈ 1.1071）取得。',
      },
      {
        en: 'The drawn slope always equals directionalDerivative: g′(0) = 2cos φ + 4sin φ, i.e. 2 at φ = 0 and 4 at φ = π/2.',
        zh: '图中切线斜率始终等于 directionalDerivative：g′(0) = 2cos φ + 4sin φ，即 φ = 0 时为 2，φ = π/2 时为 4。',
      },
    ],
  },

  {
    id: 'mv-double-integral',
    chapterId: 'integral_vector_calculus/double-triple-integrals',
    part: 'P2',
    title: { en: 'Double integral as stacked slabs', zh: '二次积分：把薄片面积累加' },
    summary: {
      en: 'Fubini: integrate x + y first in y to get the slab area g(x), then add the slabs up in x.',
      zh: '用富比尼定理：先对 y 积分 x + y 得到薄片面积 g(x)，再沿 x 把薄片累加起来。',
    },
    concept: {
      en: 'The rectangle $[0,a]\\times[0,b]$ under $z=x+y$ is a genuine solid, but only its slab profile is plotted: $g(x)=\\int_0^b (x+y)\\,dy=xb+\\tfrac{b^2}{2}$, the volume of one slice at position $x$. Fubini’s theorem then says the total volume is the ordinary area under $g$, which is what the midpoint rectangles accumulate. On the page $g$ is drawn for the current $b$, while the rectangles span $[0,a]$.',
      zh: '$z=x+y$ 在矩形 $[0,a]\\times[0,b]$ 上方的立体是真实对象，但图中只画出了它的薄片剖面：$g(x)=\\int_0^b (x+y)\\,dy=xb+\\tfrac{b^2}{2}$，即在 $x$ 处那一片薄片的体积。富比尼定理指出总体积就等于 $g$ 下方的普通面积，图中的中点矩形正是在累加这个面积：$g$ 按当前的 $b$ 绘制，矩形则铺在 $[0,a]$ 上。',
    },
    formula: '\\int_0^a\\!\\int_0^b (x+y)\\,dy\\,dx=\\int_0^a\\left(xb+\\frac{b^2}{2}\\right)dx=\\frac{a^2b}{2}+\\frac{ab^2}{2}',
    derivation: {
      en: '$\\int_0^b(x+y)\\,dy=\\left[xy+\\tfrac{y^2}{2}\\right]_0^b=xb+\\tfrac{b^2}{2}$, then $\\int_0^a\\left(xb+\\tfrac{b^2}{2}\\right)dx=\\tfrac{a^2b}{2}+\\tfrac{ab^2}{2}$. At $a=b=2$ this is $4+4=8$, and by symmetry $\\int_0^a\\!\\int_0^b x\\,dy\\,dx=\\int_0^a\\!\\int_0^b y\\,dx\\,dy$.',
      zh: '$\\int_0^b(x+y)\\,dy=\\left[xy+\\tfrac{y^2}{2}\\right]_0^b=xb+\\tfrac{b^2}{2}$，再对 $x$ 积分得 $\\tfrac{a^2b}{2}+\\tfrac{ab^2}{2}$。当 $a=b=2$ 时为 $4+4=8$；由对称性，$\\int_0^a\\!\\int_0^b x\\,dy\\,dx$ 与 $\\int_0^a\\!\\int_0^b y\\,dx\\,dy$ 相等。',
    },
    julia:
      'using Calculus, HCubature\nf(x,y) = x + y\ng(x) = integrate(y -> f(x,y), 0, 2)   # 内层 = 2x + 2\nintegrate(g, 0, 2)                     # 外层 = 8.0\nhcubature((x,y) -> x + y, (0,0), (2,2)) # (8.0, 误差估计)',
    source: { file: 'integral_vector_calculus/double_triple_integrals.qmd', section: "Fubini's theorem" },
    viz: {
      kind: 'function2d',
      xMin: 0, xMax: 3, yMin: 0, yMax: 14,
      curves: [
        {
          fn: (x, p) => {
            if (x < 0) return NaN; // the region starts at x = 0
            const b = p.b ?? 2;
            return x * b + (b * b) / 2;
          },
          color: '#1a6fb0',
          legend: true,
          label: { en: 'g(x)=∫₀ᵇ(x+y)dy', zh: 'g(x)=∫₀ᵇ(x+y)dy' },
        },
      ],
      sliders: [
        { key: 'a', label: { en: 'a', zh: 'a（外层上限）' }, min: 0.5, max: 3, step: 0.1, value: 2 },
        { key: 'b', label: { en: 'b', zh: 'b（内层上限）' }, min: 0.5, max: 3, step: 0.1, value: 2 },
        { key: 'n', label: { en: 'n', zh: 'n（薄片段数）' }, min: 4, max: 60, step: 1, value: 20 },
      ],
      // 'lo' is deliberately not a slider key, so the engine uses xMin = 0 as the
      // lower limit and the rectangles accumulate the *outer* integral over [0, a].
      overlays: [{ kind: 'riemann', fromKey: 'lo', toKey: 'a', curveIndex: 0 }],
    },
    readout: (p) => {
      const a = p.a ?? 2;
      const b = p.b ?? 2;
      const n = Math.max(1, Math.round(p.n ?? 20));
      const slab = (x: number) => x * b + (b * b) / 2;
      const num = simpson(slab, 0, a, n);
      const exact = (a * a * b) / 2 + (a * b * b) / 2;
      return [
        { label: '内层 g(x) = xb + b²/2', value: `${fmt(b)}·x + ${fmt((b * b) / 2)}` },
        { label: '累加区间 [0, a]', value: `[0, ${fmt(a)}]` },
        { label: '图中矩形数 n', value: String(n) },
        { label: 'Simpson 外层积分', value: fmt(num) },
        { label: '精确值 a²b/2 + ab²/2', value: fmt(exact) },
        { label: '绝对误差 / abs err', value: fmt(Math.abs(num - exact)) },
        { label: '相对误差 / rel err', value: exact !== 0 ? fmt(Math.abs(num - exact) / Math.abs(exact)) : '—' },
      ];
    },
    checks: [
      {
        en: '∫₀²∫₀²(x+y)dy dx = 2²·2/2 + 2·2²/2 = 4 + 4 = 8.',
        zh: '∫₀²∫₀²(x+y)dy dx = 2²·2/2 + 2·2²/2 = 4 + 4 = 8。',
      },
      {
        en: 'g(x) = xb + b²/2 is linear in x, so Simpson (and the midpoint rectangles shown) are exact on [0, a]: the reported error is 0.',
        zh: 'g(x) = xb + b²/2 关于 x 是线性的，因此在 [0, a] 上 Simpson 法（以及图中所示的中点矩形）都给出精确值，误差为 0。',
      },
    ],
    exercise: {
      prompt: { en: 'Set a = b = 1. What is ∫₀¹∫₀¹(x+y)dy dx, and why does the error read 0 even at n = 4?', zh: '设 a = b = 1。∫₀¹∫₀¹(x+y)dy dx 等于多少？为何即使 n = 4 误差也显示为 0？' },
      answer: { en: 'It is 1/2 + 1/2 = 1. The inner integral makes g linear in x, and any rule exact on lines (midpoint/Simpson/trapezoid) integrates it exactly regardless of n.', zh: '结果为 1/2 + 1/2 = 1。内层积分后 g 关于 x 是线性的，而任何对直线精确的公式（中点/Simpson/梯形）都与 n 无关地给出精确值。' },
    },
  },

  {
    id: 'mv-direction-fields',
    chapterId: 'ODEs/odes',
    part: 'P2',
    title: { en: 'Slope field for y′ = x − y', zh: '斜率场：y′ = x − y' },
    summary: {
      en: 'A short segment of slope x − y at every point of the plane: the integral curve through (0,1) must be tangent to all of them.',
      zh: '在平面上每一点画出斜率为 x − y 的小线段：过 (0,1) 的积分曲线在每一点都必须与这些线段相切。',
    },
    concept: {
      en: 'The ODE $y\'=x-y$ prescribes only a slope, not a function. Each mark in the panel is a segment with direction $\\langle 1,\\,x-y\\rangle$ — the book draws exactly these with vectorfieldplot!((x,y) -> [1, F(y,x)], ...). What is shown is a browser-computed window on $[-1,5]\\times[-2,5]$ of a field that is defined everywhere; the picture is a cross-section of the plane, not the plane. Every integral curve must be tangent to the marks it passes through: with $y(x)=x-1+2e^{-x}$ we have $y\'=1-2e^{-x}$ and $x-y=1-2e^{-x}$, the same quantity, and $y(0)=1$. Solving $y\'=x-y$ generally gives $y=x-1+Ce^{-x}$; the initial value picks $C=2$.',
      zh: '方程 $y\'=x-y$ 只规定斜率，不直接给出函数。图中每个小线段的方向都是 $\\langle 1,\\,x-y\\rangle$——原书正是用 vectorfieldplot!((x,y) -> [1, F(y,x)], ...) 画出这些线段。需要注意：向量场处处有定义，这里显示的只是浏览器在 $[-1,5]\\times[-2,5]$ 这块窗口上截出的一幅剖面图。任何积分曲线经过某点时都必须与该点的线段相切：取 $y(x)=x-1+2e^{-x}$，则 $y\'=1-2e^{-x}$，而 $x-y=1-2e^{-x}$，两者恒等，且 $y(0)=1$。一般解为 $y=x-1+Ce^{-x}$，初值条件挑出了 $C=2$。',
    },
    formula: "y'=x-y,\\qquad y(0)=1,\\qquad y(x)=x-1+Ce^{-x}",
    derivation: {
      en: 'Try $y=x-1+Ce^{-x}$: $y\'=1-Ce^{-x}$ and $x-y=1-Ce^{-x}$, so every $C$ works; $y(0)=-1+C=1$ forces $C=2$. At $(0,1)$ the field mark has slope $x-y=-1$, matching $y\'(0)=1-2=-1$.',
      zh: '设 $y=x-1+Ce^{-x}$：则 $y\'=1-Ce^{-x}$，而 $x-y=1-Ce^{-x}$，故任意 $C$ 都是解；由 $y(0)=-1+C=1$ 得 $C=2$。在点 $(0,1)$ 处场线段的斜率为 $x-y=-1$，与 $y\'(0)=1-2=-1$ 一致。',
    },
    julia:
      'using Plots, CalculusWithJulia\nF(y, x) = x - y                  # y\' = x - y\nplot(legend=false)\nvectorfieldplot!((x,y) -> [1, F(y,x)], xlims=(-1,5), ylims=(-2,5))\ny(x) = x - 1 + 2exp(-x)          # 过 (0,1) 的精确解\nplot!(y, linewidth=3)\nusing Calculus\nD(y)(1.0) - (1 - y(1.0))         # ≈ 0：验证 y\' = x - y',
    source: { file: 'ODEs/odes.qmd', section: 'Visualizing a first-order initial value problem' },
    viz: {
      kind: 'vectorField',
      xMin: -1, xMax: 5, yMin: -2, yMax: 5, grid: 14,
      // [1, x−y] has slope x−y, so the arrows read as direction marks.
      field: (x, y): [number, number] => [1, x - y],
      scalar: (x, y) => x - y,
      curves: [
        { fn: (x) => ivpY(x), color: '#2e7d4f', width: 2.5, label: { en: 'y=x−1+2e⁻ˣ', zh: 'y=x−1+2e⁻ˣ' } },
      ],
    },
    readout: () => {
      let worst = 0;
      for (let i = 0; i <= 24; i++) {
        const x = -1 + (6 * i) / 24;
        worst = Math.max(worst, Math.abs(derivative(ivpY, x) - (x - ivpY(x))));
      }
      return [
        { label: 'y(0) = 0 − 1 + 2e⁰', value: fmt(ivpY(0)) },
        { label: "y'(1)（中心差分）", value: fmt(derivative(ivpY, 1)) },
        { label: 'x − y 在 x = 1', value: fmt(1 - ivpY(1)) },
        { label: '线段斜率 at (0,1) = x−y', value: fmt(0 - ivpY(0)) },
        { label: "max |y' − (x−y)| 于 [−1,5]", value: fmt(worst) },
      ];
    },
    checks: [
      {
        en: 'y = x − 1 + 2e⁻ˣ satisfies y(0) = 1 and y′ = 1 − 2e⁻ˣ = x − y; the numerical residual over [−1,5] stays below 1e-6.',
        zh: 'y = x − 1 + 2e⁻ˣ 满足 y(0) = 1，且 y′ = 1 − 2e⁻ˣ = x − y；在 [−1,5] 上的数值残差小于 1e-6。',
      },
      {
        en: 'Every field mark has slope x − y: −1 at (0,1), 0 along the line y = x, +1 at (2,1) — the integral curve must follow those tangents.',
        zh: '每条线段斜率都是 x − y：在 (0,1) 处为 −1，沿直线 y = x 为 0，在 (2,1) 处为 +1——积分曲线必须贴合这些切线方向。',
      },
    ],
  },

  {
    id: 'mv-ode-euler-heun',
    chapterId: 'ODEs/euler',
    part: 'P2',
    title: { en: "Euler vs. Heun on y' = y", zh: '欧拉法与改进欧拉法解 y′ = y' },
    summary: {
      en: 'Both polygons approximate eˣ on [0,3]; halving h halves Euler\'s error but quarters Heun\'s.',
      zh: '两条折线都在 [0,3] 上逼近 eˣ：把步长减半，欧拉法的误差约减半，而改进欧拉法的误差约变为四分之一。',
    },
    concept: {
      en: 'Euler\'s method follows the tangent line over each step: $y_{n+1}=y_n+h\\,f(x_n,y_n)$. The plotted rust curve is the browser-computed polygonal path of those steps for $y\'=y$ — a stand-in for the true integral curve $y=e^x$, which the dashed blue curve shows. For $y\'=y$ the steps have closed form: $y_k=(1+h)^k$ with $h=3/n$. Heun\'s (improved Euler) method averages the slope at the start and at the Euler-predicted end of the step, $y_{n+1}=y_n+\\tfrac{h}{2}(k_1+k_2)$, giving $y_k=(1+h+\\tfrac{h^2}{2})^k$ — the first three terms of $e^h$. The book notes Euler\'s global truncation error is bounded by a constant times $h$ (“first order”); Heun\'s is $O(h^2)$, and Heun is not covered in this chapter.',
      zh: '欧拉法每一步都沿着切线前进：$y_{n+1}=y_n+h\\,f(x_n,y_n)$。图中橙色曲线是这些步骤在浏览器中算出的折线路径（方程取 $y\'=y$），它只是真实积分曲线 $y=e^x$（蓝色虚线）的替身。对 $y\'=y$ 而言折线有闭式表达：步长 $h=3/n$ 时 $y_k=(1+h)^k$。改进欧拉法（Heun 法）把步起点与欧拉预测点的斜率取平均，$y_{n+1}=y_n+\\tfrac{h}{2}(k_1+k_2)$，于是 $y_k=(1+h+\\tfrac{h^2}{2})^k$，括号中正是 $e^h$ 的前三项。书中指出欧拉法的全局截断误差被 $h$ 的常数倍控制（“一阶”），而 Heun 法为 $O(h^2)$；需要说明的是，本章并未展开 Heun 法。',
    },
    formula: "y_{n+1}=y_n+h\\,f(x_n,y_n),\\qquad y_{n+1}=y_n+\\frac{h}{2}\\bigl(k_1+k_2\\bigr)\\ \\text{(Heun)}",
    derivation: {
      en: 'With $f(x,y)=y$ each Euler step multiplies by $1+h$, so $y_n=(1+3/n)^n\\to e^3=20.0855$ from below; since $\\ln(1+h)=h-\\tfrac{h^2}{2}+\\cdots$, the $3/h$ steps leave an $\\mathcal{O}(h)$ gap. Each Heun step multiplies by $1+h+\\tfrac{h^2}{2}$ and $\\ln\\!\\left(1+h+\\tfrac{h^2}{2}\\right)=h+\\mathcal{O}(h^3)$, so its global error is $\\mathcal{O}(h^2)$. At $n=10$ the errors at $x=3$ are $6.300$ (Euler) and $0.711$ (Heun).',
      zh: '取 $f(x,y)=y$，欧拉法每步乘以 $1+h$，故 $y_n=(1+3/n)^n$ 从下方趋于 $e^3=20.0855$；由 $\\ln(1+h)=h-\\tfrac{h^2}{2}+\\cdots$，走完 $3/h$ 步后残留 $\\mathcal{O}(h)$ 的偏差。Heun 法每步乘以 $1+h+\\tfrac{h^2}{2}$，而 $\\ln(1+h+\\tfrac{h^2}{2})=h+\\mathcal{O}(h^3)$，故其全局误差为 $\\mathcal{O}(h^2)$。$n=10$ 时在 $x=3$ 处的误差分别为 $6.300$（欧拉法）与 $0.711$（Heun 法）。',
    },
    julia:
      'G(y, x) = y                      # 书中习惯：右端函数写作 F(y, x)\nx0, xn, y0 = 0, 3, 1\nsol = euler(G, x0, xn, y0, 10)   # 书中的接口\nsol(xn)                          # 13.786 = 1.3^10\nexp(3)                           # 20.086（精确值）\n\nfunction heun(G, x0, xn, y0, n)  # 改进欧拉法（本章未展开）\n    h = (xn - x0) / n\n    x, y = x0, y0\n    for i in 1:n\n        k1 = G(y, x); k2 = G(y + h*k1, x + h)\n        y, x = y + h*(k1 + k2)/2, x + h\n    end\n    y\nend\nheun(G, x0, xn, y0, 10)          # 19.374',
    source: { file: 'ODEs/euler.qmd', section: 'The Euler method' },
    viz: {
      kind: 'function2d',
      xMin: 0, xMax: 3, yMin: 0, yMax: 22,
      curves: [
        {
          fn: (x, p) => eulerStep(x, Math.max(1, Math.round(p.n ?? 10))),
          color: '#b5451b',
          width: 1.8,
          legend: true,
          label: { en: 'Euler polygon', zh: '欧拉折线' },
        },
        {
          fn: (x, p) => heunStep(x, Math.max(1, Math.round(p.n ?? 10))),
          color: '#2e7d4f',
          width: 1.6,
          legend: true,
          label: { en: 'Heun polygon', zh: 'Heun 折线' },
        },
        {
          fn: (x) => (x < 0 ? NaN : Math.exp(x)),
          color: '#1a6fb0',
          width: 1.4,
          dash: '5 3',
          legend: true,
          label: { en: 'exact eˣ', zh: '精确解 eˣ' },
        },
      ],
      sliders: [{ key: 'n', label: { en: 'n', zh: 'n（步数）' }, min: 4, max: 80, step: 1, value: 10 }],
    },
    readout: (p) => {
      const n = Math.max(1, Math.round(p.n ?? 10));
      const h = 3 / n;
      const f = (_x: number, y: number) => y;
      const ePts = euler(f, 0, 1, h, n);
      const hPts = heun(f, 0, 1, h, n);
      const yE = ePts[ePts.length - 1][1];
      const yH = hPts[hPts.length - 1][1];
      const exact = Math.exp(3);
      return [
        { label: '步长 h = 3/n', value: fmt(h) },
        { label: '欧拉法 y(3)', value: fmt(yE) },
        { label: 'Heun 法 y(3)', value: fmt(yH) },
        { label: '精确值 e³', value: fmt(exact) },
        { label: '欧拉绝对误差', value: fmt(Math.abs(yE - exact)) },
        { label: '欧拉相对误差', value: fmt(Math.abs(yE - exact) / exact) },
        { label: 'Heun 绝对误差', value: fmt(Math.abs(yH - exact)) },
        { label: 'Heun 相对误差', value: fmt(Math.abs(yH - exact) / exact) },
      ];
    },
    checks: [
      {
        en: 'At n = 10 (h = 0.3) Euler gives (1.3)^10 ≈ 13.786 and Heun ≈ 19.374 against e³ ≈ 20.086 — errors 6.300 vs 0.711, so Heun is far closer.',
        zh: 'n = 10（h = 0.3）时，欧拉法得 (1.3)^10 ≈ 13.786，Heun 法得 ≈ 19.374，而 e³ ≈ 20.086：误差分别为 6.300 与 0.711，Heun 法明显更接近。',
      },
      {
        en: 'Going from n = 40 to n = 80, Euler\'s terminal error drops 2.041 → 1.073 (≈ ½, first order in h) while Heun\'s drops 0.0533 → 0.0137 (≈ ¼, second order).',
        zh: '把 n 从 40 增至 80，欧拉法的终端误差由 2.041 降到 1.073（约一半，即 h 的一阶），Heun 法由 0.0533 降到 0.0137（约四分之一，即 h 的二阶）。',
      },
      {
        en: 'The drawn Euler polygon reproduces euler() exactly: its value at x = 3 equals the last y of the helper\'s trajectory.',
        zh: '图中欧拉折线与 euler() 的结果完全一致：它在 x = 3 处的值等于该辅助函数轨迹的最后一个 y 值。',
      },
    ],
    exercise: {
      prompt: { en: 'Raise n from 10 to 80. Read the two relative errors and check that quadrupling n cuts Euler\'s error about 8× (order 1) but Heun\'s about 64× (order 2).', zh: '把 n 从 10 增至 80。读出两条相对误差，验证 n 扩大 8 倍时，欧拉法误差约降 8 倍（一阶），而 Heun 法约降 64 倍（二阶）。' },
      answer: { en: 'Euler error ∝ h ∝ 1/n so ×8 n → ÷8 error; Heun error ∝ h² so ×8 n → ÷64. The readout confirms this scaling.', zh: '欧拉误差 ∝ h ∝ 1/n，故 n×8 使误差 ÷8；Heun 误差 ∝ h²，故 n×8 使误差 ÷64。实时读数可验证这一缩放。' },
    },
  },
] as Experiment[];
