/** JSON-safe nodes in postorder. Arguments reference earlier nodes only. */
export type Term =
  | { op: 'number'; literal: string }
  | { op: 'x' }
  | { op: 'call'; name: string; args: number[] };
export type Constraint = { at: number; test: 'nonzero' | 'positive' | 'nonnegative' | 'unit' | 'real-power' | 'defined'; other?: number };
export interface Graph { nodes: Term[]; domain: Constraint[]; source: string }
export type Evidence = 'exact' | 'conditional' | 'finite-samples' | 'numerical' | 'unknown';
export type Value =
  | { kind: 'exact'; numerator: string; denominator: string }
  | { kind: 'approx'; value: number; enclosure?: [number, number] }
  | { kind: 'undefined' | 'unresolved'; reason: string };
export interface Step {
  rule: string;
  before: string;
  after: string;
  conditions: string[];
  evidence: Evidence;
}
export function inputs(term: Term): number[] {
  return term.op === 'call' ? term.args : [];
}
export function validateGraph(g: Graph) {
  if (!g.nodes.length || g.nodes.length > 256) throw new RangeError('graph size');
  const valid = (i: number, end: number) => Number.isInteger(i) && i >= 0 && i < end;
  g.nodes.forEach((node,i) => {
    if (!inputs(node).every(k=>valid(k,i))) throw new RangeError('not in topological order');
  });
  for (const c of g.domain) {
    if (!valid(c.at,g.nodes.length) || (c.other !== undefined && !valid(c.other,g.nodes.length))) throw new RangeError('unknown constraint node');
  }
  return g;
}
