import { describe, it, expect } from 'vitest';
import { EXPERIMENTS } from '@/data/experiments';
import type { Experiment, SliderSpec } from '@/lib/types';

// Gate G06 — the §4 teaching-upgrade contract on the core experiments: every core
// entry must carry a derivation (the "derive" stage), verification checks (the
// "verify" stage), and — for the numeric methods that have a closed-form or
// independent reference — an exact-vs-approx readout reporting BOTH absolute and
// relative error. The pedagogy-bearing subset also needs an exercise ("apply").

const byId: Record<string, Experiment> = Object.fromEntries(EXPERIMENTS.map((e) => [e.id, e]));

const CORE = [
  'secant-to-tangent',
  'riemann-sums',
  'newtons-method',
  'taylor-polynomials',
  'integral-as-accumulation',
  'int-arc-length',
  'mv-directional-derivative',
  'mv-double-integral',
  'mv-ode-euler-heun',
];

// These compare an approximation against an independent/exact reference, so the
// readout must surface relative error, not just absolute.
const REL_ERROR_REQUIRED = [
  'riemann-sums',
  'taylor-polynomials',
  'integral-as-accumulation',
  'int-arc-length',
  'mv-double-integral',
  'mv-ode-euler-heun',
];

// The "apply" stage — a worked exercise — on the hands-on core set.
const EXERCISE_REQUIRED = [
  'secant-to-tangent',
  'riemann-sums',
  'newtons-method',
  'integral-as-accumulation',
  'int-arc-length',
  'mv-double-integral',
  'mv-ode-euler-heun',
];

function defaultParams(e: Experiment): Record<string, number> {
  const sliders = ((e.viz as { sliders?: SliderSpec[] }).sliders ?? []);
  const p: Record<string, number> = {};
  for (const s of sliders) p[s.key] = s.value;
  return p;
}

function readoutText(e: Experiment): string {
  if (!e.readout) return '';
  return e
    .readout(defaultParams(e), 'en')
    .map((r) => `${r.label} ${r.value}`)
    .join('\n');
}

describe('core teaching upgrade (G06)', () => {
  it('every core experiment exists', () => {
    for (const id of CORE) expect(byId[id], `${id} present`).toBeTruthy();
  });

  it('every core experiment has a derivation and at least one verification check', () => {
    for (const id of CORE) {
      const e = byId[id];
      expect(e.derivation?.en.length, `${id} derivation EN`).toBeGreaterThan(0);
      expect(e.derivation?.zh.length, `${id} derivation ZH`).toBeGreaterThan(0);
      expect(Array.isArray(e.checks) && e.checks.length, `${id} checks`).toBeTruthy();
    }
  });

  it('reference-based cores report relative error in the live readout', () => {
    for (const id of REL_ERROR_REQUIRED) {
      const txt = readoutText(byId[id]);
      expect(/abs\/rel|rel err|relative|相对误差/i.test(txt), `${id} rel error row`).toBe(true);
    }
  });

  it('the hands-on core set ships an exercise (apply stage)', () => {
    for (const id of EXERCISE_REQUIRED) {
      const ex = byId[id].exercise;
      expect(ex?.prompt.en.length, `${id} exercise EN`).toBeGreaterThan(0);
      expect(ex?.prompt.zh.length, `${id} exercise ZH`).toBeGreaterThan(0);
      expect(ex?.answer?.en.length, `${id} answer EN`).toBeGreaterThan(0);
    }
  });

  it('Newton surfaces convergence state, not just a root (no false success)', () => {
    const txt = readoutText(byId['newtons-method']);
    expect(/converged|收敛/i.test(txt)).toBe(true);
    expect(/iterates|轨迹/i.test(txt)).toBe(true);
  });
});
