# Reproducible Julia reference environment

VisualCalculus shows Julia snippets that are faithful to the original textbook,
but the browser does **not** run Julia — it computes the same mathematics
directly in TypeScript (`src/math/calculus.ts`). This folder lets anyone
regenerate the numeric ground truth in Julia to independently corroborate those
results.

## Reference generation and optional packages

1. **The reference generator is dependency-free.** `scripts/gen_refs.jl` uses
   **only Julia Base** — composite Simpson, hand bisection, RK4, analytic
   derivatives, closed forms. It needs **no packages, no registry, no Pkg.add**,
   so the check can run without installing the reader packages.

   ```sh
   # from the repository root — no --project, no instantiate
   julia --startup=no scripts/gen_refs.jl julia_refs_new.json
   node scripts/assert_refs_match.mjs tests/fixtures/julia_refs.json julia_refs_new.json
   ```

   The whole point is independence: these numbers are produced by *different
   algorithms in a different language* than the TypeScript core, never by reusing
   it. The Julia version is pinned by the workflow (`julia-actions/setup-julia`,
   `'1.10'`) and recorded in the fixture's `_meta.julia_version`. The committed fixture contains 66 references.
   CI regenerates them in a separate file and checks each value against its
   absolute tolerance. The comparison ignores the generation timestamp.

2. **`Project.toml` is the OPTIONAL reader environment.** The on-page snippets
   use the textbook's idioms — `Calculus`, `ForwardDiff`, `SymPy`, `Roots`,
   `QuadGK`, `Plots` — so a *reader* who wants to reproduce a specific snippet by
   hand can instantiate this environment. **None of these are required to
   regenerate the fixtures.** They are provided for teaching fidelity only.

## Reproduce the reader snippets (optional)

```sh
julia --project=public/julia -e 'import Pkg; Pkg.resolve(); Pkg.instantiate()'
julia --project=public/julia
```

`SymPy.jl` needs Python + SymPy reachable through PyCall (the original book's
environment also uses SymPy for symbolic work). If PyCall is not configured,
install everything else and skip the SymPy snippets — the reference generator and
every non-symbolic snippet are unaffected.

`Project.toml` pins lower-bound `[compat]` (not a full `Manifest.toml`) so the
optional environment stays auditable and minimal; save the generated `Manifest.toml` to record the resolved versions.
Keep a note of your Julia and Python versions as well.
