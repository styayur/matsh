# 勘误记录（zh-CN）

> **Matsh 复核 · E-14 单射性练习**　[离线包](README.md)中的第 3 章网页和 Markdown 源文件都保留了“有解，它就有无穷多个解”这句笔误。下方 E-14 所述的中文修订没有出现在这两份文件中。矩阵每一列都有主元时，齐次方程组只有零解。若原方程组有两个解，它们的差就是零向量，所以这两个解相同。这与命题的第 ii 项一致。

本文件记录中文本地化过程中发现的上游数学/文字问题。
按项目约定，**本地化不静默修改上游数学**，以与所跟踪的 `published` 基线保持
数学一致；下列条目仅记录、并给出建议修正，供维护者与上游参考。

- 上游基线：`upstream/published` @ `7c01d9742082b1f25fb8bd46284f976fe90fcd62`（2026-10-19）
- 上游修订分支：`upstream/patches_2nd_edition` @ `cc6dac5f02d204ed3e1267bcbde5b394dffa1e6e`（2026-12-07）

## E-1 特征多项式公式花括号缺失

- 位置：`Chapter7/LeastSquares.md`，`{prf:example} Ex:LeastSquares:LineFit2` 附近（约 1218 行）
- 原文（published 基线）：
  `The coefficients of the least-squares line $y = \hat{a}x  + \hat{b$ for the set of points ...`
- 问题：`$y = \hat{a}x  + \hat{b$` 中 `\hat{b` 缺少闭合花括号 `}`，导致行内公式
  提前在 `$` 处结束，`\hat{b` 被当作普通文本渲染。
- 建议修正：`$y = \hat{a}x + \hat{b}$`
- 上游状态：已在 `upstream/patches_2nd_edition`（提交 `cc6dac5`，PR #46）中修复；
  尚未进入 `published`。
- 中文处理：保持与 `published` 基线一致，未擅自改动；已在此登记。

## E-2 连续动力系统微分方程组下标笔误

- 位置：`Chapter9/DynSystContinuous.md`（约 57 行），线性系统 `\dot{x}=Ax` 的一般形式
- 原文（published 基线）：
  `x_{2}'&=a_{21}x_{2}+a_{22}x_{2}+\cdots +a_{2n}x_{n},\\`
- 问题：第一项应为 `a_{21}x_{1}`，原文误写为 `a_{21}x_{2}`。
- 建议修正：`x_{2}'&=a_{21}x_{1}+a_{22}x_{2}+\cdots +a_{2n}x_{n},\\`
- 上游状态：已在 `upstream/patches_2nd_edition`（提交 `1e3e926`，PR #35/#37）中修复；
  尚未进入 `published`。
- 中文处理：保持与 `published` 基线一致，未擅自改动；已在此登记。

## E-3 Gram-Schmidt 例子中行内公式跨行断裂

- 位置：`Chapter7/GramSchmidt.md`，`{prf:example} Ex:GramSchmidt:NonOrthog`（约 224–225 行）
- 原文（published 基线）：
  `The explanation is that $\vect{b}_2 = \vect{a}_{2} - \operatorname{proj}_{\vect{a}_1}(\vect{a}_2) =`（行尾）
  下一行：`\vect{a}_{2} - \vect{a}_{2} = \vect{0}$, since $\vect{a}_2$ lies in $\operatorname{Span}\{\vect{a}_1\}$.`
- 问题：行内公式 `$...$` 跨越换行。MyST/Sphinx 的行内数学不跨行，因此公式
  `b_2 = a_2 - proj(...)` 不闭合，而英文短语 `, since` 与 `lies in` 反而被
  成对的 `$` 包住、当作数学文本渲染（英文官方站点上可见）。
- 建议修正：把公式合并到同一行，例如
  `The explanation is that $\vect{b}_2 = \vect{a}_{2} - \operatorname{proj}_{\vect{a}_1}(\vect{a}_2) = \vect{a}_{2} - \vect{a}_{2} = \vect{0}$, since $\vect{a}_2$ lies in $\operatorname{Span}\{\vect{a}_1\}$.`
- 上游状态：截至 `published` 基线未见修复记录。
- 中文处理：为与 `published` 基线保持字节级一致的数学节点序列，该行的公式与
  `, since` / `lies in` 片段原样保留英文；已在此登记。

## E-4 谱分解例子中行内公式跨行断裂

- 位置：`Chapter8/SymmetricMatrices.md`，`{prf:example} Ex:SymmetricMat:SpectralDecomp2`（约 1091 行）
- 原文（published 基线）：
  `For the matrix $A = \begin{pmatrix} \n ... \end{pmatrix}$ we had already found the orthogonal decomposition $A = QDQ^{-1}= QDQ^T$ with`
- 问题：矩阵 $A$ 的行内公式 `$...$` 跨越换行。MyST/Sphinx 的行内数学不跨行，
  因此 `\end{pmatrix}` 后行的英文短语 `we had already found the orthogonal
  decomposition` 被成对的 `$` 包住、当作数学文本渲染（英文官方站点上可见）。
