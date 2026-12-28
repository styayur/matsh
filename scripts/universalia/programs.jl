# Closed interpreter for mathematical values. Parsed Exprs are data only.
# No dynamic function resolution, macro expansion, source execution or package loading.
using Base64, Random
include("calculus.jl")
include("chapter.jl")
include("polynomial.jl")
include("outputs.jl")
const functions=Dict("+"=>+, "-"=>-, "*"=>*, "/"=>/, "^"=>^, "abs"=>abs, "sqrt"=>sqrt,
    "sin"=>sin,"cos"=>cos,"tan"=>tan,"exp"=>exp,"log"=>log,"log10"=>log10,
    "asin"=>asin,"acos"=>acos,"atan"=>atan,"sinh"=>sinh,"cosh"=>cosh,"tanh"=>tanh,
    "round"=>round,"zero"=>zero,"one"=>one,"identity"=>identity,"factorial"=>factorial,"floor"=>floor,"ceil"=>ceil,"max"=>max,"min"=>min,"sign"=>sign,"!"=>!,
    "sind"=>sind,"cosd"=>cosd,"tand"=>tand,"sinpi"=>sinpi,"cospi"=>cospi,
    "log2"=>log2,"log1p"=>log1p,"expm1"=>expm1,"exp2"=>exp2,"cbrt"=>cbrt,
    "iszero"=>iszero,"div"=>div,"abs2"=>abs2,"hypot"=>hypot,"rem"=>rem,"isodd"=>isodd,"iseven"=>iseven,
    "rad2deg"=>rad2deg,"deg2rad"=>deg2rad,
    "<"=>(<),">"=>(>),"<="=>(<=),">="=>(>=),"=="=>(==),"!="=>(!=))
const reductions=Dict("sum"=>sum,"prod"=>prod,"length"=>length,"minimum"=>minimum,"maximum"=>maximum,
    "collect"=>collect,"reverse"=>reverse,"first"=>first,"last"=>last)
const Env=Dict{Symbol,Any}
check(x::Union{Int,Float64,Bool})=isfinite(x)&&abs(big(x))<=2^52 ? x : error("value")
check(x::Union{Tuple,AbstractVector,AbstractMatrix})=1<=length(x)<=256 ? (foreach(check,x);x) : error("size")
function encode(x)
    x isa Poly && return encode(x.c)
    x isa AbstractMatrix && return encode([collect(r) for r in eachrow(x)])
    x isa Symbol && return "\"$(string(x))\""
    x isa Expr && return "[\"$(x.head)\","*join(encode.(x.args),",")*"]"
    x isa Union{Tuple,AbstractVector} && return "["*join(encode.(x),",")*"]"
    return string(check(x))
