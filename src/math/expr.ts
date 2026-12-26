// Restricted single-variable math expression parser (gate §5).
//
// Users may type an f(x) like "sin(x)/x", "x^2 - 3x + 1" or "e^(-x^2)". This is
// deliberately NOT JavaScript: there is no eval, no new Function, no property
// access, no assignment. Input is tokenized, checked against a fixed grammar and
// a whitelist of names, then compiled to a closure (x: number) => number. Anything
// outside the grammar throws an ExprError. Domain issues surface as NaN/Infinity
// at evaluation time (the plot engine already clips non-finite samples).

export class ExprError extends Error {
  constructor(message: string, public readonly at?: number) {
    super(message);
    this.name = 'ExprError';
  }
}

export interface CompiledExpr {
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

type Tok =
  | { t: 'num'; v: number }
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
      toks.push({ t: 'num', v });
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

type EvalFn = (x: number) => number;

class Parser {
  private pos = 0;
  constructor(private toks: Tok[], private src: string) {}

  parseTop(): EvalFn {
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

  private additive(): EvalFn {
    let left = this.multiplicative();
    for (;;) {
      const p = this.peek();
      if (p?.t === 'op' && (p.v === '+' || p.v === '-')) {
        this.next();
        const r = this.multiplicative();
        const l = left;
        left = p.v === '+' ? (x) => l(x) + r(x) : (x) => l(x) - r(x);
      } else break;
    }
    return left;
  }

  private multiplicative(): EvalFn {
    let left = this.unary();
    for (;;) {
      const p = this.peek();
      if (p?.t === 'op' && (p.v === '*' || p.v === '/')) {
        this.next();
        const r = this.unary();
        const l = left;
        left = p.v === '*' ? (x) => l(x) * r(x) : (x) => l(x) / r(x);
      } else if (p && (p.t === 'num' || p.t === 'id' || p.t === 'lp')) {
        // implicit multiplication: 2x, 3sin(x), x(x+1), (x+1)(x-1)
        const r = this.unary();
        const l = left;
        left = (x) => l(x) * r(x);
      } else break;
    }
    return left;
  }

  private unary(): EvalFn {
    const p = this.peek();
    if (p?.t === 'op' && p.v === '-') { this.next(); const r = this.unary(); return (x) => -r(x); }
    if (p?.t === 'op' && p.v === '+') { this.next(); return this.unary(); }
    return this.power();
  }

  private power(): EvalFn {
    const base = this.atom();
    const p = this.peek();
    if (p?.t === 'op' && p.v === '^') {
      this.next();
      const exp = this.unary(); // right-assoc, allows 2^-3
      return (x) => Math.pow(base(x), exp(x));
    }
    return base;
  }

  private atom(): EvalFn {
    const p = this.next();
    if (!p) throw new ExprError('unexpected end of input', this.src.length);
    if (p.t === 'num') { const v = p.v; return () => v; }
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
        const args: EvalFn[] = [];
        if (this.peek()?.t !== 'rp') {
          args.push(this.additive());
          while (this.peek()?.t === 'comma') { this.next(); args.push(this.additive()); }
        }
        const close = this.next();
        if (!close || close.t !== 'rp') throw new ExprError('unbalanced function call "("', this.src.length);
        if (Object.hasOwn(FUNCS1, name)) { const f = FUNCS1[name]; if (args.length !== 1) throw new ExprError(`${name}() takes 1 argument`, this.src.length); return (x) => f(args[0](x)); }
        const f2 = FUNCS2[name]; if (args.length !== 2) throw new ExprError(`${name}() takes 2 arguments`, this.src.length); return (x) => f2(args[0](x), args[1](x));
      }
      if (name === 'x') return (x) => x;
      if (Object.hasOwn(CONSTANTS, name)) { const v = CONSTANTS[name]; return () => v; }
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
  const fn = new Parser(toks, trimmed).parseTop();
  return { fn, source: trimmed };
}
