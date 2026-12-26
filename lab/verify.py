"""Optional Z3 check of one guarded cancellation theorem over the reals."""
import json
import z3

x = z3.Real('x')
solver = z3.SolverFor('QF_NRA')
solver.set(timeout=5000)
# A division-free statement, using x != 1 before cross-multiplication.
solver.add(x != 1, x*x - 1 != (x+1)*(x-1))
conditional = solver.check()
assert conditional == z3.unsat
solver.reset()
solver.add(x == 1, x - 1 == 0, x + 1 == 2)
hole = solver.check()
assert hole == z3.sat
print(json.dumps(dict(z3=z3.get_version_string(),conditional=str(conditional),
                      excludedWitness=str(hole),input=str(solver.model()[x]))))