- 建议修正：把矩阵公式移入独立行间公式 `$$...$$`，例如
  `For the matrix
  $$ A = \begin{pmatrix} 1 & 2 & 2 & 0 \\ 2 & -1 & 0 & 2 \\ 2 & 0 & -1 & -2 \\ 0 & 2 & -2 & 1 \end{pmatrix} $$
  we had already found the orthogonal decomposition $A = QDQ^{-1}= QDQ^T$ with`
- 上游状态：截至 `published` 基线未见修复记录。
- 中文处理：为与 `published` 基线保持字节级一致的数学节点序列，该短语原样保留
  英文；已在此登记。

## E-5 向量与点的关系中 "plane" 误作 "place"

- 位置：`Chapter1/Vectors.md`（published 基线约 321 行），"点与向量"小节首段
- 原文（published 基线）：
  `In other words, any point $P$ in the place can be described by saying how far it is to the right of $O$ ...`
- 问题：`in the place` 应为 `in the plane`（在平面内），属英文拼写笔误，不影响公式。
- 建议修正：`in the place` → `in the plane`。
- 上游状态：已在 `upstream/patches_2nd_edition`（提交 `f702f67`，PR #38）中修复；
  尚未进入 `published`。
- 中文处理：纯文字笔误不涉及数学节点，中文按正确含义译为"平面上任意一点 $P$"（与上游修订后语义一致）。

## E-6 余子式例子中行内公式跨行导致矩阵不渲染

- 位置：`Chapter5/DeterminantsViaCofactors.md`，例 `Ex:DetCofactors:3x3det`（约 186–191 行）
- 原文（published 基线）：
  ```
  Let us compute the cofactor expansion of the matrix
  $A = \left(\begin{array}{rrr} a_{11} & a_{12} & a_{13} \\
  ...
  \end{array}\right)
  $ along its third row.
  ```
- 问题：该矩阵用一对跨行的单个 `$` 定界。MyST 行内数学不跨行，因此这个矩阵**不产生数学节点**，
  英文官网把它显示为字面 LaTeX 文本（前后各一个 `$`）。
- 建议修正：改为行间块，例如：
  `Let us compute the cofactor expansion of the matrix` + `$$A = \left(\begin{array}{rrr} ... \end{array}\right)$$` + `along its third row.`
- 上游状态：截至 `published` 基线未见修复记录。
- 中文处理：为保持数学节点序列完全一致（此处 EN 无节点），中文原样保留这组跨行 `$` 位置结构。

## E-7 齐次解差向量方程组各行常数下标误写

- 位置：`Chapter2/SolutionSets.md`（约 261–264 行），证明非齐次方程两个解之差为对应齐次方程解的推导
- 原文（published 基线）：第 1、2、m 行的右端依次为
  `&=&b_{1}-b_{1}&=&0,`（三行均为 `b_{1}-b_{1}`）
- 问题：第 2 行与第 m 行的下标应分别为 `2` 与 `m`，即 `b_{2}-b_{2}`、`b_{m}-b_{m}`。
  （对最终结论 `b_i - b_i = 0` 无影响，但行指标不一致。）
- 建议修正：第 262、264 行分别改为 `b_{2}-b_{2}`、`b_{m}-b_{m}`。
- 上游状态：截至 `published` 基线未见修复记录。
- 中文处理：按约定保持与基线公式逐字节一致，未改动，在此登记。

## E-8 硫化钠化学式误写为 NaS（及文字方向问题）

- 位置：`Chapter2/SolutionSets.md`，例 `App:SolSet:ChemReac`（约 344 行）
- 原文（published 基线）：
  `... gives sodium sulfide ($\ce{NaS}$) and carbon dioxide ($\ce{CO2}$). How much carbon do we need to add to a quantity of sodium sulfide in order to turn it all into sodium sulfate?`
- 问题：硫化钠的化学式应为 `Na2S`（本例下文向量写法即 `Na2S`），此处误作 `$\ce{NaS}$`。
  另外，紧随其后的提问"需要加入多少碳才能把硫化钠转化为硫酸钠"在化学方向上与所配平的
  反应（硫酸钠 + 碳 → 硫化钠 + 二氧化碳）相反。
- 建议修正：`$\ce{NaS}$` → `$\ce{Na2S}$`；提问方向建议上游一并核对。
- 上游状态：截至 `published` 基线未见修复记录。
- 中文处理：化学式属于行内数学节点，保持与基线逐字节一致（仍为 `\ce{NaS}`），在此登记。

## E-9 标准基展开推导中的两处下标/符号遗漏

- 位置：`Chapter2/LinearCombinations.md`（约 342–344 行），`\begin{align*}` 推导块内
- 原文（published 基线）：
  ```
  \begin{pmatrix} 0 \\ 1 \\ \vdots \\ 0 \end{pmatrix}+ \cdots a_n
  \begin{pmatrix} 0 \\ 0 \\ \vdots \\ 1 \end{pmatrix} \\
  &= a_n\mathbf{e}_1+a_2\mathbf{e}_2+ \cdots +a_n\mathbf{e}_n.
  ```
