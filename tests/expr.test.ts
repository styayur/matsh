import { describe, it, expect } from 'vitest';
import { compile, ExprError } from '@/math/expr';

const ev = (s: string, x: number) => compile(s).fn(x);
const near = (s: string, x: number, v: number, tol = 1e-9) => expect(Math.abs(ev(s, x) - v)).toBeLessThan(tol);

describe('restricted expression parser — correctness', () => {
  it('polynomials & arithmetic', () => {
    near('x^2', 3, 9);
    near('x^2 - 3x + 1', 2, -1);
    near('2x + 3', 4, 11);
    near('-x', 5, -5);
  });
  it('operator precedence and associativity', () => {
    near('2 + 3*4', 0, 14);
    near('(2+3)*4', 0, 20);
    near('2^3^2', 0, 512); // right associative: 2^(3^2)
    near('-2^2', 0, -4); // unary binds looser than ^: -(2^2)
    near('2^-1', 0, 0.5);
    near('100/10/2', 0, 5); // left associative
  });
  it('functions, constants and implicit multiplication', () => {
    near('sin(pi/2)', 0, 1);
    near('cos(0)', 0, 1);
    near('sqrt(x)', 16, 4);
    near('e^x', 1, Math.E);
    near('ln(e)', 0, 1);
    near('2sin(x)', Math.PI / 2, 2);
    near('x(x+1)', 3, 12);
    near('(x+1)(x-1)', 4, 15);
    near('abs(-x)', -7, 7);
    near('min(x, 3)', 5, 3);
    near('max(x, 3)', 5, 5);
    near('pow(x, 3)', 2, 8);
    near('atan2(1, 1)', 0, Math.PI / 4);
  });
  it('domain edge cases yield non-finite, never a crash', () => {
    expect(Number.isNaN(ev('sqrt(x)', -1))).toBe(true); // sqrt of negative → NaN
    expect(Number.isFinite(ev('ln(x)', 0))).toBe(false); // ln(0) → -Infinity (non-finite, not a crash)
    expect(ev('1/x', 0)).toBe(Infinity);
    expect(Number.isFinite(ev('sin(x)/x', 0))).toBe(false); // 0/0 → NaN
  });
});

describe('restricted expression parser — safety & validation', () => {
  it('rejects unknown names', () => {
    for (const s of ['x + y', 'foo(x)', 'sin', '2z']) expect(() => ev(s, 1), s).toThrow(ExprError);
  });
  it('rejects unbalanced parentheses and trailing junk', () => {
    expect(() => ev('sin(x', 1)).toThrow(ExprError);
    expect(() => ev('x + )', 1)).toThrow(ExprError);
    expect(() => ev('2 +', 1)).toThrow(ExprError);
    expect(() => ev('1 2 )', 1)).toThrow(ExprError);
  });
  it('rejects empty input and stray characters', () => {
    expect(() => ev('', 1)).toThrow(ExprError);
    expect(() => ev('   ', 1)).toThrow(ExprError);
    expect(() => ev('x # 1', 1)).toThrow(ExprError);
    expect(() => ev('{x}', 1)).toThrow(ExprError);
  });
  it('cannot execute host code — the grammar has no access path to globalThis', () => {
    // These are classic JS-injection shapes; the parser must treat every one as an
    // unknown name / unexpected character and never evaluate them.
    const evil = [
      'x.constructor("return globalThis")()',
      "this",
      'globalThis',
      '1..constructor',
      '[].x',
      'x=>x',
      'x**2;',
      'process.exit',
    ];
    for (const s of evil) {
      let threw = false;
      try {
        compile(s);
      } catch (e) {
        threw = true;
        expect(e, s).toBeInstanceOf(ExprError);
      }
      expect(threw, `${s} must be rejected`).toBe(true);
    }
    // and crucially: globalThis / process are NOT reachable through a parsed value
    expect(() => compile('globalThis')).toThrow(ExprError);
  });
  it('a compiled function is pure across calls and independent of x leakage', () => {
    const f = compile('x^2 + x');
    expect(f.fn(2)).toBe(6);
    expect(f.fn(3)).toBe(12);
    expect(f.fn(0)).toBe(0);
  });
});
