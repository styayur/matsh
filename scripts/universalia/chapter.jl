# Chapter-local reaching definitions. A chapter is sequential (unlike a
# notebook a name may be assigned again). Never skip a later opaque writer.
mutable struct Chapter
    bindings::Dict{Symbol,Tuple{Int,Int,Any}}
    serial::Int
    customD::Bool
end
Chapter()=Chapter(Dict{Symbol,Tuple{Int,Int,Any}}(),0,false)

function writes(lhs)
    lhs isa Symbol && return [lhs]
    lhs isa Expr || return Symbol[]
    lhs.head===:call && first(lhs.args) isa Symbol && return [first(lhs.args)]
    lhs.head===:tuple && all(x->x isa Symbol,lhs.args) && return Symbol[lhs.args...]
    Symbol[]
end
function opaque(e)
    e isa Expr || return false
    e.head in (:macrocall,:global,:const,:module,:using,:import,:try,:error,:incomplete,:function) && return true
    endswith(string(e.head),"=") && return true
    if e.head===:call
        op=string(first(e.args))
        (endswith(op,"!") || op in ("include","eval","setindex!")) && return true
    end
    any(opaque,e.args)
end
function register!(chapter,row,raw)
    for e in raw.args
        e isa LineNumberNode && continue
        if e isa Expr && e.head===:toplevel
            register!(chapter,row,e)
        elseif e isa Expr && e.head in (:(=),:function) && length(e.args)==2
            lhs,rhs=e.args
            targets=writes(lhs)
            :D in targets && (chapter.customD=true)
            if isempty(targets) || opaque(rhs)
                empty!(chapter.bindings)
                continue
            end
            stmt=try
                clean(e)
            catch err
                err isa InterruptException && rethrow()
                nothing
            end
            chapter.serial+=1
            for name in targets
                chapter.bindings[name]=(row,chapter.serial,stmt)
            end
        elseif e isa Expr && e.head===:macrocall && first(e.args) in (Symbol("@syms"),Symbol("@variables"))
            empty!(chapter.bindings)
            stmt=try clean(e) catch err
                err isa InterruptException && rethrow()
                continue
            end
            register!(chapter,row,Expr(:toplevel,stmt))
        elseif opaque(e)
            empty!(chapter.bindings)
        end
    end
end
function reads!(reads,e,locals=Set{Symbol}())
    if e isa Symbol
        if startswith(string(e),".") && haskey(functions,lstrip(string(e),'.'))
            return reads
        end
        e in locals || e in (:pi,:π,:ℯ) || reserved(e) || push!(reads,e)
    elseif e isa Expr
        if e.head===:(=)
            lhs,rhs=e.args
            names=writes(lhs)
            isempty(names) && error("mutation")
            if lhs isa Expr && lhs.head===:call
                reads!(reads,rhs,union(locals,lhs.args[2:end]))
            else
                reads!(reads,rhs,locals)
            end
            union!(locals,names)
        elseif e.head===:named
            reads!(reads,last(e.args),locals)
        elseif e.head===:defaults
            inner=copy(locals)
            for opt in e.args[2:end]
                reads!(reads,opt.args[2],inner)
                push!(inner,opt.args[1])
            end
            reads!(reads,first(e.args),inner)
        elseif e.head===:call && first(e.args)===:rand
            error("random dependency")
        elseif e.head===:-> || e.head===:let
            reads!(reads,last(e.args),e.head===:let ? copy(locals) : union(locals,[first(e.args)]))
        elseif e.head===:generator
            inner=copy(locals)
            for b in e.args[2:end]
                b isa Expr && b.head===:(=) || error("generator")
                reads!(reads,b,inner)
            end
            reads!(reads,first(e.args),inner)
        else
            foreach(a->reads!(reads,a,locals),e.args)
        end
    end
    reads
end
function resolve(chapter,row,ast)
    selected=Dict{Int,Tuple{Int,Expr}}()
    # A function can be reached both from the target and from an earlier
    # eager assignment. Only reuse a traversal with an equally strict or
    # earlier deadline. Otherwise validate its transitive captures again.
    checked_before=Dict{Int,Int}()
    pending=Set{Int}()
    function visit(name,before)
        haskey(chapter.bindings,name) || throw(KeyError(name))
        from,stamp,stmt=chapter.bindings[name]
        stmt===nothing && error("opaque writer")
        stamp<before && stamp ∉ pending || error("shadowed capture")
        get(checked_before,stamp,typemax(Int))<=before && return
        if !haskey(selected,stamp)
            length(selected)<20 || error("closure budget")
            selected[stamp]=(from,stmt)
        end
        push!(pending,stamp)
        lhs=first(stmt.args)
        lazy=lhs isa Expr && lhs.head===:call
        for dep in reads!(Set{Symbol}(),stmt)
            dep===:rand && error("random dependency")
            visit(dep,lazy ? before : stamp)
        end
        delete!(pending,stamp)
        checked_before[stamp]=before
    end
    for name in reads!(Set{Symbol}(),ast)
        visit(name,chapter.serial+1)
    end
    isempty(selected) && error("no closure")
    ordered=[selected[i] for i in sort(collect(keys(selected)))]
    offsets=unique([row-i for (i,_) in ordered])
    parts=[Expr(:toplevel,[stmt for (i,stmt) in ordered if row-i==d]...) for d in offsets]
    allunique(vcat(names.(parts)...,names(ast))) || error("conflicting definitions")
    candidate=Expr(:toplevel,parts...,ast)
    candidate,evaluate_cell(candidate),join(offsets,",")*"@"
end

# Diagnostic fields are data. Include all heads and callees even if the
# first unsupported syntax would have aborted lowering.
function inventory(raw,chapter,row)
    heads,calls,refs=Set{String}(),Set{String}(),Set{String}()
    function walk(x,d)
        d>64 && return
        if x isa Symbol
            if haskey(chapter.bindings,x)
                from,_,stmt=chapter.bindings[x]
                push!(refs,string(x,":",row-from,stmt===nothing ? "?" : ""))
            end
        elseif x isa Expr
            push!(heads,string(x.head))
            if x.head in (:call,:macrocall,:.) && !isempty(x.args)
                push!(calls,x.args[1] isa Symbol ? string(x.args[1]) : "<indirect>")
            end
            foreach(a->walk(a,d+1),x.args)
        end
    end
    walk(raw,0)
    join([base64encode(join(sort(collect(items)),'\0')) for items in (heads,calls,refs)],'\t')
end