end
function clean(x,d=0)
    d<24 || error("depth")
    if x isa Expr
        if x.head===:macrocall && length(x.args)==3 && x.args[1] in (Symbol("@syms"),Symbol("@variables"))
            var=x.args[3]
            var isa Expr && var.head===:(::) && var.args[2]===:real && (var=var.args[1])
            var isa Symbol || error("symbolic declaration")
            return Expr(:(=),clean(var,d+1),Expr(:call,:variable))
        elseif x.head===:call && first(x.args)===:plotif && length(x.args)==5
            return curve(Expr(:call,:plot,Expr(:vect,x.args[2:3]...),x.args[4:5]...),d)
        elseif x.head===:call && first(x.args)===:plot
            return curve(x,d)
        elseif x.head===:do && length(x.args)==2 && x.args[1] isa Expr && x.args[1].head===:call && x.args[1].args[1]===:plot
            param,body=x.args[2].args
            return curve(Expr(:call,:plot,Expr(:->,only(param.args),body),x.args[1].args[2:end]...),d)
        elseif x.head===:call && length(x.args)==3 && x.args[1]===:|> && x.args[3] isa Symbol && haskey(functions,string(x.args[3]))
            return clean(Expr(:call,x.args[3],x.args[2]),d+1)
        elseif x.head===:call && length(x.args)==3 && first(x.args)===:repeat
            kw,a=x.args[2],x.args[3]
            if kw isa Expr && kw.head===:parameters
                kw=only(kw.args)
            else
                a,kw=kw,a
            end
            kw isa Expr && kw.head===:kw && kw.args[1] in (:inner,:outer) || error("repeat keyword")
            return Expr(kw.args[1]===:inner ? :repeatinner : :repeatouter,clean(a,d+1),clean(kw.args[2],d+1))
        elseif x.head===:call && length(x.args)==2 && derivative_name(x.args[1])!==nothing
            name,order=derivative_name(x.args[1])
            return Expr(:slope,clean(name,d+1),order,clean(x.args[2],d+1))
        elseif x.head===:call && length(x.args)>=2 && x.args[1] in (:find_zero,:find_zeros,:quadgk) && derivative_name(x.args[2])!==nothing
            name,order=derivative_name(x.args[2])
            param=Symbol("#slope")
            return Expr(:call,x.args[1],Expr(:->,param,Expr(:slope,clean(name,d+1),order,param)),[clean(a,d+1) for a in x.args[3:end]]...)
        elseif x.head===:let && length(x.args)==2 && x.args[1] isa Expr && isempty(x.args[1].args)
            return Expr(:let,clean(x.args[2],d+1))
        elseif x.head===:(=) && first(x.args) isa Expr && first(x.args).head===:call && any(isoption,first(x.args).args)
            return signature(x,d)
        elseif x.head===:function && length(x.args)==2 && x.args[1] isa Expr && x.args[1].head===:call
            return clean(Expr(:(=),x.args...),d+1)
        elseif x.head===:(=) && x.args[1] isa Symbol && x.args[2] isa Expr && x.args[2].head===:->
            # A named, non-escaping, single-parameter closure.
            param,body=x.args[2].args
            param isa Symbol || error("lambda parameter")
            return clean(Expr(:(=),Expr(:call,x.args[1],param),body),d+1)
        elseif x.head===:call && length(x.args)==4 && x.args[1]===:range
            kw=x.args[end]
            if kw isa Expr && kw.head===:kw && kw.args[1]===:length
                return clean(Expr(:call,:range,x.args[2:3]...,kw.args[2]),d+1)
            end
        end
        if x.head===:call && any(isoption,x.args)
            return calloptions(x,d)
        end
        x.head in (:toplevel,:block,:call,:(=),:tuple,:vect,:ref,:if,:.,:comprehension,:generator,:filter,:&&,:||,:comparison,:let,:for,:vcat,:row,:hcat,:->)||error("grammar "*string(x.head))
        if x.head===:call && length(x.args)==3 && first(x.args)===:|> && last(x.args)===:collect
            return Expr(:call,:collect,clean(x.args[2],d+1))
        end
        args=[clean(a,d+1) for a in x.args if !(a isa LineNumberNode)]
        isempty(args)&&error("empty")
        return Expr(x.head,args...)
    elseif x isa Symbol
        x===:÷ && return :div
        x===:≈ && return :isapprox
        x===:≤ && return :<=
        x===:≥ && return :>=
        x===:≠ && return :(!=)
        occursin(r"^[\p{L}\p{N}_.:+*/^=!<>-]{1,40}$",string(x))||error("symbol")
        return x
    end
    x isa Union{Int,Float64,Bool} || error("literal "*string(typeof(x)))
    return check(x)
end
# Embedded Gauss 7 / Kronrod 15, positive abscissae only. Bounds, finite
# values and the enclosing interpreter's budget apply to every callback.
const nodes=(0.9914553711208126,0.9491079123427585,0.8648644233597691,0.7415311855993945,
             0.5860872354676911,0.4058451513773972,0.20778495500789847)
const kronrod=(0.022935322010529224,0.06309209262997855,0.10479001032225018,0.14065325971552592,
               0.1690047266392679,0.19035057806478542,0.20443294007529889,0.20948214108472782)
const gauss=(0.1294849661688697,0.27970539148927664,0.3818300505051189,0.4179591836734694)
function integrate_panel(f,a,b)
    mid=(a+b)/2
    width=(b-a)/2
    center=f(mid)
    k,g=kronrod[8]*center,gauss[4]*center
    for i in eachindex(nodes)
        dx=width*nodes[i]
        pair=f(mid-dx)+f(mid+dx)
        k+=kronrod[i]*pair
        iseven(i) && (g+=gauss[i÷2]*pair)
    end
    (a,b,check(k*width),check(abs((k-g)*width)))
end
function quadrature_rule(f,points)
    panels=[integrate_panel(f,a,b) for (a,b) in zip(points,points[2:end])]
    while true
        estimate=check(sum(p->p[3],panels))
        discrepancy=check(sum(last,panels))
        discrepancy<=sqrt(eps())*abs(estimate) && return (estimate,discrepancy,true)
        length(panels)<16 || return (estimate,discrepancy,false)
        j=argmax(last.(panels))
        l,r=panels[j]
        mid=(l+r)/2
        panels[j]=integrate_panel(f,l,mid)
        push!(panels,integrate_panel(f,mid,r))
    end
