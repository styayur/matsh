# Reproducible Julia reference environment

VisualCalculus shows Julia snippets that are faithful to the original textbook,
but the browser does **not** run Julia — it computes the same mathematics
directly in TypeScript (`src/math/calculus.ts`). This folder lets anyone
regenerate the numeric ground truth in Julia to independently corroborate those
results, exactly as required by the acceptance criteria ("Julia 参考结果 / 解析测试").

## What is executed where
- **Browser-computed:** every live readout, secant/tangent slope, Riemann sum,
  Newton iteration, Taylor polynomial, arc length, gradient/curl, ODE Euler/Heun.
  Labelled implicitly as TypeScript in the UI; formulas and derivations cite the
  original book.
- **Julia (optional, offline):** `scripts/gen_refs.jl` recomputes the reference
  constants used in each experiment's `checks` (root ≈ 1.16730…, e−1, 2π, π²/6,
  e, 8.0, …). If Julia and the browser agree, correctness is confirmed by two
  independent engines.

## Reproduce
```sh
# from the repository root
julia --project=public/julia -e 'import Pkg; Pkg.resolve(); Pkg.instantiate()'
julia --project=public/julia scripts/gen_refs.jl
```
Requirements: Julia ≥ 1.10. `SymPy.jl` needs a Python + SymPy available to
PyCall (the original book's environment also uses SymPy for symbolic work); if
PyCall is not configured, comment out the SymPy block — the other 10 reference
values are independent of it.

The `Project.toml` pins only lower-bound compat (not a full Manifest) so the
environment is auditable and minimal; run `Pkg.add`/`Pkg.resolve` to materialise
a `Manifest.toml` for byte-for-byte reproducibility on your machine.
