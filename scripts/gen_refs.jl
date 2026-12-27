#!/usr/bin/env julia
# gen_refs.jl — independent Julia ground-truth for VisualCalculus (v0.2.0 Veracity).
#
# PURPOSE. These numbers are the reference the TypeScript browser math and the
# Vitest suite are checked against. They are produced by *different algorithms in
# a different language* than src/math/calculus.ts (analytic derivatives, hand
# bisection, adaptive-Simpson quadrature, closed forms, RK4) — NOT by reusing the
# TypeScript code. This keeps the cross-validation genuine.
#
# ZERO EXTERNAL PACKAGES: uses only Julia Base, so `julia scripts/gen_refs.jl`
# runs instantly and reproducibly in CI (no Pkg.add / registry / precompile).
# Julia version is pinned by the workflow (julia-actions/setup-julia).
#
#   julia scripts/gen_refs.jl [output.json]     default: tests/fixtures/julia_refs.json
#
# Each reference is tagged with a `kind`:
#   "analytic"  — exact closed form (zero expected error, machine tolerance)
#   "numeric"   — independent numeric estimate (Simpson/bisection/RK4/series),
#                 compared to the TS result within a stated absolute tolerance.
#   "iterates"  — a step-by-step trajectory (Newton); every element is compared.

using Printf
using Dates

function csimpson(f, a, b, n=2000)
    isodd(n) && (n += 1)
    h = (b - a) / n
    s = f(a) + f(b)
    @inbounds for i in 1:n-1
        s += f(a + i * h) * (isodd(i) ? 4 : 2)
    end
    return s * h / 3
end

function bisect(f, lo, hi; tol=1e-14, itmax=200)
    flo = f(lo); fhi = f(hi)
    (isfinite(flo) && isfinite(fhi) && flo * fhi <= 0) || error("bisect: no bracket")
    for _ in 1:itmax
        mid = (lo + hi) / 2; fm = f(mid)
        abs(hi - lo) < tol && return mid
        if flo * fm <= 0; hi = mid; fhi = fm; else lo = mid; flo = fm; end
    end
    return (lo + hi) / 2
end

# RK4 for dy/dt=f(t,y) — independent of the TS Euler/Heun code.
function rk4(f, t0, y0, t1, n)
    h = (t1 - t0) / n; t = t0; y = y0
    for _ in 1:n
        k1 = f(t, y); k2 = f(t + h / 2, y + h * k1 / 2)
        k3 = f(t + h / 2, y + h * k2 / 2); k4 = f(t + h, y + h * k3)
        y += h * (k1 + 2 * k2 + 2 * k3 + k4) / 6; t += h
    end
    return y
end

factorial_i(k) = (k <= 1) ? 1 : prod(1:k)

# ---- 1) Newton for f(x)=x^5-x-1, CORRECT derivative 5x^4-1, full trajectory ----
fN(x) = x^5 - x - 1
fpN(x) = 5 * x^4 - 1
function newton_run(x0, n)
    xs = [x0]; x = x0
    for _ in 1:n
        x = x - fN(x) / fpN(x); push!(xs, x)
    end
    return xs, x
end
newton_xs, newton_root = newton_run(0.85, 12)

# ---- 4) Semicircle radius 2: PARAMETRIC (no endpoint singularity) ----
# x = 2 + 2 cosθ, y = 2 sinθ, θ∈[0,π] → speed = 2, length = ∫₀^π 2 dθ = 2π.
speed(θ) = 2.0
semi_len = csimpson(speed, 0, π)
# Show the *broken* non-parametric truncated integral for the audit matrix only.
g(x) = begin d = 4 - (x - 2)^2; d > 0 ? sqrt(d) : NaN end
function arclen_truncated()
    h(x) = begin
        gg = g(x)
        (gg > 1e-12) ? sqrt(1 + ((-(x - 2) / gg)^2)) : Inf
    end
    lo, hi = 2 - 1.9999, 2 + 1.9999
    n = 20000; s = 0.0; ddx = (hi - lo) / n
    for i in 0:n-1
        xm = lo + (i + 0.5) * ddx; v = h(xm); isfinite(v) && (s += v * ddx)
    end
    return s
end
semi_len_trunc = arclen_truncated()

