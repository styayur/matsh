# Hand-derived checks for a subset of real whole cells. No source evaluation.
# Every row checks the full output; errors here measure mathematical accuracy
# independently of the stricter Julia/JS replay agreement.
using Random
setprecision(BigFloat,256)
function oracle(index,goal,value,atol=1e-12;exact=false)
    dims=value isa Number ? () : value isa Tuple ? (length(value),) : size(value)
    list=value isa Number ? [value] : value isa AbstractMatrix ? Iterators.flatten(eachrow(value)) : value
    println(index,'\t',goal,'\t',join(list,','),'\t',atol,'\t',exact ? "exact" : "approximate",'\t',"[",join(dims,','),"]")
end
exact(index,goal,value)=oracle(index,goal,value;exact=true)
function root(f,a,b)
    lo,hi=BigFloat(a),BigFloat(b)
    @assert sign(f(lo))!=sign(f(hi))
    for _ in 1:230
        mid=(lo+hi)/2
        if sign(f(lo))==sign(f(mid))
            lo=mid
        else
            hi=mid
        end
    end
    (lo+hi)/2
end
# Indices are zero based and exclude shared setup cells.
oracle(2,"five arithmetic operators including division and exponentiation",(3,-1,12,big(4)/5,15625))
oracle(30,"exponential growth over a reciprocal full angle",root(y->2big(pi)*log(y)-1,1,2))
oracle(31,"numeric juxtaposition versus explicit multiplication after division",[inv(2big(pi)),big(pi)/2])
oracle(89,"reduce a multilevel arithmetic quotient before division",big(1141)/29)
exact(91,"evaluate a quadratic trajectory from its vertex",4-16*(3-1)^2)
v=100sqrt(big(2))
t=-2log1p(-50/v)
oracle(90,"linear drag trajectory by time elimination",100+big"19.6"*(100/v-t))
r=2/(1+2sqrt(big(2)))
oracle(93,"Manning discharge from wetted perimeter",80*cbrt(r^2)*sqrt(big(1)/45))
exact(95,"read a prior binding before replacing it with its square",3*3)
oracle(96,"two Heron updates as a rational",big(17)/12)
exact(102,"simultaneous assignment preserves both sides of a swap",reverse([1,2]))
oracle(103,"slope as the coefficient of the interpolating line",big(4)/3)
oracle(125,"identify one significand at exponents minus and plus eight",
    [big(123456789)/big(10)^16,big(123456789)],1e-22)
# Correctly rounded binary64 inputs, then exact high-precision evaluation.
let y=BigFloat(Float64(sqrt(big(2)))), theta=BigFloat(Float64(pi))
    oracle(127,"residuals from rounding an irrational root and a half turn",
        [Float64(y^2)-2,sin(theta)],1e-30)
end
exact(129,"one binary64 spacing separates different addition orders",ldexp(BigFloat(1),-53))
let delta=BigFloat(Float64(2big(pi)))-2big(pi)
    oracle(139,"irrational dispatch versus a rounded full turn",[0,sin(delta)],1e-30)
end
exact(175,"unit disk membership fails outside the enclosing square",false)
exact(178,"translation preserves the sign of a difference",[true,true])
let (a,b,c)=BigFloat.(rand(Xoshiro(2026),3))
    @assert 0<b<a<1 && c>0
    exact(180,"strict order under positive scaling of a sampled pair",[a-b<0,a-b<0])
    exact(181,"reflection reverses the ordering of an interval",[a<b,b-a>0])
    exact(182,"reciprocals reverse order on the positive half line",[a<b,(b-a)/(a*b)>0])
    # For t=(a-b)/2 > 0 the secant to tangent ratio is sinh(t)/t.
    t=(a-b)/2
    exact(184,"exponential secant exceeds the tangent at the midpoint",sinh(t)>t)
    # Squared AM-GM gap and the variance of the pair are nonnegative.
    exact(185,"harmonic and quadratic bounds for a positive geometric mean",
        [(a-b)^2>=0,(a-b)^2/2>=0])
