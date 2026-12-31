# 术语表（简体中文 · zh-CN）

本术语表是《Linear Algebra — 2nd edition》简体中文本地化的唯一权威术语依据。
翻译时**必须**与本表保持一致。对于容易产生歧义的术语，结合数学上下文处理，
**禁止**机械执行字符串替换。首次出现的术语采用「中文（English）」形式。

## 使用说明
- 表格「中文」列为规范译法；「英文」列为原文术语。
- 术语进入正文时，**首次**出现写作 `中文（English）`，之后只用中文。
- 数学符号、向量/矩阵记号、变量名一律保留原文，不翻译。

## 核心术语

| 英文 | 中文 | 备注 |
| --- | --- | --- |
| vector | 向量 | column vector 列向量；row vector 行向量 |
| entry / component | 分量 | 也称「分量」 |
| scalar | 标量 | |
| scalar multiple / multiplication | 数乘 | 标量倍数 数乘 |
| linear combination | 线性组合 | |
| span / spanned by | 张成 / 由……张成 | Span(v) 记号保留 |
| linear independence | 线性无关 | dependent 线性相关 |
| dependent | 线性相关 | |
| basis | 基 | orthogonal basis 正交基；orthonormal basis 标准正交基 |
| dimension | 维数 | |
| subspace | 子空间 | |
| span | 张成空间 | |
| change of basis | 基变换 | |
| coordinate vector | 坐标向量 | |
| linear system | 线性方程组 | homogeneous 齐次；non-homogeneous 非齐次 |
| solution set | 解集 | |
| consistent / inconsistent | 相容 / 不相容 | |
| pivot (position/row) | 主元（位置/行） | pivot column 主元列 |
| reduced row echelon form | 行最简形 | reduced echelon form 最简行阶梯形 |
| row echelon form | 行阶梯形 | row-reduced echelon form 行最简形 |
| row reduction / row operations | 行化简 / 初等行变换 | |
| matrix | 矩阵 | square matrix 方阵 |
| identity matrix | 单位矩阵 | |
| transpose | 转置 | |
| zero matrix | 零矩阵 | |
| vector space | 向量空间 | |
| linear transformation | 线性变换 | linear map 线性映射 |
| matrix-vector product | 矩阵与向量的乘积 | |
| inverse (matrix) | 逆（矩阵） | invertible 可逆；nonsingular 非奇异 |
| injective | 单射 | one-to-one 一对一 |
| surjective | 满射 | onto 映上 |
| bijective | 双射 | |
| kernel / null space | 核（零空间） | Nul(A) 记号保留 |
| image / column space | 像 / 列空间 | Col(A)、Im(T) 记号保留 |
| rank | 秩 | |
| row space | 行空间 | Row(A) 记号保留 |
| LU decomposition | LU 分解 | PLU 分解 保留 |
| determinant | 行列式 | det(A) 记号保留 |
| cofactor expansion | 余子式展开 | cofactor 余子式 |
| eigenvalue | 特征值 | characteristic value 特征值 |
| eigenvector | 特征向量 | |
| characteristic polynomial | 特征多项式 | |
| diagonalisable / diagonalizable | 可对角化 | diagonalization 对角化 |
| complex eigenvalue | 复特征值 | |
| orthogonality / orthogonal | 正交性 / 正交 | orthogonal complement 正交补 |
| orthonormal | 标准正交 | |
| Gram-Schmidt process | Gram-Schmidt 过程 | 保留人名 |
| inner product / dot product | 内积 / 点积 | 也作「点积/内积」 |
| norm | 范数 | |
| projection | 投影 | orthogonal projection 正交投影 |
| least squares | 最小二乘法 | least-squares solution 最小二乘解 |
| normal equations | 正规方程 | |
| symmetric matrix | 对称矩阵 | skew-symmetric 反对称 |
| quadratic form | 二次型 | |
| diagonal form / diagonalize | 对角形 / 对角化 | |
| positive (semi-)definite | 正（半）定 | |
| singular value decomposition | 奇异值分解 | SVD |
| singular value | 奇异值 | |
| dynamical system | 动力系统 | discrete/continuous 离散/连续 |
| Markov chain | Markov 链 | 保留人名 Markov |
| stochastic matrix | 随机矩阵 | transition matrix 转移矩阵 |
| power method | 幂法 | |
| steady state / stationary | 稳态 / 稳态（的） | equilibrium 平衡 |
| system of differential equations | 微分方程组 | |
| trajectory / flow | 轨迹 / 流 | |
| fixed point / equilibrium | 不动点 / 平衡点 | |
| matrix exponential | 矩阵指数 | |
| complex number | 复数 | real/imaginary part 实部/虚部 |
| polar form | 极坐标形式 | Cartesian form 直角坐标形式 |
| argument (of complex number) | 辐角 | modulus 模 |
| Cauchy-Schwarz inequality | Cauchy-Schwarz 不等式 | 保留人名 |
| triangle inequality | 三角不等式 | |
| rank-nullity theorem | 秩零度定理 | |
| inverse matrix theorem | 逆矩阵定理 | |
| rank theorem | 秩定理 | |

## 结构 / 界面词（固定翻译）

| 英文 | 中文 |
| --- | --- |
| Section / Subsection | 节 / 小节 |
| Figure / Figures | 图 / 图（复数仍「图」） |
| Chapter | 章 |
| Appendix | 附录 |
| Theorem / Proposition / Lemma / Corollary | 定理 / 命题 / 引理 / 推论 |
| Definition | 定义 |
| Example | 例 |
| Remark | 注 |
| Exercise | 练习 |
| Solution | 解答 |
| Solution to … | … 的解答 |
| Proof of … | … 的证明 |
| Proof | 证明 |
| Algorithm | 算法 |
| Summary | 小结 |
| Note | 注 |
| Warning / Caution / Attention | 注意 / 警告 / 留意 |

### `{numref}` 前缀词（正文内 `%s` 为自动编号，必须保留 `%s`）
- `Figure %s` → `图 %s`
- `Figures %s` → `图 %s`
- `Section %s` → `节 %s`
- `Subsection %s` → `小节 %s`
- `Chapter %s` → `第 %s 章`
- `Appendix %s` → `附录 %s`

## 保留原文不译
- 全部 LaTeX 数学表达式、宏命令（`\vect`, `\R`, `\C`, `\N`, `\Span`, `\Col`, `\Nul`, `\Rank`, `\Row`, `\Det`, `\norm`, `\abs`, `\ip`, `\cp`, `\mc`, `\PB`, `\CoBmatrix`, `\proj`, `\Re`, `\Im`, `\nicefrac` 等）。
- 全部标签（`Dfn:…`, `Thm:…`, `Prop:…`, `Ex:…`, `Fig:…`, `Sec:…`, `Subsec:…`, `Exc:…`, `grasple_exercise_…` 等）。
- 全部 `:url:`、`:fig:`、`:name:`、`:label:`、`:class:`、`:status:` 选项值。
- 人名、地名、机构名（Gram, Schmidt, Markov, Cauchy, Schwarz, TU Delft, Rotterdam, The Hague 等）。
- 参考文献、软件名、专有名词。
- Grasple 交互习题的 `:url:` 地址（语言参数 `language=en` 保持，属第三方服务，见交互组件说明）。