- 问题：`+ \cdots a_n` 中省略号后缺少 `+`（应为 `+ \cdots + a_n`）；下一行首项 `a_n\mathbf{e}_1`
  按展开逻辑应为 `a_1\mathbf{e}_1`。另约 93 行 `$2\mathbf{v}_1-\mathbf{v_2}$` 中 `\mathbf{v_2}`
  的下标被纳入 `\mathbf` 花括号（规范写法为 `\mathbf{v}_2`，仅为排版不一致）。
- 建议修正：`+ \cdots a_n` → `+ \cdots + a_n`；`a_n\mathbf{e}_1` → `a_1\mathbf{e}_1`。
- 上游状态：截至 `published` 基线未见修复记录。
- 中文处理：保持与基线公式逐字节一致，未改动，在此登记。

## E-10 复数极坐标幂运算表中第 10 次幂多出一个 i（及主值记号说明不符）

- 位置：`Appendices/ComplexNumbersPolar.md`（约 609 行，以及约 19 行）
- 原文（published 基线）：
  - 609 行：`(\theta i)^2 &= -\theta^2 & (\theta i)^6 &= -\theta^6 & (\theta i)^{10} &= -\theta^{10}i \\`
  - 19 行：`We write the principal value using a capital A. Thus we have $-\pi < \arg{z} \leq \pi$.`
- 问题：`(\theta i)^{10}` 为偶次幂，应等于 `-\theta^{10}`，原文多写了因子 `i`（同行 2、6 次幂及 4、8 次幂均正确）。
  另第 19 行文字称主值用大写字母 A 表示（通常即 `Arg`），但紧接公式仍写小写 `\arg{z}`，记号说明与公式不一致。
- 建议修正：`-\theta^{10}i` → `-\theta^{10}`；第 19 行统一为 `Arg` 或删去"用大写字母 A 表示"的说明。
- 上游状态：截至 `published` 基线未见修复记录。
- 中文处理：公式保持与基线逐字节一致，在此登记。

## E-11 行列式定向定义中行内公式跨行断裂

- 位置：`Chapter5/DeterminantsGeometric.md`，定义 `Dfn:DetGeometric:Orientation`（159–161 行）
- 原文（published 基线）：
  ```
  The **determinant** of the ordered set $(\vect{u},\vect{v})$ of two vectors $\vect{u} =\left(\begin{array}{c} a \\ b \end{array}\right)
  $ and $\vect{v}=\left(\begin{array}{c} c \\ d \end{array}\right)
  $ in $\R^2$ is defined as
  ```
- 问题：两个向量的行内 `$...$` 跨行断开，英文单词 `and` 与 `in` 被相邻 `$` 配对吞入，成为伪数学节点，
  向量 `\vect{u}`、`\vect{v}` 与 `\R^2` 反而不渲染为数学（与 E-3、E-4 同类）。
- 建议修正：把每个向量矩阵完整写进同一行的 `$...$` 内。
- 上游状态：截至 `published` 基线未见修复记录。
- 中文处理：保留相同的 `$` 位置结构与英文 `and` / `in` 伪节点，保证数学节点序列一致。

## E-12 复数除法推导符号反复及多处以次方/标签引用笔误

- 位置：`Appendices/ComplexNumbersCartesian.md`（约 243、522、594 行）
- 原文（published 基线）：
  - 242 行 `&= \frac{(ac+bd)+(-ad+bc)i}{(c^2+d^2)+(-cd+cd)i} \\`（此项正确），
    下一行 243 行变为 `&= \frac{(ac+bd)+(ad-bc)i}{c^2+d^2} \\`（虚部系数符号被翻转，应为 `(-ad+bc)i` 或 `(bc-ad)i`，末行结果 `bc-ad` 又回到正确值）。
  - 522 行：`Because $p(z_1)=0$ for $j\in\{1,\ldots,k\}$, ...`（条件变量 `z_1` 与 `j` 不对应，应为 `p(z_j)=0` 或 `z_k`）。
  - 594 行（`realpoly` 代数重数部分证明内）：`{prf:ref}`Thm:ComplexNumbers:realpoly` shows that we can write ...`（引用定理自身，疑应为唯一零点定理 `uniquezeros`）。
- 建议修正：243 行恢复 `(-ad+bc)i`；522 行统一指标；594 行核对并改为被引用的正确定理标签。
- 上游状态：截至 `published` 基线未见修复记录。
- 中文处理：公式与引用标签按基线原样保留，在此登记。

## E-13 复特征值实向量记号笔误

- 位置：`Chapter6/ComplexEigenvalues.md`（约 225 行），复特征向量实部/虚部推导中
- 原文（published 基线）：`since $A$ is a real matrix, and $\vect{u}$ and $\vect{v}$ are supposed to be real.`
- 问题：上下文刚分解出 `\vect{u}-i\vect{w}`，此处应为 `\vect{u}` 和 `\vect{w}` 应为实向量，误写成 `\vect{v}`。
- 建议修正：`$\vect{u}$ and $\vect{v}$` → `$\vect{u}$ and $\vect{w}$`。
- 上游状态：截至 `published` 基线未见修复记录。
- 中文处理：保持与基线公式一致，在此登记。

## E-14 单射性证明解答中的逻辑结论笔误

