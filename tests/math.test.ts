import { describe, it, expect } from 'vitest';
import {
  derivative,
  secondDerivative,
  newton,
  riemann,
  trapezoid,
  simpson,
  arcLength,
  arcLengthParametric,
  taylorCoeffs,
  taylorEval,
  gradient,
  directionalDerivative,
  divergence2d,
  curl2d,
  euler,
  heun,
  fdWeights,
} from '@/math/calculus';
import { approxEqual } from '@/math/num';

const near = (a: number, b: number, tol = 1e-4) => expect(Math.abs(a - b)).toBeLessThan(tol);

describe('finite differences', () => {
  it('fd weights reproduce derivative of x^3', () => {
    // offsets -1..1 for 1st derivative: [-0.5, 0, 0.5]
    const w = fdWeights(1, [-1, 0, 1]);
    near(w[0], -0.5);
    near(w[1], 0);
    near(w[2], 0.5);
  });

  it('first derivative of x^3 at 2 is 12', () => {
    near(derivative((x) => x ** 3, 2), 12, 1e-3);
  });

  it('derivative of sin at 0 is 1, of exp at 1 is e', () => {
    near(derivative(Math.sin, 0), 1, 1e-6);
    near(derivative(Math.exp, 1), Math.E, 1e-5);
  });

  it('second derivative of x^4 at 1 is 12', () => {
    near(secondDerivative((x) => x ** 4, 1), 12, 1e-2);
  });
});

describe('integration', () => {
  it('midpoint Riemann of x^2 on [0,1] approaches 1/3', () => {
    near(riemann((x) => x * x, 0, 1, 100, 'mid'), 1 / 3, 1e-4);
    // error must shrink as n grows
    const e10 = Math.abs(riemann((x) => x * x, 0, 1, 10, 'mid') - 1 / 3);
    const e100 = Math.abs(riemann((x) => x * x, 0, 1, 100, 'mid') - 1 / 3);
    expect(e100).toBeLessThan(e10);
  });

  it('trapezoid of x^2 on [0,1] near 1/3', () => {
    near(trapezoid((x) => x * x, 0, 1, 1000), 1 / 3, 1e-5);
  });

  it('simpson is exact for cubics and integrates sin over [0,pi] to 2', () => {
    near(simpson((x) => x ** 3 - 2 * x, 0, 2, 10), 2 ** 4 / 4 - 2 * 2, 1e-6);
    near(simpson(Math.sin, 0, Math.PI, 200), 2, 1e-8);
  });
});

describe('newton', () => {
  it('sqrt(2) from x^2-2', () => {
    const { converged, root } = newton((x) => x * x - 2, (x) => 2 * x, 1, 20);
    expect(converged).toBe(true);
    near(root!, Math.SQRT2, 1e-10);
  });

  it("book example f(x)=x^5-x-1 with the CORRECT derivative 5x^4-1", () => {
    const f = (x: number) => x ** 5 - x - 1;
    const fp = (x: number) => 5 * x ** 4 - 1; // power rule — book/JSXGraph had the 4x^4-1 erratum
    const { root, xs, converged } = newton(f, fp, 0.85, 40);
    expect(converged).toBe(true);
    near(root!, 1.1673039782614187, 1e-9);
    near(f(root!), 0, 1e-9);

    // verify EVERY iterate satisfies the analytic Newton map, not just the root
    for (let i = 0; i + 1 < xs.length; i++) {
      const expected = xs[i] - f(xs[i]) / fp(xs[i]);
      near(xs[i + 1], expected, 1e-12);
    }
    // the wrong derivative 4x^4-1 produces a DIFFERENT trajectory: the fixed point
    // survives but the path does not, which is why the figure's numbers were wrong.
    const fpWrong = (x: number) => 4 * x ** 4 - 1;
    const { xs: xsWrong } = newton(f, fpWrong, 0.85, 40);
    expect(Math.abs(xsWrong[1] - xs[1])).toBeGreaterThan(1e-6);
  });

  it('zero derivative at the iterate is detected, not mistaken for convergence', () => {
    // f=x^2-1 at x0=0: f'(0)=0 → the method must stall (single iterate), report not-converged.
    const { xs, converged, root } = newton((x) => x * x - 1, (x) => 2 * x, 0, 20);
    expect(xs.length).toBe(1);
    expect(converged).toBe(false);
    expect(root).toBeDefined();
    near(root!, 0, 1e-12); // stalled at the saddle, nowhere near ±1
  });

  it('detects the classic divergent 2-cycle (x^3-2x+2, x0=0)', () => {
    const f = (x: number) => x ** 3 - 2 * x + 2;
    const fp = (x: number) => 3 * x * x - 2;
    const { xs, converged } = newton(f, fp, 0, 30);
    expect(converged).toBe(false);
    // orbit oscillates 0 → 1 → 0 → 1 ...
    near(xs[1], 1, 1e-12);
    near(xs[2], 0, 1e-12);
  });

  it('initial-value sensitivity: nearby roots need nearby guesses', () => {
    // f=x^3-x has roots -1,0,1; x0=0 has f'(0)=-1 so Newton returns 0 exactly.
    const f = (x: number) => x ** 3 - x;
    const fp = (x: number) => 3 * x * x - 1;
    const a = newton(f, fp, 0.0, 30);
    near(a.root!, 0, 1e-10);
    const b = newton(f, fp, 0.9, 30);
    near(b.root!, 1, 1e-8);
    expect(Math.abs(a.root! - b.root!)).toBeGreaterThan(0.5);
  });
});

