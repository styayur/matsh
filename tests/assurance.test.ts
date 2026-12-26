import { describe, it, expect } from 'vitest';
import { compile, ExprError } from '@/math/expr';
import { optimize } from 'svgo';

describe('Assurance input and dependency boundaries', () => {
  it.each(['constructor(x)', 'toString', '__proto__', '('.repeat(900) + 'x', 'x+'.repeat(1024)])('rejects unlisted or over-budget terms %#', src => {
    expect(() => compile(src)).toThrow(ExprError);
  });
  it('optimizes scoped SVG styles with the patched selector stack', () => {
    const { data } = optimize('<svg xmlns="http://www.w3.org/2000/svg"><style>g > .leaf {fill:red}</style><g><circle class="leaf" r="4"/></g></svg>');
    expect(data).toBe('<svg xmlns="http://www.w3.org/2000/svg"><circle r="4" style="fill:red"/></svg>');
  });
});