- 位置：`Chapter3/Injectivity_and_surjectivity.md`，例 `Exc:InjSurj:InjChars` 解答（约 258 行）
- 原文（published 基线）：`That is, each linear system $A\mathbf{x} = \mathbf{b}$  will have either zero solutions or one solution. Consequently, if $A\vect{x}=\vect{b}$ has a solution, it has infinitely many, contradicting [ii.](#Item:InjSurj:InjisUniqueSol).`
- 问题：前句刚得出解集只可能是零解或唯一解，紧接着的结论应为"若有解则有**唯一**解（exactly one solution）"，
  原文误写成"有无穷多解（it has infinitely many）"，与同句"矛盾"的结论方向也相反。
- 建议修正：`it has infinitely many` → `it has exactly one`（或 `it has a unique solution`）。
- 上游状态：截至 `published` 基线未见修复记录。
- 中文处理：按约定公式不动；该处散文译文按上下文正确逻辑译出（"若它有解，则只有唯一解"），在此登记。

## E-15 线性无关反证法中解出 v_j 的首项符号错误

- 位置：`Chapter2/LinearIndependence.md`（约 488 行），证明 `Span S = Span S \ {v_k}` 最大性段落
- 原文（published 基线）：由 `v_k = c_1 v_1 + \cdots + c_{k-1}v_{k-1} + c_{k+1}v_{k+1} + \cdots` 移项解出 `v_j`，写为
  `\mathbf{v}_{j}=\frac{1}{c_{j}}(c_{1}\mathbf{v}_{1}-\cdots -c_{k-1}\mathbf{v}_{k-1}+\mathbf{v}_{k}-c_{k+1}\mathbf{v}_{k+1}-\cdots)`。
- 问题：把 `+c_1\mathbf{v}_1 + \cdots` 移到等式左边再除以 `c_j`，括号内首项应为负号，
  即 `-c_{1}\mathbf{v}_{1} - \cdots - c_{k-1}\mathbf{v}_{k-1} + \mathbf{v}_k - \cdots`，原文首项误作 `+c_1\mathbf{v}_1`。
- 建议修正：括号内首项 `c_{1}\mathbf{v}_{1}` 前加负号（改为 `-c_{1}\mathbf{v}_{1}-\cdots -c_{k-1}\mathbf{v}_{k-1}+\mathbf{v}_{k}-...`）。
- 上游状态：截至 `published` 基线未见修复记录。
- 中文处理：公式保持与基线逐字节一致，未改动，在此登记。

## E-16 特征多项式章节多处符号/矩阵元素与交叉引用笔误

- 位置：`Chapter6/CharPolynomial.md`
- 原文与问题（published 基线）：
  1. 约 82 行：旋转矩阵例中"Since this polynomial has no zeros, the matrix $A$ has no real eigenvalues"——此处讨论的是旋转矩阵 $R$，$A$ 应为 $R$。
  2. 约 149 行：按首行展开行列式证明中"each term is the product of $n$ entries of $M$, where each row and each column of $A$ is represented exactly once"——$A$ 应为 $M$。
  3. 约 566 行：`Prop:Eigenvalues:SumEigenvaluesAndTrace` 自身的证明（546 行起）中写 `Comparing this with the expressions for the coefficients we found in {prf:ref}`Prop:Eigenvalues:SumEigenvaluesAndTrace``，引用命题自身，疑应为特征多项式系数表达式或 `Cor:Eigenvalues:TraceCoefficient`。
  4. 约 600 行：计算 `\operatorname{det}A` 时首行用圆括号 `\begin{pmatrix}...\end{pmatrix}` 表示矩阵而非行列式竖线。
  5. 约 620 行：Cayley–Hamilton 例 `Ex:Eigenvalues:CayleyHamilton`（$A=\begin{pmatrix}1&2\\4&5\end{pmatrix}$）中
     `\begin{vmatrix} 1-\lambda & 2 \\ 3 & 5-\lambda \end{vmatrix}` 左下角 `3` 应为 `4`（下一行 `- 8` 与常数 `-3` 均按 $2\times4$ 正确计算）。
     约 624 行文字 `interpret the term $3$ as the matrix $3I$` 漏负号（常数项为 `-3`，627 行代入时正确写为 `-3I`）。
- 建议修正：按上述对应项逐一更正符号、矩阵元素与引用标签。
- 上游状态：截至 `published` 基线未见修复记录。
- 中文处理：公式与引用标签均保持与基线逐字节一致；纯文字符号说明按原文直译并在此登记。

## E-17 连续动力系统多处公式符号/上下三角/实虚部笔误

