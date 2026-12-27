# Mathesis 架构决策

## 01　保留可校验的静态正文

[Quarto](https://quarto.org/docs/computations/julia.html) 的可执行代码块将源文件与结果一起组织。沿用已有导入器与源哈希，避免重新执行全书的成本。以现有 0.27 版为内容边界，正文与 MIT 署名不变。Quarto CLI 仓库主许可证为 MIT，发行包包含单独条款的组件，本站不分发该程序。

BookAdapter 读入章节并提取单元。每章有独立的 documents/{slug}.json，按书、版本、章、语种和锚点寻址。段落与图像编号只在锁定版本内稳定，改版需迁移。两版的段落拆分不同，映射保留到可靠的共同标题、非编者公式、题目和代码锚点，不推断逐句对应。digest 只比较源码字节。同一代码 ID 不表示两个版本逐字相同。静态输出按单元和来源保留。语法高亮使用现有 MIT 构建依赖 Shiki 的 Julia 语法，仅输出转义后的分色文本。普通翻页不请求全章 JSON 或符号计算模块。

## 02　执行与隔离

[Pluto](https://plutojl.org/en/docs/reactivity/)（MIT）利用表达式依赖驱动更新。[Observable Framework](https://observablehq.com/framework/reactivity)（ISC）提供类似的声明式数据流。Matsh 只声明可审核的依赖边。flow 在初始化时检查环路和未知引用，缓存每个节点的最新值，变更先在副本计算，成功才提交。滑块同一帧合并，推导进度不会重新绘图。原书有重名定义、宏、包和副作用，不能当作纯函数图。[JuliaSyntax](https://github.com/JuliaLang/JuliaSyntax.jl)（MIT）可用于后续 Julia 静态分析，但语法树自身不证明运行安全。

[PlutoSliderServer](https://github.com/JuliaPluto/PlutoSliderServer.jl)（Unlicense）有限参数预计算适合静态发布，组合数量随耦合参数增长。用 Julia Base 原式和曲线采样复算有限内容，未部署服务。对照 [JupyterLite](https://jupyterlite.readthedocs.io/en/stable/)（BSD-3-Clause）的浏览器内核运行方式，本书不下载完整语言环境。每次表达式计算仅启动一个专用 Worker，禁止任意代码、宏和属性访问，无动态代码生成。语法、长度、点数、矩阵与计算步数分别设限，加载上限 8 秒，计算超时 2.5 秒、替换任务或主动停止均执行 [terminate](https://developer.mozilla.org/en-US/docs/Web/API/Worker/terminate)。Worker 本身能够联网，限制来自封闭语法和固定算子。浏览器不给它单独的硬内存配额。原始 Julia 草稿只能在本机保存或导出为文本，不能在站内执行。不得把未审核输入传给本机 Julia。

## 03　计算与绘图

[Symbolics.jl](https://symbolics.juliasymbolics.org/stable/)（MIT）需要 Julia 环境。[MathLive](https://mathlive.io/mathfield/) 和 [Compute Engine](https://epsil.dev/compute-engine/)（MIT）提供公式输入、MathJSON 与符号计算。[Math.js](https://mathjs.org/docs/expressions/security.html)（Apache-2.0）提示表达式及资源消耗风险。本轮优先复用仓库已有的有序 AST、约束集、精确有理式、符号微分、区间分析及数值例程，减少解析差异和下载成本。独立保留 TeX 与 KaTeX MathML，保守识别完整初等式。表达式答题以有理多项式交叉乘法检验，存在额外定义域排除时不判对。数值题使用绝对容差 10⁻⁷。一般积分、分支选择和任意恒等式不自动推断。

[Makie](https://docs.makie.org/stable/explanations/observables)（MIT）的 Observable 与 [JSXGraph](https://jsxgraph.org/home/)（双许可，另核对具体发行版）启发图形与读数同步。保留轻量 SVG、已有自适应采样和按需 Three.js 曲面。重绘按明确源码模板选择函数、区间，再对照独立 Julia 采样。没有嵌入外部绘图脚本。未知间断点、极窄峰值与高频信号可能超出有限采样的辨识能力。数表与公式是核对途径。

## 04　验证和发行

CI 只在新 PR 修订上取消旧运行。Julia 任务独立生成原有基准和新增的两组参考，执行对应 Vitest 文件。verify 执行剩余套件和全部浏览器检查。保留 CodeQL 扩展查询、依赖审计和主线指针检查。deploy 是由 CI 调用的部署步骤，仅发布主线已验证产物，未重复构建。
