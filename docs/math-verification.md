# Mathematical correctness

## Numerical tests

Run `npm test` from the repository root after `npm ci`.
[The core tests](../tests/math.test.ts) exercise the functions in
[`src/math/calculus.ts`](../src/math/calculus.ts). For example, they check that

- the first derivative of `x³` at 2 is 12 and the second derivative of `x⁴` at 1 is 12,
- the midpoint and trapezoidal rules approximate the integral of `x²` on `[0, 1]` as `1/3`,
- Simpson’s rule integrates `sin(x)` on `[0, π]` to 2,
- Newton’s method for `x⁵ − x − 1` uses `5x⁴ − 1` and gives a root near `1.1673039782614187` with absolute residual below `1e-9`,
- the Taylor coefficients of `exp(x)` at zero agree with `1/k!` through order six,
- a parametric semicircle of radius 2 has length `2π`, and
- for `y′ = y`, `y(0) = 1`, Heun’s method at step size 0.05 gets closer to `e` at `t = 1` than Euler’s method does.

## Reading an experiment

An experiment can include bilingual `checks` alongside the live readout.
These notes describe what to look for. To see which inputs and tolerances
the tests cover, compare the experiment’s `readout` in `src/data/exp/` with
the cases in `tests/math.test.ts` and `tests/refs.test.ts`.

## Regenerating the Julia references

The browser runs the TypeScript calculations. To check the committed
reference values independently, run these commands from the repository
root with Julia 1.10 and Node.js 24. Choose an unused output filename.

```sh
julia --startup=no scripts/gen_refs.jl julia_refs_new.json
node scripts/assert_refs_match.mjs tests/fixtures/julia_refs.json julia_refs_new.json
```

The generator uses Julia’s built-in facilities for analytic formulas,
composite Simpson integration, bisection and fourth-order Runge–Kutta
steps. The comparison uses each reference’s absolute tolerance.
[`tests/refs.test.ts`](../tests/refs.test.ts) compares TypeScript results
against the committed values, including the Newton iterates.
The packages in [the optional Julia environment](../public/julia/README.md)
are for running textbook snippets separately.

## Reading a plotted curve

[`curvePaths`](../src/visualizations/svg.ts) breaks the path at nonfinite
samples and checks for large vertical jumps. Sampling can miss a singularity
between points. Check the domain before interpreting a line across a
possible asymptote. The displayed values are rounded. Use the underlying
numbers and the tolerance in the test when comparing results.