- 位置：`Chapter9/DynSystContinuous.md`（published 基线）
- 原文与问题：
  1. 约 103 行（命题 `Prop:DynSystContinuous:LinComb`）：`is also a solution to $\vect{x}=A\vect{x}'$`——左右导数撇号颠倒，应为 `$\vect{x}'=A\vect{x}$`。
  2. 约 411 行：矩阵 `A=\begin{pmatrix} -\beta&0\\ \beta &-\alpha \end{pmatrix}` 为**下三角矩阵**，原文写 `Since $A$ is an upper diagonal matrix`（upper diagonal 误作下三角）。
  3. 约 441 行：紧接证明实部与虚部组合等于 `\Re{\vect{v}e^{\lambda t}}`、`\Im{\vect{v}e^{\lambda t}}` 的恒等式后，结论写 `hence $\Re{\vect{v}}$ and $\Im{\vect{v}}$ are solutions, too.`，漏掉了指数因子 `e^{\lambda t}`（应为 `\Re{\vect{v}e^{\lambda t}}` 与 `\Im{\vect{v}e^{\lambda t}}`）。
  4. 约 213–216 行：齐次零系数写成带双下标的 `0_{12}` 等且 214 行首项误作 `x_2`；233–288 行对角化展开中特征向量分量下标与特征值指标 `i` 混用（已登记疑点，建议上游核对）。
- 建议修正：按上述对应项更正撇号位置、`lower triangular matrix`、实虚部指数因子及下标。
- 上游状态：截至 `published` 基线未见修复记录（E-2 的 `a_{21}x_{2}` 已在修订分支修复）。
- 中文处理：公式保持与基线逐字节一致；第 2 处“下三角”散文按正确含义译出并在此登记。

## E-18 线性变换几何中行内公式跨行断裂产生 4 个英文伪节点

- 位置：`Chapter3/GeometryofLinearTransformations.md`（218–219 行），线性性验证段末
- 原文（published 基线）：
  ```
  so $T(\mathbf{u}_{1}+\mathbf{u}_{2})=(d_{\mathbf{u}_{1}}+d_{\mathbf{u}_{2}})
  \mathbf{v}=T(\mathbf{u_{1}})+T(\mathbf{u}_{2})$. The proof that $T(c\mathbf{u})=cT(\mathbf{u})$ for any $\mathbf{u}$ in $\mathbb{R}^{2}$ and any scalar $c$ is analogous.
  ```
- 问题：首行的行内公式 `$...$` 跨行闭合（与 E-3/E-4/E-11 同类），导致后续 `$` 错位配对，
  `. The proof that `、` for any `、` in `、` and any scalar ` 被吞成 4 个伪数学节点（`.Theproofthat`、`forany`、`in`、`andanyscalar`），正文句法破碎。
- 建议修正：把第一行末尾公式完整闭合到同一行内（并去掉 `\mathbf{u_{1}}` 不一致括号写法）。
- 上游状态：截至 `published` 基线未见修复记录。
- 中文处理：保留相同 `$` 结构与原样英文伪节点，保证数学节点序列一致。

## E-19 线性系统通解命题结论与证明移项符号不一致

- 位置：`Chapter2/MatrixVectorProduct.md`（约 402 行命题陈述与约 433 行证明推导）
- 原文（published 基线）：
  - 402 行命题陈述：`c'_{i}=c_{i}+d_{i}`（即非齐次两个特解之差满足解差关系时，新解为 `c' = c + d`）。
  - 433、441 行证明：推得 `(\mathbf{c} -\mathbf{c'}) = \mathbf{d}`，移项等价于 `\mathbf{c'} = \mathbf{c} - \mathbf{d}`（符号相反）。
- 问题：命题中的 `\mathbf{d}` 与证明中的 `\mathbf{d}` 相差一个负号（虽然由于齐次解对取负封闭，最终命题本身仍成立，但中间等式符号前后不一致）。
- 建议修正：统一符号约定（例如将证明中的向量关系写为 `\mathbf{c'} - \mathbf{c} = \mathbf{d}` 或把命题写为 `c'_i = c_i - d_i`）。
- 上游状态：截至 `published` 基线未见修复记录。
- 中文处理：公式保持与基线逐字节一致，在此登记。

## E-20 行化简求行列式中的求和下标与省略号逗号笔误

- 位置：`Chapter5/DeterminantsViaRowReduction.md`（约 741 行与 373 行）
- 原文（published 基线）：
  - 741 行：`\sum_{j=1}^n (-1)^{i+2} {a}_{i1}\operatorname{det}\big({A}_{i1}\big)`（前一项 `\sum_{i=1}^n (-1)^{i+2} \bar{\bar{a}}_{i2}...` 改用 `i` 后，第二项求和下限误作 `j=1` 而项内仍用 `i`）。
  - 373 行：`A = E_1E_2\ldots, E_k.`（乘积序列中 `\ldots` 后多出逗号，规范应为 `E_1E_2\cdots E_k`）。
- 建议修正：`741` 行 `\sum_{j=1}^n` 改为 `\sum_{i=1}^n`（并核对上一等式左端指标一致性）；373 行改为 `E_1E_2\cdots E_k`。
- 上游状态：截至 `published` 基线未见修复记录。
- 中文处理：公式保持与基线逐字节一致，在此登记。

## E-21 内积章距离对称性与三角不等式推导中的三处笔误

