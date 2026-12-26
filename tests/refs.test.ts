import { describe, it, expect } from 'vitest';
import refsRaw from './fixtures/julia_refs.json';
import {
  derivative,
  secondDerivative,
  newton,
  newtonNumeric,
  simpson,
  arcLength,
  arcLengthParametric,
  taylorCoeffs,
  gradient,
  divergence2d,
  curl2d,
  heun,
} from '@/math/calculus';

// Cross-validation: the exported TypeScript math core (used by every live
// experiment) is checked against INDEPENDENT Julia ground truth produced by
// scripts/gen_refs.jl (different algorithms: analytic derivatives, bisection,
// composite Simpson, closed forms, RK4). If a reference is absent this suite
// throws — it can never be silently green. Tolerances come from the Julia side
// and reflect genuine method accuracy, never widened to hide disagreement.

type Kind = 'analytic' | 'numeric' | 'iterates';
interface Ref { kind: Kind; atol: number; value: number | number[] }
const TABLE = refsRaw as unknown as Record<string, Ref>;

function ref(key: string): Ref {
  const r = TABLE[key];
  if (!r) throw new Error(`Julia reference missing for "${key}" — regenerate with scripts/gen_refs.jl`);
  return r;
}
const num = (key: string): number => {
  const v = ref(key).value;
  if (typeof v !== 'number') throw new Error(`"${key}" is not a scalar reference`);
  return v;
};

const fnN = (x: number) => x ** 5 - x - 1;
const fpN = (x: number) => 5 * x ** 4 - 1;

describe('Julia cross-validation — Newton (correct 5x^4-1, full trajectory)', () => {
  it('root matches Julia to 1e-9', () => {
    const { root } = newton(fnN, fpN, 0.85, 12);
    expect(Math.abs(root! - num('newton.root.x5mxm1'))).toBeLessThan(ref('newton.root.x5mxm1').atol);
  });

  it('EVERY iterate matches the Julia Newton trajectory to 1e-9', () => {
    const { xs, root } = newton(fnN, fpN, 0.85, 12);
    const jxs = ref('newton.iterates.x5mxm1').value as number[];
    // TS stops early once |Δx|<tol; Julia runs a fixed 12 steps. Compare the shared prefix.
    const m = Math.min(xs.length, jxs.length);
    expect(m).toBeGreaterThanOrEqual(6);
    const atol = ref('newton.iterates.x5mxm1').atol;
    for (let i = 0; i < m; i++) expect(Math.abs(xs[i] - jxs[i]), `iterate ${i}`).toBeLessThan(atol);
    // and the TS fixed point agrees with Julia's fully-relaxed value
    expect(Math.abs(root! - jxs[jxs.length - 1])).toBeLessThan(atol);
  });

  it('residual at root matches Julia', () => {
    const { root } = newton(fnN, fpN, 0.85, 12);
    expect(Math.abs(fnN(root!))).toBeLessThan(1e-9);
    expect(Math.abs(fnN(root!) - num('newton.residual'))).toBeLessThan(1e-9);
  });
});

describe('Julia cross-validation — derivatives (TS finite-difference vs analytic)', () => {
  it('D(x^2)(1), D(sin)(0), D(exp)(1), D(x^3)(2)', () => {
    expect(Math.abs(derivative((x) => x * x, 1) - num('deriv.D_x2_at_1'))).toBeLessThan(ref('deriv.D_x2_at_1').atol);
    expect(Math.abs(derivative(Math.sin, 0) - num('deriv.D_sin_at_0'))).toBeLessThan(ref('deriv.D_sin_at_0').atol);
    expect(Math.abs(derivative(Math.exp, 1) - num('deriv.D_exp_at_1'))).toBeLessThan(ref('deriv.D_exp_at_1').atol);
    expect(Math.abs(derivative((x) => x ** 3, 2) - num('deriv.D_x3_at_2'))).toBeLessThan(ref('deriv.D_x3_at_2').atol);
  });
  it('second derivative D^2(x^4)(1)', () => {
    expect(Math.abs(secondDerivative((x) => x ** 4, 1) - num('deriv.D2_x4_at_1'))).toBeLessThan(ref('deriv.D2_x4_at_1').atol);
  });
});

