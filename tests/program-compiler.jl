using Test
include("../scripts/universalia/programs.jl")
parsecell(s)=clean(Meta.parseall(s))
@testset "chapter closure and invalidation" begin
    ch=Chapter()
    add(i,s)=register!(ch,i,Meta.parseall(s))
    add(1,"a=3")
    add(2,"f(x)=a*x")
    add(4,"b=4")
    for i in 5:18
        add(i,"plot(f,0,1)")
    end
    ast,value,mode=resolve(ch,19,parsecell("f(b)"))
    @test mode=="18,17,15@"
    @test value==12
    @test !occursin("plot",encode(ast))
    @test_throws KeyError resolve(Chapter(),19,parsecell("f(b)"))
    add(19,"g(x)=f(x)+1")
    add(19,"old=g(2)")
    @test resolve(ch,20,parsecell("g(3)+old"))[2]==17
    add(19,"a=5")
    for source in ("g(3)+old","old+g(3)","f(b)+old")
        @test_throws ErrorException resolve(ch,20,parsecell(source))
    end
    @test resolve(ch,20,parsecell("f(b)"))[2]==20
    add(20,"c=a+b")
    add(21,"b=1")
    @test_throws ErrorException resolve(ch,22,parsecell("c+1"))
    add(22,"a=unknown(variable)")
    @test_throws KeyError resolve(ch,23,parsecell("f(b)"))
    add(23,"a=1")
    add(24,"a[1]=0")
    @test isempty(ch.bindings)
    add(25,"v=rand(4)")
    @test_throws ErrorException resolve(ch,26,parsecell("v[2]"))
end
@testset "closed operations" begin
    @test evaluate_cell(parsecell("f(x)=exp(x^2)\nf''(1)"))≈6exp(1)
    @test evaluate_cell(parsecell("find_zero(x -> x^2-2, (1,2))"))≈sqrt(2)
    @test evaluate_cell(parsecell("find_zero(x -> x^2-2, 1)"))≈sqrt(2)
    @test_throws Exception evaluate_cell(parsecell("find_zero(x->1/x,(-1,1))"))
    @test_throws Exception evaluate_cell(parsecell("f(x)=1/x\nf'(0)"))
    @test_throws Exception evaluate_cell(parsecell("include(1)"))
    @test_throws Exception parsecell("@eval(1)")
    for (source,tol) in [("2^3",0),("8/1",.001),("2^3,0.1",.1)]
        a=parsecell("numericq("*source*")")
        question!(a)
        @test evaluate_cell(a)==(8,tol)
    end
    @test_throws ErrorException question!(parsecell("numericq(8)"))
    @test evaluate_cell(parsecell("x=variable()\n(x-1)^2")).c==[1,-2,1]
    @test_throws Exception evaluate_cell(parsecell("x=variable()\nx^17"))
end
@testset "numerical callbacks and endpoints" begin
    @test evaluate_cell(parsecell("f(x)=x^x\nf''(1)"))≈2
    @test evaluate_cell(parsecell("f(x)=abs(1-sqrt(x))\nf'(4)"))≈0.25
    @test_throws Exception evaluate_cell(parsecell("f(x)=abs(x)\nf'(0)"))
    @test_throws Exception evaluate_cell(parsecell("f(x)=x^x\nf'(-1)"))
    @test evaluate_cell(parsecell("(1:4:7)[end]"))==5
    @test first(evaluate_cell(parsecell("quadgk(x->1/sqrt(abs(x)),-1,0,1)")))≈4
    @test first(evaluate_cell(parsecell("quadgk(x->x^2,2,1,0)")))≈-8/3
    @test first(evaluate_cell(parsecell("f(x)=x<2 ? 1 : 2\nquadgk(f,0,3)")))≈4
    @test_throws Exception evaluate_cell(parsecell("quadgk(x->1/x,0,1)"))
    @test_throws Exception evaluate_cell(parsecell("quadgk(sin,0,3,2)"))
    @test_throws Exception evaluate_cell(parsecell("[first(quadgk(identity,0,1)) for i in 1:150]"))
end