- 位置：`Chapter1/Inner_Product.md`（published 基线约 592、926、938 行）
- 原文与问题：
  1. 约 592 行（投影唯一性证明）：紧接公式定义投影为 `\operatorname{proj}_{\mathbf{v}}(\mathbf{w}) = \mathbf{\hat{w}}` 后，原文写 `the vector $\mathbf{w}$ is easily constructed`，其中 `\mathbf{w}` 应为 `\mathbf{\hat{w}}`。
  2. 约 926 行（距离对称性证明末等号）：全串为 `\operatorname{dist}(\mathbf{u},\mathbf{v})=...=\operatorname{dist}(\mathbf{u},\mathbf{v})`，首尾写成同一式子（同语反复），末项应为 `\operatorname{dist}(\mathbf{v},\mathbf{u})`。
  3. 约 938 行（距离三角不等式数组）：`\left\|\mathbf{w}-\mathbf{v}\left\|+\right\|\mathbf{v}-\mathbf{u}\right\|` 中范数定界符 `\left\|` 与 `\right\|` 交叉错配（第二范数两端写成了 `\left\|` 和 `\right\|` 错位为 `\left\|` 起始与 `\right\|` 提前闭合），且末行 `\operatorname{dist}(\vect{u},\vect{v}) + \operatorname{dist}(\vect{v},\vect{w})` 的向量顺序与前一行 `\mathbf{w}-\mathbf{v}`、`\mathbf{v}-\mathbf{u}` 不一致（虽由对称性数值等价，记号宜统一）。
- 建议修正：分别改为 `\hat{\mathbf{w}}`、末项 `dist(\mathbf{v},\mathbf{u})`、规范配对的 `\left\|\mathbf{w}-\mathbf{v}\right\|+\left\|\mathbf{v}-\mathbf{u}\right\|`。
- 上游状态：截至 `published` 基线未见修复记录。
- 中文处理：公式保持与基线逐字节一致，在此登记。

## E-22 相似矩阵段落把“标准基”误写为“标准矩阵”

- 位置：`Chapter6/Diagonalizability.md`（约 251 行）
- 原文（published 基线）：`the change-of-coordinates matrix from the basis $\mathcal{B}$ to the standard matrix`
- 问题：`to the standard matrix` 应为 `to the standard basis`（坐标变换矩阵是从基 $\mathcal{B}$ 到标准基，而非“标准矩阵”）。
- 建议修正：`to the standard matrix` → `to the standard basis`。
- 上游状态：截至 `published` 基线未见修复记录。
- 中文处理：纯文字术语笔误，译文按正确含义译为“从基 $\mathcal{B}$ 到标准基的坐标变换矩阵”，在此登记。

## E-23 幂法收敛速度与特征值列表中的下标重复笔误

- 位置：`Chapter9/PowerMethod.md`（published 基线约 260、333 行）
- 原文（published 基线）：
  - 260 行：`the ratio $|\lambda_2/\lambda_2| = 4/9 = 0.4444\ldots$ is much smaller than $1$`——比值写成 $\lambda_2/\lambda_2$（恒为 1），分母应为第二特征值外的首特征值 $\lambda_1$，即 $|\lambda_2/\lambda_1|$（数值 $4/9$ 与 $|\lambda_2/\lambda_1|$ 语境相符，建议上游一并核对数值平方关系）。
  - 333 行：`\lambda_1 = 11.47812, \quad \lambda_{2} = -7.80107 , \quad \lambda_{2} = 2.32294.`——三个不同特征值中第三个下标误写为 `2`，应为 `\lambda_{3}`。
- 上游状态：截至 `published` 基线未见修复记录。
- 中文处理：公式保持与基线逐字节一致，在此登记。

## E-24 离散动力系统收敛条件写成模小于零（及斐波那契公式括号错位）

- 位置：`Chapter9/DynSystDiscrete.md`（published 基线约 281 行与 1065 行）
- 原文（published 基线）：
  - 281 行：稳定收敛条件写为 `|\lambda_i| < 0`——特征值模非负，不可能小于 0；结合上下文收敛结论应为 `|\lambda_i| < 1`。
  - 1065 行：斐波那契闭式（Binet 公式）例子写为 `\left[\dfrac{1}{\sqrt{5}}\left(\dfrac{1+\sqrt{5}}{2}\right)\right]^6 = 8.0249\ldots`——右方括号 `\right]` 放在了指数 `^6` 之前，按字面计算的是 `((1/√5)·φ)^6` 而非 `1/√5 · φ^6`；只有按文字公式 `f_k = 1/√5 (φ)^k` 的语义才有 `8.0249…`（约为 φ⁶/√5）。
- 建议修正：281 行改为 `|\lambda_i| < 1`；1065 行改为 `\dfrac{1}{\sqrt{5}}\left(\dfrac{1+\sqrt{5}}{2}\right)^6 = 8.0249\ldots`（去掉外层的 `\left[...\right]` 或把 `^6` 放进括号内对应位置，使右括号位于 `\left(...\right)` 之外时仍为 `\frac{1}{\sqrt{5}}\left(\frac{1+\sqrt{5}}{2}\right)^6`）。
- 上游状态：截至 `published` 基线未见修复记录。
- 中文处理：公式保持与基线逐字节一致，在此登记。

## E-25 线性方程组章系数下标重复、列声明数不足与跨行公式未闭合

