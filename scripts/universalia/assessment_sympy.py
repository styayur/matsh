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
z=s.symbols('z')
n=s.symbols('n', integer=True, positive=True)
delta=s.symbols('delta', positive=True)
t=s.symbols('t',real=True)
v=s.Function('v')
Y=v(x)
ellipse=x**2+4*y**2-5
T=M([[Q(3,4),Q(1,4)],[Q(1,2),Q(1,2)]])
S=M([[0,1],[0,0]])
X=M([[1,1],[2,2]])
R=M([[4,2],[1,2]])
D=s.diag(*R.diagonal())
H=a*x**2+b*x**3+2*x+1
coeff=s.solve([H.subs(x,1)-1,s.diff(H,x).subs(x,1)+1],[a,b])
B=a*x**3+b*x**2+c*x+d
boundary=s.solve(s.Poly(s.diff(B,x,2)-6*x,x).all_coeffs()+[B.subs(x,0),B.subs(x,2)],[a,b,c,d])
oscillator=s.dsolve(s.diff(Y,x,2)+4*Y,Y,ics={v(0):1,v(x).diff(x).subs(x,0):3}).rhs
forced=s.solve(s.Poly(s.diff(f,x,2)-2*s.diff(f,x)+f-x**2+4*x-3,x).all_coeffs(),[a,b,d])
def truth(test): return str(bool(test)).lower()
results.update({
 'excluded-solution':roots((x**2-1)/(x-1)-2),
 'ellipse-slope':s.idiff(ellipse,y,x).subs({x:1,y:1}),
 'log-moment':s.integrate(x*s.log(x),(x,0,1)),
 'sliding-bounds':s.diff(s.integrate(1+t,(t,x,x**2)),x),
 'sinc-extension':s.series(s.sin(x)/x,x,0,5).removeO(),
 'telescoping-tail':s.summation(1/((2*n-1)*(2*n+1)),(n,1,s.oo)),
 'constant-mode':s.solve(s.integrate(x**2-a,(x,-1,1)),a)[0],
 'corner-derivative':truth(s.limit(s.sqrt(x*x)/x,x,0,dir='-')==s.limit(s.sqrt(x*x)/x,x,0,dir='+')),
 'frobenius':M([[1,-2],[3,1]]).norm('fro')**2,
 'triangular-inverse':M([[1,2,0],[0,1,3],[0,0,1]]).inv(),
 'translation-determinant':(s.eye(2)+M([1,2])*M([[3,-3]])).det(),
 'consistent-system':truth(X.rank()==X.row_join(M([1,3])).rank()),
 'characteristic':M([[2,1],[1,3]]).charpoly('x').as_expr(),
 'orthogonal-remainder':list(s.GramSchmidt([M([1,1,0]),M([2,0,1])])[1]),
 'tensor-order':s.tensorproduct(s.Array([1,2]),s.Array([3,4])).tolist(),
 'matrix-commutator':S*S.T-S.T*S,
 'without-replacement':s.binomial(3,2)/s.binomial(5,2),
 'mixture-spread':sum(Q(1,2)*(1+m*m) for m in [-2,2])-sum(Q(1,2)*m for m in [-2,2])**2,
 'markov-return':(T**2)[0,0],
 'competing-clocks':s.integrate(6*s.exp(-2*x-3*y),(y,x,s.oo),(x,0,s.oo)),
 'bootstrap-absence':Q(2**3,3**3),
 'disjoint-indicators':sum(w*(i-Q(1,2))*(j-Q(1,4)) for w,i,j in [(Q(1,2),1,0),(Q(1,4),0,1),(Q(1,4),0,0)]),
 'pairwise-mutual':truth(all(Q(int((i^j)==k),4)==Q(1,8) for i in range(2) for j in range(2) for k in range(2))),
 'triangle-condition':s.integrate(2*x,(x,Q(1,2),1))/s.integrate(2,(x,Q(1,2),1)),
 'double-pole':s.residue(s.exp(3*z)/z**2,z,0),
 'principal-product':truth(s.simplify(s.log((-s.I)**2)-2*s.log(-s.I))==0),
 'contour-index':s.integrate(s.diff(s.exp(-2*s.I*t),t)/s.exp(-2*s.I*t),(t,0,2*s.pi))/(2*s.pi*s.I),
 'harmonic-mate':s.im((2+3*s.I)**2),
 'exponential-period':'{'+','.join(str(k) for k in range(-3,4) if s.exp(s.I*s.pi*k)==1)+'}',
 'unit-power':parts(((1+s.I)/s.sqrt(2))**20),
 'cauchy-derivative':s.residue(z**4/(z-1)**3,z,1),
 'complex-geometric':parts(1+s.summation((s.I/2)**n,(n,1,s.oo))),
 'euler-exponents':roots((t**2*s.diff(t**x,t,2)-3*t*s.diff(t**x,t)+3*t**x).subs(t,1)),
 'integrating-factor':s.dsolve(s.diff(Y,x)+2*Y-s.exp(-x),Y,ics={v(0):2}).rhs.subs(x,s.log(2)),
 'reciprocal-flow':s.dsolve(s.diff(Y,x)+2*x*Y**2,Y,ics={v(0):1}).rhs.subs(x,2),
 # The left piece is identically zero. Check the right derivative at the
 # join as well as the residual at an arbitrary real offset delta>0.
 'delayed-start':truth(s.diff((t-1)**2,t).subs(t,1)==0 and s.simplify((s.diff((t-1)**2,t)-2*s.sqrt((t-1)**2)).subs(t,1+delta))==0),
 'saddle-rates':'{'+','.join(map(str,sorted(M([[1,2],[3,0]]).eigenvals())))+'}',
 'two-boundaries':B.subs(boundary),
 'pendulum-invariant':s.trigsimp((s.diff(oscillator,x)**2+4*oscillator**2)/2),
 'annihilator':f.subs(forced),
 'secant-point':s.solve(s.interpolate([(k,k*k-2) for k in [1,2]],x),x)[0],
 'central-defect':s.expand(s.apply_finite_diff(1,[1+x,1-x],[(1+x)**3,(1-x)**3],1)).coeff(x,2),
 'diagonal-condition':s.diag(-4,Q(1,2),2).condition_number(),
 'pivot-exchange':max(enumerate([Q(1,10),2,-3],1),key=lambda p:abs(p[1]))[0],
 'jacobi-radius':max(map(abs,(s.eye(2)-D.inv()*R).eigenvals())),
 'implicit-step':s.solve((x-1)/Q(1,2)+6*x,x)[0],
 'hermite-jet':H.subs(coeff),
 'panel-exactness':truth(s.integrate(3*x-2,(x,0,3))==sum(Q((3*i-2+3*j-2)*(j-i),2) for i,j in [(0,1),(1,3)]))
})
from further_sympy import checks
assert not results.keys() & checks.keys()
results.update(checks)
values={k:as_text(v) for k,v in results.items()}
target=pathlib.Path(__file__).resolve().parents[2]/'tests/fixtures/assessment-sympy.json'
expected=json.loads(target.read_text(encoding='utf-8'))
if values!=expected:
    raise ValueError('Review changed answers: '+str(sorted(k for k in values.keys()|expected.keys() if values.get(k)!=expected.get(k))))
print('Structured task references checked with SymPy',s.__version__,len(values))