describe('taylor', () => {
  it('exp coefficients at 0', () => {
    const c = taylorCoeffs(Math.exp, 0, 3);
    expect(c.length).toBe(4);
    near(c[0], 1, 1e-6);
    near(c[1], 1, 1e-6);
    near(c[2], 0.5, 1e-5);
    near(c[3], 1 / 6, 1e-3);
  });

  it('sin coefficients at 0', () => {
    const c = taylorCoeffs(Math.sin, 0, 3);
    near(c[0], 0, 1e-6);
    near(c[1], 1, 1e-5);
    near(c[2], 0, 1e-4);
    near(c[3], -1 / 6, 1e-2);
  });

  it('exp Taylor coefficients match 1/k! up to order 6', () => {
    const c = taylorCoeffs(Math.exp, 0, 6);
    const exact = [1, 1, 1 / 2, 1 / 6, 1 / 24, 1 / 120, 1 / 720];
    for (let k = 0; k <= 6; k++) near(c[k], exact[k], k <= 4 ? 1e-4 : 5e-3);
  });

  it('Taylor polynomial converges to exp as order rises', () => {
    const c3 = taylorCoeffs(Math.exp, 0, 3);
    const c8 = taylorCoeffs(Math.exp, 0, 8);
    const err3 = Math.abs(taylorEval(c3, 0, 1) - Math.E);
    const err8 = Math.abs(taylorEval(c8, 0, 1) - Math.E);
    expect(err8).toBeLessThan(err3);
    expect(err3).toBeLessThan(0.06);
  });
});

describe('arc length', () => {
  it('straight line y=x on [0,1] has length sqrt(2)', () => {
    near(arcLength((x) => x, 0, 1, 200), Math.SQRT2, 1e-4);
  });
  it('quarter circle y=sqrt(1-x^2) on [0,1] has length pi/2', () => {
    near(arcLength((x) => Math.sqrt(1 - x * x), 0, 1, 8000), Math.PI / 2, 1e-2);
  });
  it('parametric quarter circle hits pi/2 tightly (no endpoint slope blow-up)', () => {
    near(arcLengthParametric(Math.cos, Math.sin, 0, Math.PI / 2, 1000), Math.PI / 2, 1e-9);
  });
  it('parametric beats truncated y=f(x) on the full semicircle', () => {
    const twoPi = 2 * Math.PI;
    const param = arcLengthParametric((t) => 2 + 2 * Math.cos(t), (t) => 2 * Math.sin(t), 0, Math.PI, 1000);
    const g = (x: number) => { const d = 4 - (x - 2) ** 2; return d > 0 ? Math.sqrt(d) : NaN; };
    const trunc = arcLength(g, 2 - 1.9999, 2 + 1.9999, 20000);
    near(param, twoPi, 1e-6);
    expect(Math.abs(trunc - twoPi)).toBeGreaterThan(Math.abs(param - twoPi));
  });
});

describe('vector calculus', () => {
  const F = (x: number, y: number) => x * x * y + y ** 3;
  it('gradient of x^2 y + y^3 at (1,2) is [4,13]', () => {
    const [gx, gy] = gradient(F, 1, 2);
    near(gx, 4, 1e-3);
    near(gy, 13, 1e-3);
  });
  it('directional derivative along unit x equals partial_x', () => {
    near(directionalDerivative(F, 1, 2, 1, 0), 4, 1e-3);
  });
  it('divergence of [x^2,y^2] equals 2x+2y', () => {
    near(divergence2d((x, y) => [x * x, y * y], 3, 4), 2 * 3 + 2 * 4, 1e-2);
  });
  it('curl of [-y,x] equals 2', () => {
    near(curl2d((x, y) => [-y, x], 1, 1), 2, 1e-3);
  });
});

describe('ODE', () => {
  it("Euler and Heun both approximate y'=y, y(0)=1 at t=1", () => {
    const dt = 0.05;
    const n = Math.round(1 / dt);
    const e = euler((_, y) => y, 0, 1, dt, n);
    const h = heun((_, y) => y, 0, 1, dt, n);
    near(e[e.length - 1][1], Math.E, 0.08);
    near(h[h.length - 1][1], Math.E, 5e-3);
    expect(Math.abs(h[h.length - 1][1] - Math.E)).toBeLessThan(Math.abs(e[e.length - 1][1] - Math.E));
  });
});

describe('helpers', () => {
  it('approxEqual behaves', () => {
    expect(approxEqual(1, 1 + 1e-9)).toBe(true);
    expect(approxEqual(1, 2)).toBe(false);
  });
});
