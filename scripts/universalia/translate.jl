# Parse only. No execution of textbook statements, macros, imports or user code.
using Base64
const unary=Dict("sin"=>sin,"cos"=>cos,"exp"=>exp,"log"=>log,"sqrt"=>sqrt,"abs"=>abs,"atan"=>atan,"asin"=>asin,"acos"=>acos,"sinh"=>sinh,"cosh"=>cosh,"tanh"=>tanh)
const binary=Dict("+"=>+, "-"=>-, "*"=>*, "/"=>/, "^"=>^)
const samples=[0.5,1.0,2.0]
function scalar(e, variable, x, level=0)
    level < 18 || error("depth")
    if e isa Int || e isa Float64
        abs(big(e))<=2^52 && isfinite(e) || error("constant")
        return (e<0 ? "("*string(e)*")" : string(e)),e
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
            abs(w)<=16 && !(v==0 && w<=0) && (w isa Int && w>=0 || v isa Float64 && v>0) || error("power")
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
function convertcell(e)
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
# Only a top-level one-argument function whose body is independent of
# preceding statements can be shown separately from a mixed cell.
function selectrow(src)
    occursin(r"#\|\s*eval:\s*false",src) && error("disabled")
    ast=Meta.parseall(src)
    stmts=filter(x->!(x isa LineNumberNode),ast.args)
    if length(stmts)==1
        stmt=only(stmts)
        # convertcell discards the binding on the left. Only the separate
        # program interpreter preserves and executes an assignment.
        mode=stmt isa Expr && stmt.head===:(=) ? "binding" : "whole"
        return mode*"\t"*convertcell(stmt)
    end
    any(x->x isa Expr && x.head in (:error,:incomplete),stmts) && error("syntax")
    for expr in stmts
        if expr isa Expr && expr.head===:(=) && expr.args[1] isa Expr && expr.args[1].head===:call
            try
                row=convertcell(expr)
                occursin(r"\bx\b",split(row,"\t")[1]) && return "fragment\t"*row
            catch ex
                ex isa InterruptException && rethrow()
            end
        end
    end
    error("no independent definition")
end
# Resolve literal answer keys in the current cell only. These checks are
# displayed separately from translated mathematical expressions.
function answerkey(src)
    occursin(r"#\|\s*eval:\s*false",src) && error("disabled")
    occursin(r"(radioq|buttonq|yesnoq|numericq)\(",src) || error("not a quiz")
    stmts=filter(x->!(x isa LineNumberNode),Meta.parseall(src).args)
    call=last(stmts)
    call isa Expr && call.head===:call || error("not a call")
    names=Dict{Symbol,Any}()
    for s in stmts[1:end-1]
        s isa Expr && s.head===:(=) && s.args[1] isa Symbol || error("dynamic")
        k,v=s.args
        haskey(names,k) && error("redefinition")
        names[k]=v
    end
    resolve(s)=s isa Symbol ? names[s] : s
    params=filter(x->!(x isa Expr && x.head in (:parameters,:kw)),call.args[2:end])
    op=call.args[1]
    if op in (:radioq,:buttonq) && length(params)==2
        choices=resolve(params[1]);ans=resolve(params[2])
        choices isa Expr && choices.head===:vect && ans isa Int || error("choice")
        n=length(choices.args)
        2<=n<=20 && 1<=ans<=n || error("range")
        for v in choices.args
            v isa String || v isa Number || (v isa Expr && v.head===:macrocall && v.args[1] in (Symbol("@raw_str"),Symbol("@L_str"),Symbol("@q_str")) && v.args[end] isa String) || error("choice expression")
        end
        return "choice\t$ans\t$n"
    elseif op===:yesnoq && length(params)==1
        a=resolve(only(params))
        a===true || a===false || a in ("yes","no") || error("boolean")
        return "boolean\t"*(a===true || a=="yes" ? "1" : "0")*"\t0"
    elseif op===:numericq && 1<=length(params)<=2
        any(x->x isa Expr && x.head in (:parameters,:kw),call.args) && error("custom keys")
        _,value=scalar(resolve(params[1]),nothing,0.0)
        tol=length(params)==2 ? scalar(resolve(params[2]),nothing,0.0)[2] : 1e-8*max(1,abs(value))
        isfinite(value) && isfinite(tol) && tol>=0 || error("range")
        return "number\t"*string(Float64(value))*"\t"*string(Float64(tol))
    end
    error("unsupported key")
end
open(ARGS[2],"w") do dest
    for (i,line) in enumerate(eachline(ARGS[1]))
        src=String(base64decode(line))
        try
            key=answerkey(src)
            println(dest,i,"\tkey\t",key)
        catch ex
            ex isa InterruptException && rethrow()
        end
        try
            row=selectrow(src)
            println(dest,i,"\t",row)
        catch ex
            ex isa InterruptException && rethrow()
        end
    end
end