end
function quadrature(f,bounds...)
    2<=length(bounds)<=6 && all(x->x isa Union{Int,Float64} && abs(x)<=1e6,bounds) || error("bounds")
    points=Float64[bounds...]
    steps=diff(points)
    (all(>(0),steps) || all(<(0),steps)) || error("breakpoints")
    v,e,ok=quadrature_rule(f,points)
    ok && return (v,e)
    # A vanishing Jacobian can smooth integrable endpoint singularities.
    # Keep every supplied split, reject inconsistent estimates.
    function smooth(z)
        i=floor(Int,z)+1
        a,b=points[i],points[i+1]
        t=z-(i-1)
        x=t<=0.5 ? a+(b-a)*t^2*(3-2t) : b-(b-a)*(1-t)^2*(1+2t)
        x!=a && x!=b || error("endpoint precision")
        check(f(x)*(b-a)*6t*(1-t))
    end
    u,d,converged=quadrature_rule(smooth,collect(0.:length(steps)))
    converged && abs(u-v)<=8*(e+d) || error("quadrature budget")
    (u,d)
end
# Numerical callbacks share one nonrenewable allowance across the whole
# program. Nested integration or root finding never acquires fresh fuel.
mutable struct Work
    general::Int
    numerical::Int
    samples::Int
    active::Bool
end
Work()=Work(1024,32768,2048,false)
function sample(f,budget)
    (budget.samples-=1)>=0 || error("sample budget")
    active=budget.active
    budget.active=true
    try
        f()
    finally
        budget.active=active
    end
end
const combinators=("map","mapreduce","find_zeros","quadgk","filter","find_zero","norm","numericq","dot","isapprox","intersect","in","digits")
reserved(name)=haskey(functions,string(name)) || haskey(reductions,string(name)) || string(name) in combinators || string(name) in constructors
function callback(fn,x,vars,defs,budget,depth)
    x isa Union{Int,Float64} || error("scalar callback")
    if fn isa Symbol
        (haskey(functions,string(fn)) || haskey(defs,fn)) && !haskey(vars,fn) || error("callback")
        return interpret(Expr(:call,fn,x),vars,defs,budget,depth+1)
    end
    fn isa Expr && fn.head===:-> && length(fn.args)==2 || error("lambda")
    param,body=fn.args
    param isa Symbol && !reserved(param) && !haskey(defs,param) || error("lambda binding")
    return interpret(body,merge(vars,Env(param=>x)),copy(defs),budget,depth+1)
end
function primitive(op,args)
    all(x->x isa Union{Float64,Int,Bool},args)||error("scalar")
    op=="factorial" && !(only(args) isa Int && 0<=only(args)<=17) && error("factorial")
    op=="abs2" && abs(big(only(args)))>2^26 && error("square overflow")
    op in ("sinpi","cospi","sind","cosd","tand") && abs(only(args))>360 && error("angle")
    op=="tand" && abs(cosd(only(args)))<1e-8 && error("pole")
    if op=="^"
        a,b=args
        abs(b)<=16 && !(a==0 && b<=0) || error("power")
        if a isa Int && b isa Int
            b>=0 && abs(big(a)^b)<=2^52 || error("integer power")
        end
    end
    if op in ("+","-","*") && all(x->x isa Int,args)
        abs(functions[op](big.(args)...))<=2^52||error("overflow")
    end
    return check(functions[op](args...))
