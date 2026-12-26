// Restricted single-variable math expression parser (gate §5).
//
// Users may type an f(x) like "sin(x)/x", "x^2 - 3x + 1" or "e^(-x^2)". This is
// deliberately NOT JavaScript: there is no eval, no new Function, no property
// access, no assignment. Input is tokenized, checked against a fixed grammar and
// a whitelist of names, then compiled to a closure (x: number) => number. Anything
// outside the grammar throws an ExprError. Domain issues surface as NaN/Infinity
// at evaluation time (the plot engine already clips non-finite samples).

import { validateGraph, type Graph, type Term } from './ir';

export class ExprError extends Error {
  constructor(message: string, public readonly at?: number) {
    super(message);
    this.name = 'ExprError';
  }
}

export interface CompiledExpr {
  graph: Graph;
  fn: (x: number) => number;
  source: string;
}

const CONSTANTS: Record<string, number> = {
  pi: Math.PI,
  π: Math.PI,
  tau: Math.PI * 2,
  e: Math.E,
  inf: Infinity,
  infinity: Infinity,
};

const FUNCS1: Record<string, (v: number) => number> = {
  sin: Math.sin, cos: Math.cos, tan: Math.tan,
  asin: Math.asin, acos: Math.acos, atan: Math.atan,
  sinh: Math.sinh, cosh: Math.cosh, tanh: Math.tanh,
  exp: Math.exp, ln: Math.log, log: Math.log, log10: Math.log10, log2: Math.log2,
  sqrt: Math.sqrt, cbrt: Math.cbrt, abs: Math.abs, sign: Math.sign,
  floor: Math.floor, ceil: Math.ceil, round: Math.round,
};

const FUNCS2: Record<string, (a: number, b: number) => number> = {
  pow: Math.pow, atan2: Math.atan2, mod: (a, b) => a % b,
  min: Math.min, max: Math.max,
};

const unaryFunctions = new Map(Object.entries(FUNCS1));
const binaryFunctions = new Map(Object.entries(FUNCS2));

type Tok =
  | { t: 'num'; v: number; raw: string }
  | { t: 'id'; v: string }
  | { t: 'op'; v: string }
  | { t: 'lp' } | { t: 'rp' } | { t: 'comma' };

function tokenize(src: string): Tok[] {
  const toks: Tok[] = [];
  let i = 0;
  const n = src.length;
  while (i < n) {
    const c = src[i];
    if (c === ' ' || c === '\t' || c === '\n' || c === '\r') { i++; continue; }
    if ((c >= '0' && c <= '9') || c === '.') {
      let j = i + 1;
      while (j < n && ((src[j] >= '0' && src[j] <= '9') || src[j] === '.')) j++;
      if (j < n && (src[j] === 'e' || src[j] === 'E') && /[0-9+\-]/.test(src[j + 1] ?? '')) {
        j++;
        if (src[j] === '+' || src[j] === '-') j++;
        while (j < n && src[j] >= '0' && src[j] <= '9') j++;
      }
      const text = src.slice(i, j);
      const v = Number(text);
      if (Number.isNaN(v)) throw new ExprError(`bad number "${text}"`, i);
      toks.push({ t: 'num', v, raw: text });
      i = j;
      continue;
    }
    if (/[A-Za-zπ_]/.test(c)) {
      let j = i + 1;
      while (j < n && /[A-Za-z0-9_π]/.test(src[j])) j++;
      toks.push({ t: 'id', v: src.slice(i, j) });
      i = j;
      continue;
    }
    if (c === '(') { toks.push({ t: 'lp' }); i++; continue; }
    if (c === ')') { toks.push({ t: 'rp' }); i++; continue; }
    if (c === ',') { toks.push({ t: 'comma' }); i++; continue; }
    if (c === '*' && src[i + 1] === '*') { toks.push({ t: 'op', v: '^' }); i += 2; continue; }
    if ('+-*/^'.includes(c)) { toks.push({ t: 'op', v: c }); i++; continue; }
    throw new ExprError(`unexpected character "${c}"`, i);
  }
  return toks;
}

export function evaluateNode(node: Term, x: number, values: number[]) {
  if (node.op === 'x') return x;
  if (node.op === 'number') return CONSTANTS[node.literal] ?? Number(node.literal);
  const [i, j] = node.args;
  const a = values[i], b = values[j];
  // A parent operation cannot fill a hole in the domain of its child.
  if (Number.isNaN(a) || (j !== undefined && Number.isNaN(b))) return NaN;
  switch (node.name) {
    case '+': return a + b;
    case '-': return a - b;
    case 'neg': return -a;
    case '*': return a * b;
    case '/': return a / b;
    case 'pow': case '^': return a===0 && b===0 ? NaN : Math.pow(a,b);
    case 'atan2': return a===0 && b===0 ? NaN : Math.atan2(a,b);
    default: {
      if(j===undefined) return unaryFunctions.get(node.name)?.(a) ?? NaN;
      return binaryFunctions.get(node.name)?.(a,b) ?? NaN;
    }
  }
}
export function valuesAt(graph: Graph, x: number) {
  const values: number[] = [];
  for (const node of graph.nodes) {
    const v = evaluateNode(node,x,values);
    values.push(Number.isFinite(v) ? v : NaN);
  }
  return values;
}
type NodeId = number;

