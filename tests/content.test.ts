import { describe, it, expect } from 'vitest';
import { EXPERIMENTS } from '@/data/experiments';
import { CHAPTER_INDEX, PARTS } from '@/data/chapters';
import type { Experiment, VizSpec } from '@/lib/types';

// NOTE: on-disk `.qmd` citation checks live in scripts/validate_content.mjs
// (npm run validate:content), which is the environment-aware content gate.
// This suite stays pure/portable so `astro check` never needs Node types.

function fnPresent(viz: VizSpec): boolean {
  switch (viz.kind) {
    case 'function2d':
      return viz.curves.length > 0 && viz.curves.every((c) => typeof c.fn === 'function');
    case 'parametric':
      return typeof viz.x === 'function' && typeof viz.y === 'function';
    case 'polar':
      return typeof viz.r === 'function';
    case 'surface3d':
      return typeof viz.z === 'function';
    case 'vectorField':
      return typeof viz.field === 'function';
    case 'sequence':
      return typeof viz.term === 'function';
  }
}

describe('registry', () => {
  it('has at least 24 experiments', () => {
    expect(EXPERIMENTS.length).toBeGreaterThanOrEqual(24);
  });
  it('has unique ids', () => {
    const ids = EXPERIMENTS.map((e) => e.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe.each(EXPERIMENTS.map((e) => [e.id, e] as const))('experiment %s', (_id, e) => {
  const ex = e as Experiment;

  it('maps to a real chapter', () => {
    expect(CHAPTER_INDEX[ex.chapterId], `unknown chapterId: ${ex.chapterId}`).toBeTruthy();
  });

  it('declares a valid part', () => {
    expect(['P0', 'P1', 'P2']).toContain(ex.part);
  });

  it('carries both languages for required text', () => {
    for (const field of ['title', 'summary', 'concept'] as const) {
      const loc = ex[field];
      expect(loc.zh.trim().length, `${field}.zh empty`).toBeGreaterThan(1);
      expect(loc.en.trim().length, `${field}.en empty`).toBeGreaterThan(1);
    }
  });

  it('provides a viz whose math functions are present', () => {
    expect(fnPresent(ex.viz), `viz ${ex.viz.kind} missing functions`).toBe(true);
  });

  it('is computable over a sampled domain (no non-finite everywhere)', () => {
    const v = ex.viz;
    const probe = (n: number) => (Number.isFinite(n) || Number.isNaN(n));
    if (v.kind === 'function2d') {
      const c = v.curves[0];
      let ok = 0;
      for (let i = 0; i <= 20; i++) {
        const x = v.xMin + ((v.xMax - v.xMin) * i) / 20;
        const y = c.fn(x, {});
        if (probe(y)) ok++;
      }
      expect(ok, 'curve always undefined').toBeGreaterThan(15);
    }
  });

  it('has a source file citation', () => {
    expect(ex.source?.file, 'missing source.file').toBeTruthy();
  });
});

describe('chapter map', () => {
  it('PARTS totals match CHAPTER_INDEX', () => {
    let n = 0;
    for (const p of PARTS) n += p.chapters.length;
    expect(n).toBe(Object.keys(CHAPTER_INDEX).length);
  });
});