end
function interpret(e,vars,defs,budget,depth=0)
    remaining=budget.active ? (budget.numerical-=1) : (budget.general-=1)
    remaining>0 && depth<36 || error("budget")
    f(x)=interpret(x,vars,defs,budget,depth+1)
    # Keep a direct pi binding distinguishable for Julia's Irrational methods
    # while exposing binary64 to arithmetic and to the wire format.
    ispi(s)=s isa Symbol && get(vars,s,nothing)===pi
    e isa Symbol && return ispi(e) ? Float64(pi) : vars[e]
    e isa Expr || return check(e)
    head,args=e.head,e.args
    if head in (:probe,:curve,:parametric,:points)
        return tabulate(head,args,f,vars,defs,budget,depth)
    elseif head in (:repeatinner,:repeatouter)
        a,n=map(f,args)
        a isa AbstractVector && n isa Int && 1<=n<=256÷length(a) || error("repeat size")
        return head===:repeatinner ? repeat(a;inner=n) : repeat(a;outer=n)
    elseif head===:slope
        return slope(args[1],args[2],f(args[3]),vars,defs,budget,depth)
    elseif head===:question
        v=f(args[1])
        v isa Union{Int,Float64} || error("numeric question")
        length(args)==1 && push!(args,v isa Int ? 0 : 0.001)
        tol=f(args[2])
        tol isa Union{Int,Float64} && tol>=0 || error("tolerance")
        return (v,tol)
    elseif head in (:&&,:||)
        length(args)==2||error("logical")
        x=f(args[1])
        x isa Bool||error("boolean")
        return head===:&& ? x && f(args[2]) : x || f(args[2])
    elseif head===:comparison
        length(args)==5 && all(op->op in (:<,:<=,:>,:>=,:(==),:(!=)),args[[2,4]])||error("comparison")
        all(x->readonly(x),args[[1,3,5]])||error("comparison order")
        a,b,c=map(f,args[[1,3,5]])
        return primitive(string(args[2]),[a,b]) && primitive(string(args[4]),[b,c])
    elseif head===:let
        length(args)==1||error("let bindings")
        return interpret(only(args),copy(vars),copy(defs),budget,depth+1)
    elseif head===:for
        length(args)==2 && depth>1||error("loop")
        binding,body=args
        binding isa Expr && binding.head===:(=) && first(binding.args) isa Symbol||error("loop binding")
        name,collection=binding.args
        seq=f(collection)
        seq isa AbstractVector||error("loop sequence")
        for item in seq
            localvars=copy(vars)
            localvars[name]=item
            interpret(body,localvars,copy(defs),budget,depth+1)
            for k in keys(vars)
                k===name || (vars[k]=localvars[k])
            end
        end
        return nothing
    elseif head===:hcat
        length(args)<=16 || error("width")
        cols=map(f,args)
        all(x->x isa Union{Int,Float64},cols) && return check(hcat(cols...))
        all(c->c isa AbstractVector && length(c)==length(first(cols)) && length(c)<=16 &&
            all(x->x isa Union{Int,Float64},c),cols) || error("columns")
        return check(hcat(cols...))
    elseif head===:vcat
        length(args)<=16 && all(x->x isa Expr && x.head===:row && length(x.args)<=16,args)||error("shape")
        rows=[map(f,row.args) for row in args]
        all(row->length(row)==length(first(rows)) && all(x->x isa Union{Int,Float64},row),rows)||error("matrix")
        return check(vcat(permutedims.(rows)...))
    elseif head in (:block,:toplevel)
        value=nothing
        for a in args
            value=f(a)
        end
        return value
    elseif head===:(=)
        lhs,rhs=args
        if lhs isa Expr && lhs.head===:call
            all(x->x isa Symbol,lhs.args)||error("signature")
            name=first(lhs.args)
            reserved(name)||haskey(vars,name)||haskey(defs,name) ? error("collision") : nothing
            allunique(lhs.args) || error("duplicate parameter")
            defs[name]=(lhs.args[2:end],rhs,Ref(false),vars,defs)
            return nothing
        end
        v=check(f(rhs))
        targets=lhs isa Symbol ? [lhs] : lhs.head===:tuple&&v isa Union{Tuple,AbstractVector} ? lhs.args : error("target")
        values=lhs isa Symbol ? (v,) : v
        length(targets)==length(values)||error("unpack")
        raw=lhs isa Symbol ? (rhs,) : rhs isa Expr && rhs.head===:tuple ? rhs.args : fill(nothing,length(targets))
        markers=map(ispi,raw)
        for (i,(key,val)) in enumerate(zip(targets,values))
            key isa Symbol && key ∉ (:pi,:π,:ℯ) && !haskey(defs,key) && !reserved(key) || error("binding")
            vars[key]=markers[i] ? pi : val
        end
        return v
    elseif head===:if
        length(args)==3||error("branch")
        return f(args[1]) ? f(args[2]) : f(args[3])
    elseif head in (:tuple,:vect)
        length(args)<=64||error("length")
        any(x->x isa Expr && x.head===:(=),args)&&error("named tuple")
        v=map(f,args)
        if head===:tuple && all(x->x isa Union{Tuple,AbstractVector} && all(y->y isa Real,x),v)
            all(x->length(x)==length(first(v)),v) || error("ragged tuple")
            return check(tuple(v...))
        end
        all(x->x isa Number,v)||error("flat")
        return check(head===:tuple ? tuple(v...) : v)
    elseif head===:comprehension || (head===:call && args[1] in (:sum,:prod) && length(args)==2 && args[2] isa Expr && args[2].head===:generator)
        g=last(args)
        g isa Expr && g.head===:generator || error("iterator")
        if head===:comprehension && length(g.args)==3
            body,b1,b2=g.args
            all(b->b isa Expr && b.head===:(=) && b.args[1] isa Symbol && !reserved(b.args[1]),(b1,b2)) || error("axes")
            i,j=first(b1.args),first(b2.args)
            i!=j || error("duplicate axis")
            xs,ys=f(last(b1.args)),f(last(b2.args))
            all(s->s isa AbstractVector && 1<=length(s)<=16,(xs,ys)) || error("axis length")
            result=[interpret(body,merge(vars,Env(i=>x,j=>y)),copy(defs),budget,depth+1) for x in xs,y in ys]
            all(x->x isa Union{Int,Float64},result) || error("element")
            return check(result)
        end
        length(g.args)==2||error("iterator")
        body,binding=g.args
        condition=nothing
        if binding isa Expr && binding.head===:filter
            length(binding.args)==2||error("filter")
            condition,binding=binding.args
        end
        binding isa Expr && binding.head===:(=) && length(binding.args)==2||error("binding")
        target,collection=binding.args
        names=target isa Symbol ? [target] : target isa Expr && target.head===:tuple ? target.args : error("iterator")
        all(n->n isa Symbol && !haskey(defs,n) && !haskey(functions,string(n)),names)||error("binding")
        allunique(names)||error("duplicate")
        cols=if collection isa Expr && collection.head===:call && collection.args[1] in (:zip,:enumerate)
            arrays=map(f,collection.args[2:end])
            collection.args[1]===:zip ? arrays : [collect(1:length(only(arrays))),only(arrays)]
        else
            [f(collection)]
        end
        length(cols)==length(names) && all(c->c isa AbstractVector,cols)||error("columns")
        count=minimum(length,cols)
        out=Union{Int,Float64}[]
        for i in 1:count
            localvars=merge(copy(vars),Env(zip(names,[c[i] for c in cols])))
            if condition!==nothing
                keep=interpret(condition,localvars,copy(defs),budget,depth+1)
                keep isa Bool||error("predicate")
                keep||continue
            end
            x=interpret(body,localvars,copy(defs),budget,depth+1)
            x isa Union{Int,Float64}||error("element")
            push!(out,x)
        end
        isempty(out)&&error("empty iterator")
        head===:comprehension && return check(out)
        if all(x->x isa Int,out)
            abs(reductions[string(args[1])](big.(out)))<=2^52||error("overflow")
        end
        return check(reductions[string(args[1])](out))
    elseif head===:ref
        if length(args)==3
            a,i,j=map(f,args)
            a isa AbstractMatrix && i isa Int && j isa Int||error("index")
            return a[i,j]
        end
        length(args)==2||error("index")
        a=f(first(args))
        i=last(args)===:end ? length(a) : f(last(args))
        i isa Int&&a isa Union{Tuple,AbstractVector}||error("index")
        return a[i]
    end
    fn=first(args)
    fn isa Symbol||error("indirect")
    name=string(fn)
    rest=head===:. ? args[2].args : args[2:end]
    if head===:call && name in ("sin","tan") && length(rest)==1 && ispi(only(rest))
        return functions[name](pi)
    end
    if name=="rand" && head===:call && !haskey(vars,:rand) && !haskey(defs,:rand)
        rng=vars[Symbol("#rng")]
        isempty(rest) && return rand(rng)
        n=only(rest)
        n isa Int && 1<=n<=7||error("scalar random path only")
        return rand(rng,n)
    end
    if head===:call && name in constructors
        length(rest)<=1 || error("polynomial arity")
        return algebra(name,map(f,rest))
    end
    1<=length(rest)<=16 || error("arity")
    if head===:call && haskey(defs,fn) && defs[fn][2] isa Expr && defs[fn][2].head===:defaults
        params,wrapper,called,globals,lexical=defs[fn]
        called[]=true
        positional=Any[]
        keywords=Env()
        for a in rest
            if a isa Expr && a.head===:named
                haskey(keywords,a.args[1]) && error("duplicate keyword")
                keywords[a.args[1]]=f(a.args[2])
            else
                push!(positional,f(a))
            end
        end
        length(positional)>=length(params) || error("missing argument")
        localvars=merge(copy(globals),Env(zip(params,positional)))
        i=length(params)
        run(a)=interpret(a,localvars,copy(lexical),budget,depth+1)
        for opt in wrapper.args[2:end]
            k,default=opt.args
            localvars[k]=if opt.head===:optional && i<length(positional)
                positional[i+=1]
            elseif opt.head===:named && haskey(keywords,k)
                pop!(keywords,k)
            else
                run(default)
            end
        end
        isempty(keywords) && i==length(positional) || error("arguments")
        return run(wrapper.args[1])
    end
    if head===:call && name=="find_zeros"
        interval=length(rest)==2 ? f(rest[2]) : tuple(map(f,rest[2:end])...)
        interval isa Tuple && length(interval)==2 || error("interval")
        return crossings(x->sample(()->callback(rest[1],x,vars,defs,budget,depth),budget),interval...)
    end
    if head===:call && name=="find_zero"
        length(rest)==2 || error("bracket arity")
        function scalar(x)
            y=sample(()->callback(rest[1],x,vars,defs,budget,depth),budget)
            y isa Union{Int,Float64} || error("residual")
            y
        end
        return bracket(scalar,f(rest[2]))
    end
    if head===:call && name=="norm"
        a=f(only(rest))
        a isa AbstractVector && all(t->t isa Union{Int,Float64},a) || error("vector norm")
        return check(hypot(a...))
    end
    if head===:call && name=="quadgk"
        3<=length(rest)<=7 || error("quadrature arity")
        function integrand(x)
            y=sample(()->callback(rest[1],x,vars,defs,budget,depth),budget)
            y isa Union{Int,Float64} || error("integrand")
            float(y)
        end
        points=Any[map(f,rest[2:end])...]
        # Split on a literal threshold in a single piecewise definition.
        if length(points)==2 && haskey(defs,rest[1])
            params,body=defs[rest[1]]
            if body isa Expr && body.head===:block && length(body.args)==1
                body=only(body.args)
            end
            cond=body isa Expr && body.head===:if ? first(body.args) : nothing
            if cond isa Expr && cond.head===:call && length(cond.args)==3 && cond.args[1] in (:<,:<=,:>,:>=) &&
               params==[cond.args[2]] && cond.args[3] isa Real && min(points...)<cond.args[3]<max(points...)
                insert!(points,2,cond.args[3])
            end
        end
        return quadrature(integrand,points...)
    end
    if head===:call && (name in ("map","mapreduce","filter") || (name in ("sum","prod") && length(rest)==2))
        length(rest)==(name=="mapreduce" ? 3 : 2) || error("map arity")
        list=f(last(rest))
        list isa AbstractVector || error("vector")
        items=[callback(rest[1],x,vars,defs,budget,depth) for x in list]
        if name=="filter"
            all(x->x isa Bool,items) || error("predicate")
            return check(list[Bool.(items)])
        end
        all(x->x isa Union{Int,Float64},items) || error("map element")
        name=="map" && return check(items)
        op=name=="mapreduce" ? rest[2] : name=="sum" ? :+ : :*
        op in (:+,:*) || error("reducer")
        return primitive(string(op),items)
    end
    v=map(f,rest)
    budget.active && name=="log" && last(v) isa Real && abs(last(v))<1e-14 && error("ill-conditioned logarithm")
    if head===:call && name=="isapprox" && length(v)==2 && all(x->x isa Float64,v)
        return isapprox(v...)
    elseif head===:call && name=="dot" && length(v)==2 && all(x->x isa AbstractVector,v)
        length(v[1])==length(v[2]) || error("dimension")
        return primitive("+",map((a,b)->primitive("*",[a,b]),v...))
    elseif head===:call && name=="in" && length(v)==2 && v[1] isa Int && v[2] isa AbstractVector
        return in(v...)
    elseif head===:call && name=="intersect" && length(v)==2 && all(x->x isa AbstractVector && all(a->a isa Int,x),v)
        return check(intersect(v...))
    elseif head===:call && name=="digits" && length(v)==1 && v[1] isa Int && v[1]>=0
        return check(digits(v[1]))
    elseif head===:call && get(vars,fn,nothing) isa Poly
        x=only(v)
        x isa Int || error("integer argument")
        y=evalpoly(big(x),coeff(vars[fn]))
        abs(y)<=2^52 || error("evaluation magnitude")
        return Int(y)
    elseif head===:call && any(x->x isa Poly,v)
        return algebra(name,v)
    end
    if name=="*" && length(v)==2 && first(v) isa AbstractMatrix && last(v) isa Union{AbstractMatrix,AbstractVector}
        all(a->all(x->abs(x)<=10^6,a),v)||error("matrix magnitude")
        return check(first(v)*last(v))
    elseif name=="vcat" && head===:call && all(x->x isa Union{Int,Float64,AbstractVector},v)
        return check(vcat(v...))
    elseif name=="range"
        length(v)==3 && v[3] isa Int && 2<=v[3]<=256 && all(x->x isa Real,v)||error("range")
        return check(collect(range(v...)))
    elseif name==":"
        length(v) in (2,3)&&all(x->x isa Union{Int,Float64}&&abs(x)<=10^6,v)||error("range")
        step=length(v)==3 ? v[2] : 1
        0<abs(step) && abs((last(v)-first(v))/step)<=256||error("range size")
        r=(:)(v...)
        1<=length(r)<=256||error("range")
        return collect(r)
    elseif haskey(defs,fn)
        params,body,called,globals,lexical=defs[fn]
        called[]=true
        length(params)==length(v)||error("arguments")
        if head===:.
            a=only(v)
            a isa Union{AbstractVector,Tuple} || error("vector")
            return check(map(a) do x
                localvars=merge(copy(globals),Env(only(params)=>x))
                y=interpret(body,localvars,copy(lexical),budget,depth+1)
                y isa Number || error("non-scalar")
                y
            end)
        end
        localvars=merge(copy(globals),Env(zip(params,v)))
        for (param,arg) in zip(params,rest)
            ispi(arg) && (localvars[param]=pi)
        end
        return interpret(body,localvars,copy(lexical),budget,depth+1)
    elseif name in ("sort","unique","cumsum","diff","extrema") && head===:call
        a=only(v)
        a isa AbstractVector && all(x->x isa Union{Int,Float64},a)||error("input")
        name=="cumsum" && sum(abs,big.(a))>2^52 && error("overflow")
        return check(Dict("sort"=>sort,"unique"=>unique,"cumsum"=>cumsum,"diff"=>diff,"extrema"=>extrema)[name](a))
    elseif haskey(reductions,name)
        a=only(v)
        a isa Union{Tuple,AbstractVector}||error("reduction")
        name=="collect" && a isa Tuple && error("heterogeneous collection")
        if name in ("sum","prod") && all(x->x isa Int,a)
            abs(reductions[name](big.(a)))<=2^52||error("reduction overflow")
        end
        return check(reductions[name](a))
    elseif head===:. || startswith(name,".")
        op=lstrip(name,'.')
        all(x->x isa Union{Tuple,Int,Float64},v) && any(x->x isa Tuple,v) && return check(broadcast((a...)->primitive(op,a),v...))
        any(x->x isa Tuple,v)&&error("tuple broadcast")
        return check(broadcast((a...)->primitive(op,a),v...))
    elseif name in ("+","-") && length(v)==2 && all(x->x isa AbstractVector,v)
        length(v[1])==length(v[2]) || error("shape")
        return check(map((a,b)->primitive(name,[a,b]),v...))
    elseif name=="-" && length(v)==1 && v[1] isa AbstractVector
        return check(map(-,v[1]))
    elseif name=="/" && length(v)==2 && v[1] isa AbstractVector && v[2] isa Union{Int,Float64}
        return check(map(x->primitive("/",[x,v[2]]),v[1]))
    elseif name=="*" && length(v)==2 && Base.count(x->x isa AbstractVector,v)==1
        return check(broadcast((a,b)->primitive(name,[a,b]),v...))
    end
    return primitive(name,v)