end
exact(183,"supporting line of the exponential at zero",exp(big(1))>2)
exact(186,"convert an absolute deviation to an open interval",-2<18<12)
exact(194,"boolean indicators as counts and a multiplicative mask",[count(identity,[true,true,false]),0])
exact(254,"tabulate cubes using finite differences",[1,8,27,64,125])
exact(255,"unreduced terms of a positional polynomial",[1,6,27])
oracle(260,"principal square roots by independent bisection",[root(y->y*y-x,0,4) for x in (1,1,3,4,7)])
oracle(262,"change logarithmic scale using base ten",[big"2.5"*log10(x) for x in (big(1)/5000,big(1)/500,big(1)/50,big(1)/5,big(5),big(50))])
x=[1,1,2,3,5,8,13]
oracle(269,"unbiased sample variance by pair differences",sum((a-b)^2 for a in x,b in x)/big(84))
oracle(273,"reduce a mapped sine table to one sum of radicals",(3+sqrt(big(2))+sqrt(big(3)))/2)
exact(300,"recover an arithmetic progression from an interior term",52+sum(fill(10,15-6)))
exact(304,"truncate a descending range without crossing a non-grid endpoint",reverse(collect(72:7:100)))
exact(305,"uniform partition including both endpoints",[-1,-.5,0,.5,1])
exact(307,"direct binary64 step addition overshoots the nearest endpoint",
    BigFloat(nextfloat(Float64(3//5))))
exact(318,"generate a decreasing dyadic progression by successive halvings",
    [ldexp(1.0,-i) for i in 1:5])
exact(320,"finite geometric sum by subtracting the shifted sum",64-2)
exact(322,"sum a filtered progression by pairing its endpoints",7*15*7)
let rng=Xoshiro(2026)
    # Build the unit interval variates from integer words, no rand(Float64).
    exact(331,"uniform vector from the leading 53 bits of four random words",
        [ldexp(BigFloat(rand(rng,UInt64)>>11),-53) for _ in 1:4])
end
exact(361,"dispatch independent function definitions over a common argument list",[-1,2,2])
exact(363,"fixed point of the two temperature scales",-160÷4)
exact(386,"intercept and rise of an affine map on two abscissae",[3,3+4])
# Magnitude six log count. Evaluate by Horner's rule before converting sr.
q=((big"-0.0003"*6+big"0.0019")*6+big"0.484")*6-big"3.82"
oracle(452,"extrapolate sky density from steradians to square degrees",exp(log(big(10))*q)*129600/big(pi),1e-10)
oracle(551,"recover the annual daylight frequency from a complete turn",
    root(d->sin(365d),0.016,0.018))
oracle(847,"continuous interest by repeated growth",[1000*exp(big(i)/100)^20 for i in (2,8)],1e-10)
oracle(848,"rule of 72 gives the same growth factor for both rates",fill(exp(big(18)/25),2))
exact(849,"enumerate successive six-hour doublings over two days",prod(fill(2,8)))
oracle(852,"fractional number of doublings to a million",6log(big(10))/log(big(2)))
oracle(853,"radiocarbon age by inverting decay",root(t->exp2(-t/5730)-big"0.1",0,30000),1e-10)
oracle(878,"unit circle cosines from special right triangles",[big(1),sqrt(big(3))/2,inv(sqrt(big(2))),big(1)/2,0])
oracle(879,"square of a half-angle sine by the double-angle identity",(2-sqrt(big(2)))/4)
oracle(882,"height by angle subtraction",100*(2-sqrt(big(3))))
oracle(885,"compare a rational grade with a two-degree slope",[inv(big(30)),cot(22big(pi)/45)])
oracle(897,"principal arctangent loses quadrant",-big(pi)/4)
let theta=big(pi)/10, alpha=big(pi)/15, n=big(3)/2
    # Enforce Snell's law twice without using either inverse sine.
    inner=root(t->n*sin(t)-sin(theta),0,1)
    outer=root(t->sin(t)-n*sin(alpha-inner),0,1)
    oracle(902,"exact prism deviation versus the paraxial prediction",[theta-alpha+outer,alpha/2])
end
oracle(934,"combine Unicode and ASCII names across multiple destructuring cells",4+acos(big(1)/2))
oracle(939,"global rebinding at the time of a call",11)
exact(946,"squares remaining after restricting the input to even indices",4 .* [1,4,9,16,25])
let s=BigFloat[0,sin(big(1))]
    for _ in 2:5
        push!(s,2cos(big(1))*s[end]-s[end-1])
    end
    oracle(948,"broadcast a trigonometric sequence checked by its recurrence",s[2:end])
end
let xs=[big(10.0)^(-k) for k in 1:8]
    oracle(990,"compare cancellation in one minus cosine to the quadratic scale",
        hcat(xs,[2sin(x/2)^2 for x in xs],xs.*xs),1e-16)
end
exact(1266,"average speed over a measured three-second journey",sum([1,3,5])÷3)
oracle(1314,"Gaussian forward difference versus analytic slope",-exp(big"-0.5"),2e-8)
let a=inv(sqrt(big(2)))
    oracle(1321,"chain rule through nested sine and cosine at pi over four",
        -a*cos(a)/(2sqrt(1+sin(a))),2e-8)
end
oracle(1641,"linearization by retaining first two binomial terms",1030)
oracle(1642,"relative remainder of a cubic linear approximation",big(30100)/101^3)
oracle(1680,"Newton solution and residual for Kepler's equation",[root(x->x-sin(x)/2-big"0.75",1,2),0],2e-9)
oracle(1686,"reciprocal refinement versus exact division",big(5)/4)
oracle(1701,"last two secant iterates versus cosine fixed point",fill(root(x->cos(x)-x,0,1),2),2e-10)
oracle(1770,"evaluate bracketing signs by special angles",[1,-big(pi)/4,inv(sqrt(big(2)))-big(pi)/8])
exact(1895,"constant second difference of a quadratic sequence",fill(2*24,4))
oracle(1959,"logarithm series and remainder versus log1p",[log1p(big"0.25"),log1p(big"0.25"),0])
oracle(1960,"reconstruct log five by base-two range reduction",0)
oracle(2001,"midpoint rule versus exact semicircle area",[(sqrt(big(7))+sqrt(big(15)))/4,big(pi)/2])
oracle(2085,"integrate the first moment of exponential decay on a finite interval",
    (exp(big(2))-3)/exp(big(2)))
oracle(2090,"symmetric interval cancels the odd part in both quadrature rules",[4,0])
# Independent embedded-error check. Construct G7 from P7 and its derivative,
# without reading Kronrod nodes, weights, runtime outputs or embedded errors.
function gaussian7(f,b)
    p(x)=x*(429x^6-693x^4+315x^2-35)/16
    dp(x)=(3003x^6-3465x^4+945x^2-35)/16
    pos=[root(p,0.2,0.6),root(p,0.6,0.85),root(p,0.85,1)]
    b*sum(f((1+x)*b/2)/((1-x^2)*dp(x)^2) for x in [-pos;0;pos])
end
oracle(2091,"sine integral and embedded discrepancy by Legendre orthogonality",[2,abs(gaussian7(sin,big(pi))-2)])
let area=expm1(big(5))
    oracle(2092,"exponential area and magnitude of quadrature truncation",[area,abs(gaussian7(exp,big(5))-area)])
end
oracle(2095,"integral of tangent from logarithmic differentiation",log(big(2))/2)
let area=2big(pi)*sum(inv(big(4)^k*factorial(big(k))^2) for k in 0:40)
    # Evenness reduces the two accepted panels to one. I0(1) provides an
    # independent integral, including the small remaining K15 truncation.
    oracle(2097,"normalizing integral for a circular density by the Bessel series",
        [area,abs(2gaussian7(x->exp(cos(x)),big(pi))-area)],5e-13)
end
let a=big(1)/5,b=big(17)/10
    F(x)=3exp(x/3)-b*(1-x/b)^7/7-3x/5-x^4/4+x^5/10
    oracle(2213,"area between an exponential-plus-polynomial boundary and a quartic",F(b)-F(a))
end
oracle(2247,"horizontal slices between a line and a parabola",big(7)/6)
oracle(2250,"signed polygon area by a triangular partition",big(15)/4)
oracle(2382,"chord bound for graph length by Euclidean norm",hypot(big(pi)/2,2))
let a=big(5)/4,b=big(15)/8,h=big(19)/4
    oracle(2398,"volume of a circular frustum by subtracting similar cones",[big(pi)*h*(b^3-a^3)/(3*(b-a)),0])
end
oracle(2414,"washers subtract a cone from a hemisphere",[big(pi)/3,0])
oracle(2932,"matrix of monomial moments on the unit interval",[inv(big(i+j)) for i in 1:3,j in 1:4])
oracle(2934,"pair bases and arguments in a two-vector logarithm broadcast",
    [0,root(t->big(5)^t-2,0,1),root(t->big(10)^t-3,0,1)])
let xs=[big(10.0)^(-k) for k in 0:3]
    series(x)=sum((-x*x)^k/factorial(big(2k+1)) for k in 0:30)
    oracle(2960,"tabulate the removable sinc singularity against its even series",hcat(xs,series.(xs)))
end