class Parser {
  private pos = 0;
  readonly nodes: Term[] = [];
  readonly domain: Graph['domain'] = [];
  private call(name: string, ...args: number[]) {
    if (name === '/' || name === 'mod') this.domain.push({test:'nonzero', at:args[1]});
    if (name === 'sqrt') this.domain.push({test:'nonnegative',at:args[0]});
    if (['log','ln','log2','log10'].includes(name)) this.domain.push({test:'positive',at:args[0]});
    if (['asin','acos'].includes(name)) this.domain.push({test:'unit',at:args[0]});
    if (name === '^' || name === 'pow') this.domain.push({test:'real-power',at:args[0],other:args[1]});
    if (['tan','atan2'].includes(name)) this.domain.push({test:'defined',at:this.nodes.length});
    return this.nodes.push({op:'call',name,args}) - 1;
  }
  constructor(private toks: Tok[], private src: string) {}

  parseTop(): NodeId {
    const fn = this.additive();
    if (this.pos !== this.toks.length) {
      const p = this.toks[this.pos];
      const label = p ? (p.t === 'op' ? p.v : p.t === 'num' ? String(p.v) : p.t === 'id' ? p.v : p.t) : 'end';
      throw new ExprError(`unexpected "${label}"`, this.src.length);
    }
    return fn;
  }

  private peek(): Tok | undefined { return this.toks[this.pos]; }
  private next(): Tok | undefined { return this.toks[this.pos++]; }

  private additive(): NodeId {
    let left = this.multiplicative();
    for (;;) {
      const p = this.peek();
      if (p?.t === 'op' && (p.v === '+' || p.v === '-')) {
        this.next();
        const r = this.multiplicative();
        left = this.call(p.v, left, r);
      } else break;
    }
    return left;
  }

  private multiplicative(): NodeId {
    let left = this.unary();
    for (;;) {
      const p = this.peek();
      if (p?.t === 'op' && (p.v === '*' || p.v === '/')) {
        this.next();
        const r = this.unary();
        left = this.call(p.v, left, r);
      } else if (p && (p.t === 'num' || p.t === 'id' || p.t === 'lp')) {
        // implicit multiplication: 2x, 3sin(x), x(x+1), (x+1)(x-1)
        const r = this.unary();
        left = this.call('*', left, r);
      } else break;
    }
    return left;
  }

  private unary(): NodeId {
    const p = this.peek();
    if (p?.t === 'op' && p.v === '-') { this.next(); const r = this.unary(); return this.call('neg', r); }
    if (p?.t === 'op' && p.v === '+') { this.next(); return this.unary(); }
    return this.power();
  }

  private power(): NodeId {
    const base = this.atom();
    const p = this.peek();
    if (p?.t === 'op' && p.v === '^') {
      this.next();
      const exp = this.unary(); // right-assoc, allows 2^-3
      return this.call('^',base,exp);
    }
    return base;
  }

  private atom(): NodeId {
    const p = this.next();
    if (!p) throw new ExprError('unexpected end of input', this.src.length);
    if (p.t === 'num') return this.nodes.push({op:'number', literal:p.raw}) - 1;
    if (p.t === 'lp') {
      const inner = this.additive();
      const close = this.next();
      if (!close || close.t !== 'rp') throw new ExprError('unbalanced "("', this.src.length);
      return inner;
    }
    if (p.t === 'id') {
      const name = p.v;
      const isFn = Object.hasOwn(FUNCS1, name) || Object.hasOwn(FUNCS2, name);
      const after = this.peek();
      if (isFn && after && after.t === 'lp') {
        this.next(); // consume '('
        const args: NodeId[] = [];
        if (this.peek()?.t !== 'rp') {
          args.push(this.additive());
          while (this.peek()?.t === 'comma') { this.next(); args.push(this.additive()); }
        }
        const close = this.next();
        if (!close || close.t !== 'rp') throw new ExprError('unbalanced function call "("', this.src.length);
        if (Object.hasOwn(FUNCS1, name)) { if (args.length !== 1) throw new ExprError(`${name}() takes 1 argument`, this.src.length); return this.call(name,...args); }
        if (args.length !== 2) throw new ExprError(`${name}() takes 2 arguments`, this.src.length); return this.call(name,...args);
      }
      if (name === 'x') return this.nodes.push({op:'x'}) - 1;
      if (Object.hasOwn(CONSTANTS, name)) return this.nodes.push({op:'number',literal:name}) - 1;
      if (isFn) throw new ExprError(`${name} needs (...) arguments`, this.src.length);
      throw new ExprError(`unknown name "${name}"`, this.src.length);
    }
    if (p.t === 'op') throw new ExprError(`unexpected operator "${p.v}"`, this.src.length);
    throw new ExprError('unexpected token', this.src.length);
  }
}

export function compile(src: string): CompiledExpr {
  const trimmed = src.trim();
  if (!trimmed) throw new ExprError('empty expression', 0);
  if (trimmed.length > 1024) throw new ExprError('expression too long');
  const toks = tokenize(trimmed);
  if (toks.length > 256) throw new ExprError('too many tokens');
  if (!toks.length) throw new ExprError('empty expression', 0);
  const parser = new Parser(toks, trimmed);
  parser.parseTop();
  const graph = validateGraph({nodes:parser.nodes,domain:parser.domain,source:trimmed});
  const fn = (x: number) => {
    const values: number[] = [];
    for (const node of graph.nodes) {
      const value = evaluateNode(node, x, values);
      if (!Number.isFinite(value)) return value;
      values.push(value);
    }
    return values.at(-1)!;
  };
  return { fn, source: trimmed, graph };
}
