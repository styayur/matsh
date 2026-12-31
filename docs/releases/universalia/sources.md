# 来源和技术决策

## 内容许可

|来源、作者与核对版本|正文及译改|附件、署名与本站处理|
|---|---|---|
|[Calculus with Julia](https://github.com/jverzani/CalculusWithJuliaNotes.jl/tree/9916ae48a3ea873d47d9c50b9bad3439af3de409) · John Verzani 与贡献者，0.27|该[提交许可](https://raw.githubusercontent.com/jverzani/CalculusWithJuliaNotes.jl/9916ae48a3ea873d47d9c50b9bad3439af3de409/LICENSE)为 MIT，衍生分发保留版权和许可。|沿用 [NOTICE](../../../NOTICE) 中排除、替换与第三方说明。图像散列和源码清单沿用 [语料审计](../../corpus/source.json)。双语整书，73 项，公共设置另列。|
|[Notes on Diffy Qs](https://www.jirka.org/diffyqs/) · Jiří Lebl，6.12，提交 3c01c315|[双许可](https://raw.githubusercontent.com/jirilebl/diffyqs/v6.12/LICENSE.md)中选择 [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)，译改署名、标变更、同许可、链接原作和条款。|只导入第一章四个带标签公式，移除版式宏及结尾标点。新增导读随选段同许可。没有搬运图片、源程序和附件。导读双语，未宣称译本。|
|[Matsh 原创课程](../../../books/fields) · 1.0|MIT。中英配对模型、问答及说明，保留许可。|独立编制，图形由本站运行时生成。按同一 ID 配对标题、解说、题目，形成可复用的[术语表](../../../books/fields/glossary.json)与句对。未完成独立译审。|
|[Linear Algebra](https://hefferon.net/linearalgebra/) · Jim Hefferon，在线发行页，版号待锁定|[许可页](https://hefferon.net/source.html)为 GNU FDL 或 CC BY-SA 3.0 US。若选后者需署名、同许可、保留变更和链接。|未逐一核验图、答案册和代码。仅研究。注意与下文的 TU Delft 同名教材区分。|
|[Linear Algebra – 2nd edition](https://doi.org/10.59490/mt.241) · André Hensbergen、Nikolaas Verhulst，TU Delft OPEN Books，上游 7c01d97|[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)，无商业限制；个别插图为 CC BY-SA 3.0、足球积分表示例为 CC BY-SA 4.0，详见 [LICENSE.zh-CN.md](../../../books/linear-algebra/LICENSE.zh-CN.md)。|[站内交互版、离线包与第三方声明](../../../books/linear-algebra/)。使用随书本地 MathJax，保留 Grasple/openla 嵌入；非官方译本，不代表原作者或 TU Delft 背书。|
|[Introduction to Modern Statistics](https://openintrostat.github.io/ims/index.html) · Çetinkaya-Rundel、Hardin，第二版，2026-03-31|原书及本次改编 CC BY-SA 3.0。保留来源与衍生链。|[英文书及资源记录](../../../books/ims/manifest.json)，照片单列。|
|[Random](https://www.randomservices.org/random/Credits.html) · Kyle Siegrist，2026 网页|[首页](https://www.randomservices.org/random/)链接 CC BY 2.0，致谢页链接 CC BY 1.0。保留两处声明和作者署名。|[英文书及资源记录](../../../books/random/manifest.json)，单列外部图像，原站附属应用与数据集仅链接。|
|[Complex Analysis](https://complex-analysis.com/content/license.html) · Juan Carlos Ponce Campuzano，2019–2026 网页|[上游 58d431a 的声明](../../../books/complex-analysis/LICENSE)与非官方简体中文译本均采用 CC BY-NC-SA 4.0。|[站内交互版、下载与第三方声明](../../../books/complex-analysis/)。全部 42 页共用原书的 MathJax 和交互小程序。|
|[MIT OCW 18.03](https://ocw.mit.edu/courses/18-03-differential-equations-spring-2010/) · MIT，2010 春|按[条款](https://ocw.mit.edu/pages/privacy-and-terms-of-use/)核对 CC BY-NC-SA 4.0，要求非商业、署名、同许可并说明改编。|教材、外部图片、视频与代码另核，外链。|
|[Fundamentals of Numerical Computation](https://fncbook.com/) · Driscoll、Braun，书架锁定 Julia 2022|未确认 SIAM 版本的整书译改与再分发授权。|在线代码与印刷版权分开，未复制任何附件、正文和插图。外链。|

外链均不计作导入。以上为实际评估版本。未锁定的最新版本与附件权利不推定为已核准。运行时分发的依赖和既有内容另见 [NOTICE](../../../NOTICE) 与构建生成的 licenses.txt。

## 选型与局限

- [CortexJS](https://mathlive.io/compute-engine/guides/latex-syntax/) 支持 MathJSON 和错误恢复。npm 查询 0.238.0 为 MIT，解包 33,182,282 字节，该数值并非网络包大小。MathLive 提供输入组件。保留原有 AST 的域约束和精确有理式，MathIR 在内容层表示绑定和不可计算对象。只接受通过本地 KaTeX 注解和显示内容双向一致检查的 MathML。自由输入和完整 CAS 未引入。
- [JuliaSyntax](https://github.com/JuliaLang/JuliaSyntax.jl)、Pluto、PlutoSliderServer、Symbolics、Observable 和 JupyterLite 的运行与许可取舍沿用[已有调研](../mathesis/ADR.md)。本轮采用 Julia 1.10 的 Meta.parseall，解释固定运算白名单，禁止执行书中脚本。按源码散列发布核对表。多语变体各自匹配，局部函数和原书答案比对单列。
- [STACK](https://docs.stack-assessment.org/en/Authoring/Answer_Tests/) 的按数学类型选择判定方式适合借鉴。保留有理式等价与定义域分支。新题使用带绝对下限的数值容差。答案键校验只说明与原书一致。Lean 4 需要另行形式化定义和定理，未把有限抽样称为证明。
- 多教材索引采用 BookAdapter 元数据和路由模型。Quarto/HTML 走现有校验导入，结构化 JSON 走字段校验，选段通过固定标签从 TeX 抽取。Markdown、MyST、Notebook（尤其含输出）、[PreTeXt](https://pretextbook.org/) 分别需要交叉引用解析、指令白名单、富输出净化或 XML 资源解析。尚未实现任意外部教材的一键导入。旧阅读器的整书渲染仍以 Julia 书为主。
- 对照 JSXGraph、Makie、Manim、Desmos 的连动和逐步演示思路，沿用现有 SVG、Three.js 与 Canvas，避免同时维护多个事件系统。空间等值面演示用解析参数化和正交投影。相位图用模控制亮度。未提供通用隐式曲面提取。
- 独立参考由 NumPy、SciPy、SymPy 生成。微基准包含 Wasm 单次标量乘法与 JS、增量依赖图未变分支、稀疏索引检索的基础解析成本。标量调用没有显示出足以引入 Wasm 运行时的优势。JS 计时不等同于绘制帧率。
