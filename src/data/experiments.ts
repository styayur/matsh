// Aggregates every experiment under src/data/exp/*.ts. Each file default-exports
// an Experiment[]. Glob-aggregation lets new experiments be dropped in without
// editing a central registry (and works identically under Vite/Astro and Vitest).

import type { Experiment } from '@/lib/types';

const modules = import.meta.glob('./exp/*.ts', { eager: true }) as Record<
  string,
  { default: Experiment[] }
>;

const seen = new Set<string>();
const list: Experiment[] = [];
for (const key of Object.keys(modules).sort()) {
  const arr = modules[key]?.default ?? [];
  for (const e of arr) {
    if (seen.has(e.id)) throw new Error(`Duplicate experiment id: ${e.id} (${key})`);
    seen.add(e.id);
    list.push(e);
  }
}

export const EXPERIMENTS: Experiment[] = list;

export function experimentById(id: string): Experiment | undefined {
  return list.find((e) => e.id === id);
}