# ---- assemble references ----
refs = Dict{String,Any}()
function put(name, kind, value, atol)
    refs[name] = Dict("kind" => kind, "value" => value, "atol" => atol)
end

put("newton.root.x5mxm1", "numeric", newton_root, 1e-9)
put("newton.iterates.x5mxm1", "iterates", round.(newton_xs; digits=12), 1e-9)
put("newton.residual", "numeric", fN(newton_root), 1e-12)

put("deriv.D_x2_at_1", "analytic", 2.0, 1e-3)
put("deriv.D_sin_at_0", "analytic", 1.0, 1e-5)
put("deriv.D_exp_at_1", "analytic", Base.MathConstants.e, 1e-4)
put("deriv.D_x3_at_2", "analytic", 12.0, 1e-2)
put("deriv.D2_x4_at_1", "analytic", 12.0, 1e-2)

put("integral.exp_0to1", "numeric", csimpson(x -> exp(x), 0, 1), 1e-6)
put("integral.exp_exact", "analytic", Base.MathConstants.e - 1, 1e-12)
put("integral.x2_0to1", "analytic", 1 / 3, 1e-6)
put("integral.sin_0topi", "analytic", 2.0, 1e-6)
put("integral.double_xy_0to2", "numeric", csimpson(u -> csimpson(v -> u + v, 0, 2), 0, 2), 1e-6)
put("integral.double_exact", "analytic", 8.0, 1e-12)

put("arclen.semicircle_r2_param", "numeric", semi_len, 1e-6)
put("arclen.semicircle_r2_exact", "analytic", 2π, 1e-12)
put("arclen.semicircle_r2_trunc", "numeric", semi_len_trunc, 1e-4)  # demonstrates the old bias
put("arclen.quarter_circle_exact", "analytic", π / 2, 1e-6)
put("arclen.line_0to1_exact", "analytic", √2, 1e-12)

put("taylor.exp_coeffs_0_6", "analytic", [1 / factorial_i(k) for k in 0:6], 1e-6)
put("taylor.sin_coeffs_0_3", "analytic", [0.0, 1.0, 0.0, -1 / 6], 1e-4)

put("series.geo_r05", "analytic", 1 / (1 - 0.5), 1e-12)
put("series.p2_partial_1e6", "numeric", sum(1.0 / k^2 for k in 1:1_000_000), 1e-3)
put("series.p2_exact", "analytic", pi^2 / 6, 1e-6)
put("series.seq_1p1n_n1e8", "numeric", (1 + 1 / 1e8)^1e8, 1e-4)

put("ivt.root_x3pxm1", "numeric", bisect(x -> x^3 + x - 1, 0.0, 1.0), 1e-9)

put("ode.yeqy_y3_exact", "analytic", exp(3.0), 1e-12)
put("ode.yeqy_y3_rk4", "numeric", rk4((t, y) -> y, 0.0, 1.0, 3.0, 100), 1e-8)
put("ode.yeqy_y1_exact", "analytic", Base.MathConstants.e, 1e-12)

put("vec.grad_x2y_plus_y3_at_1_2", "analytic", [4.0, 13.0], 1e-3)   # [2xy, x^2+3y^2]
put("vec.div_[x2,y2]_at_3_4", "analytic", 14.0, 1e-2)
put("vec.curl_[-y,x]_at_1_1", "analytic", 2.0, 1e-3)

put("lab.chain_d", "analytic", 1.4*cos(0.7^2), 1e-12)
put("lab.chain_d2", "analytic", 2*cos(0.7^2)-4*0.7^2*sin(0.7^2), 1e-12)
put("lab.integral_sqrt", "analytic", 2/3, 1e-9)
put("lab.sqrt2", "analytic", sqrt(big(2)), 1e-10)

