# Exact integer polynomials in x, constant coefficient first. Keep their
# type through the evaluation, including dispatch on callable polynomials.
struct Poly
    c::Vector{Int}
    function Poly(values)
        values isa AbstractVector && 1<=length(values)<=17 || error("polynomial degree")
        all(x->x isa Integer && abs(big(x))<=2^52,values) || error("polynomial coefficients")
        n=something(findlast(!iszero,values),1)
        new(Int.(values[1:n]))
    end
end
check(x::Poly)=x
coeff(x::Poly)=big.(x.c)
coeff(x::Int)=[big(x)]
function product(a::Poly,b::Poly)
    v,w=coeff(a),coeff(b)
    length(v)+length(w)<=18 || error("polynomial degree")
    result=zeros(BigInt,length(v)+length(w)-1)
    for i in eachindex(v),j in eachindex(w)
        result[i+j-1]+=v[i]*w[j]
    end
    Poly(result)
end
function algebra(op,args)
    if op=="Polynomial"
        return Poly(only(args))
    elseif op=="fromroots"
        roots=only(args)
        roots isa AbstractVector && 1<=length(roots)<=16 && all(x->x isa Int,roots) || error("polynomial roots")
        return foldl((a,x)->product(a,Poly([-x,1])),roots;init=Poly([1]))
    elseif op=="variable"
        isempty(args) || only(args) isa Poly || error("variable")
        return Poly([0,1])
    elseif op=="degree" || op=="coeffs"
        a=only(args)
        a isa Poly || error("polynomial")
        op=="coeffs" && return copy(a.c)
        all(iszero,a.c) && error("zero degree")
        return length(a.c)-1
    elseif op=="^"
        length(args)==2 && args[1] isa Poly && args[2] isa Int && 1<=args[2]<=16 || error("polynomial power")
        return foldl(product,fill(args[1],args[2]))
    elseif op=="*"
        return foldl(product,[Poly(coeff(a)) for a in args])
    elseif op in ("+","-")
        op=="-" && length(args)>2 && error("polynomial arity")
        vectors=coeff.(args)
        n=maximum(length,vectors)
        return Poly([functions[op]([get(v,i,big(0)) for v in vectors]...) for i in 1:n])
    end
    error("polynomial operation")
end
const constructors=("Polynomial","variable","fromroots","coeffs","degree")
