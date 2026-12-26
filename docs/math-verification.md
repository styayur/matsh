# Mathematical correctness

Correctness is a first-class acceptance gate, not an afterthought. Three
independent layers corroborate every numeric claim shown on the site.

## 1. A tested numerical core (`src/math/calculus.ts`)
Framework-free functions the experiments call directly. The Vitest suite
(`tests/math.test.ts`, 21 cases) asserts analytic identities and convergence
rates, e.g.:
- derivative of `x²` → `2x`; higher-order via finite-difference weights, step
  scaled as `h = ε^(1/(order+2))` to balance truncation vs round-off.
- `riemann`/`trapezoid`/`simpson` on `x²` over `[0,2]` → `8/3`, with the expected
  `O(1/n²)` (midpoint/trap) and higher-order (Simpson) error decay.
- `newton` on the book's own `x⁵−x−1` → `1.1673039782614187`, `f(root) < 1e-9`.
- `taylorCoeffs(exp,0,n)` = `1/k!` and `T_n(1) → e` monotonically.
- `arcLength` of a radius-2 semicircle → `2π`.
- `euler`/`heun` on `y'=y` → `e³`, Heun error ≪ Euler error at the same `h`.

Run: `npm run test`.

## 2. Per-experiment `checks`
Each experiment declares 1–3 short bilingual claims it actually satisfies
(`checks: [{ en, zh }]`), surfaced on the page next to the live readout. The
readout is computed by the *same* functions the unit tests verify, so the number
you watch change is the number under test.

## 3. Julia ground truth (`public/julia/`, `scripts/gen_refs.jl`)
The browser never runs Julia (that is not faked). Instead,
`julia --project=public/julia scripts/gen_refs.jl` recomputes the reference
constants using independent engines — `Calculus.jl` (`D`, `integrate`),
`ForwardDiff.jl` (exact AD), `QuadGK.jl` (adaptive quadrature), `Roots.jl`
(bisection), `SymPy.jl` (symbolic Taylor), `DifferentialEquations.jl`
(`Tsit5`). When the TypeScript and Julia values agree to the stated tolerance,
the mathematics is confirmed by two unrelated implementations.

## Handling of the hard parts
- **Discontinuities / asymptotes:** curves return `NaN`/`±Infinity` outside the
  domain; the SVG path splitter (`src/visualizations/svg.ts` → `curvePaths`)
  never connects across a gap and also splits on large `|Δy|` jumps, so `1/x`,
  `tan` and piecewise functions render correctly.
- **Domains:** sampling respects the function's real domain (e.g. `sqrt`, `log`,
  `1/x²` improper tail).
- **Precision:** display uses `fmt` (6 significant digits); tests use tolerances
  matched to the method's order, not hand-picked passes.
