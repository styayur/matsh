# Universalia 计算与判题研发记录

本次以 [b707c42](https://github.com/styayur/matsh/commit/b707c42c20b9726dad63b6286230822104558462) 为起点。[PR #18](https://github.com/styayur/matsh/pull/18) 仍在研发。产品版本保留 2.0.0-dev.0，未签发稳定版。

## 位置、执行和核验

英文章节 3,006 处和共享配置 8 处构成一次提取，中文同样提取。每种语言都要通过 Julia 编译和浏览器内核核对。以英文正文位置为分母，按 SHA-256 去重。构建产生的 cells.json 与独立导出的 inventory.json 分开保存。后者记录每个位置的句法头、被调用的名称、曾在前文出现的名字、首次失败及依赖信息。一个位置可能同时包含宏、绘图和求根。特征频数不可相加。前文出现同名符号只提供排查线索。

参照 [Pluto 的反应式计算](https://plutojl.org/en/docs/reactivity/)，解析读写关系并缓存受影响的闭包。原书允许依次覆盖同名变量，不能按全章唯一写入者处理。保留现有连续窗口路径。无法建立连续窗口时，另按写入顺序追溯当前章的纯定义和赋值。值依赖早于赋值的状态，函数体在调用时读取可用的全局绑定。只要需要同时还原跨版本状态、可能的写入不透明或出现循环，保守拒绝。最多提取 20 个定义，不执行宏、加载包或访问宿主。目标必须完整执行。前置单元提供的定义单列，未因此把含绘图或外部依赖的父单元标成可运行。offsets 只列实际提取的前置位置，dependencies 保留窗口内所有摘要，用于拦截插入的重定义。

## 数学方法与边界

- 按 [Symbolics.jl 的微分规则](https://symbolics.juliasymbolics.org/stable/manual/derivatives/) 将微分与展开分开。Julia 对受限标量表达式树进行一、二阶符号求导，先检查原式的值。浏览器按链式法则传播函数值、一阶和二阶导数。一般实幂使用正底数的对数微分，绝对值只在内层非零点求导。只请求一阶导数时无需二阶中间量通过数值检查。遇到条件分支、奇点、越界或资源不足时拒绝。教材局部定义的 D 会阻止把同名操作解释为一般导数。
- 参考 [SciML 的括区间方法](https://docs.sciml.ai/NonlinearSolve/stable/solvers/bracketing_solvers/) 与 [Roots.jl](https://github.com/JuliaMath/Roots.jl)。有限区间上使用二分法，单起点使用割线法，分别限制为 80 和 32 次迭代。仅接受浮点零或步幅与残差同时达到条件的结果。函数连续性、选根和唯一性需要另证。不会逐步复现外部包的内部迭代轨迹。
- 有限区间 Gauss–Kronrod 求积接受按同一方向排列的 2 到 6 个边界。遇到函数体内单个与常量比较的分段条件时，在阈值处分割。达到 16 个子区间仍未收敛时，保留每个断点，对每段用 u²(3−2u) 换元。换元后的求积要收敛，且与直接计算之差不超过两次误差估计之和的 8 倍。估计只用于筛查，不能证明收敛或误差上界。求根和求积回调在同一程序中合计最多 2,048 次采样，数值回调共享 32,768 个解释步骤的预算。嵌套调用沿用余额。
- `derivatives-numeric-derivatives#cell-24` 使用 10⁻¹⁶ 的差分步长。Firefox 和 WebKit 先前把相邻两个正弦值舍入到同一数，导致误差读数由约 0.4031 变为 0.7071。现在在 |x|≤1 时使用 128 位二进制定点小数和至多 19 次泰勒递推，接近零时使用小量界。此处复现的是浮点差商的误差，未作正确舍入的普遍保证。全部浏览器项目都要重算英文可执行位置并与参考逐项核对。
- 一元整系数多项式保留类型到计算结束，再按升幂列出全部系数。次数上限 16，中间乘积用整数算术，落入 ProgramIR 的系数大小不超过 2⁵²。核对多项式乘法时，独立参考从连续整数点的函数值构造有限差分表，再在下降阶乘基上重建。
- 数值问题遵循 [QuizQuestions 的 numericq 定义](https://github.com/jverzani/QuizQuestions.jl/blob/master/src/question_types.jl)。无显式容差时，整数派发对应零，普通浮点派发对应 0.001。Julia 在编译时确定默认容差。浏览器重新计算目标与显式容差，交给本地判题表单。直接字面量、只有选项键和不能完整支持的提示参数仍不进入独立计算目标。学生答案的容差与算法验证的误差阈值分开。
- 借鉴 [STACK 的分类判题](https://docs.stack-assessment.org/en/Authoring/Answer_Tests/) 和 [Math-Verify 的解析与验证分工](https://github.com/huggingface/Math-Verify)，学生输入只走项目自己的受限解析器。参照 [SymPy 的实域解集表示](https://docs.sympy.org/latest/modules/solvers/solveset.html)，实有理方程每次变形先去掉原式排除点的全部重数，再用最大公因式与 Sturm 计数判断两侧解集的差。恒等方程另查定义域。只在过程和最终集合均正确时通过。最终答案目前仅接受有理数集合。
- MathIR 在界限内精确计算常量子树，检查复合分母、对数、反三角和实根号。增加有量纲指数、函数参数与平方根的检查。结构解析、条件推断和证明仍分开。MSB v1 冻结输入与逐例结果不变，更新了实现指纹。1,600 个样本不能外推为全库正确率。

## 证据与复验

3,006 个位置中，441 个可完整在浏览器执行，按源码去重为 437 种。其中 397 处用 ProgramIR，42 处用 Julia Base 参考支持的算术解释器，2 处用受限表达式。249 个独立整单元目标含 57 个精确目标和 192 个近似目标，检查 530 个分量。36 个目标需要前置定义或赋值。去掉数值、布尔值和局部命名差异后，同一程序结构最多计入一个目标。例如第 1191、1192 号位置只改变了求根区间，均可运行，只计入前者。程序结构不同仍须单独核查数学题意。开发者按题意编写独立公式、精确推导或不同的数值方法，再逐分量比较。对部分无初等闭式的积分使用换元后的复合 Simpson 求积，比较三层网格并做外推。网格差不能保证解析误差上界。普通重算不会改写冻结参考。

六大学科共 338 道已核验练习，其中 125 道随书练习各有双语解题提示、概念链接、独立目标、提示和题面指纹、正答与两方向错答。计数时每题占一个位置，跨语言合并。执行整单元与数学目标核验分别计量，练习记录另表列出，不把同一题累加成多个目标。其余章节的数值作答仅代表与计算结果相符。原书连续延拓例用邻近值近似，已增加双语勘误，未纳入独立目标。面积章节的多边形题面给出第二个顶点 (1, 1/2)，源码写成 (1, 1.2)，相应面积是 5/2 和 1.8。保留原书并在两种语言下说明差异。

在全新检出中使用仓库锁文件、Node 24、Julia 1.10.14、Python 与 SymPy 1.14.0。安装 Playwright 匹配的浏览器后运行以下命令。输出目录使用新的空目录，保留原始日志、退出码和提交 SHA。

```sh
npm ci
julia --startup=no tests/program-compiler.jl
node scripts/universalia/translate.mjs
node scripts/universalia/objectives.mjs
python scripts/universalia/assessment_sympy.py
python scripts/universalia/msb_reference.py
node scripts/universalia/msb.mjs --out=msb-results.json
npm run check
npm run validate:content
npm test
npm run build
node scripts/universalia/translate.mjs --inventory inventory.json
npm run test:e2e
```

新增目标前单独审查教材题意、独立推导和重复族。开发者更新源码后，可用 translate.mjs --write-programs 和 objectives.mjs --write 重建对应文件，再检查差异并重新构建。源码、程序、依赖顺序、位置、参考或题面改变时需重新核对。保留[发行协议](versioning.md)的阈值、主线检查及相应审核。开发者独立重算不能代替真人专家签审。
