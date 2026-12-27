# Exegesis 随书实验

七处 Matsh 随书实验给出推导、反例、可调图形和数表。每个实验都可分享参数并把函数和观察点送入实验室。旧实验在有对应正文的章节中按需挂载，仍有独立页面。Matsh 编写的解释与原文分区。站内可从相关变化率进入二维等温线、梯度场和三维鞍面。

|阅读位置|操作与核对|
|---|---|
|[Julia 范围](https://styayur.github.io/matsh/zh-CN/read/basics-ranges/?steps=4#investigate)|四段五个点，区分 Julia 从 1 开始的索引和数学下标。|
|[极限](https://styayur.github.io/matsh/zh-CN/read/limits-limits/?steps=16#investigate)|缩小两侧距离，区分空点、极限与夹逼证明。|
|[导数](https://styayur.github.io/matsh/zh-CN/read/derivatives-derivatives/?steps=8#investigate)|右割线斜率比自动微分所得切线斜率大 1/n。|
|[面积](https://styayur.github.io/matsh/zh-CN/read/integrals-area/?steps=4#investigate)|中点法估计平方函数的积分。分段翻倍后误差降至四分之一。|
|[级数](https://styayur.github.io/matsh/zh-CN/read/limits-sequences-series/?steps=12#investigate)|对照比值为 3/4 的几何级数各项、部分和与余项。|
|[相关变化率](https://styayur.github.io/matsh/zh-CN/read/derivatives-related-rates/?steps=2#investigate)|比较水平截面与最陡方向。箭头表示方向，梯度模用差分和解析值对照。|
|[欧拉法](https://styayur.github.io/matsh/zh-CN/read/odes-euler/?steps=8#investigate)|在指数增长模型上观察局部切线与全局误差。负增长例子说明稳定性限制。|

## 数学依据

Julia 使用有理数、BigFloat 与闭式解，对每个实验从 1 到 64 的全部整数参数生成 448 个结果。单元测试按夹具中逐项给定的绝对容差核验，并检查非法步数、未定义值与误差规律。原有 45 个参考条目保留。有限差分、图像和浮点读数均属计算证据。重现见 scripts/gen_refs.jl、tests/chapters.test.ts 和 tests/e2e/exegesis.spec.ts。

全功能实验室读取的是一元表达式。多元模型送入的是 y=1 的截面，级数送入的是通项的实数延拓，微分方程送入的是精确解。实验室中的任意编辑不继承章内解析结论。
