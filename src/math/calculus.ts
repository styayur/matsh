// Numerical calculus primitives. Pure functions, no UI, no dependencies —
// every experiment and every unit test is built on these so browser results
// match the Julia reference values.

import { isNum, EPS } from './num';

/** Solve A x = b by Gaussian elimination with partial pivoting. */
function solveLinear(A: number[][], b: number[]): number[] {
  const n = b.length;
  const M = A.map((row, i) => [...row, b[i]]);
  for (let col = 0; col < n; col++) {
    let piv = col;
    for (let r = col + 1; r < n; r++) if (Math.abs(M[r][col]) > Math.abs(M[piv][col])) piv = r;
    [M[col], M[piv]] = [M[piv], M[col]];
    const d = M[col][col];
    if (Math.abs(d) < 1e-14) throw new Error('singular stencil');
    for (let c = col; c <= n; c++) M[col][c] /= d;
    for (let r = 0; r < n; r++) {
      if (r === col) continue;
      const f = M[r][col];
      for (let c = col; c <= n; c++) M[r][c] -= f * M[col][c];
    }
  }
  return M.map((row) => row[n]);
}

function factorial(k: number): number {
  let v = 1;
  for (let i = 2; i <= k; i++) v *= i;
  return v;
}

/** Finite-difference weights for the m-th derivative on symmetric offsets. */
export function fdWeights(order: number, offsets: number[]): number[] {
  const n = offsets.length;
  // sum_j w_j * off_j^k = order! if k==order else 0, for k = 0..n-1
  const A: number[][] = [];
  const b: number[] = [];
  for (let k = 0; k < n; k++) {
    A.push(offsets.map((o) => Math.pow(o, k)));
    b.push(k === order ? factorial(order) : 0);
  }
  return solveLinear(A, b);
}

export interface DerivOpts {
  order?: number;
  /** characteristic step; defaults scale with |x| for accuracy */
  h?: number;
}

/**
 * Numerical derivative via a symmetric finite-difference stencil.
 * order=1 -> 5-point-ish accuracy, higher orders widen the stencil.
 */
export function derivative(f: (x: number) => number, x: number, opts: DerivOpts = {}): number {
  const order = opts.order ?? 1;
  const scale = Math.max(1, Math.abs(x));
  // Optimal step balances truncation (h^k) against roundoff (eps/h^order):
  // h ~ eps^(1/(order+2)). A fixed tiny step explodes for higher orders.
  const h = opts.h ?? Math.pow(EPS, 1 / (order + 2)) * scale;
  // stencil width grows with derivative order for stability
  const width = order + 2 + (order % 2);
  const half = Math.floor(width / 2);
  const offs: number[] = [];
  for (let i = -half; i <= half; i++) offs.push(i);
  const w = fdWeights(order, offs);
  let s = 0;
  for (let i = 0; i < offs.length; i++) s += w[i] * f(x + offs[i] * h);
  return s / Math.pow(h, order);
}

export const firstDerivative = (f: (x: number) => number, x: number): number =>
  derivative(f, x, { order: 1 });

export const secondDerivative = (f: (x: number) => number, x: number): number =>
  derivative(f, x, { order: 2 });

/** Newton's method; returns each iterate so the animation can replay them. */
export function newton(
  f: (x: number) => number,
  fp: (x: number) => number,
  x0: number,
  maxIters = 12,
  tol = 1e-12
): { xs: number[]; converged: boolean; root?: number } {
  const xs = [x0];
  let x = x0;
  for (let i = 0; i < maxIters; i++) {
    const d = fp(x);
    if (!isNum(d) || Math.abs(d) < 1e-14) break;
    const next = x - f(x) / d;
    if (!isNum(next)) break;
    xs.push(next);
    if (Math.abs(next - x) < tol) return { xs, converged: true, root: next };
    x = next;
  }
  return { xs, converged: Math.abs(f(x)) < 1e-7, root: x };
}

/** Newton using a numerical derivative when fp is unknown. */
export function newtonNumeric(
  f: (x: number) => number,
  x0: number,
  maxIters = 12
): { xs: number[]; converged: boolean; root?: number } {
  return newton(f, (x) => derivative(f, x, { order: 1, h: 1e-6 }), x0, maxIters);
}

export type RiemannMethod = 'left' | 'right' | 'mid';

/** Left / right / midpoint Riemann sum. */
export function riemann(
  f: (x: number) => number,
  a: number,
  b: number,
  n: number,
  method: RiemannMethod = 'mid'
): number {
  if (n <= 0) return 0;
  const h = (b - a) / n;
  let s = 0;
  for (let i = 0; i < n; i++) {
    const x =
      method === 'left' ? a + i * h : method === 'right' ? a + (i + 1) * h : a + (i + 0.5) * h;
    s += f(x) * h;
  }
  return s;
}

/** Rectangle geometry for drawing. */
export function riemannRects(
  f: (x: number) => number,
  a: number,
  b: number,
  n: number,
  method: RiemannMethod = 'mid'
): { x0: number; w: number; y: number }[] {
  const h = (b - a) / n;
  const out: { x0: number; w: number; y: number }[] = [];
  for (let i = 0; i < n; i++) {
    const x =
      method === 'left' ? a + i * h : method === 'right' ? a + (i + 1) * h : a + (i + 0.5) * h;
    out.push({ x0: a + i * h, w: h, y: f(x) });
  }
  return out;
}

export function trapezoid(f: (x: number) => number, a: number, b: number, n: number): number {
  const h = (b - a) / n;
  let s = 0.5 * (f(a) + f(b));
  for (let i = 1; i < n; i++) s += f(a + i * h);
  return s * h;
}