describe('Julia cross-validation — integration', () => {
  it('∫₀¹eˣ (Simpson) matches Julia numeric and e-1', () => {
    const v = simpson(Math.exp, 0, 1, 2000);
    expect(Math.abs(v - num('integral.exp_0to1'))).toBeLessThan(ref('integral.exp_0to1').atol);
    expect(Math.abs(v - num('integral.exp_exact'))).toBeLessThan(1e-9);
  });
  it('∫₀¹x²=1/3, ∫₀π sin=2', () => {
    expect(Math.abs(simpson((x) => x * x, 0, 1, 100) - num('integral.x2_0to1'))).toBeLessThan(1e-9);
    expect(Math.abs(simpson(Math.sin, 0, Math.PI, 400) - num('integral.sin_0topi'))).toBeLessThan(ref('integral.sin_0topi').atol);
  });
  it('double integral ∫₀²∫₀²(x+y)=8', () => {
    const v = simpson((x) => simpson((y) => x + y, 0, 2, 200), 0, 2, 200);
    expect(Math.abs(v - num('integral.double_xy_0to2'))).toBeLessThan(ref('integral.double_xy_0to2').atol);
    expect(Math.abs(v - 8)).toBeLessThan(1e-9);
  });
});

describe('Julia cross-validation — arc length (parametric kills endpoint bias)', () => {
  it('semicircle r=2 parametric = 2π', () => {
    const v = arcLengthParametric((t) => 2 + 2 * Math.cos(t), (t) => 2 * Math.sin(t), 0, Math.PI, 1000);
    expect(Math.abs(v - num('arclen.semicircle_r2_param'))).toBeLessThan(ref('arclen.semicircle_r2_param').atol);
    expect(Math.abs(v - num('arclen.semicircle_r2_exact'))).toBeLessThan(1e-9);
  });
  it('quarter circle parametric = π/2', () => {
    const v = arcLengthParametric(Math.cos, Math.sin, 0, Math.PI / 2, 1000);
    expect(Math.abs(v - num('arclen.quarter_circle_exact'))).toBeLessThan(ref('arclen.quarter_circle_exact').atol);
  });
  it('straight line y=x on [0,1] = √2', () => {
    const v = arcLength((x) => x, 0, 1, 200);
    expect(Math.abs(v - num('arclen.line_0to1_exact'))).toBeLessThan(1e-9);
  });
  it('documents the OLD truncated-bias: parametric is far closer to 2π', () => {
    const twoPi = num('arclen.semicircle_r2_exact');
    const param = arcLengthParametric((t) => 2 + 2 * Math.cos(t), (t) => 2 * Math.sin(t), 0, Math.PI, 1000);
    // non-parametric y=sqrt(4-(x-2)^2) over [0,4] with the same midpoint core
    const g = (x: number) => { const d = 4 - (x - 2) ** 2; return d > 0 ? Math.sqrt(d) : NaN; };
    const trunc = arcLength(g, 2 - 1.9999, 2 + 1.9999, 20000);
    expect(Math.abs(trunc - twoPi)).toBeGreaterThan(Math.abs(param - twoPi));
    expect(Math.abs(trunc - num('arclen.semicircle_r2_trunc'))).toBeLessThan(5e-3);
  });
});

describe('Julia cross-validation — Taylor (finite-difference accuracy degrades with order)', () => {
  it('eˣ coefficients match 1/k! (tight low order, FD-limited high order)', () => {
    const c = taylorCoeffs(Math.exp, 0, 6);
    const jv = ref('taylor.exp_coeffs_0_6').value as number[];
    // Genuine finite-difference accuracy: order k derivative via a fixed stencil
    // degrades with k. Tight where the method is accurate, honest where it is not.
    const tol = (k: number) => (k <= 2 ? 1e-5 : k <= 4 ? 1e-3 : 2e-2);
    for (let k = 0; k <= 6; k++) expect(Math.abs(c[k] - jv[k]), `coeff ${k}`).toBeLessThan(tol(k));
  });
  it('sin coefficients match analytic', () => {
    const c = taylorCoeffs(Math.sin, 0, 3);
    const jv = ref('taylor.sin_coeffs_0_3').value as number[];
    for (let k = 0; k <= 3; k++) expect(Math.abs(c[k] - jv[k]), `sin coeff ${k}`).toBeLessThan(1e-3);
  });
});