end
function evaluate_cell(ast)
    vars=Env(Symbol("#rng")=>Xoshiro(2026),:pi=>pi,:π=>pi,:ℯ=>exp(1.0))
    defs=Env()
    value=check(interpret(ast,vars,defs,Work()))
    all(d->d[3][],values(defs))||error("uncalled definition")
    value
end
# The suffix after the definitions may contain pure readings. A dependency
# window records all intermediate sources, including read-only displays.
function readonly(x)
    !(x isa Expr) && return x!==:rand
    x.head in (:(=),:for,:let) && return false
    if x.head===:generator
        return readonly(x.args[1]) && all(b->b isa Expr && b.head===:(=) && readonly(last(b.args)),x.args[2:end])
    end
    all(readonly,x.args)
end
function names(ast)
    result=Symbol[]
    for (i,a) in enumerate(ast.args)
        if !(a isa Expr && a.head===:(=))
            return all(readonly,ast.args[i:end]) ? result : Symbol[]
        end
        lhs=first(a.args)
        if lhs isa Expr && lhs.head===:tuple && all(x->x isa Symbol,lhs.args)
            append!(result,lhs.args)
            continue
        end
        name=lhs isa Symbol ? lhs : lhs isa Expr && lhs.head===:call ? first(lhs.args) : nothing
        name isa Symbol ||return Symbol[]
        push!(result,name)
    end
    result