export function simpson(f: (x: number) => number, a: number, b: number, n: number): number {
  if (n % 2 !== 0) n += 1;
  const h = (b - a) / n;
  let s = f(a) + f(b);
  for (let i = 1; i < n; i++) s += f(a + i * h) * (i % 2 === 0 ? 2 : 4);
  return (s * h) / 3;
}

/** Arc length of y=f(x) on [a,b]. Midpoint sampling avoids endpoint slope
 *  singularities (e.g. the vertical tangent of a circle) where the integrand
 *  has an integrable blow-up that Simpson would hit head-on. */
export function arcLength(f: (x: number) => number, a: number, b: number, n = 2000): number {
  const h = (b - a) / n;
  let s = 0;
  for (let i = 0; i < n; i++) {
    const x = a + (i + 0.5) * h;
    const d = derivative(f, x, { order: 1 });
    const speed = isNum(d) ? Math.sqrt(1 + d * d) : 0;
    s += speed * h;
  }
  return s;
}

/** Arc length of a parametric curve (fx(t), fy(t)) on t∈[a,b]. This is the
 *  singularity-free way to measure the length of curves like circles, whose
 *  y=f(x) form has an infinite slope at the endpoints. Uses Simpson on the
 *  speed √(x′²+y′²) with central-difference tangents. */
export function arcLengthParametric(
  fx: (t: number) => number,
  fy: (t: number) => number,
  a: number,
  b: number,
  n = 2000
): number {
  if (n % 2 !== 0) n += 1;
  const h = (b - a) / n;
  const speed = (t: number): number => {
    const dx = derivative(fx, t, { order: 1, h: 1e-6 });
    const dy = derivative(fy, t, { order: 1, h: 1e-6 });
    return isNum(dx) && isNum(dy) ? Math.hypot(dx, dy) : 0;
  };
  let s = speed(a) + speed(b);
  for (let i = 1; i < n; i++) s += speed(a + i * h) * (i % 2 === 0 ? 2 : 4);
  return (s * h) / 3;
}

/** Taylor coefficients a_k = f^(k)(x0)/k! up to `order`. */
export function taylorCoeffs(f: (x: number) => number, x0: number, order: number): number[] {
  const out: number[] = [];
  for (let k = 0; k <= order; k++) out.push(derivative(f, x0, { order: k }) / factorial(k));
  return out;
}

/** Evaluate a Taylor polynomial (centered at x0) at x via Horner on powers of (x-x0). */
export function taylorEval(coeffs: number[], x0: number, x: number): number {
  const dx = x - x0;
  let acc = 0;
  let pw = 1;
  for (let k = 0; k < coeffs.length; k++) {
    acc += coeffs[k] * pw;
    pw *= dx;
  }
  return acc;
}

/** Explicit Euler for dy/dt = f(t,y). Returns [t,y] trajectory. */
export function euler(
  f: (t: number, y: number) => number,
  t0: number,
  y0: number,
  dt: number,
  n: number
): [number, number][] {
  const pts: [number, number][] = [[t0, y0]];
  let t = t0;
  let y = y0;
  for (let i = 0; i < n; i++) {
    y = y + dt * f(t, y);
    t = t + dt;
    pts.push([t, y]);
  }
  return pts;
}

/** Improved (Heun) Euler — used to show error vs. naive Euler. */
export function heun(
  f: (t: number, y: number) => number,
  t0: number,
  y0: number,
  dt: number,
  n: number
): [number, number][] {
  const pts: [number, number][] = [[t0, y0]];
  let t = t0;
  let y = y0;
  for (let i = 0; i < n; i++) {
    const k1 = f(t, y);
    const yp = y + dt * k1;
    const k2 = f(t + dt, yp);
    y = y + 0.5 * dt * (k1 + k2);
    t = t + dt;
    pts.push([t, y]);
  }
  return pts;
}

/** Partial derivatives of a scalar field F(x,y). */
export function gradient(
  F: (x: number, y: number) => number,
  x: number,
  y: number,
  h = 1e-4
): [number, number] {
  const fx = (F(x + h, y) - F(x - h, y)) / (2 * h);
  const fy = (F(x, y + h) - F(x, y - h)) / (2 * h);
  return [fx, fy];
}

export function directionalDerivative(
  F: (x: number, y: number) => number,
  x: number,
  y: number,
  ux: number,
  uy: number
): number {
  const [gx, gy] = gradient(F, x, y);
  const norm = Math.hypot(ux, uy) || 1;
  return (gx * ux + gy * uy) / norm;
}

/** Divergence of a 2D vector field F(x,y)=[P,Q]. */
export function divergence2d(
  F: (x: number, y: number) => [number, number],
  x: number,
  y: number,
  h = 1e-4
): number {
  const dPdx = (F(x + h, y)[0] - F(x - h, y)[0]) / (2 * h);
  const dQdy = (F(x, y + h)[1] - F(x, y - h)[1]) / (2 * h);
  return dPdx + dQdy;
}

/** Scalar curl (z-component) of a 2D vector field. */
export function curl2d(
  F: (x: number, y: number) => [number, number],
  x: number,
  y: number,
  h = 1e-4
): number {
  const dQdx = (F(x + h, y)[1] - F(x - h, y)[1]) / (2 * h);
  const dPdy = (F(x, y + h)[0] - F(x, y - h)[0]) / (2 * h);
  return dQdx - dPdy;
}

export { factorial };