put("lab.curvature", "analytic", 1 / 1.05, 1e-12)
put("lab.rational", "analytic", (1//10 + 2//10), 1e-12)
put("lab.product", "analytic", cos(0.5) + 2 * 0.5, 1e-12)

# Analytic rates in the displayed units at each model's initial x.
put("model.motion", "analytic", 2 + 1*1, 1e-12)
put("model.rod", "analytic", 1000 * 1 / (200e9 * 10e-6) * 1000, 1e-12)
put("model.pipe", "analytic", -2 * (π*1e-4) / (π*0.02^3) * 0.01, 1e-12)
put("model.cool", "analytic", -0.1 * 10 * exp(-0.1), 1e-12)
put("model.field", "analytic", 2 * 1, 1e-12)
put("model.area", "analytic", 4 - 2 * 1, 1e-12)

# Chapter investigations: closed forms versus the browser's finite computations.
for (theme, f, tol) in [
    ("range", n -> 1//(n*n), 1e-14),
    ("limit", n -> Float64(sin(inv(BigFloat(n)))*n), 1e-14),
    ("slope", n -> 2 + 1//n, 1e-12),
    ("area", n -> 1//3 - 1//(12*n*n), 1e-13),
    ("series", n -> 4*(1 - (big(3)//4)^n), 1e-13),
    ("field", n -> 2*sqrt(1+1//(n*n)), 1e-10),
    ("ode", n -> ((big(n)+1)//n)^n, 1e-13)]
    put("chapter." * theme, "iterates", [Float64(f(i)) for i in 1:64], tol)
end

put("practice.bar", "iterates", [i/20 for i in 0:10], 1e-12)
put("practice.water", "iterates", [10/(big(pi)*i^2) for i in 1:10], 1e-12)
put("practice.heat", "iterates", [20+60*exp(-BigFloat(i)/10) for i in 0:40], 1e-11)
put("practice.spring", "iterates", [30*(1-2*sin(BigFloat(i))^2) for i in 0:12], 1e-11)
put("practice.rc", "iterates", [5-5*exp(-BigFloat(i)) for i in 0:8], 1e-12)
put("practice.draft", "iterates", [5*i//41 for i in 0:50], 1e-12)
put("practice.numerics", "iterates", [1//(6*i*i) for i in 1:64], 1e-12)

put("study.projection", "iterates", [5(t-1)^2+5 for t in -3:5], 1e-12)
put("study.flux", "iterates", [3a^2 for a in 1:12], 1e-12)
put("study.forcing", "iterates", [12-12*exp(-BigFloat(t)/2) for t in 0:16], 1e-12)
put("study.sampling", "iterates", [sqrt(BigFloat(3)/n)/4 for n in 1:64], 1e-12)
put("study.rotation", "iterates", [real((1+im)*complex(sqrt(big(3))/2,big(0.5))^k) for k in 0:24], 1e-12)
# Deliberately rounded at each binary64 operation, then compared with a high-precision quotient.
let steps = [BigFloat(10)^(-k) for k in 1:18]
 put("study.cancellation", "iterates", [(Float64(sqrt(BigFloat(Float64(1+h))))-1)/Float64(h) for h in steps], 1e-12)
 put("study.stable", "iterates", [(sqrt(1+h)-1)/h for h in steps], 1e-12)
end

# ---- serialize JSON (Base only) ----
function jnum(x)
    isinteger(x) && abs(x) < 1e15 && return string(Int(x))
    return @sprintf("%.15g", x)
end
jval(v) = isa(v, AbstractArray) ? "[" * join(map(jval, v), ",") * "]" :
          isa(v, Real) ? jnum(Float64(v)) : "\"" * string(v) * "\""
jesc(s) = replace(s, "\"" => "\\\"", "\\" => "\\\\")

out = IOBuffer()
println(out, "{")
println(out, "  \"_meta\": { \"generator\": \"scripts/gen_refs.jl\", \"independent\": true,")
println(out, "    \"julia_version\": \"", string(VERSION), "\", \"generated_at\": \"", now(), "\" },")
keys_sorted = sort(collect(keys(refs)))
for (i, k) in enumerate(keys_sorted)
    r = refs[k]
    print(out, "  \"", jesc(k), "\": { \"kind\": \"", r["kind"], "\", \"atol\": ", jnum(r["atol"]), ", \"value\": ", jval(r["value"]), " }")
    println(out, i < length(keys_sorted) ? "," : "")
end
println(out, "}")

path = length(ARGS) >= 1 ? ARGS[1] : joinpath(@__DIR__, "..", "tests", "fixtures", "julia_refs.json")
mkpath(dirname(path))
open(path, "w") do io
    write(io, String(take!(out)))
end
println("Wrote ", length(keys_sorted), " references to ", path)