end
function diagnostic(ex)
    if ex isa KeyError
        key=ex.key
        return key isa Symbol ? "missing-binding" : "unsupported-call"
    end
    ex isa DomainError && return "domain"
    ex isa BoundsError && return "index"
    ex isa MethodError && return "unsupported-type"
    ex isa ErrorException || return "unsupported"
    startswith(ex.msg,"grammar ") && return "grammar"
    startswith(ex.msg,"literal ") && return "unsupported-type"
    startswith(ex.msg,"budget") || endswith(ex.msg,"budget") ? "resource-limit" :
        ex.msg in ("grammar","symbol","disabled","empty","depth","value","shape","size","power","scalar","binding","collision") ?
        ex.msg : "unsupported"
end
function linked(history,ast)
    targets=names(ast)
    for count in 1:length(history)
        prev=history[end-count+1:end]
        count>1 && !allunique(vcat(names.(prev)...,targets)) && break
        candidate=Expr(:toplevel,prev...,ast)
        try
            return candidate,evaluate_cell(candidate),string(count)
        catch ex
            ex isa InterruptException && rethrow()
        end
    end
    error("missing context")
end
function compile_book()
open(ARGS[2],"w") do dest
    chapter=Chapter()
    audit=String[]
    reasons=String[]
    history=Expr[]
    failures=String[]
    starts=Set(parse.(Int,readlines(ARGS[3])))
    for (i,line) in enumerate(eachline(ARGS[1]))
        if i in starts
            empty!(history)
            chapter=Chapter()
        end
        src=String(base64decode(line))
        raw=ncodeunits(src)<=8192 ? Meta.parseall(src) : Expr(:toplevel)
        push!(audit,inventory(raw,chapter,i))
        enabled=false
        detail=""
        try
            ncodeunits(src)<=2048 || error("source budget")
            !occursin(r"#\|\s*(eval:\s*false|error:\s*true)",src)||error("disabled")
            enabled=true
            chapter.customD && occursin(r"\bD\s*\(",src) && error("local D")
            ast=clean(raw)
            question!(ast)
            if length(ast.args)==1 && first(ast.args) isa Expr && first(ast.args).head===:toplevel && length(first(ast.args).args)==1 && isempty(names(ast))
                ast=first(ast.args)
            end
            prior=copy(history)
            if occursin(r"\b(plot|plotif)\s*\(",src) || (isempty(names(ast)) && !readonly(ast))
                empty!(history)
            else
                push!(history,ast)
                length(history)>8 && popfirst!(history)
            end
            try
                ast=callable(ast)
                program,value,mode=try
                    ast,evaluate_cell(ast),"0"
                catch problem
                    problem isa InterruptException && rethrow()
                    try
                        linked(prior,ast)
                    catch missing
                        missing isa InterruptException && rethrow()
                        try
                            resolve(chapter,i,ast)
                        catch failed
                            failed isa InterruptException && rethrow()
                            detail=failed isa KeyError ? "unbound "*string(failed.key) : failed isa ErrorException ? failed.msg : string(typeof(failed))
                            throw(problem)
                        end
                    end
                end
                ncodeunits(encode(program))<16000 || error("wire budget")
                println(dest,i,'\t',encode(program),'\t',encode(value),'\t',mode,'\t',value isa Poly ? "polynomial" : "value")
            catch ex
                ex isa InterruptException && rethrow()
                detail=problem_detail(ex)*" "*detail
                laststmt=last(ast.args)
                def=laststmt isa Expr && laststmt.head===:(=) && first(laststmt.args) isa Expr && first(laststmt.args).head===:call
                push!(failures,string(i,"\t",def ? "definition-only" : diagnostic(ex)))
            end
        catch ex
            empty!(history)
            ex isa InterruptException && rethrow()
            detail=problem_detail(ex)
            push!(failures,string(i,"\t",diagnostic(ex)))
        end
        push!(reasons,base64encode(strip(detail)))
        if enabled
            register!(chapter,i,raw)
        else
            empty!(chapter.bindings)
        end
    end
    length(ARGS)>=5 && write(ARGS[5],join([audit[i]*"\t"*reasons[i] for i in eachindex(audit)],'\n')*"\n")
    length(ARGS)>=4 && write(ARGS[4],join(failures,'\n')*"\n")
end
end
function problem_detail(ex)
    ex isa KeyError && return "missing "*string(ex.key)
    ex isa ErrorException && return ex.msg
    ex isa MethodError && ex.f===check && return "value type "*string(typeof(first(ex.args)))
    ex isa MethodError && return "method "*string(nameof(ex.f))
    string(typeof(ex))
end
abspath(PROGRAM_FILE)==(@__FILE__) && compile_book()
