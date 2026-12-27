# Independent reference calculations. Each pair is a derivation value and
# a transfer question. Polynomial answers are sampled at five rational inputs.
using LinearAlgebra
function check(n)
    x=Float64(n)
    h=1/x
    t=n*pi/6
    m=2^n
    y=2.0
    for k=1:n
        y -= (y*y-2)/(2*y)
    end
    p(z)=Float64(z)
    poly(f)=[p(f(z)) for z in [-2//1,-1//2,0//1,1//1,3//1]]
    g=[2n,2]
    u=normalize([3.0,4.0])
    f(z)=z^2
    left=sum(f(k//n) for k in 0:n-1)/n
    right=sum(f(k//n) for k in 1:n)/n
    trap(k)=(sum(f(j//k) for j in 0:k-1)+sum(f(j//k) for j in 1:k))/(2k)
    L=1+1/(2x)
    A(z)=log(1+z*z)
    B(z)=exp(z)*(z-1)
    R=n+1
    q=1.0
    for k=1:n
        q+=h*q
    end
    [
        (dot(g,u),dot(g,-u)),
        (f(n-n)+1,poly(z->(z-n)^2+1)),
        (sqrt(x),-sqrt(x)),
        (real(2cis(t)),n*pi/3),
        (((1+1//m)^2-1)*m, (1-(1-1//m)^2)*m),
        (n-2,abs(3n-6)),
        (1//m,1//(2m)),
        (sum(1//2^k for k=0:n-1),2-sum(1//2^k for k=0:n)),
        (2+h,(1-(1-h)^2)/h),
        (3+h^2,((1+h/2)^3-(1-h/2)^3)/h-3),
        (x/2,poly(z->(n//2)^2+n*(z-n//2))),
        (n^2//4,maximum(k*(2n-k) for k=0:2n)),
        (sqrt(n/3),-sqrt(12n)),
        (L,h*h/4/(L+sqrt(1+h))),
        (y,x-(x*x-2)/(2x)),
        (sum(1//factorial(k) for k=0:n),1//factorial(n+1)),
        (left,right-left),
        (n^2,poly(z->n*(n*z)^2)),
        (trap(n),trap(2n)-1//3),
        (A(n)-A(0),A(n)-A(1)),
        (B(n)-B(0),expm1(x)/(x*exp(x))),
        (n^3//2-n^3//3,n*(n//2)-(n//2)^2),
        (1-1//R,1//R-1//(2R)),
        (n*abs(3im*cis(x)),6sin(n/2)),
        (q,abs(2exp(1)-2q))
    ]
end
open(isempty(ARGS) ? "tests/fixtures/mathesis.json" : only(ARGS),"w") do io
    rows=String[]
    for n in 1:6
        values=check(n)
        for (k,(a,b)) in enumerate(values)
            push!(rows,"[$(k-1),$n,$(Float64(a)),$(b isa AbstractVector ? b : Float64(b))]")
        end
    end
    println(io,"[\n",join(rows,",\n"),"\n]")
end
