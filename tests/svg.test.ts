import { describe, it, expect } from 'vitest';
import { linearScale, curvePaths, niceTicks } from '@/visualizations/svg';

// Guards the clampForDisplay regression: with SVG's inverted pixel range the
// old code collapsed every in-range sample onto one edge (a flat bottom line).
// A genuinely varying curve must map to a broad spread of vertical pixels.
describe('curvePaths vertical fidelity', () => {
  it('spreads a varying curve across real pixel rows instead of one line', () => {
    const xs = linearScale([-2, 2], [46, 606]);
    const ys = linearScale([0, 4], [300, 12]); // inverted, exactly like plot2d
    const paths = curvePaths((x) => x * x, -2, 2, xs, ys, { samples: 60 });
    const d = paths.join(' ');
    const pys = [...d.matchAll(/[ML](-?[\d.]+) (-?[\d.]+)/g)].map((m) => Number(m[2]));
    expect(pys.length).toBeGreaterThan(30);
    const distinct = new Set(pys.map((v) => v.toFixed(1)));
    expect(distinct.size).toBeGreaterThan(15);
    // the vertex (x=0,y=0) and the arms (y=4) must map to opposite ends
    expect(Math.min(...pys)).toBeCloseTo(12, 0);
    expect(Math.max(...pys)).toBeCloseTo(300, 0);
  });

  it('does not connect across a pole (1/x)', () => {
    const xs = linearScale([-1, 1], [0, 200]);
    const ys = linearScale([-10, 10], [200, 0]);
    const paths = curvePaths((x) => 1 / x, -1, 1, xs, ys, { samples: 200 });
    expect(paths.length).toBeGreaterThanOrEqual(2);
  });

  it('niceTicks centres 0 and stays within range', () => {
    const t = niceTicks(-3.2, 3.2, 8);
    expect(t).toContain(0);
    expect(Math.min(...t)).toBeGreaterThanOrEqual(-3.2);
    expect(Math.max(...t)).toBeLessThanOrEqual(3.2);
  });
});
