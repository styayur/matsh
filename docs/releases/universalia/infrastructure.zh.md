# Universalia 数学基础设施研发记录

[PR #18](https://github.com/styayur/matsh/pull/18) 仍为集成草稿。研发基线为 [731c7bd](https://github.com/styayur/matsh/commit/731c7bd5be8c726f5249ed506dbc4de2e4aa104d)。沿用 [CalVer 治理](versioning.md)，2.0.0 是产品里程碑，开发包没有正式标签。

## 阅读与核验

在 Random 和 IMS 章节展开“探索本章公式”，按原式或锚点定位。页面显示顶层算子、语义状态、自由符号和风险。仅在闭合标量表达式通过形状、定义域和规模检查时给出近似读数。教材写出的舍入等式保持原样。数学断言的真值需要单独验证。

在微积分的 Julia 单元展开代码并执行。受限程序在 Worker 中复算，依赖来源由同章源码散列定位。随机单元每次从同一个种子重新开始，适于逐次对照。静态输出、单独右式、函数片段及答案键分开显示。六科练习支持精确分数与结构化答案。多项式题可用 `=>` 分隔等价变形，检查相邻两式和最后一式。原函数族按题面保留 +C。先修建议跟随错题显示，勾选保存后记录只写入本机。知识路径可展开查看引用的关系和适用条件。

## 固定分母与变化

|教材|结构完整，基线 → 本轮|语义确定|可计算入口|
|---|---:|---:|---:|
|Calculus with Julia|11,550 → 11,550 / 13,602|1,870|2,766|
|Random|73,777 → 73,777 / 79,172|1,641|1,121|
|IMS|1,248 → 1,976 / 2,353|30|6|
|三书|86,575 → 87,303 / 95,127|3,541|3,893|

语义确定按 MathIR 的 determined 标签统计，不保证命题成立。微积分保留原有参数化和探索入口，另两书只计新面板可求值的闭合式。两类入口不能解释为同一种语义证明。IMS 新增 728 个完整结构，包括从部分结构恢复的 445 个和原未支持的 283 个。另有 47 个只含假设标签的片段降为不支持，36 个原未支持片段恢复部分结构。Random 和微积分的完整树没有变化。IMS 的 65 个原完整树发生变化，包含统计词项、序数和标准误记号。未知误解析总数仍保留 null。

- 受限整单元位置由 172 增至 190。不同源码由 171 增至 188。仅 28 个学习目标有新增逐项独立对照，详见 [高精度参考](../../../scripts/universalia/objectives.jl) 与 [源码绑定](../../../tests/fixtures/whole-cells.json)。计入独立目标须有完整输出、学习目标、前置散列、数值容差和独立复核。按源码散列去重不能替代独立性审核。
- 核验练习由 153 增至 165，包括 126 个模型问题、39 个有参考推导的结构化题目。原有 8 个未核验练习仍待审。新增的常系数微分方程残差判定限于一元多项式和零点处的初值，未覆盖任意解族。每个模型的多次采样及重复参数不增加题数。
- 教材概念、核心关系和纯跨教材路径由 46、59、5 增至 209、403、14。另列 126 个模型应用及与模型相连的关系，全部路径共 20 条。每一步都要求存在显式关系，学习次序允许逆向查先修。关系依据为来源章节与编辑给出的适用条件。尚无独立专家逐条签审。
- BookIR 章节接口保留来源、许可、语言、稳定锚点及内容指纹。构建覆盖三书的 400 个章节语言版本和 Diffy Qs 四个有来源的公式选段。新格式限于简单 HTML 块、Markdown 标题与围栏、带标签的 LaTeX 展示式和 Jupyter v4 的 Markdown 及代码单元。已有整书导入器仍负责清洗、资源许可、逐章译文对齐和原始内容。尚无通用 EPUB、PreTeXt 或任意 LaTeX 工程导入器。

## 技术选择与边界

- [Pluto](https://github.com/JuliaPluto/Pluto.jl)、[ExpressionExplorer](https://github.com/JuliaPluto/ExpressionExplorer.jl/tree/e5a967288ab5d640f7def7408e16ddcb8bd6a462) 和 [PlutoDependencyExplorer](https://github.com/JuliaPluto/PlutoDependencyExplorer.jl) 的定义引用分析及拓扑排序可用于离线检查。ExpressionExplorer 1.1.6 的 Project 文件列出 MIT 许可、零直接运行依赖。在 Julia 1.10.10 验证了赋值、参数遮蔽、函数调用和推导式四组作用域。保留静态站点的数据树解释器，避免将 Julia 运行时引入浏览器。依赖图处理重复定义、环和错误传播。缓存限于同一 notebook 实例。阅读器每次开启新工作线程，教材提取只尝试连续的最多八个前置定义单元。没有开放原生任意源码、外部包、文件或网络执行。
- [Symbolics](https://github.com/JuliaSymbolics/Symbolics.jl)、[SymbolicUtils](https://github.com/JuliaSymbolics/SymbolicUtils.jl)、[egg](https://github.com/egraphs-good/egg) 和 [Metatheory](https://github.com/JuliaSymbolics/Metatheory.jl) 提供符号重写或等价图方向。MIT 许可可供后续评估。本轮只用现有有理式规范化器验证带定义域约束的等式，未引入饱和搜索和跨语言运行依赖。精确计算与近似读数分离。直接编写的 WebAssembly 平方微基准与 JS 验算一致，仅比较标量调用开销。
- [OpenMath](https://openmath.org/standard/)、[Content MathML](https://www.w3.org/TR/MathML3/chapter4.html) 和 [OMDoc](https://www.omdoc.org/format/) 分别用于确定运算符、内容词典与章节层次的设计。已实现窄子集导出，约束随结果保留，未支持任意 XML 双向转换或完整理论证明。
- 参考 [STACK 答案测试](https://docs.stack-assessment.org/en/Authoring/Answer_Tests/) 的分类反馈。未分发 [Maxima](https://maxima.sourceforge.io/) 的 GPL 代码或 Wasm 镜像。参考 [PreTeXt](https://pretextbook.org/)、[Jupyter 格式](https://nbformat.readthedocs.io/en/latest/format_description.html) 和 [Runestone](https://runestone.academy/) 的内容与交互分离。未导入它们的执行系统。种子回放使用 [xoshiro256++](https://prng.di.unimi.it/xoshiro256plusplus.c) 公有领域算法，标量及长度 1 至 7 的向量对照 Julia 1.10 的 Xoshiro(2026)，不模拟批量 SIMD 流。
- 未给所有候选分别跑性能和依赖基准。未采用的实现没有进入分发包，后续如引入仍需复核锁文件及传递依赖许可证。

## 复现和发行状态

用 Node 24、Julia 1.10 和锁定依赖，按 [CI 工作流](../../../.github/workflows/ci.yml) 运行。结构化题另有[独立推导脚本](../../../scripts/universalia/assessment_sympy.py)，在含 SymPy 1.14.0 的本地 Python 环境中运行 `python scripts/universalia/assessment_sympy.py` 可逐题复核固定参考。脚本只处理手写数学式。CI 使用已核对的参考文件在两种界面提交正确答案、错误答案及零分母输入，不调用 Python。关键增量检查如下。

```sh
npm ci
npm run check
node scripts/universalia/translate.mjs
node scripts/universalia/objectives.mjs
npm test -- tests/assessment.test.ts tests/semantic-benchmark.test.ts tests/reactive-book.test.ts tests/universalia-integration.test.ts
npm run build
node scripts/universalia/review.mjs reviewed.json
node scripts/universalia/bench.mjs benchmark.json
npm run test:e2e -- connections.spec.ts run-all.spec.ts verify-all.spec.ts
npm run release:preflight
```

`dist/capabilities.json` 汇总分书能力，`formula-audit.json` 包含诊断、位置和分层样本，`book-ir.json` 包含章节指纹，`cells.json` 区分全部候选和核验目标，`assessment-audit.json` 与 `concepts.json` 保留练习和图谱证据。预检应在计算单元规模处失败。独立整单元未达到 1,000，练习未达到 500，独立审核和生产验收也未完成。状态为 **BLOCKED**。