- 位置：`Chapter2/LinearSystems.md`（published 基线约 948、1728、1821 行，另 837–839 行跨行 `$`）
- 原文与问题：
  1. 约 948 行：方程组第三行写为 `4x_2 - 5x_2 = -4`，同行右侧增广矩阵第三行为 `0 & 4 & -5 & -4`（即 `4x_2 - 5x_3 = -4`），式中第二个 `x_2` 应为 `x_3`。
  2. 约 1821 行：方程组第三行写为 `3x_1 - x_2 - 3x_2 = 3`，第三个项应为 `-3x_3`（否则方程组只有两个未知数项却写成三变量组）。
  3. 约 1728 行：`\begin{array}{rrr}1 & 0 & 0 & 2\\0 & 1 & 0 & 3\\0 & 0 & 1 & -1\end{array}` 只有 3 列声明 `rrr`，但每行有 4 个元素（增广矩阵应为 `{rrr|r}` 或 `{rrrr}`）。
  4. 约 837–839 行：行内矩阵公式跨多行单 `$`（与 E-6 同类），MyST 不解析跨行行内数学，英文官网该矩阵显示为裸 LaTeX 源码（不产生数学节点）。
- 建议修正：分别改为 `5x_3`、`-3x_3`、补齐列声明为 4 列，并将跨行矩阵改为 `$$...$$` 或合并单行。
- 上游状态：截至 `published` 基线未见修复记录。
- 中文处理：公式与 `$` 结构保持与基线一致，在此登记。

## E-26 基与维数章内积关系式 `\in` 公式被截成两段

- 位置：`Chapter4/BasisAndDimension.md`（约 1760 行），证明 `Nul B ⊆ Nul(AB)` 处
- 原文（published 基线）：`so $\vect{v} \in $` 空格分隔后紧跟 `$\operatorname{Nul}AB$`（源码为 ``$\vect{v} \in $ $\operatorname{Nul}AB$``）。
- 问题：行内公式 `\vect{v} \in ` 在 `∈` 后即闭合，右边集合名 `\operatorname{Nul}AB` 被拆成第二个独立 `$...$` 公式；
  视觉上 `∈` 与集合名之间断开且间距异常。另外约 518–549 行把 2×5 矩阵的列向量记作 `\vect{e}_1,\dots`，与标准基向量记号 `\vect{e}_j` 重名（记号冲突，建议核对）。
- 建议修正：合并为 `$\vect{v} \in \operatorname{Nul}AB$`。
- 上游状态：截至 `published` 基线未见修复记录。
- 中文处理：保持两个相邻数学节点的结构与顺序不变，在此登记。

## E-27 行列式补充章平行多面体顶点系数笔误及跨行 `$` 伪节点

- 位置：`Chapter5/DeterminantsExtras.md`（约 59、475–477、566–567 行）
- 原文与问题（published 基线）：
  1. 约 59 行：`\mathcal{P}(\vect{v}_1, \ldots, \vect{v}_n) = \{c_1\vect{v}_1+c_2\vect{v}_2 + \cdots + c_1\vect{v}_n \,|\, ...\}`——最后一项系数写成了 `c_1`，应为 `c_n`（即 `c_n\vect{v}_n`）。
  2. 约 475–477 行与 566–567 行：矩阵行内公式 `$...$` 跨行断开，产生伪数学节点（归一化后为 `istheuniquesolutiontothelinearsystem`、`,withtheinvertiblematrix`、`beany`），使正常英文散文被当作公式渲染。
- 建议修正：59 行末项改为 `c_n\vect{v}_n`；跨行矩阵公式移入 `$$...$$` 或合并至同一行。
- 上游状态：截至 `published` 基线未见修复记录。
- 中文处理：公式与 `$` 结构保持基线原样（伪节点英文原样保留），在此登记。

## E-28 LU 分解章回代分母下标笔误与跨行公式伪节点

- 位置：`Chapter3/LUdecomp.md`（published 基线约 1699、444–445、2014–2018 行）
- 原文与问题：
  1. 约 1699 行：3 元线性方程组回代写为 `$x_1 = (b_1-a_{12}x_2-a_{13}x_3)/a_{12}$`——分母应为 `a_{11}`（首行首列主元），原文误作 `a_{12}`。
  2. 约 444–445 行：行内矩阵 `$A=\begin{pmatrix}...\end{pmatrix}$` 跨行未闭合，产生伪数学节点（`, the same as in {prf:ref}... matrices` 与 `and` 等英文片段被吞入 `$`），建议合并行或改为 `$$...$$`。
  3. 约 2014–2018 行：下三角矩阵示意中第 3 行与第 4 行的非对角下标均写成 `\ell_{32}`（第 4 行出现 `0 & 0 & \ell_{32} & 1`），第 4 行下标应为一般行下标（如 `\ell_{41}, \ell_{42}, \ell_{43}` 或相应示意记号）。
- 上游状态：截至 `published` 基线未见修复记录。
- 中文处理：公式保持与基线逐字节一致，在此登记。

## E-29 矩阵运算章正交列定理逆命题写错矩阵及跨行 `$` 伪节点

