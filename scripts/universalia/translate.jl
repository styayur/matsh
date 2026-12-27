# Parse only. No execution of textbook statements, macros, imports or user code.
using Base64
const unary=Dict("sin"=>sin,"cos"=>cos,"exp"=>exp,"log"=>log,"sqrt"=>sqrt,"abs"=>abs,"atan"=>atan,"asin"=>asin,"acos"=>acos,"sinh"=>sinh,"cosh"=>cosh,"tanh"=>tanh)
const binary=Dict("+"=>+, "-"=>-, "*"=>*, "/"=>/, "^"=>^)
const samples=[0.5,1.0,2.0]
function scalar(e, variable, x, level=0)
    level < 18 || error("depth")
    if e isa Int || e isa Float64
        abs(big(e))<=2^52 && isfinite(e) || error("constant")
        return string(e),e
    elseif e isa Symbol
        e===variable && return "x",x
        e===:pi || e===:π || e===:ℯ || error("name")
        return e===:ℯ ? ("exp(1)",exp(1.0)) : ("pi",Float64(pi))
    end
    e isa Expr && e.head===:call && e.args[1] isa Symbol || error("form")
    fn=string(e.args[1])
    args=[scalar(a,variable,x,level+1) for a in e.args[2:end]]
    if length(args)==1
        s,y=only(args)
        fn=="-" && return "(-"*s*")",-y
        return fn*"("*s*")",unary[fn](y)
    end
    (length(args)==2 || (length(args)>2 && fn in ["+","*"])) || error("arity")
    s,v=first(args)
    for (t,w) in args[2:end]
        if fn=="^"
            w isa Int && 0<=w<=16 && !(v==0 && w==0) || error("power")
        end
        if v isa Int && w isa Int && fn!="/"
            abs(binary[fn](big(v),w))<=2^52 || error("integer overflow")
        end
        v=binary[fn](v,w)
        isfinite(v) || error("finite")
        s="("*s*fn*t*")"
    end
    return s,v
end
function convertcell(src)
    occursin(r"#\|\s*eval:\s*false",src) && error("disabled")
    e=Meta.parse(src)
    var=nothing
    if e isa Expr && e.head===:(=)
        lhs,e=e.args
        if lhs isa Expr
            lhs.head===:call && length(lhs.args)==2 && all(x->x isa Symbol,lhs.args) || error("signature")
            var=lhs.args[2]
            block=filter(x->!(x isa LineNumberNode),e.args)
            e.head===:block || error("body")
            e=only(block)
        else
            lhs isa Symbol || error("target")
        end
    end
    values=[scalar(e,var,x) for x in samples]
    s=values[1][1]
    length(s)<=240 && all(v->isfinite(v[2]),values) || error("budget")
    return s*"\t"*join([Float64(v[2]) for v in values],",")
end
open(ARGS[2],"w") do dest
    for (i,line) in enumerate(eachline(ARGS[1]))
        src=String(base64decode(line))
        try
            row=convertcell(src)
            println(dest,i,"\t",row)
        catch ex
            ex isa InterruptException && rethrow()
        end
    end
end
