"""Offline generator for the independent cross-check fixture. Requires scipy, numpy, sympy."""
import json
import numpy as np
import sympy as sp
from scipy import stats, integrate, interpolate
from pathlib import Path

rng = np.random.default_rng(106)
data = []
for m, n in [(2, 2), (3, 2), (4, 4), (2, 5), (5, 4), (8, 8)]:
    a = rng.normal(size=(m, n))
    data.append(dict(a=a.tolist(), s=np.linalg.svd(a, compute_uv=False).tolist(),
                     det=float(np.linalg.det(a)) if m == n else None))
x, y = sp.symbols("x y", real=True)
jac = sp.Matrix([x**2-y**2, 2*x*y]).jacobian([x,y]).subs({x:3, y:-2})
p = np.linspace(-3,3,25)
ode = integrate.solve_ivp(lambda t,z:-2*z,(0,1),[3.],rtol=1e-12,atol=1e-14)
table = dict(svd=data, jacobian=np.asarray(jac,dtype=float).tolist(),
             normal=list(zip(p,stats.norm.cdf(p))), poisson=stats.poisson.cdf(np.arange(21),4).tolist(),
             ode=float(ode.y[0,-1]), interpolated=float(interpolate.BarycentricInterpolator([0,1,3],[2,3,7])(1.5)))
Path("tests/fixtures/universalia.json").write_text(json.dumps(table,indent=2)+"\n", encoding="utf-8")
