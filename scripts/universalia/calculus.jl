# Differentiate only a straight-line scalar expression. Evaluate the original
# before the derivative, so cancellation never repairs a hole in its domain.
function differentiate(e,t,fuel)
    (fuel[]-=1)>0 || error("derivative budget")
    e isa Real && return 0
    e isa Symbol && return Int(e===t)
    e isa Expr || error("derivative grammar")
    d(x)=differentiate(x,t,fuel)
    e.head===:block && return d(only(e.args))
    e.head===:call || error("derivative grammar")
    op,params=e.args[1],e.args[2:end]
    a=first(params)
    op in (:+,:-) && return Expr(:call,op,d.(params)...)
    if op===:*
        2<=length(params)<=6 || error("product")
        return Expr(:call,:+,[Expr(:call,:*,[i==j ? d(v) : v for (j,v) in pairs(params)]...) for i in eachindex(params)]...)
    elseif op===:/ && length(params)==2
        b=params[2]
        return :(($(d(a))*$b-$a*$(d(b)))/($b^2))
    elseif op===:^ && length(params)==2
        b=params[2]
        if !(b isa Int && 1<=b<=16)
            # Real logarithmic differentiation requires a strictly positive base.
            return :(($a^$b)*($(d(b))*log($a)+$b*$(d(a))/$a))
        end
        b==1 && return d(a)
        return :($b * $a ^ $(b-1) * $(d(a)))
    end
    length(params)==1 || error("derivative arity")
    u=op===:sin ? :(cos($a)) : op===:cos ? :(-sin($a)) :
      op===:exp ? :(exp($a)) : op===:log ? :(1/$a) :
      op===:sqrt ? :(0.5/sqrt($a)) : op===:tan ? :(1/cos($a)^2) :
      op===:sinh ? :(cosh($a)) : op===:cosh ? :(sinh($a)) :
      op===:atan ? :(1/(1+$a^2)) : op===:abs ? :($a/abs($a)) : error("derivative operation")
    :($u * $(d(a)))
end
function slope(name,order,x,vars,defs,budget,depth)
    name isa Symbol && order in (1,2) && x isa Union{Int,Float64} || error("derivative")
    if haskey(defs,name)
        params,body,called,scope,lexical=defs[name]
        t=only(params)
        called[]=true
    else
        haskey(functions,string(name)) || error("unknown derivative")
        t=Symbol("#argument")
        body=Expr(:call,name,t)
        scope,lexical=vars,defs
    end
    args=merge(scope,Env(t=>x))
    fuel=Ref(128)
    for _ in 1:order
        next=differentiate(body,t,fuel)
        interpret(body,args,copy(lexical),budget,depth+1) isa Union{Int,Float64} || error("non scalar")
        body=next
    end
    interpret(body,args,copy(lexical),budget,depth+1)
end

# A scalar start carries no existence or uniqueness guarantee. Stop only
# after a small step and residual, or when a zero is represented exactly.
function secant(fn,start)
    start isa Union{Int,Float64} && abs(start)<=10^6 || error("start")
    a=float(start)
    fa=fn(a)
    iszero(fa) && return a
    b=a+ldexp(max(1,abs(a)),-16)
    tol=1e-10*min(1,abs(fa))
    for _ in 1:32
        abs(b)<=10^6 || error("iterate")
        fb=fn(b)
        (iszero(fb) || (abs(b-a)<=1e-12*max(1,abs(b)) && abs(fb)<=tol)) && return b
        fa!=fb || error("flat secant")
        a,b,fa=b,b-(b-a)*fb/(fb-fa),fb
    end
    error("unconverged")
end

# A sign change only brackets a zero under continuity. In addition to
# contraction require a small residual. A pole must not yield a success.
function bracket(fn,interval)
    interval isa Real && return secant(fn,interval)
    interval isa Tuple && length(interval)==2 || error("interval")
    a,b=interval
    all(x->x isa Union{Int,Float64} && abs(x)<=10^6,interval) && a<b || error("interval")
    l,r=float(a),float(b)
    fl,fr=fn(l),fn(r)
    iszero(fl) && return l
    iszero(fr) && return r
    signbit(fl)!=signbit(fr) || error("no bracket")
    tol=1e-10 * min(1,abs(fl),abs(fr))
    for _ in 1:80
        mid=l+(r-l)/2
        y=fn(mid)
        (iszero(y) || (r-l<=8eps()*max(1,abs(mid)) && abs(y)<=tol)) && return mid
        mid in (l,r) && break
        if signbit(y)==signbit(fl)
            l=mid
        else
            r=mid
        end
    end
    error("unconverged")
end

function derivative_name(fn)
    fn isa Expr || return nothing
    if fn.head===Symbol("'") && length(fn.args)==1
        f=only(fn.args)
        f isa Symbol && return (f,1)
        f isa Expr && f.head===Symbol("'") && length(f.args)==1 && only(f.args) isa Symbol && return (only(f.args),2)
    elseif fn.head===:call && length(fn.args) in (2,3) && first(fn.args)===:D && fn.args[2] isa Symbol
        order=length(fn.args)==2 ? 1 : fn.args[3]
        order isa Int && order in (1,2) && return (fn.args[2],order)
    end
    nothing
end

# Only a terminal numeric question with an actual computation qualifies.
# The value is recomputed by the browser. Preserve the Julia dispatch of
# numericq(::Int) vs numericq(::Real) as an explicit tolerance in the IR.
function question!(ast)
    lastnode=ast
    while lastnode isa Expr && lastnode.head in (:toplevel,:block,:let)
        lastnode=last(lastnode.args)
    end
    lastnode isa Expr && lastnode.head===:call && first(lastnode.args)===:numericq || return
    length(lastnode.args) in (2,3) || error("question arity")
    computes(e)=e isa Expr && ((e.head===:call && first(e.args)!==:numericq) ||
        e.head in (:ref,:comprehension,:slope,:.) || any(computes,e.args))
    computes(ast) || error("literal key")
    lastnode.head=:question
    popfirst!(lastnode.args)
end