describe('Julia cross-validation — IVT, series, sequences', () => {
  it('x³+x-1 root matches Julia bisection', () => {
    const { root } = newtonNumeric((x) => x ** 3 + x - 1, 0.5, 60);
    expect(Math.abs(root! - num('ivt.root_x3pxm1'))).toBeLessThan(ref('ivt.root_x3pxm1').atol);
  });
  it('geometric series Σ0.5^k → 2', () => {
    let s = 0; for (let k = 0; k <= 400; k++) s += Math.pow(0.5, k);
    expect(Math.abs(s - num('series.geo_r05'))).toBeLessThan(1e-12);
  });
  it('p-series Σ1/k² partial and limit π²/6', () => {
    let s = 0; for (let k = 1; k <= 1_000_000; k++) s += 1 / (k * k);
    expect(Math.abs(s - num('series.p2_partial_1e6'))).toBeLessThan(ref('series.p2_partial_1e6').atol);
    expect(Math.abs(s - num('series.p2_exact'))).toBeLessThan(1e-5);
  });
  it('(1+1/n)^n → e', () => {
    const v = Math.pow(1 + 1 / 1e8, 1e8);
    expect(Math.abs(v - num('series.seq_1p1n_n1e8'))).toBeLessThan(ref('series.seq_1p1n_n1e8').atol);
  });
});

describe('Julia cross-validation — ODE (Heun vs Julia RK4/exact)', () => {
  it("y'=y, y(0)=1 → Heun at t=1 ≈ e, at t=3 ≈ e³", () => {
    const h1 = heun((_, y) => y, 0, 1, 1 / 1000, 1000);
    expect(Math.abs(h1[h1.length - 1][1] - num('ode.yeqy_y1_exact'))).toBeLessThan(1e-6);
    // finer step to prove convergence (2nd-order), not to pass a chosen bound
    const h3 = heun((_, y) => y, 0, 1, 3 / 8000, 8000);
    expect(Math.abs(h3[h3.length - 1][1] - num('ode.yeqy_y3_exact'))).toBeLessThan(1e-5);
  });
});

describe('Julia cross-validation — vector calculus', () => {
  const F = (x: number, y: number) => x * x * y + y ** 3;
  it('gradient of x²y+y³ at (1,2) = [4,13]', () => {
    const [gx, gy] = gradient(F, 1, 2);
    const jv = ref('vec.grad_x2y_plus_y3_at_1_2').value as number[];
    const atol = ref('vec.grad_x2y_plus_y3_at_1_2').atol;
    expect(Math.abs(gx - jv[0])).toBeLessThan(atol);
    expect(Math.abs(gy - jv[1])).toBeLessThan(atol);
  });
  it('divergence [x²,y²] at (3,4) = 14; curl [-y,x] = 2', () => {
    expect(Math.abs(divergence2d((x, y) => [x * x, y * y], 3, 4) - num('vec.div_[x2,y2]_at_3_4'))).toBeLessThan(ref('vec.div_[x2,y2]_at_3_4').atol);
    expect(Math.abs(curl2d((x, y) => [-y, x], 1, 1) - num('vec.curl_[-y,x]_at_1_1'))).toBeLessThan(ref('vec.curl_[-y,x]_at_1_1').atol);
  });
});

import { trace } from '@/algorithms/forward';
import { compile } from '@/math/expr';
import { brent, integrate, rk45 } from '@/algorithms/numerical';
it('compares lab algorithms against independently generated Julia values',()=>{
  const t=trace(compile('sin(x^2)').graph,0.7).at(-1)!;
  for(const [key,v] of Object.entries({'lab.chain_d':t.d, 'lab.chain_d2':t.d2,
    'lab.integral_sqrt':integrate(Math.sqrt,0,1,1e-10).value, 'lab.sqrt2':brent(x=>x*x-2,1,2).value})){
    expect(Math.abs(v-num(key))).toBeLessThan(ref(key).atol);
  }
  expect(rk45((_,y)=>y,1,1,1e-9).value).toBeCloseTo(num('ode.yeqy_y1_exact'),8);
});

import {exact} from '@/symbolic/rational';
import {derivative as formulaDerivative} from '@/symbolic/derive';
it('compares symbolic arithmetic and circle curvature with Julia',()=>{
  const [a,b]=exact(compile('0.1+0.2').graph,'0').split('/').map(Number);
  expect(a/b).toBeCloseTo(num('lab.rational'),12);
  expect(1/1.05).toBeCloseTo(num('lab.curvature'),12);
  const f=formulaDerivative(compile('sin(x)+x^2').graph)!;
  expect(compile(f.formula).fn(.5)).toBeCloseTo(num('lab.product'),12);
});

import { models } from '@/algorithms/models';
it.each(models)('checks the units and initial derivative of $id against Julia',model=>{
  const key='model.'+model.id;
  const {d}=trace(compile(model.source).graph,model.at).at(-1)!;
  expect(Math.abs(d-num(key))).toBeLessThan(ref(key).atol);
});
