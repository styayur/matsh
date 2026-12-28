# Universalia 集成记录

本次范围与限制见[发行说明](release.zh.md)。此前计算与判题协议见[计算闭包研发记录](closure.zh.md)。早期基线见[数学基础设施研发记录](infrastructure.zh.md)。可在书架的“跨教材阅读”面板查看路径与适用条件。练习页接受精确分数，允许主动保存页面后断网答题。IMS 的 Decision Errors 一章可改变样本量和真实标准化效应，观察双侧检验的功效。所有教材译文仍按章接入。

构建产生的 capabilities.json 分开列出原微积分教材与两本英文教材的结构覆盖、数学语义、Julia 源码去重和练习证据。formula-audit.json 保存按章节、算子及风险抽取的样本。结构覆盖不能代表语义正确率。concepts.json 保存概念来源和关系类型。CI 的 verification 制品还包括静态树 SHA-256 清单、两次构建差异、依赖清单和浏览器截图。model-validation 单独记录六科模型与 256 位 Julia 参考值的偏差，模型采样不增加教材整单元和练习计数。

下表记录首轮开发基线。后续教材数据、授权范围和增量接入方法见[分语言版本](editions.md)。新增英文书无需等候中文译本。最终状态以发行门禁、主线与生产站点验收为准。

起点为 [Lectio](https://github.com/styayur/matsh/releases/tag/v1.6.0) 的 d58507d0aae8b40d6cf968f28fa3b0fa149f2eca。[主线 CI](https://github.com/styayur/matsh/actions/runs/52119270081) 通过，开始时没有开放 PR，工作树干净。以英文版非编者公式 13,602 处、正文 Julia 3,006 处为固定分母，公共设置的 8 个单元另列。按来源位置计数，不叠加译本、重复采样和多种能力。

本轮研发集中在 [PR #18](https://github.com/styayur/matsh/pull/18)。[来源与技术选型](sources.md)和[版本治理](versioning.md)分开维护。正式版本见 [Latest](https://github.com/styayur/matsh/releases/latest)。

|阶段|已实现|待验证或未实现|
|---|---|---|
|M1|MathIR 1、受控 KaTeX 回读、绑定与局部定义域条件、结构和符号检索、关系索引|通用 MathML、完整类型推断与全量人工语义复核|
|M2|精确有理式极限及四阶展开、数值工作台、固定 Julia 语法树转换、独立参考|完整转换单元离目标仍远。未解析一般宏、外部包和跨单元可变环境|
|M3|126 个双语模型、六幅学科图、每个模型一个专门问题和三项数值任务|共用模板的 378 项任务不等于 378 种独立题型。课程尚需独立抽审|
|M4|教材清单、四式选段、中文导读、术语索引、本地掌握标记、按章离线|完整教材仍为一本，旧版章节书签没有合并到档案。通用外部格式解析未完成|
|M5|日期候选生成、包版本映射、构建追踪和分支验证|集成、主线、正式标签、Latest、Pages、匿名验收均未完成|

在书架选择科目。展开专题图可观察变化，展开模型可核对读数、预测、平均变化率和切线误差。保存章节需要首次在线，离线时保留已缓存的正文、插图、脚本和计算资源，未保存的链接与站内检索需要网络。

## 复验

导入版在 [教材核对说明](editions.md) 中单独登记。Julia 整单元包含经独立参考比对的纯表达式和受限 AST 程序。仅求赋值右式或从复合单元中抽取函数分别列为 valueOnly 和 isolatedFunctions。跨单元支持限于同章紧邻的完整赋值或函数定义，先按源码散列重算，再计算当前单元。推导式只支持有界的一维向量，可配合 enumerate、zip、sum 或 prod。程序在浏览器工作线程中执行，不能访问外部包、文件和网络。

运行静态构建后，可用 `npm run test:e2e -- run-all.spec.ts verify-all.spec.ts --project=chromium-desktop` 在 Chromium 中逐项核对结果并通过键盘操作每个探索界面。此检查覆盖实际运行、图形更新和数值显示。数学建模与题意独立性仍须单独审查。

使用 Node 24、Julia 1.10 和锁文件安装的工具。按现有 CI 运行类型、内容、单元、Julia、构建和 Playwright 检查。运行 `node scripts/universalia/translate.mjs` 重新解析中英文单元。参考数据可由 `python scripts/universalia/reference.py` 在 NumPy 2.5.5、SciPy 1.18.1、SymPy 1.14.0 下生成。选段重导见[来源说明](../../../books/diffyqs/README.md)。

构建后的 semantics.json、structures.json、relations.json、volumes.json 与 documents/ 分别提供固定口径、结构索引、关系、书目、单元和源码散列。在已有 .cache 目录下，运行 `node scripts/universalia/review.mjs` 检查已复核的 50 条顶层算子和自由符号，`node scripts/universalia/bench.mjs` 测量内核，`node scripts/universalia/visual.mjs --port 4391` 检查三个阅读场景。抽样使用 3f1a12c 的完整结构序列和固定种子 217，随后按原始锚点追踪。旧样本原文改动必须再审并重新记录。它不足以代表全书语义正确率。

首轮安全检查发现离线消息缺少来源校验，修复后 [3f1a12c 的安全、Julia 和验证作业](https://github.com/styayur/matsh/actions/runs/52131726193) 全部通过。该版本逐一打开中英文 186 个计算或重绘入口，20 次停止后计算恢复。复核发现指数底数 e 的自由符号识别错误，后续修正为默认常量，显式上下文可覆盖。

[2441a36 产品构建](https://github.com/styayur/matsh/actions/runs/52132721104) 统计 11,360 个完整结构、1,786 个部分结构、456 个未支持、2,766 个完整且能转换为计算表达式的公式。分母 13,602。整单元转换 73，独立绘图 20，静态输出 1,021，仅源码 1,420，未支持 472，原生与参数化预计算均为 0。另可单独提取 283 个局部函数，594 处支持对照原书答案。此两类不增加整单元执行计数。SymPy 对照网页读取和判定共 882 组参数、2,646 次数值提交，均通过。

逐题复核时发现原方向导数模型把梯度第二分量 2 误作 1。与同一公式生成的数值参考对照无法发现建模错误。现按题意更正为 (6x+8)/5，反方向值为 −2.8，并按题意单独对照 126 个概念题键。抽样脚本改为固定锚点，并纳入原有验证作业。

正式发行按[冻结门禁](../gates.md)和[版本治理](versioning.md)验收。完整位置、不同源码和独立整单元目标的下限分别为 600、550、400。各 1,000 项为后续研发方向。禁止用重绘代替执行或用换参增加题数。直至主线验证、正式标签、Latest 和生产匿名复验全部一致，不能宣布正式发行。
