// Small numeric helpers used across the math and visualization layers.

export const EPS = Number.EPSILON;

export function isNum(x: unknown): x is number {
  return typeof x === 'number' && Number.isFinite(x);
}

export function clamp(v: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, v));
}

export function linspace(a: number, b: number, n: number): number[] {
  if (n <= 1) return [a];
  const out: number[] = new Array(n);
  const h = (b - a) / (n - 1);
  for (let i = 0; i < n; i++) out[i] = a + i * h;
  return out;
}

export function sign(x: number): number {
  return Math.sign(x);
}

/** Choose a finite-range-friendly default step for sampling a smooth curve. */
export function defaultStep(range: number, samples = 600): number {
  return range / Math.max(2, samples);
}

/** Relative + absolute error helper for tests. */
export function approxEqual(a: number, b: number, rel = 1e-6, abs = 1e-9): boolean {
  if (Number.isNaN(a) || Number.isNaN(b)) return false;
  const diff = Math.abs(a - b);
  return diff <= abs || diff <= rel * Math.max(Math.abs(a), Math.abs(b));
}
