# Universalia 数学基础设施与互操作

教材读取沿着章节、原式和可复核任务三种对象展开。静态构建在 Node 上读取已授权的书目与章节，生成可直接阅读的 HTML、MathML、资源与清单。浏览器把可选的解释、复算与练习加载到当前阅读位置。独立参考程序只在离线核验环境运行。读者无需安装 Julia 或向网络服务发送答案。

## 数据边界

|层次|入口|责任与证据|
|---|---|---|
|内容来源|[书目及版本](editions.md)、[章节接口](../../../src/universalia/book-ir.ts)|正文、来源、许可、章节键、译文映射、插图摘要。按书去重，未通过逐章比对的翻译不进入双语计数。|
|表达式|[MathIR 2 和 MSB](mathir-msb.zh.md)|记录原式、作用域、符号类型、约束、风险与可复现实验。命题真值需要另行求证。|
|计算|[编译](../../../scripts/universalia/translate.jl)、[执行器](../../../src/universalia/program.ts)|受限 AST 和按定义排序的程序。执行、教材结果回放与独立核验分别记录。|
|教学|[判题](../../../src/universalia/assessment.ts)、[有理式](../../../src/symbolic/rational.ts)|按题面选择精确、容差、定义域及解集策略。程序无法证明等价时保留未知。|
|导航|[章节关系](../../../src/universalia/concepts.ts)、[知识类型](../../../src/universalia/ontology.ts)|书章和模型提供可定位证据。学习顺序可以反向查先修。编者说明和误区反例独立于核心关系计数。|
|验收|[门禁](../../../scripts/universalia/gates.mjs)、[工作流](../../../.github/workflows/ci.yml)|重算摘要与最低要求，标识构建 SHA。审查和上线状态还需 GitHub 与生产环境证据。|

## BookIR 2

`release.json.protocols.book` 标识站点教材协议。内部章节信封沿用 `schema: 1`。两层分别版本化。每章的 `origin` 给出 book、chapter、revision、source、license、language，缺一拒绝导入。块的 id 在章内唯一，parent 必须指向章内已有块，父链必须终止。正文保留作者顺序，数学块的 source 与 ir.source 一致，ir.anchor 的片段匹配块 id。代码块须有原文或内容摘要。资源路径限制在包内安全的相对名称。

`alignmentKey` 将书、章、修订、块身份、类型、层次、图片、数学及代码摘要绑定。明文和摘要同时存在时按明文重算。译文与原文结构对齐、语言不同才返回逐项映射。对齐仅说明锚点与关键内容可对应，仍需语言和数学审校。三部已收录教材继续走各自的转换器、授权核对与译文审批流程。

导入 Markdown 围栏、Jupyter 4、简单 HTML、带标签的展示 LaTeX 和 Pluto 文件时调用 `importFragment`。Pluto 按 Cell order 恢复阅读顺序，Markdown 宏作为原文保留，隐藏的环境单元归为普通资料，不执行 Julia 或附件。内容完全相同的无名块使用出现次序消歧，需跨版本跟踪时应提供显式锚点。

以下命令把 PreTeXt 章节或 EPUB 3 的有限子集转换到本地 JSON。

```sh
python -B tests/book-package.py
node scripts/book/import-package.mjs pretext chapter.ptx origins.json > chapter.json
node scripts/book/import-package.mjs epub book.epub origins.json > chapters.json
```

`origins.json` 的键采用 EPUB 包内正文路径，单章 PreTeXt 固定为 `chapter.ptx`。值为对应章节的六项 origin 字段。所有键必须与导入章一一匹配。原始 UTF-8 文档及其 SHA-256 同时保留。图片记录路径与包内栅格图摘要，原包另存。PreTeXt 外置文件须另行核对。导入本身不授予发行许可。

参考 [EPUB 3.3](https://www.w3.org/TR/epub-33/)、[PreTeXt 数学标记](https://pretextbook.org/doc/guide/html/topic-mathematics.html)与 [Pluto 源文件](https://plutojl.org/en/docs/export-julia/)。按 spine 排序，仅接受单一 rendition、相对路径和带 TeX 注释的 XHTML 数学块。禁用提取到文件系统，拒绝 DTD、活动内容和超限文档。限制为输入与解压各 16 MiB、512 个成员、每 XML 一百万字节、深度 48。未覆盖任意复杂 TeX 工程、纯展示 MathML、多媒体、带样式的完整出版系统。原始 XML 仅供追溯，禁止直接作为页面 HTML 注入。

## ProgramIR 与参考协议

ProgramIR 的存储形式是由内容寻址的 JSON 记录。元数据包含 `ast`、`ref` 及适用的前置源码摘要。索引按源码及有序依赖序列匹配，不能把另一章同名变量的环境当作前置单元。记录使用固定解释器语义，修改编码或预算须同步复核离线提取、读者线程、翻译清单与参考文件。

1. [离线提取器](../../../scripts/universalia/programs.jl) 从 Julia 语法树筛选可翻译子集，识别形参、局部绑定和外部定义。程序用数组表示语法节点，首项是标签，其余项为子树。数字、布尔量和符号名为叶。顶层语句依序执行。闭包取得词法定义，分开处理函数名与局部值。
2. [依赖图](../../../src/universalia/reactive.ts) 检查缺失、重复定义和环，变化沿依赖边传播。整书重建独立枚举每个位置，清单标记缺失依赖、未支持语法、片段和回放。表达式编辑器、绘图、答案键、静态快照不产生独立整单元资格。
3. 浏览器执行器拒绝任意属性访问和宿主调用。限制求值预算、递归深度、数组长度和矩阵维度。超限或不收敛即失败。有限区间积分的嵌入差值是误差估计，不能视为严格上界。矩阵、数值求导、常微分方程和概率实验另有[专用计算内核](../../../src/universalia/kernel.ts)，这些能力不自动推算为 Julia 语言覆盖。
4. [独立目标](../../../scripts/universalia/objectives.jl) 逐项规定学习目标、参考值和误差。核验器检查位置、源码、程序、依赖、参考及形状。不同测试参数只贡献误差分布，不增加学习目标。数学表达式本身是否忠实反映题意仍需具备学科背景的审查者核对。

概念建模借鉴 [Lean.Expr](https://lean-lang.org/doc/api/Lean/Expr.html) 对局部和绑定变量的区分、[Symbolics 元数据](https://docs.sciml.ai/Symbolics/v7.13/manual/metadata/)与 [Content MathML](https://www.w3.org/TR/MathML3/chapter4.html) 的内容表达。数值积分背景见 [DLMF §3.5](https://dlmf.nist.gov/3.5)。相关实现未引入这些系统的运行时或教材正文。

## 复现

在三份干净检出中分别执行 `npm ci` 和 `npm run build`。以 v1.6.0、46600ff 和受测版本依序准备路径。在受测版本上运行以下检查。

```sh
node scripts/universalia/compare-builds.mjs ../lectio ../start performance.json
node scripts/universalia/translate.mjs --inventory julia-inventory.json
node scripts/universalia/objectives.mjs
python scripts/universalia/assessment_sympy.py
python -B scripts/universalia/msb_reference.py
node scripts/universalia/msb.mjs --out=msb-results.json
npm run release:preflight
```

比较程序对三个站点按轮次轮换顺序，既保留每次计时，也报告上中位数。Chromium 模拟 Pixel 7，内存为强制回收后的 JavaScript 堆，不包含 GPU、系统和浏览器进程内存。短时连续导航不能代表数小时的设备稳定性。旧版没有的内核不补零。正式发行仍须完成独立审核、主线核验、制品对照和匿名生产验收。
