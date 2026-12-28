# Hand-derived checks for a subset of real whole cells. No source evaluation.
# Every row checks the full output; errors here measure mathematical accuracy
# independently of the stricter Julia/JS replay agreement.
setprecision(BigFloat,256)
function oracle(index,goal,value,atol=1e-12)
    list=value isa Number ? [value] : value
    println(index,'\t',goal,'\t',join(list,','),'\t',atol)
end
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
v=100sqrt(big(2))
t=-2log1p(-50/v)
oracle(90,"linear drag trajectory by time elimination",100+big"19.6"*(100/v-t))
r=2/(1+2sqrt(big(2)))
oracle(93,"Manning discharge from wetted perimeter",80*cbrt(r^2)*sqrt(big(1)/45))
oracle(96,"two Heron updates as a rational",big(17)/12)
oracle(103,"slope as the coefficient of the interpolating line",big(4)/3)
oracle(254,"tabulate cubes using finite differences",[1,8,27,64,125])
oracle(255,"unreduced terms of a positional polynomial",[1,6,27])
oracle(260,"principal square roots by independent bisection",[root(y->y*y-x,0,4) for x in (1,1,3,4,7)])
oracle(262,"change logarithmic scale using base ten",[big"2.5"*log10(x) for x in (big(1)/5000,big(1)/500,big(1)/50,big(1)/5,big(5),big(50))])
x=[1,1,2,3,5,8,13]
oracle(269,"unbiased sample variance by pair differences",sum((a-b)^2 for a in x,b in x)/big(84))
oracle(300,"recover an arithmetic progression from an interior term",52+sum(fill(10,15-6)))
oracle(322,"sum a filtered progression by pairing its endpoints",7*15*7)
# Magnitude six log count. Evaluate by Horner's rule before converting sr.
q=((big"-0.0003"*6+big"0.0019")*6+big"0.484")*6-big"3.82"
oracle(452,"extrapolate sky density from steradians to square degrees",exp(log(big(10))*q)*129600/big(pi),1e-10)
oracle(847,"continuous interest by repeated growth",[1000*exp(big(i)/100)^20 for i in (2,8)],1e-10)
oracle(853,"radiocarbon age by inverting decay",root(t->exp2(-t/5730)-big"0.1",0,30000),1e-10)
oracle(882,"height by angle subtraction",100*(2-sqrt(big(3))))
oracle(897,"principal arctangent loses quadrant",-big(pi)/4)
oracle(939,"global rebinding at the time of a call",11)
oracle(1314,"Gaussian forward difference versus analytic slope",-exp(big"-0.5"),2e-8)
oracle(1641,"linearization by retaining first two binomial terms",1030)
oracle(1680,"Newton solution and residual for Kepler's equation",[root(x->x-sin(x)/2-big"0.75",1,2),0],2e-9)
oracle(1686,"reciprocal refinement versus exact division",big(5)/4)
oracle(1701,"last two secant iterates versus cosine fixed point",fill(root(x->cos(x)-x,0,1),2),2e-10)
oracle(1770,"evaluate bracketing signs by special angles",[1,-big(pi)/4,inv(sqrt(big(2)))-big(pi)/8])
oracle(1895,"constant second difference of a quadratic sequence",fill(2*24,4))
oracle(1959,"logarithm series and remainder versus log1p",[log1p(big"0.25"),log1p(big"0.25"),0])
oracle(2001,"midpoint rule versus exact semicircle area",[(sqrt(big(7))+sqrt(big(15)))/4,big(pi)/2])
oracle(2250,"signed polygon area by a triangular partition",big(15)/4)
oracle(2382,"chord bound for graph length by Euclidean norm",hypot(big(pi)/2,2))
