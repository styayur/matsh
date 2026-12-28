# Plot data are computed from the original callable(s) or explicit vectors.
# Styling is display metadata only. No backend, file output or prior plot state.
function curve(ex,d)
    positional=Any[]
    options=Set{Symbol}()
    function collectarg(a)
        if a isa Expr && a.head===:parameters
            foreach(collectarg,a.args)
        elseif a isa Expr && a.head===:kw
            k,v=a.args
            k in options && error("duplicate keyword")
            push!(options,k)
            (k in (:label,:title,:xlabel,:ylabel) && v isa String && ncodeunits(v)<=128 ||
             k in (:legend,:grid) && v isa Bool ||
             k in (:linewidth,:lw) && v isa Int && 0<v<=20 ||
             k===:aspect_ratio && v isa QuoteNode && v.value===:equal) || error("plot option")
        else
            push!(positional,a)
        end
    end
    foreach(collectarg,ex.args[2:end])
    if length(positional)==2
        return Expr(:points,[clean(a,d+1) for a in positional]...)
    end
    length(positional) in (3,4) || error("plot signature")
    fs=positional[1:end-2]
    multi=length(fs)==1 && fs[1] isa Expr && fs[1].head===:vect
    multi && (fs=only(fs).args)
    1<=length(fs)<=4 || error("plot series")
    function lower(a)
        if derivative_name(a)!==nothing
            name,order=derivative_name(a)
            t=Symbol("#plot")
            return Expr(:->,t,Expr(:slope,clean(name,d+1),order,t))
        end
        clean(a,d+1)
    end
    Expr(!multi && length(fs)==2 ? :parametric : :curve,
         clean(positional[end-1],d+1),clean(last(positional),d+1),map(lower,fs)...)
end

# Never treat the AST of a definition alone as an executed result. Keep the
# original callable, then apply it to editable real arguments in a separate
# final node. Do not append that invocation to the chapter's prior bindings.
function callable(ast)
    a=last(ast.args)
    isdef(e)=e isa Expr && e.head===:(=) && first(e.args) isa Expr && first(e.args).head===:call
    isdef(a) || return ast
    calls=Expr[]
    for e in ast.args
        isdef(e) || continue
        sig=first(e.args).args
        2<=length(sig)<=7 && all(x->x isa Symbol,sig) || return ast
        push!(calls,Expr(:call,sig[1],[i/2 for i in 1:length(sig)-1]...))
    end
    Expr(:toplevel,ast.args...,Expr(:probe,calls...))
end

function tabulate(head,args,f,vars,defs,budget,depth)
    if head===:probe
        values=map(f,args)
        length(values)==1 && return only(values)
        all(v->v isa Union{Int,Float64},values) || error("scalar outputs")
        return check(values)
    elseif head===:points
        x,y=map(f,args)
        all(v->v isa AbstractVector && all(a->a isa Union{Int,Float64},v),(x,y)) || error("data series")
        length(x)==length(y)<=128 || error("point count")
        return check(hcat(x,y))
    end
    a,b=f(args[1]),f(args[2])
    all(x->x isa Union{Int,Float64} && abs(x)<=1e6,(a,b)) && a<b || error("plot interval")
    rows=map(0:16) do i
        x=i==16 ? Float64(b) : a+(b-a)*(i/16)
        ys=map(args[3:end]) do fn
            y=sample(()->callback(fn,x,vars,defs,budget,depth),budget)
            y isa Union{Int,Float64} || error("plot ordinate")
            Float64(y)
        end
        head===:parametric ? ys : [x;ys]
    end
    check(permutedims(reduce(hcat,rows)))
end

# Optional scalars live inside the function's lexical environment.
# Positional defaults must form a suffix. Keywords are addressed by name.
isoption(x)=x isa Expr && x.head in (:parameters,:kw)
function signature(e,d)
    lhs,rhs=e.args
    name,params...=lhs.args
    keys=Expr[]
    if !isempty(params) && first(params) isa Expr && first(params).head===:parameters
        append!(keys,popfirst!(params).args)
    end
    n=something(findfirst(isoption,params),length(params)+1)
    defaults=params[n:end]
    args=[defaults;keys]
    !isempty(args) && all(k->k isa Expr && k.head===:kw && k.args[1] isa Symbol,args) || error("signature")
    names=[name;params[1:n-1];[k.args[1] for k in args]]
    allunique(names) && all(x->x isa Symbol&&!reserved(x)&&x ∉ (:pi,:π,:ℯ),names) || error("parameters")
    options=[Expr(i<=length(defaults) ? :optional : :named,clean(k.args[1],d+1),clean(k.args[2],d+1)) for (i,k) in enumerate(args)]
    Expr(:(=),clean(Expr(:call,name,params[1:n-1]...),d+1),Expr(:defaults,clean(rhs,d+1),options...))
end
function calloptions(x,d)
    name,rest...=x.args
    options=Any[]
    if first(rest) isa Expr && first(rest).head===:parameters
        append!(options,popfirst!(rest).args)
    end
    args=Any[]
    for a in rest
        push!(isoption(a) ? options : args,a)
    end
    all(k->k isa Expr && k.head===:kw && length(k.args)==2 && k.args[1] isa Symbol,options) || error("keyword")
    Expr(:call,clean(name,d+1),[clean(a,d+1) for a in args]...,
        [Expr(:named,clean(k.args[1],d+1),clean(k.args[2],d+1)) for k in options]...)
end

# Strict sign brackets only. These are numerical candidates. Never assert
# completeness or infer multiplicity from nearby samples.
function crossings(fn,a,b)
    -1e6<=a<b<=1e6 || error("search interval")
    result=Float64[]
    left=Float64(a)
    prev=fn(left)
    iszero(prev) && push!(result,left)
    grid=[i==128 ? Float64(b) : a+(b-a)*(i/128) for i in 1:128]
    # Include the origin explicitly. Even roots there need not change sign.
    a<0<b && 0.0 ∉ grid && push!(grid,0.0)
    for right in sort!(grid)
        y=fn(right)
        if iszero(y)
            iszero(prev) && error("nonisolated")
            push!(result,right)
        elseif !iszero(prev) && signbit(prev)!=signbit(y)
            push!(result,bracket(fn,(left,right)))
        end
        length(result)<=16 || error("root budget")
        left,prev=right,y
    end
    check(result)
end
