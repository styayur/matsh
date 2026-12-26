import { describe,it,expect } from 'vitest';
import { compile } from '@/math/expr';
import { trace,difference } from '@/algorithms/forward';
import { enclose,next } from '@/algorithms/interval';
import { sample } from '@/algorithms/adaptive';
import { brackets,brent,chebyshev,integrate,richardson,rk45 } from '@/algorithms/numerical';
import { examples } from '@/algorithms/examples';

describe('bounded numerical evidence',()=>{
  it.each(['1/(x-.13)','floor(x)','sign(x)','tan(x)','sin(x)/x'])('does not bridge %s',src=>{
    const c=compile(src), cut=src.startsWith('1/')?.13:src==='tan(x)'?Math.PI/2:0;
    const s=sample(c,-2,2,80);
    expect(s.paths.length).toBeGreaterThan(1);
    expect(s.paths.every(p=>p[0][0]>=cut || p.at(-1)![0]<=cut)).toBe(true);
  });
  it('resolves a narrow peak and declares a spent budget',()=>{
    const r=sample(compile('exp(-5000*(x-.25)^2)'),-2,2,80);
    expect(Math.max(...r.paths.flat().map(p=>p[1]))).toBeGreaterThan(.99);
    const limited=sample(compile('sin(900*x)'),-3,3,80,80);
    expect(limited.exhausted).toBe(true);
    expect(limited.evaluations).toBeLessThanOrEqual(80);
    expect(()=>sample(compile('x'),-1,1,1,0)).toThrow();
  });
  it('handles the subnormal boundary, signed zero and overflow',()=>{
    expect(next(0,false)).toEqual(-Number.MIN_VALUE);
    expect(next(-Number.MIN_VALUE)).toEqual(-0);
    expect(next(Number.MAX_VALUE)).toBe(Infinity);
    expect(enclose(compile('1/x').graph,[-1,1]).split).toBe(true);
    expect(enclose(compile('exp(x)').graph,[0,1]).supported).toBe(false);
    expect(difference(x=>x,1e16,.01)).toBeNaN();
  });
  it('contains every deterministic witness for rational expressions',()=>{
    for(let i=-15;i<16;i++){
      const c=compile('(x^2+2*x-2)/(x^2+1)'), range=enclose(c.graph,[i,i+1]);
      for(let j=0;j<=16;j++){
        const y=c.fn(i+j/16);
        expect(y).toBeGreaterThanOrEqual(range.bounds[0]);
        expect(y).toBeLessThanOrEqual(range.bounds[1]);
      }
    }
  });
  it.each(['abs(x)','sqrt(x)','1/x','floor(x)','min(x,0)','sign(x)','x^0'])('declines a derivative at the exceptional point of %s',src=>{
    expect(trace(compile(src).graph,0).at(-1)!.d).toBeNaN();
  });
  it('chain, quotient, polynomial, repeated and variable powers',()=>{
    for(const e of ['exp(x*x)','x^x','x^2/(x+1)','atan(x)','ln(x)','cos(sin(x))','sqrt(x)','sinh(x)']){
      const c=compile(e);
      for(let i=1;i<15;i++){
        const x=i/10;
        expect(trace(c.graph,x).at(-1)!.d).toBeCloseTo(difference(c.fn,x,1e-5),6);
      }
    }
    expect(trace(compile('x^2').graph,0).at(-1)!.d2).toBe(2);
  });
  it('compares interpolants, extrapolation and protected solvers',()=>{
    const f=(x:number)=>x**3+3*x;
    expect(chebyshev(f,4)(.25)).toBeCloseTo(f(.25),13);
    expect(richardson(f,.5,.25).value).toBeCloseTo(3.75,12);
    expect(brent(x=>x**3-1,0,2).value).toBeCloseTo(1,9);
    expect(brackets(x=>x*x-.25,-1,1,16).turning.length).toBe(1);
    expect(integrate(Math.sin,Math.PI,0).value).toBeCloseTo(-2,12);
    expect(()=>brent(x=>1/x,-1,1)).toThrow();
    expect(()=>brent(x=>x*x+1,-1,1)).toThrow();
    expect(()=>rk45((_,y)=>y,1,3,1e-14,1)).toThrow();
    expect(()=>integrate(Math.sqrt,0,1,1e-14,1)).toThrow();
  });
  it('tests the misconceptions against concrete witnesses',()=>{
    const f=examples.map(e=>compile(e[0]).fn);
    expect(difference(f[0],0,.1)).toBe(0);
    expect(f[1](-.1)*f[1](.1)).toBeLessThan(0);
    expect(f[2](0)).toBeNaN();
    expect(f[2](1e-6)).toBeCloseTo(1,10);
    expect(integrate(f[3],0,1).value).toBeCloseTo(-1);
    expect(f[4](2)).toBe(-1);
    expect(f[5](1)).toBe(0);
  });
});
