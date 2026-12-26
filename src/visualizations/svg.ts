// Pure SVG math helpers: coordinate scales, "nice" ticks, path building with
// discontinuity detection. No DOM, unit-testable.

export interface Scale {
  (v: number): number;
  domain: [number, number];
  range: [number, number];
}

export function linearScale(domain: [number, number], range: [number, number]): Scale {
  const [d0, d1] = domain;
  const [r0, r1] = range;
  const dd = d1 - d0 || 1;
  const fn = ((v: number) => r0 + ((v - d0) / dd) * (r1 - r0)) as Scale;
  fn.domain = domain;
  fn.range = range;
  return fn;
}

/** Produce "nice" tick values (1,2,5 * 10^k) covering [min,max]. */
export function niceTicks(min: number, max: number, target = 8): number[] {
  const span = max - min;
  if (!(span > 0)) return [min];
  const step0 = span / target;
  const mag = Math.pow(10, Math.floor(Math.log10(step0)));
  const norm = step0 / mag;
  let step: number;
  if (norm < 1.5) step = 1;
  else if (norm < 3) step = 2;
  else if (norm < 7) step = 5;
  else step = 10;
  step *= mag;
  const start = Math.ceil(min / step) * step;
  const ticks: number[] = [];
  for (let v = start; v <= max + step * 1e-6; v += step) {
    ticks.push(Math.abs(v) < step * 1e-6 ? 0 : v);
  }
  return ticks;
}

export interface Pt {
  x: number;
  y: number;
}

/**
 * Build SVG path segments for y=f(x). Splits into multiple sub-paths at:
 *  - non-finite values (NaN/Infinity)
 *  - vertical asymptotes / jumps (|Δy| larger than jumpFrac * visible height)
 * Prevents the classic "line drawn across a discontinuity" error.
 */
export function curvePaths(
  f: (x: number) => number,
  xMin: number,
  xMax: number,
  xs: Scale,
  ys: Scale,
  opts: { samples?: number; jumpFrac?: number } = {}
): string[] {
  const samples = opts.samples ?? 400;
  const jumpFrac = opts.jumpFrac ?? 0.75;
  const h = (xMax - xMin) / samples;
  const ysRange = Math.abs(ys.range[1] - ys.range[0]);
  const maxJump = ysRange * jumpFrac;
  const paths: string[] = [];
  let cur: string[] = [];
  let prevY: number | null = null;
  let started = false;
  for (let i = 0; i <= samples; i++) {
    const x = xMin + i * h;
    const y = f(x);
    const finite = Number.isFinite(y);
    if (!finite) {
      if (cur.length > 1) paths.push(cur.join(' '));
      cur = [];
      started = false;
      prevY = null;
      continue;
    }
    const jump = prevY !== null && Math.abs(ys(y) - ys(prevY)) > maxJump;
    if (jump && cur.length > 1) {
      paths.push(cur.join(' '));
      cur = [];
      started = false;
    }
    const px = xs(x);
    const py = ys(clampForDisplay(y, ys));
    if (!started) {
      cur.push(`M${px.toFixed(2)} ${py.toFixed(2)}`);
      started = true;
    } else {
      cur.push(`L${px.toFixed(2)} ${py.toFixed(2)}`);
    }
    prevY = y;
  }
  if (cur.length > 1) paths.push(cur.join(' '));
  return paths;
}

/**
 * Keep giant-but-finite values inside the drawing box so asymptotes look sane.
 * SVG's pixel range is inverted (bottom > top), so the over-draw margin must use
 * Math.abs — otherwise the "in-range" band is empty and every curve collapses
 * onto one edge.
 */
function clampForDisplay(y: number, ys: Scale): number {
  const [a, b] = ys.range;
  const pad = Math.abs(b - a);
  const py = ys(y);
  if (!Number.isFinite(py)) return y;
  if (py < Math.min(a, b) - pad) return ys.domain[1]; // spike above the top edge
  if (py > Math.max(a, b) + pad) return ys.domain[0]; // spike below the bottom edge
  return y;
}

/** Format a number for readouts with sensible precision. */
export function fmt(v: number, sig = 6): string {
  if (!Number.isFinite(v)) return v > 0 ? '∞' : Number.isNaN(v) ? 'NaN' : '-∞';
  if (v === 0) return '0';
  const abs = Math.abs(v);
  if (abs >= 1e6 || abs < 1e-4) return v.toExponential(Math.max(2, sig - 3));
  return v.toFixed(Math.max(0, sig - Math.ceil(Math.log10(abs)) - 1));
}

export function svgEl(tag: string, attrs: Record<string, string | number> = {}, parent?: Element): SVGElement {
  const e = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, String(v));
  if (parent) parent.appendChild(e);
  return e;
}
