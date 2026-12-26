import { describe, it, expect } from 'vitest';
import auditRaw from '../docs/math-audit.json';
import { EXPERIMENTS } from '@/data/experiments';

// Gate G01: the machine-readable math-audit matrix must cover EXACTLY the live
// experiment set — no experiment un-audited, no phantom rows, and the two known
// math bugs carried through to "fixed". Fails loudly if they drift apart.

const audit = auditRaw as {
  _meta: { summary: { experiments: number; bugs_found: number; bugs_fixed: number } };
  audits: Array<{ id: string; topic: string; status: string; formulaBasis: string; refKind: string; reference: string; tolerance: string; boundary: string; tests: string[] }>;
};

const rows = audit.audits;
const expIds = EXPERIMENTS.map((e) => e.id).sort();
const auditIds = [...rows.map((r) => r.id)].sort();

describe('math-audit matrix (G01)', () => {
  it('covers every live experiment and nothing extra', () => {
    expect(auditIds).toEqual(expIds);
  });

  it('has the expected experiment count and matches _meta', () => {
    expect(expIds.length).toBe(37);
    expect(rows.length).toBe(audit._meta.summary.experiments);
  });

  it('every row records a formula basis, reference kind, tolerance and status', () => {
    for (const r of rows) {
      expect(r.formulaBasis.length, `${r.id} formulaBasis`).toBeGreaterThan(0);
      expect(['analytic', 'numeric', 'illustrative'], `${r.id} refKind`).toContain(r.refKind);
      expect(r.tolerance.length, `${r.id} tolerance`).toBeGreaterThan(0);
      expect(['correct', 'fixed', 'needs-julia-ref', 'illustrative-verified'], `${r.id} status`).toContain(r.status);
      expect(Array.isArray(r.tests) && r.tests.length, `${r.id} tests`).toBeTruthy();
    }
  });

  it('the two audited math bugs are marked fixed', () => {
    const byId = Object.fromEntries(rows.map((r) => [r.id, r]));
    expect(byId['newtons-method'].status, 'Newton derivative erratum').toBe('fixed');
    expect(byId['int-arc-length'].status, 'arc-length endpoint bias').toBe('fixed');
    expect(audit._meta.summary.bugs_fixed).toBe(2);
  });

  it('no experiment row claims needs-julia-ref for the numeric P0 core', () => {
    const weak = rows.filter((r) => r.status === 'needs-julia-ref').map((r) => r.id);
    // If any appear they must be surfaced, not silently shipped.
    expect(weak).toEqual([]);
  });
});
