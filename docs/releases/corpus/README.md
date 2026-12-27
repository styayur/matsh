# Corpus 教材与验收口径

v0.6.0 指向 9788e39。此次保留 main 上 1274062 的 CodeQL 扩展，基线 CI 为 [52047878075](https://github.com/styayur/matsh/actions/runs/52047878075)，部署 8873780859。施工前匿名 revision.json 返回 0.6.0 和该提交，Latest 为 v0.6.0。正式发布以 Release 随附的部署和匿名访问记录为准。

## 阅读范围

John Verzani 的 [Calculus with Julia 0.27](https://github.com/jverzani/CalculusWithJuliaNotes.jl/tree/9916ae48a3ea873d47d9c50b9bad3439af3de409/quarto) 与 styayur 非官方简中译本采用相同的 73 项构建清单。其中有 59 章、5 篇附录、7 篇分部导言、序言和参考文献。公共初始化代码独立展示。旧目录保留 78 个深链，其中正式构建的 65 项含 64 篇章和参考文献。13 个向量分析条目属扩展索引。两种目录分母不同。

源文件共 112 对。29 对未启用或辅助内容、9 对 PDF 索引别名与 1 对共享代码不计入正式书目。译本 103 份非别名文件的两类既有复核记录与当前字节一致。没有用英文替换整章中文。部分代码、变量名、术语和字符串沿用英文。此检查不衡量翻译教学效果。

## 复现和统计

1. 使用 Node 24、Pandoc 3.10 和本地双语交付目录。执行 `npm ci` 后执行 `npm run import:book -- "<教材根目录>"`。导入器验证上游提交、配置、逐文件 SHA-256、译文复核记录和 140 个既有网页构建文件。目录中其余运行环境、工作记录、缓存与内部清单不随仓库发布。
2. 执行 `npm run gen:coverage`。程序从静态正文重新校验两个版本的 HTML 哈希、单元总数、逐章逐式的 TeX 序列和非空正文。导入和覆盖生成后用 `git diff --exit-code` 核对可重复性。已提交生成的正文，普通构建无需 Pandoc 和本地目录。
3. 执行 `npm run check`、`npm run validate:content`、`npm test`、`npm run build`、`npm run test:e2e`。构建会检查三个语言入口的 222 个页面、公式、单元、图像哈希、本地目标和检索深链。详见 dist/book-audit.json。外部来源链接会随时间变化。
4. 以英文版的一次出现为单位，正文含 13,602 个行内及独立公式，其中 1,033 个独立公式。去除 Matsh 编者注后，两种语言的公式序列相同。共有 3,006 个 Julia 单元，另有 8 个公共单元。290 个 Example 与 650 个 Question 单数标题分别计为例题与问题，不按选项、子问、重复译文或代码调用重复计数。37 个已有实验按注册 ID 统计。
5. 具体文件和决策见[来源](../../corpus/source.json)、[图片](../../corpus/images.json)、[变更](../../corpus/changes.json)、[快照](../../corpus/outputs.json)、[链接](../../corpus/links.json)和[章节覆盖](../../chapter-coverage.json)。

## 取舍与勘误

[原著 MIT 条款](https://github.com/jverzani/CalculusWithJuliaNotes.jl/blob/9916ae48a3ea873d47d9c50b9bad3439af3de409/LICENSE)与译稿的 LICENSE 字节一致，署名保留在 NOTICE 和站点 licenses.txt。独立图片的授权不从根许可推断。84 个路径逐项记来源，采用链接。原稿中的 UCSD 证明换成基于插值余项和罗尔定理的独立证明，Julia 手册表格改成运算优先级实验，Hall 的问法和维基百科引语改写并标注。Angenent 绘图移植、JSXGraph、平台嵌入等保留来源链接。ODEs/solve 所引 [genkuroki 示例](https://github.com/genkuroki/public/blob/main/LICENSE)与 [Julia 论坛代码条款](https://discourse.julialang.org/tos)见 NOTICE。未启用的矩阵微积分摘编没有收录。

校正了平方和、单摆小角度线性化、泰勒余项、导数记号、右极限变量等问题。公式锚点由章内出现次序生成。Julia 输出从带校验和的译本静态构建中提取，保留可匹配单元的文本和生成图。未重跑整套 Quarto 环境，未恢复原站 Plotly、问答脚本或每个动态结果。未匹配单元保留可读源码。计算页与浏览器测量不能证明原书每一行均无误，亦不能代替实机和课堂研究。
