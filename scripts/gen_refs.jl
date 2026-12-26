#!/usr/bin/env julia
# gen_refs.jl — independent Julia ground-truth values for VisualCalculus.
#
# These are the reference numbers the browser (TypeScript) implementation and
# the Vitest suite are checked against. Run with the reproducible environment:
#
#   julia --project=public/julia -e 'import Pkg; Pkg.instantiate()'
#   julia --project=public/julia scripts/gen_refs.jl
#
# Every printed value should match the site's readout / `checks` to the stated
# tolerance. Where Julia and the browser agree, the math is corroborated by two
# independent systems (Julia AD / QuadGK / Roots vs our finite-difference code).

using Printf

function line(k, v)
    @printf("%-28s  %s\n", k, v)
end

# 1) Newton's method — the book's own example f(x)=x^5 - x - 1.
f(x)  = x^5 - x - 1
fp(x) = 4x^4 - 1
x = 0.85
for _ in 1:12
    global x = x - f(x)/fp(x)
end
line("newton root x* (x^5-x-1)", x)          # expect ≈ 1.1673039782614187
line("f(x*) residual", f(x))                 # expect ~0 (< 1e-12)

# 2) Derivative of x^2 at a via Calculus.jl (matches secant→tangent slice).
using Calculus
line("D(x->x^2)(1)", first(D(x -> x^2)(1.0)))  # expect 2.0

# 3) Definite integral ∫₀¹ eˣ dx = e - 1.
using QuadGK
val, err = quadgk(exp, 0, 1)
line("∫₀¹ eˣ dx (QuadGK)", @sprintf("%.12f", val))     # expect e-1 ≈ 1.718281828459
line("  exact e - 1", @sprintf("%.12f", Base.MathConstants.e - 1))

# 4) Semicircle arc length radius 2 = 2π (arc-length experiment).
g(x) = (d = 4 - (x-2)^2; d > 0 ? sqrt(d) : NaN)
len, _ = quadgk(x -> sqrt(1 + (-(x-2)/g(x))^2), 2 - 1.9999, 2 + 1.9999)
line("semicircle r=2 length", @sprintf("%.6f", len))    # expect ≈ 2π ≈ 6.283185

# 5) Taylor coefficients of eˣ about 0 = 1/k! (Taylor experiment).
using SymPy
@vars xs
tf = taylor(exp(xs), xs, 0, 6)
line("eˣ taylor coeffs 0..6", string([tf.coeffs[k+1] for k in 0:5]))  # 1,1,1/2,1/6,1/24,1/120

# 6) Geometric series Σ r^k, r=0.5 → 1/(1-r) = 2 (geometric-series experiment).
r = 0.5
line("Σ 0.5^k (k=0..∞)", 1/(1-r))

# 7) p-series Σ 1/k² → π²/6 (series-convergence experiment).
s = sum(1.0/k^2 for k in 1:1_000_000)
line("Σ 1/k² (1e6 terms)", @sprintf("%.6f", s))          # expect ≈ 1.644934
line("  π²/6", @sprintf("%.6f", pi^2/6))

# 8) Sequence (1+1/n)^n → e (sequences-limit experiment).
line("(1+1/n)^n n=1e8", @sprintf("%.6f", (1+1/1e8)^1e8)) # expect ≈ 2.718282

# 9) IVT root of x^3 + x - 1 on [0,1] (ivt-root experiment).
using Roots
root_ivt = find_zero(x -> x^3 + x - 1, (0.0, 1.0), Bisection())
line("root of x³+x-1", @sprintf("%.9f", root_ivt))       # expect ≈ 0.682327803

# 10) ODE y'=y, y(0)=1 → e³ at x=3 (Euler/Heun comparison experiment).
using DifferentialEquations
prob = ODEProblem((du,u,p,t)->u, [1.0], (0.0, 3.0))
sol = solve(prob, Tsit5(), reltol=1e-12, abstol=1e-12)
line("y(3) for y'=y", @sprintf("%.9f", sol(3.0)[1]))     # expect e³ ≈ 20.085536923

# 11) ∫₀¹(x²+y²) dx inner-slice and double integral ∫₀²∫₀²(x+y)dydx (double-integral exp).
d2 = quadgk(x -> quadgk(y -> x + y, 0, 2)[1], 0, 2)[1]
line("∫₀²∫₀²(x+y) dy dx", @sprintf("%.6f", d2))           # expect 8.0

println("\nAll values above are the Julia-side ground truth. The TypeScript")
println("implementations in src/math/calculus.ts and each experiment's readout")
println("must agree with these to the tolerance stated in that page's checks.")
