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
# Browser questions return both the computed target and the absolute
# grading tolerance. Oracle precision is entirely separate from that tolerance.
quiz(i,goal,y,t=big"0.001";atol=1e-12)=oracle(i,goal,(y,t),atol)
intquiz(i,goal,y)=exact(i,goal,(y,0))
quiz(50,"repeat the period of the classical rational approximation to pi",3+big(142857)/999999)
quiz(51,"recover a square root by isolating the positive root",root(x->x*x-220,14,15))
intquiz(52,"byte pattern count by eight independent binary decisions",length(collect(0:255)))
quiz(53,"resolve nested subtraction under a common denominator",7//2 |> BigFloat)
quiz(54,"clear the fractional squares using a common scale",big(9)/625)
quiz(57,"combine acceleration displacement with an affine offset",big(12)^2+280)
intquiz(63,"recover the missing addend by completing the thousands",347+1532)
quiz(68,"sine of eighteen degrees from the golden ratio",(sqrt(big(5))-1)/4)
quiz(69,"distinguish a degree argument from radian input",cospi(big(19)/90))
quiz(70,"secant slope of sine between special angles",3*(sqrt(big(3))-1)/big(pi))
quiz(72,"round a halfway decimal to the even neighbor",4)
quiz(75,"signed Newton error from the angle remaining to pi",big(pi)-3-tan(big(pi)-3))
intquiz(76,"count permutations by splitting ten items into ordered halves",binomial(10,5)*120^2)
quiz(104,"evaluate the ratio of two differences after decimal scaling",big(77)/20)
quiz(105,"evaluate a quadratic by completing its square",101-25,big"0.1")
quiz(107,"compare crossed powers on the logarithmic scale",let a=big"3.2",b=big"2.3"
    exp(a*log(b))*expm1(b*log(a)-a*log(b))
end)
quiz(109,"standardize a difference of proportions",inv(5sqrt(big(3))))
quiz(110,"evaluate a factored numerator against a nonzero quadratic denominator",big(5)/38)
exact(256,"reduce positional terms using Horner evaluation",(3*3+2)*3+1)
quiz(276,"scale a primitive right triangle to find vector length",5sqrt(big(13)))
intquiz(282,"telescope a Fibonacci sum by consecutive differences",55-1)
intquiz(283,"factor a Fibonacci product into prime powers",2^4*3^2*5*7*13)
intquiz(334,"count a stepped range that misses the upper endpoint",1+div(1000,19))
intquiz(346,"tile a square with consecutive odd gnomons",50^2)
intquiz(350,"strip the even factors from a factorial",factorial(20)÷(2^10*factorial(10)))
oracle(451,"convert the solid angle of a sphere to square degrees",big(129600)/big(pi),1e-10)
quiz(597,"invert a sine value without taking the inverse function",sqrt(big(2)),big"0.2")
quiz(613,"compose four maps and recover their fractional linear transform",big(12)/35)
quiz(840,"evaluate drug concentration after a day by dividing by time squared",big(50)/(24+big(20)/576))
quiz(857,"accumulate fractional rebound losses",big(3125)/2592)
quiz(862,"convert a seismic amplitude ratio to a magnitude",4)
oracle(898,"recover quadrant two from the two Cartesian components",3big(pi)/4)
oracle(901,"eliminate the internal refraction angle in a prism",asin((2sqrt(big(6))-1)/4)-big(pi)/6)
quiz(912,"invert a triple-scaled cosine on the principal branch",3atan(sqrt(big(8))))
quiz(1029,"take the continuous limit of a trigonometric sum",1,big"1e-5")
quiz(1124,"match the two branches at the continuous junction",-3)
quiz(1132,"compose sine after cosine at a quarter turn",0)
oracle(1144,"isolate the first positive sine zero from a sign bracket",big(pi))
let y=root(t->t^5-t-1,1,2)
    oracle(1146,"certify the negative quintic root and its residual",[-y,0])
end
quiz(1191,"find the negative crossing of exponential and quartic by a logarithmic transform",
    -root(t->4log(t)+t,big"0.1",1))
quiz(1193,"recover the larger logarithmic crossing on the increasing branch",
    exp(root(t->exp(t)-10t,3,4)))
quiz(1211,"locate the maximizing stationary point of the depressed cubic",-inv(sqrt(big(3))))
quiz(1236,"sum two infinite geometric components separately",8)
quiz(1237,"evaluate the tail starting at the quadratic term",big(1)/2)
exact(1268,"recover four consecutive displacements from a square law",collect(1:2:7))
intquiz(1304,"compose volume and height rates by the chain rule",252)
quiz(1327,"forward quotient of a self-power at finite step",40expm1(big"2.1"*log(big"2.1")-log(big(4))))
quiz(1331,"differentiate exponential of sine by a symmetric high precision limit",let h=big"1e-25"
    (exp(sin(3+h))-exp(sin(3-h)))/(2h)
end)
intquiz(1333,"instantaneous velocity under constant gravitational acceleration",-32)
intquiz(1334,"recover the slope of a cubic height law by coefficient extraction",32*(3*4)-62)
oracle(1362,"compare endpoints and interior extremum of a decaying quadratic",[0,4/exp(big(2)),25/exp(big(5))])
oracle(1637,"compare a sine increment to its differential",let h=big(1)/10
    [2sin(h/2)*cos(h/2),h]
end)
oracle(1639,"relative error of the ten degree small-angle approximation",100*(big(pi)/(18cospi(big(4)/9))-1))
oracle(1644,"linearized relative volume change by homogeneity",300*(1-big"6378.137"/6417))
quiz(1659,"rationalize the tangent line error for a square root",inv(100*(big"5.1"+sqrt(big(26)))))
quiz(1660,"percentage discrepancy for a measured length",big(17)/6)
quiz(1662,"first variation of square area by edge strips",big(4)/5)
quiz(1664,"approximate distinct birthdays with the number of unordered pairs",exp(-big(binomial(10,2))/365))
oracle(1674,"first Newton intercept and signed residual of a cubic",[big"2.1",big"0.061"])
oracle(1682,"verify the iterated cosine fixed point and terminal residual",[root(y->acos(y)-y,0,1),0])
quiz(1870,"solve the positive ordinate of a cubic Lame curve",cbrt(big(7)))
quiz(1872,"intercept of a tangent to a quadratic minus logarithm",big"0.75"+log(big(2)))
exact(1894,"first increments of a scaled odd-square sequence",48 .* collect(1:5))
quiz(2003,"integral of a triangular tent by base times altitude",4)
quiz(2005,"integral of a staircase by counting unit strips",binomial(5,2))
quiz(2012,"invert the integral of the reciprocal on the positive axis",root(y->log(y)-1,2,3))
quiz(2036,"apply the fundamental theorem to a Gaussian growth primitive",expm1(big(4)))
quiz(2037,"integrate the sine moment by reflection about the midpoint",big(pi))
quiz(2040,"integrate the quartic cosine truncation term by term",big(101)/120)
quiz(2044,"signed displacement including a velocity reversal",big(1)/6)
quiz(2045,"velocity gained from sinusoidal acceleration",1)
quiz(2063,"cancel adjacent incomplete gamma densities",big(1)/2)
oracle(2094,"extract the integral component of a cosine quadrature",inv(sqrt(big(2))))
# Composite Simpson after an independent change of variable. Compare
# successive meshes with fourth-order Richardson extrapolation.
function smooth_area(f,a,b)
    function part(n)
        h=(b-a)/n
        h/3*(f(a)+f(b)+sum((iseven(i) ? 2 : 4)*f(a+h*i) for i in 1:n-1))
    end
    s,t,u=part(1024),part(2048),part(4096)
    @assert abs(16u-17t+s)/15<big"1e-13"
    (16u-t)/15
end
quiz(2108,"integrate the self-power after a logarithmic substitution",
    smooth_area(t->exp(t*(1+exp(t))),big"0.0",log(big(4))))
quiz(2109,"compute Gaussian mass by integrating its entire power series",
    sum((-1)^k*big(3)^(2k+1)/((2k+1)*factorial(big(k))) for k in 0:110))
quiz(2110,"rescale the integral of tangent to a logarithmic boundary term",-2log(sinpi(big(1)/20))/big(pi))
quiz(2111,"arcsine density integral from central angle",big(pi)/3)
quiz(2112,"integrate a removable exponential quotient by its double series",
    sum((-1)^(i+j)*big"1.98"^(i+1)/(factorial(big(i+1))*factorial(big(j))*(i+2j+1))
        for i in 0:45,j in 0:35)/(big"1.135"*sqrt(big(pi))))
quiz(2117,"evaluate the reciprocal quartic radical with a shifted square",
    smooth_area(t->inv(sqrt((t^2+5)^2+75-60t)),big"0.0",big"1.0"))
quiz(2120,"exploit symmetry of the supplied rounded Gaussian nodes",
    2*(big"0.347855"*sinpi(big"0.069432")+big"0.652145"*sinpi(big"0.3300095")))
quiz(2169,"evaluate the entropy primitive at two endpoints",16log(big(2))-big(15)/4)
quiz(2170,"integrate a cosine moment at its half-period",-big(1)/2)
quiz(2171,"reduce a squared logarithm by repeated integration by parts",exp(big(1))-2)
quiz(2263,"use even moments for area between opposing powers",big(16)/15)
quiz(2266,"partition unsigned area at the interior crossing",1)
quiz(2312,"average a step function by time fractions",big(3)/2)
quiz(2315,"mean height of a positive cosine arch",2/big(pi))
quiz(2317,"average exponential decay over a finite observation window",-expm1(big(-4))/4)
quiz(2318,"mean square of sine from double-angle orthogonality",big(1)/2)
quiz(2344,"centroid of a beta density by the adjacent beta integral ratio",big(4)/9)
quiz(2376,"chord lower bound for the exponential graph",hypot(big(1),expm1(big(1))))
quiz(2377,"rectilinear upper bound for a monotone exponential arc",exp(big(1)))
let F(y)=hypot(1,y)-asinh(1/y)
    quiz(2378,"length of exponential graph by substituting the ordinate",F(exp(big(1)))-F(big"1.0"))
end
quiz(2381,"length of tangent via arctangent parametrization",
    2smooth_area(t->hypot(1,inv(1+t^2)),big"0.0",big"1.0"))
quiz(2383,"length of an integrated tangent as a secant primitive",asinh(big(1)))
quiz(2388,"reduce the speed of a parametrized half arch with a half-angle identity",4)
quiz(2391,"length of a complete cycloidal arch from the generating radius",8*3)
quiz(2425,"convert a conical tank volume to gallons with a similar-cone difference",
    big(pi)*5*(25+40+64)*big"7.48052",10;atol=1e-10)
quiz(2438,"scale a unit ball into a spheroid",24big(pi))
quiz(2440,"washer volume from a linear difference of squares",big(pi)/2)
quiz(2443,"use cylindrical shells for a logarithmic washer partition",2big(pi)*(1-log(big(2))))
quiz(2444,"sweep a triangle around its diagonal using signed distance",big(pi)/(3sqrt(big(2))))
quiz(2471,"reduce a cubic surface integral with a fourth power substitution",big(pi)/3*((big(25)/9)^(big(3)/2)-1))
quiz(2473,"spherical cap area from axial height",big(pi)*(2-sqrt(big(3))))
oracle(2635,"derive vertical flight time from a projectile trajectory",[0,200sqrt(big(2))/big"9.8"])
exact(2924,"select a matrix entry with independent row and column coordinates",2)
exact(2964,"compare automatic sine differentiation with its analytic cosine",0)
# Integer polynomial reconstruction from consecutive function values.
# Compute the falling-factorial expansion rather than coefficient convolution.
function interpolate_values(values)
    row=big.(values)
    coefficients=zeros(Rational{BigInt},length(row))
    basis=BigInt[1]
    for k in 0:length(row)-1
        coefficients[1:k+1].+=basis .* (first(row)//factorial(big(k)))
        basis=[0;basis]-k*[basis;0]
        row=diff(row)
    end
    Int.(coefficients)
end
quiz(510,"recover a logarithmic zero by inversion",exp(big(2)),big"0.5")
exact(740,"add polynomials of unequal degree including interior zeros",
    interpolate_values([7t^4+10t^2+4t+6 for t in 0:4]))
exact(741,"distribute a polynomial product and square over a common factor",
    interpolate_values([(5t^2+4t+3)*(7t^4+10t^2+4t+6) for t in 0:6]))
exact(742,"distinguish polynomial degree from the number of nonzero terms",[2,4])
exact(743,"sum coefficients through polynomial evaluation at unity",12)
exact(745,"reconstruct a monic polynomial from repeated and opposite roots",
    interpolate_values([(t^2-1)*(t^2-4t+4) for t in 0:4]))
quiz(1450,"maximize a three-sided rectangular enclosure by completing the square",big(100)/8)
quiz(1467,"extremize the viewing angle using the tangent subtraction formula",
    180atan((30-10)/(2sqrt(big(30)*10)))/big(pi),big"0.1")
quiz(1473,"locate equality in an arithmetic-geometric mean bound",sqrt(big(3)/2))
quiz(1495,"minimize a normal intersection ordinate by completing a reciprocal square",inv(sqrt(big(2))))
quiz(1875,"solve the implicit Agnesi ordinate by isolating the linear term",big(1)/5)
let y=root(t->exp(t)-t-2,1,2)
    oracle(2239,"find the right crossing of a logarithm and a line in ordinate coordinates",y+1)
    oracle(2240,"integrate a logarithmic region horizontally to verify vertical slices",y^2/2+y-1)
end
let b=root(t->acos(t)-t,0,1)
    quiz(2260,"area between a cosine and its diagonal up to the positive crossing",sqrt(1-b^2)-b^2/2)
end

# Exact/independent checks for nonuniform grids, composed derivatives,
# endpoint singularities, moments and geometric inverse problems.
# The textbook omits parentheses around the right side. For the actual
# parse the final disjunct !B guarantees true, regardless of the equality.
exact(190,"determine disjunction after the higher precedence equality test",!false)
intquiz(281,"count sequence positions including both copies of the first value",2+6)
intquiz(336,"last term on a nonaligned increasing lattice",7-mod(7-1,4))
quiz(856,"convert calendar weeks into a population doubling count",prod(fill(2,8)))
quiz(864,"compare sound powers by subtracting logarithmic levels",root(y->y^5-100,2,3))
quiz(595,"read the sine graph on its restricted inverse branch",inv(sqrt(big(2))),big"0.2")
# Both denominators are nonzero at -2. The two continuous factors have
# values 2 and 1/2 there, so the limit equals their product.
quiz(1014,"use continuity of a product of rational functions at minus two",1,big"0.1")
exact(1325,"positive inflection abscissa of the unit Gaussian from its second Hermite polynomial",1)
quiz(1329,"self-power derivative by symmetric high precision differences",let h=big"1e-23"
    (exp((3+h)*log(3+h))-exp((3-h)*log(3-h)))/(2h)
end)
quiz(1330,"select the smooth branch of an absolute radical at three",big(1)/4)
oracle(1422,"compare direct and mixed travel times via the stationary angle",
    [sqrt(big(5))/2,(1+sqrt(big(2)))/3,big(1)/2])
oracle(1440,"square a damped linear envelope and optimize its logarithm",inv(sqrt(2exp(big(1)))))
oracle(1469,"recover a common exponential rate from total time at risk",big(3)/(3+2+4))
quiz(1474,"minimum enclosing perimeter at fixed area by the isoperimetric rectangle bound",4sqrt(big(4)))
quiz(2002,"upper semicircle area by halving the area of a disk",25big(pi)/2)
quiz(2004,"combine a constant strip and a rising trapezoid",3*3+(3+21)*3)
quiz(2113,"integrate a two-scale Gaussian mixture by combining series coefficients",
    sum((-1)^k*(big(2)^k+1)*big(3)^(2k+1)/(2*(2k+1)*factorial(big(k))) for k in 0:150))
quiz(2270,"integrate a difference of logistic marginal rates by logarithmic primitives",
    100+10*(log(big(2))-log1p(exp(big(-10))))-big"2.5"*(log(big(2))-log1p(exp(big(-20)))))
quiz(2300,"reflect the two branches at a fractional-power cusp",2big(3)/5;atol=1e-10)
quiz(2316,"cancel opposite ordinates by half-period reflection",0)
intquiz(2321,"scale the average by pulling a constant through the integral",10^4)
oracle(2341,"signed area moment of a disk after removing a tangent circular hole",-big(1)/3,1e-10)
quiz(2342,"centroid of a parabolic segment from horizontal strips",4big(2)/5;atol=1e-9)
quiz(2343,"scale the centroid of a semicircle by the horizontal semiaxis",big(8)/(3big(pi));atol=1e-9)
let a=big(3)/4, r=sqrt(big(7))/4
    quiz(2347,"divide the first moment of a circular segment by sector minus triangle area",
        2r^3/(3*(acos(a)-a*r));atol=1e-9)
end
quiz(2348,"centroid height by integrating half the squared cosine over the base",big(pi)/8;atol=1e-9)
quiz(2350,"recover the balance point from integer coin masses and diameter differences",
    big(205*2500+120*5000+250*2268)/(2000*(2500+5000+2268+5670)))
let k=big(294)/649
    oracle(2364,"parabolic suspension cable length via a hyperbolic change of variable",
        649*(hypot(1,k)+asinh(k)/k),1e-10)
end
oracle(2368,"collapse a third harmonic parametrization to a rectified sine speed",6*4)
quiz(2379,"arc of a semicubical parabola by an affine radical substitution",
    8*(10sqrt(big(10))-1)/27)
quiz(2380,"length of a logarithmic pursuit curve on an exponential parameter grid",
    smooth_area(t->hypot(exp(t),2exp(2t)-1),-log(big(10)),log(big(2)));atol=1e-10)
quiz(2389,"sum four astroid quadrants after reducing speed to a double angle",4big(3)/2)
quiz(2390,"reparametrize a fractional power arc by a cubic coordinate",
    smooth_area(u->hypot(2u/3,3u^2*(u^3-1)/4),cbrt(big(3)),cbrt(big(9))))
oracle(2415,"convert a square frustum capacity into fluid ounces using similar pyramids",
    big(19)/12*(100+150+225)/16*128/231)
quiz(2428,"invert a linear glass radius by subtracting similar cone volumes",
    5*(cbrt(27+270/big(pi))-3))
quiz(2432,"invert the integrated logarithmic glass profile by a monotone log coordinate",
    exp(root(t->exp(t)*((1+t)^2+1)-2-450/big(pi),2,3))-1;atol=1e-10)
quiz(2441,"recover a washer volume from shells between a cubic and its chord",4big(pi)/15;atol=1e-9)
quiz(2469,"surface of a sine arch reduced to a hyperbolic primitive",
    2big(pi)*(sqrt(big(2))+asinh(big"1.0")))
quiz(2470,"surface of a square root graph parametrized by the radius",
    big(pi)*(17sqrt(big(17))-1)/6)
quiz(2474,"surface of revolution of an astroid by a fifth power boundary term",12big(pi)/5)

# Universalia closure. Work in MPFR or exact integers, separately from the
# compiler, the sampled grid implementation and the browser evaluator.
let p=big(pi), s=sqrt(big(2))
    oracle(33,"distinguish power binding, grouped base and exponent juxtaposition",
        [2exp(2p*log(p)),p*p,exp(2p*log(2p)),2exp(2p*log(p))],1e-10)
    oracle(34,"separate a perfect square and an irrational radical",[2,root(y->y*y-5,2,3)])
    oracle(35,"invert exponentials and half powers with positive real arguments",
        [exp(big(1))^2,root(y->exp(y)-10,2,3),10,root(y->y*y-10,3,4)])
    quiz(55,"include the initial term of a finite halving process",2-inv(big(16)))
    quiz(56,"track signs of two negative differences",inv(big(2)))
    quiz(73,"extract a square factor before taking the principal root",2sqrt(big(5)))
    quiz(78,"resolve division followed by explicit multiplication",big(16))
    exact(79,"integer division with a juxtaposed denominator",1)
    oracle(87,"retrieve an earlier radical after another name is assigned",root(y->y*y-2,1,2))
    exact(101,"pick the middle coordinate after destructuring a triple",sum(1:3)÷3)
    intquiz(171,"sum all bit weights including the units bit",0x7ff |> Int)
    exact(176,"evaluate negation on the boolean unit",1==0)
    # One ulp separates the rounded sum and the rounded rational.
    delta=BigFloat(Float64(BigFloat(0.1)+BigFloat(0.2)))-BigFloat(0.3)
    exact(177,"compare strict and relative equality after decimal addition",[delta==0,delta<big"1e-9"])
    exact(189,"test membership in the exterior of a closed interval",abs(18-5)>7)
    exact(224,"compare scaling a vector with adding its reversal",[i==1 ? 2j : 4 for i in 1:2,j in 1:3])
    oracle(261,"map a periodic function over a nonuniform grid with a repeated abscissa",
        [cos(p/2-x) for x in (1,1,3,4,7)])
    exact(263,"preserve repeated entries during elementwise squaring",[sum(1:2:2n-1) for n in (1,1,3,4,7)])
    exact(264,"pair two tuples by broadcast without concatenation",[n*(n+1) for n in 1:3])
    exact(265,"replicate a scalar across a tuple operand",collect(2:2:6))
    oracle(270,"resolve special-angle sines by lengths in isosceles and equilateral triangles",
        [0,big(1)/2,inv(s),sqrt(big(3))/2,1])
    oracle(290,"identify both vertical extrema of a unit circle by their angles",[p/2,2p-p/2])
    exact(299,"locate the zero balance of a decreasing arithmetic sequence",200-sum(fill(10,20)))
    oracle(306,"recover the nominal final grid point despite binary step rounding",[big(k)/5 for k in 1:3])
    exact(309,"expand each sample within a run",[cld(i,2) for i in 1:6])
    exact(310,"tile a complete period without duplicating adjacent samples",[mod1(i,3) for i in 1:6])
    exact(311,"partition the decimal digits by parity",2collect(0:4))
    exact(323,"find multiples in a half-open integer search by quotient bounds",7collect(cld(71,7):fld(100,7)))
    oracle(364,"measure room temperature as a fraction of the freezing-to-boiling interval",big(100)*40/180)
    oracle(410,"compose exponential, sine and logarithm by direct and piped application",
        fill(exp(cos(p/2-log(big(3)))),2))
    oracle(450,"recover a stellar density at the naked-eye threshold from a decimal log scale",
        exp(log(big(10))*big(-9124)/10000))
    quiz(453,"integrate predicted magnitude-ten density over the full celestial sphere",
        4p*(180/p)^2*exp(big"0.91"*log(big(10))),10;atol=1e-9)
    quiz(515,"iterate the cosine contraction to its fixed point",foldl((x,_)->cos(x),1:320;init=big"0.0"),big".25")
    intquiz(727,"aggregate counts of roots with their multiplicities",2*2+4+1)
    exact(738,"represent a sparse even quartic with explicit absent powers",interpolate_values([3+5k^2+7k^4 for k in 0:4]))
    exact(744,"recover the identity indeterminate by its values at zero and one",interpolate_values([0,1]))
    exact(746,"build a quadratic in the polynomial ring from a scalar and monomials",interpolate_values([3,12,31]))
    exact(770,"reconstruct a quintic whose derivative shares a root",interpolate_values([(k-3)^2*(k^3-8k^2+17k-10) for k in 0:5]))
    oracle(904,"convert the central angle subtending one radius into degrees",360/(2p))
    exact(926,"compare reciprocal ratios in opposite order",[ldexp(1.0,1),ldexp(1.0,-1)])
    oracle(933,"obtain the central angles of regular hexagons and octagons",[2p/6,2p/8])
    oracle(935,"recover a nonintegral logarithm by exponent inversion",root(y->big(5)^y-100,2,3))
    exact(947,"select even squares using parity before squaring",[4k^2 for k in 1:5])
    oracle(972,"evaluate normalized sine away from its removable singularity",cos(p/2-1))
    oracle(982,"generate decimal perturbations in descending magnitude",exp.(-collect(1:8)*log(big(10))))
    quiz(1122,"distinguish a punctured rational value from its continuous extension",big"4.00001";atol=2e-12)
    quiz(1133,"reduce an iterated trigonometric phase modulo a full turn",1)
    oracle(1168,"resolve an initial velocity onto equal perpendicular components",sqrt(big(20000)))
    let c=Float64(p/4),h=1e-16
        rounded(x)=Float64(sin(BigFloat(x)))
        step=Float64(BigFloat(c)+BigFloat(h))
        quiz(1336,"measure cancellation in a one-ulp forward perturbation of sine",
            abs(Float64(cos(BigFloat(c)))-(rounded(step)-rounded(c))/h))
    end
    quiz(1335,"compare the tiny-angle quotient at the origin with its derivative",1-Float64(sin(BigFloat(1e-16)))/1e-16)
    oracle(1420,"derive the switch point for two travel speeds by similar triangles",10-5/sqrt(big(8)))
    oracle(1439,"maximize a Gaussian-weighted radius via its squared argument",inv(s))
    oracle(1463,"resolve a sum of projected rectangular areas at forty-five degrees",50*(1+s))
    oracle(1643,"normalize signed truncation bias by the linearized cube",big(-300)/103)
    quiz(2007,"sum the area of two triangles and a semicircle",4+p/2)
    oracle(2096,"recover the integral of tangent by a logarithmic endpoint ratio",log(s))
    quiz(2114,"integrate the Gaussian by its entire power series",
        sum((-1)^n*big(3)^(2n+1)/((2n+1)*factorial(big(n))) for n in 0:160))
    quiz(2308,"normalize the arcsine density using a squared-sine change of variables",1)
    oracle(2399,"convert a tapered cup volume into customary fluid units",
        p*big(19)/12*(10^2+10*15+15^2)/64*128/231)
    oracle(2624,"normalize susceptible and infectious counts with no removals",
        [1-inv(big(790001)),inv(big(790001)),0])
    oracle(2899,"distinguish doubled rounded quarter turns from an irrational half turn",p-BigFloat(Float64(p)),1e-30)
    oracle(2905,"compare the two factors and product of a modulated square root",[cos(p/2-1),1,cos(p/2-1)])
    exact(2921,"preserve row order in a rectangular matrix literal",[3(i-1)+j for i in 1:3,j in 1:3])
    exact(2927,"reconstruct a strided range from its midpoint offsets",collect(5:10:55))
    oracle(2929,"partition a half turn with a length keyword",[p*k/4 for k in 0:4])
    oracle(2935,"broadcast a fixed logarithm base over positive arguments",[root(y->big(5)^y-k,-1,1) for k in 1:3])
end

# Independent function images. Use geometric identities, divided differences,
# power series, or integration of the defining rate, on the displayed inputs.
let p=big(pi), h=big"0.5", s=sqrt(big(2)), e=exp(big(1))
    exact(351,"recover the decimal expansion by textual place order",[Int(c-'0') for c in string(4137894711755804)])
    exact(352,"weight alternating decimal places from the right",
        [Int(c-'0')*(1+isodd(i)) for (i,c) in enumerate(string(4137894711755804))])
    oracle(360,"compare an oscillation, centered quadratic and radical on one input",[sin(p/2-h),-h*h,1/s])
    exact(369,"select the positive branch of piecewise magnitude",sqrt(h*h))
    exact(370,"project a value onto a closed lower ray",max(10,h))
    exact(371,"evaluate a base fee below the included usage limit",11+max(0,h-5)*7/2)
    oracle(375,"integrate the drag-limited path slope over a short horizontal displacement",
        smooth_area(x->1-big"9.8"*x/(100s*(100s-x/2)),zero(h),h))
    exact(385,"capture two global coefficients in a linear function",(3+5)/2)
    exact(388,"verify the identity map from omitted slope and offset",h)
    exact(390,"override both affine keywords and isolate the new intercept",2)
    oracle(394,"compare rectangle area, cylinder volume and cone area at fixed dimensions",
        [h,p/4,p*(1+sqrt(big(5)))/4])
    exact(401,"translate the vertex of a quadratic before evaluation",[(h-1)^2-1,(h-4)^2-1])
    exact(424,"clip the positive part of a signed input",(h-abs(h))/2)
    oracle(426,"evaluate the standard Gaussian density from its log likelihood",exp(-(h*h+log(2p))/2))
    exact(432,"complete a rectangle with a positional default",sum(fill(h,5)))
    exact(438,"saturate a scalar below the lower clamp endpoint",min(3h,max(h,2h)))
    exact(557,"recover the squared length of a vector with unit first coordinate",big"1.25")
    exact(653,"evaluate an even height polynomial by factoring its two zeros",(10-4h)*(10+4h))
    exact(786,"extract the polynomial denominator from a symbolic product",interpolate_values([k*k-9 for k in 0:2]))
    oracle(838,"compare cubic saturation against quadratic growth",big(100)/161)
    exact(938,"compute a projectile position as an initial value plus integrated velocity",2+h*(100-8))
    exact(941,"vary the affine parameters across consecutive calls without leaking defaults",5*(1+2))
    exact(942,"subtract an offset from the square stored in a local block",big(-11)/4)
    oracle(1098,"collapse the product of reciprocal change-of-base factors",10)
    oracle(1159,"compare two billing plans before their crossover",[big(47875)/1000,31])
    oracle(1162,"integrate constant vertical acceleration with flight time from horizontal speed",h-16*(h/(100s))^2)
    oracle(1163,"integrate the velocity ratio for unit linear resistance",
        smooth_area(x->1-32x/(100s*(100s-x)),zero(h),h))
    oracle(1179,"locate the negative quintic zero after combining its geometric polynomial",
        [-root(t->t^2*(1+t)*(1+t^2)-1,0,1)])
    oracle(1180,"separate both exponential intersections around the logarithmic stationary point",
        [root(x->x-5log(x),1,5),root(x->x-5log(x),5,20)])
    oracle(1201,"integrate an exponentially decaying velocity with terminal drift",
        smooth_area(t->422exp(-t)-32,zero(h),h))
    exact(1216,"evaluate a symmetric dead zone between two transition points",max(0,h-1)-max(0,-1-h))
    exact(1218,"identify a hidden square in a seventh-degree polynomial",h^7-(127h-1)^2)
    oracle(1220,"evaluate a punctured oscillation away from the continuous extension",sin(big(1))*cos(big(1)))
    oracle(1361,"factor the exponential out of a derivative to locate every stationary point",[0,2])
    gcrit=root(t->t*(t*(t+3)-1)-1,0,1)
    oracle(1365,"solve a cubic after removing the positive exponential derivative factor",[gcrit])
    oracle(1366,"compare a stationary value and endpoints of an exponentially weighted cubic",
        [0,(1-3gcrit^2)*exp(gcrit),6e^2])
    oracle(1367,"identify the positive stationary point of a weighted quadratic with the golden ratio",[2/(1+sqrt(big(5)))])
    oracle(1372,"recover the Gaussian mean-value abscissa by inverting the logarithm of the slope",
        [root(x->log(x)-x^2/2-log1p(-inv(sqrt(e))),h/10,1)])
    oracle(1399,"split an arched window into a rectangular part and a half disk",h+p/32)
    oracle(1400,"recover frame height by subtracting a diameter and a half circumference",10-(2+p)/8)
    oracle(1441,"unroll the cylinder wall and add both end disks",3p)
    oracle(1442,"deduce height from fixed volume and half-unit radius",1420/p)
    oracle(1468,"combine three exponential waiting-time terms in log space",exp(-3log(big(2))-9h))
    oracle(1521,"find both changes of curvature of a decaying quadratic by completing the square",[2-s,2+s])
    oracle(1523,"factor the stationary polynomial and retain its even zero only once",[0,big(3)/5,1])
    oracle(1538,"reduce a trigonometric mixture to a polynomial in sine",let u=sin(big(1));1+13u-16u^3 end)
    oracle(1549,"evaluate a sixth-degree profile in the shifted basis at one half",big(63)/40)
    quiz(1558,"retain a tangency in the derivative before selecting the first critical point",0)
    oracle(1583,"recover all four roots by factoring into quadratic pairs",[1,2,4,6])
    d(x)=sum(prod(x-b for b in (1,2,4,6) if b!=a) for a in (1,2,4,6))
    oracle(1584,"isolate three interlacing derivative roots by Rolle intervals",[root(d,a,b) for (a,b) in ((1,2),(2,4),(4,6))])
    oracle(1689,"compare exchanging base and exponent at a fractional argument",inv(big(32))-sqrt(big(5)))
    oracle(1755,"simplify divided differences of a reciprocal into products of inverse endpoints",
        [big(6)/5,-2,big(-4)/3,big(-20)/17])
    exact(1763,"recover the derivative of collinear samples from three-point interpolation",(3-2)/(3h-h))
    exact(1827,"evaluate the signed squared-radius residual inside a circle",-(4-5h*h))
    oracle(1836,"select the least ordinate of the folium by its negative parameter",
        root(t->t^3-6t+1,-4,-2)*h)
    oracle(1849,"sum Euclidean distances to two foci by squared half-grid lengths",(sqrt(big(5))+sqrt(big(8)))/2)
    exact(1890,"propagate a fixed aspect ratio along an affine growth law",3+6h)
    exact(2033,"compute a signed correction from successive estimates",-(1-h))
    exact(2035,"rescale an estimate change by a nonintegral multiplier",-3h^2)
    oracle(2060,"integrate a quadratic-phase oscillation via the Fresnel series",
        sum((-1)^k*h^(4k+3)/((4k+3)*factorial(big(2k+1))) for k in 0:30))
    norm=2p*sum(inv(big(4)^k*factorial(big(k))^2) for k in 0:35)
    oracle(2098,"normalize a circular density by the constant Fourier coefficient",exp(cos(h))/norm)
    oracle(2099,"integrate the even circular density from its symmetry point",h+smooth_area(t->exp(cos(t)),zero(h),h)/norm)
    oracle(2215,"center the line-parabola intersection equation at negative one",[-1-sqrt(big(3)),-1+sqrt(big(3))])
    oracle(2216,"use two thirds of the circumscribed rectangle for a parabolic segment",4sqrt(big(3)))
    let a=root(t->t-4log(t),1,2),b=root(t->t-4log(t),8,10)
        oracle(2227,"eliminate exponentials at both endpoints of a quartic lens",
            (b/5-1)*b^4-(a/5-1)*a^4,1e-9)
    end
    let u=root(t->sin(t)/t-h,1,3)
        oracle(2229,"subtract the triangle below a sine lobe at a nonzero intersection",1-cos(u)-u^2/4)
    end
    quiz(2259,"integrate a lens formed by two opposing parabolas",10sqrt(big(10))/3)
    quiz(2261,"compute a circular segment from central angle and oriented triangle",
        (acos(big(-3)/5)-big(4)/5)/2;atol=1e-9)
    quiz(2262,"split a capped ramp above a parabola at its corner",big(3)/2-big(2)/3)
    quiz(2268,"convert a parabolic steel plate segment to weight after cubic unit conversion",
        big(140)*35*2/3*5*7850*22/10*(big(10)/393)^3;atol=1e-9)
    oracle(2362,"solve the catenary sag condition in the reciprocal scale",39/root(t->78sinh(t/2)^2-118t,2,4))
    oracle(2369,"integrate elliptical speed after the tangent substitution",
        smooth_area(u->sqrt(u^2+4)/(1+u^2)^(3h),zero(h),tan(h)))
    oracle(2384,"evaluate a tractrix abscissa via inverse hyperbolic cosine",acosh(big"2.0")-sqrt(big(3))/2)
    let r=sqrt(big(52)^2-39^2)/2
        oracle(2410,"recover a vessel chord and radius by the Pythagorean theorem",[2r,r])
    end
    let u=log1p(h)
        oracle(2427,"compare capacities of a conical and a logarithmic vessel at one fill level",
            [big"3.1",2+u,p*5*(big"3.1"^3-27)/3,p*((1+h)*((1+u)^2+1)-2)])
    end
    let x=(sqrt(1+2s)-1)/2
        oracle(2445,"project an intersection onto the normal to an inclined revolution axis",[h*h,x,s*x-h])
    end
    oracle(2482,"evaluate adjacent Legendre modes by the three-term recurrence",let u=h,v=(3h^2-1)/2
        w=(5h*v-2u)/3;[w,(7h*w-3v)/4]
    end)
    let a=sqrt((15-2sqrt(big(30)))/35),b=sqrt((15+2sqrt(big(30)))/35)
        oracle(2483,"solve the biquadratic for the four Gauss-Legendre nodes",[-b,-a,a,b])
    end
    oracle(2634,"assemble position and velocity in planar phase space",[0,0,100s,100s])
    oracle(2897,"evaluate the product of a linear ramp and exponential at half scale",sqrt(e))
    oracle(2898,"reduce a local trigonometric power sum by the double-angle identity",let z=(1-cos(big(1)))/2; z*(1-z^3)/(1-z) end)
    oracle(2901,"recover helical coordinates from complex rotation and height",let z=exp(im*h);[imag(z),real(z),h] end)
    oracle(2908,"use the same abscissa on a unit semicircle and an overridden radius",
        [sqrt(big(3))/2,sqrt(big(399))/2])
end

# Compare every coordinate, including interval endpoints. Complex rotation,
# factorizations and closed forms are independent of real callback execution.
function imagegrid(f,a,b,n=17)
    rows=[collect(f(t)) for t in range(BigFloat(a),BigFloat(b),length=n)]
    permutedims(reduce(hcat,rows))
end
let p=big(pi), s=sqrt(big(2))
    oracle(470,"sample the quadratic cosine approximant using its factored zeros",
        imagegrid(t->(t,(s+t)*(s-t)/2),-3,3))
    oracle(472,"evaluate a reciprocal quadratic from a complex modulus",
        imagegrid(t->(t,inv(abs2(1+im*t))),-3,3))
    oracle(473,"recover the Gaussian profile as a reciprocal square root",
        imagegrid(t->(t,inv(sqrt(exp(t*t)))),-2,2))
    oracle(475,"reflect the sampling axis across the half-unit point with named parameters",
        imagegrid(t->(t,1-t),-1,2))
    oracle(481,"resolve the ordinates of a regular nonagon with its closing point",
        imagegrid(t->(t,imag(exp(im*t))),0,2p,10))
    oracle(486,"swap axes of the monotone inverse sine branch",
        imagegrid(t->(cos(p/2-t),t),-p/2,p/2,100))
    oracle(499,"verify a full circular path with equal aspect using the complex exponential",
        imagegrid(t->reim(exp(im*t)),0,2p,100))
    oracle(505,"trace the cubic coordinate against the sine remainder",
        imagegrid(t->(t*t*t,t-cos(p/2-t)),-p/2,p/2))
    oracle(506,"reduce rolling circle coordinates to astroid powers by triple angles",
        imagegrid(t->(cos(t)^3,sin(t)^3),0,6p))
    oracle(538,"assemble the tent profile from positive parts of shifted ramps",
        imagegrid(t->(t,max(t+1,0)-2max(t,0)+max(t-1,0)),-2,2))
    oracle(590,"integrate one minus cosine along three cycloidal arches",
        imagegrid(t->(t,t-imag(exp(im*t))),0,6p))
    oracle(784,"sample a rational graph by partial fractions away from both poles",
        imagegrid(t->(t,t-4+big(2)/3/(t-3)+big(40)/3/(t+3)),-10,10))
    oracle(890,"resolve a superposition of odd Fourier modes with independent amplitudes",
        imagegrid(t->(t,1+imag(2exp(6p*im*t)+4exp(10p*im*t))),0,1))
    oracle(903,"calculate refraction angles from the tangent of the transmitted ray",
        imagegrid(t->(t,p+2t-4atan(3sin(t)/sqrt(16-9sin(t)^2))),0,p/2))
    oracle(955,"recover a damped oscillation from a complex exponent",
        imagegrid(t->(t,imag(exp((im-1/p)*t))),0,2p))
    oracle(1013,"compare a product of rational maps with its combined quotient",
        imagegrid(t->(t,t^3/(t^3+t^2+4t+4)),-3,big"-1.25"))
    oracle(1069,"sample the derivative of a positive self-power by high precision differences",
        imagegrid(t->let h=big"1e-24"; (t,((t+h)^(t+h)-(t-h)^(t-h))/(2h)) end,big".01",1))
    oracle(1136,"recover a three-to-four Lissajous path from powers of one rotation",
        imagegrid(t->let z=exp(t*im); (real(z^3),2imag(z^4)) end,0,4p))
    oracle(1185,"evaluate a fractional power of a square on both real half axes",
        imagegrid(t->(t,cbrt(t)^2),-2,2))
    oracle(1260,"reconstruct piecewise motion by accumulating independent time intervals",
        imagegrid(t->(t,60min(t,3)+30clamp(t-3,0,1//2)+75clamp(t-big"3.5",0,1//2)+60max(t-big"4.5",0)),0,6))
    oracle(1393,"resolve rectangular areas as the deficit from the optimal square",
        imagegrid(t->(t,25-(t-5)^2),0,10))
    oracle(1419,"compare travel times with Euclidean lengths scaled by transit speed",
        imagegrid(t->(t,(t+3hypot(10-t,5))/30),0,10))
    oracle(1438,"compare derivative samples of a Gaussian-weighted radius via symmetric differences",
        imagegrid(t->let h=big"1e-22"; (t,((t+h)/exp((t+h)^2)-(t-h)/exp((t-h)^2))/(2h)) end,0,5))
    oracle(1520,"recover both the decaying quadratic and its curvature from a shifted square",
        imagegrid(t->(t,t*t/exp(t),((t-2)^2-2)/exp(t)),0,8))
    oracle(1525,"verify a factored quintic and the polynomial controlling its concavity",
        imagegrid(t->(t,t^3*(t-1)^2,2t*(10t^2-12t+3)),big"-.25",big"1.25"))
    oracle(1528,"compare a Gaussian and its second Hermite component across both inflection points",
        imagegrid(t->(t,inv(sqrt(exp(t^2))),(t-1)*(t+1)/sqrt(exp(t^2))),-3,3))
    oracle(1587,"evaluate a quartic profile from independent linear factors including inter-root gaps",
        imagegrid(t->(t,(t-1)*(t-2)*(t-4)*(t-6)),big".5",big"6.5"))
    oracle(2124,"sample a trigonometric product by a sine harmonic expansion",
        imagegrid(t->(t,sin(2t)/4+sin(4t)/8),0,p))
    oracle(2359,"model a symmetric catenary by opposing exponential profiles",
        imagegrid(t->(t,exp(t/2)+exp(-t/2)),-1,1))
    oracle(2367,"resolve the two rotating components of a parametrized epicycloid",
        imagegrid(t->let z=exp(im*t);reim(3z-z^3) end,0,2p))
    oracle(2467,"recover a cardioid arc from a translated squared unit circle",
        imagegrid(t->reim((1+exp(im*t))^2),0,p))
    oracle(2942,"combine fundamental and second harmonic using sum to product",
        imagegrid(t->(t,2sin(3t/2)*cos(t/2)),0,2p))
end