- 位置：`Chapter3/MatrixOperations.md`（published 基线约 791、365 行）
- 原文（published 基线）：
  - 791 行：正命题为“若 `$A^TA$` 为对角矩阵，则 $A$ 的列两两正交”，紧接着 `The other way, if $A^T$ is a diagonal matrix, then ... so $A$ has orthogonal columns.`——写“反过来（The other way）”时矩阵误写成 `$A^T$`，应为 `$A^TA$`（虽然 $A^T$ 为对角阵蕴含 $A$ 为对角阵从而列也正交，但这并不是所述正命题的逆命题）。
  - 365 行：跨行 `$` 错位配对使 `$ is an arbitrary $` 形成伪数学节点（归一化 `isanarbitrary`），原文片段为 `\right)$ is an arbitrary $m \times n$`。
- 建议修正：791 行改回 `$A^TA$`；365 行跨行矩阵公式合并到同一行或改为行间块。
- 上游状态：截至 `published` 基线未见修复记录。
- 中文处理：公式保持与基线逐字节一致，伪节点英文保留，在此登记。

## E-30 基变换章洛伦兹变换时间项系数笔误及跨行 `$` 伪节点

- 位置：`Chapter4/ChangeOfBasis.md`（published 基线约 432、164、272 行）
- 原文（published 基线）：
  - 432 行：洛伦兹变换 `\tau = \gamma \left( t - \dfrac{c}{v^2} x \right)`，紧接着正文说明 `Here $c$ is the speed of light, and $\gamma = \left(\sqrt{1 - \dfrac{v^2}{c^2}}\right)^{-1}$`——既然 $c$ 为光速、$\gamma$ 的标准形式含 $v^2/c^2$，洛伦兹时间变换中 $x$ 的系数应为 `v/c^2`，原文误写为 `c/v^2`。
  - 164 行与 272 行附近：跨行 `$` 错位配对产生伪数学节点（归一化后分别为 `of`、`amountstosolvingavectorequation.Theconverse,finding` 与 `when`）。
- 中文处理：公式保持与基线逐字节一致，伪节点英文保留，在此登记。

## E-31 线性变换章线性组合验证多因子 c 及跨行 `$` 伪节点

- 位置：`Chapter3/Linear_Transformations.md`（published 基线约 769、429–435、513–515、1047–1049 行）
- 原文（published 基线）：
  - 769 行：验证 $S=T_1+T_2$ 的齐次性时，对齐数组相邻两行为 `&=& cT_1(\mathbf{v})+cT_2(\mathbf{v}) \\` 与 `&=& c \big(T_1(\mathbf{v})+cT_2(\mathbf{v})\big)\\`——第三行括号内 $T_2$ 前多出一个系数 $c$，应为 `c \big(T_1(\mathbf{v})+T_2(\mathbf{v})\big)`。
  - 429–435、513–515、1047–1049 行附近：跨行 `$` 错位配对，其中产生伪数学节点 `in`（原文 `$ in $`），并使对应行内数学定界错位。
- 中文处理：公式保持与基线逐字节一致，伪节点英文保留，在此登记。

## E-32 正交基等节 HTML 列表锚点与正文引用名称不一致

- 位置：`Chapter7/OrthoBase.md`（published 基线约 418、433、435、452 行）以及多个章节中以 `<li id="...">` 定义、以 `{numref}` 或 `#It:...` 引用的列表项锚点
- 原文（published 基线）：
  - `OrthoBase.md` 中 HTML 标签定义为 `<li id="It:OrthoBase:ColsNotNormal">` 与 `<li id="It:OrthoBase:ColsNormal">`，正文链接却写作 `[ii.](#It:OrthoBase:ColsNotNorm)`、`[iii.](#It:OrthoBase:ColsNorm)`（少了 `al`），导致页面内锚点跳转落空。
  - 干净构建时，英文基线与中文版均产生完全相同的 27 条 `myst.xref_missing` 警告（涉及 `Item:LinInd:...`、`Item:SolSet:...`、`It:InjSurj:...` 等引用目标），以及完全相同的 3 条内部断链（即上述 `#It:OrthoBase:ColsNotNorm`（2 次）与 `#It:OrthoBase:ColsNorm`（1 次））。我们已在独立的英文基线构建（同一构建环境）中复核确认。
- 中文处理：按规则保留上游标签与链接原文，不静默改动锚点；在 `qa/inventory.py` 中将“英文基线已有的断链”与“新增断链”区分，确保中文版不产生任何新增断链。

## 说明
- 若维护者希望中文版采用上游已修订的正确数学公式（E-1、E-2），可在独立提交中同步
  `patches_2nd_edition` 的这两处公式修正，并相应更新基线 SHA 与 `qa/en/inventory.json`
  中的 `math_digest`。本仓库当前以 `published` 为跟踪基线。
- E-3、E-4 属上游 Markdown 行内 `$` 跨行断裂导致的渲染问题（英文官方站点同样把短语当公式渲染），
  中文版为保证公式节点序列一致，原样保留了被吞入数学定界的英文短语，故读者在中英对照时会在相同位置
  看到这两处英文；修复方式是把对应公式移入 `$$...$$` 行间块或合并到同一行，建议反馈上游。
