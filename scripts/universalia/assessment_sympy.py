"""Manually restated tasks. Never parse untrusted answer strings with SymPy."""
import json, pathlib
import sympy as s
from sympy import Matrix as M, Rational as Q
x,y,c,L=s.symbols('x y c L',real=True)
def as_text(v):
    if isinstance(v,s.MatrixBase): return as_text(v.tolist())
    if isinstance(v,(tuple,list)): return '['+','.join(map(as_text,v))+']'
    if isinstance(v,s.Interval):
        return ('(' if v.left_open else '[')+str(v.inf)+','+str(v.sup)+(')' if v.right_open else ']')
    return str(v).replace('**','^')
def roots(expr):
    return '{'+','.join(map(str,s.solveset(expr,x,domain=s.S.Reals)))+'}'
def parts(z): return [s.simplify(v) for v in s.expand_complex(z).as_real_imag()]
def integrate_n(rhs,initials):
    for v in reversed(initials):
        t=s.integrate(rhs,x)
        rhs=t-t.subs(x,0)+v
    return rhs
u=M([1,1])
Z=M([[1,0],[1,1],[1,2]])
p=Q(7,10)
q=Q(6,10)
h=Q(196,100)*2/s.sqrt(16)
a,b,d=s.symbols('a b d')
f=a*x*x+b*x+d
ode=s.solve(s.Poly(f-s.diff(f,x)-x**2,x).all_coeffs(),[a,b,d])
results={
 'removable-hole':s.limit((x*x-4)/(x-2),x,2),
 'integral-substitution':s.integrate(x*(1+x*x)**2,(x,0,1)),
 'dual-coordinate':list(M([[1,2],[1,3]]).inv().row(0)),
 'singular-stretch':max(M([[3,4]]).singular_values()),
 'order-maximum':s.integrate(3*x**2,(x,0,Q(1,2))),
 'poisson-empty':str(s.N(s.exp(-2),24)),
 'simple-pole':s.residue(1/((x-1)*(x-4)),x,1),
 'unit-rotation':M(parts(s.I)).row_join(M(parts(s.I**2))),
 'ode-primitives':integrate_n(3*x*x-1,[0]),
 'ode-jerk':integrate_n(s.Integer(6),[1,0,2]),
 'extrapolate':s.solve([L+c-7,L+c/4-4],[L,c])[L],
 'interpolation-weight':s.interpolate([(0,0),(1,1),(3,0)],x),
 'critical-points':roots(s.diff(x**3-12*x,x)),
 'tangent-polynomial':s.expand(s.series(x**3,x,1,2).removeO()),
 'project-line':u*u.pinv(),
 'null-coordinate':list(M([[1,2,0],[0,1,-1]]).nullspace()[0]),
 'conditional-coin':Q(1,4)/(1-Q(1,4)),
 'coupling':s.Interval(max(0,p+q-1),min(p,q)),
 'mobius-value':parts((1+s.I)/(1-s.I)),
 'square-jacobian':M(parts(s.expand((x+s.I*y)**2))).jacobian([x,y]).subs({x:1,y:2}),
 'forced-ode':f.subs(ode),
 'logistic-fixed':roots(x*(1-x)*(3-x)),
 'damping-step':s.solve_univariate_inequality(s.Abs(1-4*x)<1,x,relational=False),
 'rounding-cancellation':(float(2**53)+1)-2**53,
 'primitive-family':as_text(s.integrate(x*x-1,x))+'+C',
 'root-domain':s.calculus.util.continuous_domain(s.sqrt(3-x)/s.sqrt(x+2),x,s.S.Reals),
 'corner-sides':[s.limit(s.Abs(x)/x,x,0,dir=side) for side in ('-','+')],
 'radical-extraneous':roots(s.sqrt(x+1)-x+1),
 'chain-rule':s.expand(s.diff((1+x**2)**3,x)),
 'simpson-cubic':s.integrate(x**3,(x,0,1)),
 'residual-bound':Q(6,100)/3,
 'bayes-screen':1/(1+Q(99*5,90)),
 'continuous-atom':s.integrate(2,(x,Q(1,4),Q(1,4))),
 'sample-variance':sum((k-Q(7,3))**2 for k in [1,2,4])/2,
 'normal-ci':s.Interval(10-h,10+h),
 'regression-coefficients':list(Z.pinv()*M([1,1,4])),
 'jordan-square':M([[2,1],[0,2]])**2,
 'principal-square':parts(s.sqrt(-9)),
 'ode-initial':integrate_n(s.Integer(4),[4,-3])
}
values={k:as_text(v) for k,v in results.items()}
target=pathlib.Path(__file__).resolve().parents[2]/'tests/fixtures/assessment-sympy.json'
expected=json.loads(target.read_text(encoding='utf-8'))
if values!=expected:
    raise ValueError('Review changed answers: '+str(sorted(k for k in values.keys()|expected.keys() if values.get(k)!=expected.get(k))))
print('Structured task references checked with SymPy',s.__version__,len(values))
