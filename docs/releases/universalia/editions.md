# 教材、语言与版本

书架按教材 ID 计数。每部教材有一个原文版本和独立的语言记录。中文界面可读英文原文，双语界面只渲染实际可用的版本。正式发行要求三部完整合法的本地教材，其中至少一部中英双语齐全。其他教材的中文覆盖率没有最低值。

|书名|原文依据|已导入范围|权利与例外|
|---|---|---|---|
|Calculus with Julia|[固定提交](../../corpus/source.json)|73 个正式阅读条目，中英配对，公共设置另列|MIT 和 [NOTICE](../../../NOTICE)|
|Random|[原书目录](https://www.randomservices.org/random/)，[版权与贡献者](https://www.randomservices.org/random/Credits.html)|首页、3 页前言材料、18 个章首页及 194 节，共 216 页英文|首页 CC BY 2.0，致谢页 CC BY 1.0。保留两处链接。应用、数据集、人物传记与艺术附录由原站提供|
|Introduction to Modern Statistics|[第二版](https://openintrostat.github.io/ims/)，2026-03-31|首页、作者、前言、6 个部分、27 章、习题解答和参考文献，共 38 页英文|CC BY-SA 3.0，改编同许可。上游衍生链见 NOTICE，配套课程与独立数据集留在原站|
|Complex Analysis|[非官方简体中文译本](../../../books/complex-analysis/)，基于上游 58d431a|42 页、3 个动态片段、19 个本地交互小程序|CC BY-NC-SA 4.0。第三方条款随书保留，GeoGebra 和 YouTube 需联网|
|Linear Algebra（TU Delft）|[非官方简体中文译本](../../../books/linear-algebra/)，基于上游 7c01d97|55 个目录篇目页面、本地 MathJax 3.2.2、Grasple 与 openla 嵌入|主体 CC BY 4.0（无商业限制），个别图片/示例 CC BY-SA 3.0/4.0。第三方嵌入需联网|

Random 和 Introduction to Modern Statistics 的 manifest.json 记录作者、原文版本、逐页来源、资源散列、单独许可和仅链接的附件。应用代码的 MIT 授权不覆盖这两部英文书。各书分别有 11 和 6 个未单独确认再分发权的图像路径，只保留原文图注、替代文字与可见链接。原书正文中的程序、教学数据表与结论按书中内容展示。导入程序不执行原站脚本、示例程序或宏定义。Random 布朗运动一节的马尔可夫性质证明原文末尾截断，保留现存原文并显式标示该处。修订记录见 [review.mjs](../../../scripts/book/review.mjs)。

## 线性代数交互版

三个界面的书架和站内搜索共用 `/matsh/linear-algebra/`。教材保留自己的 Jupyter Book 静态页面、本地 MathJax 和交互 iframe。书架、目录索引、中文全文和 TeX 搜索使用[交互版篇目表](../../../books/linear-algebra/interactive.json)，不计入受限节点树的公式结构统计。离线阅读请下载整书压缩包。

`npm run dev` 和 `npm run build` 先[校验并展开教材](../../../scripts/book/linear-algebra.mjs)。首次运行用 curl 从本仓库 GitHub Releases 下载固定版本 `Linear-Algebra-zh-CN-offline.zip`（36,096,184 字节），也可将同一文件放在 `.cache/linear-algebra/` 断网构建。展开后每个页面仅在 `<article>` 前插入 Matsh 书架导航条，脚本逐页断言去掉该导航条后与发布包字节完全一致，不执行包内脚本、不修改 `<article>` 内容。升级时须同时复核篇目、授权例外、压缩包大小、[校验值](../../../books/linear-algebra/SHA256SUMS)和交互测试。校验失败会中止构建。

## 复分析交互版

三个界面的书架和站内搜索共用 `/matsh/complex-analysis/`。原书小程序在教材自己的 HTML 页面运行。书架、目录索引、中文全文和 TeX 搜索使用[交互版篇目表](../../../books/complex-analysis/interactive.json)。这些页面使用原有 MathJax，单独验收，不计入受限节点树的公式结构统计。离线阅读请下载整书压缩包。

`npm run dev` 和 `npm run build` 先[校验并展开教材](../../../scripts/book/complex-analysis.mjs)。首次运行使用 curl 从本仓库 GitHub Releases 获取固定版本，也可将已下载的 `Complex-Analysis-zh-CN-offline.zip` 放在 `.cache/complex-analysis/` 断网构建。升级时同时复核篇目、授权、压缩包大小、[校验值](../../../books/complex-analysis/SHA256SUMS)和交互测试。校验失败会中止构建。

## 受限节点树教材的重建与更新

每轮导入会自动执行独立的原文比对，也可以运行 `npm run compare:editions` 单独检查。比对覆盖正文、公式及其定界符、标题、列表项、代码、表格和插图位置。空交叉引用的自动编号与登记过的勘误单独处理。新增或发生变化的媒体文件默认拒绝写入。核对再分发权并更新授权或例外清单后，在写入命令末尾追加 `--reviewed-assets`。

1. 使用 Node 24、锁定的 npm 依赖和 curl。运行 `npm run import:editions` 将缺少的上游文件下载到本地忽略目录 `.cache/upstream`，对照已入库版本检查。使用全新的缓存目录取得新版本。缓存完整时运行 `node scripts/book/editions.mjs` 可断网核对。
2. 导入器从原站目录提取页面。解析 HTML 或 Quarto 的 main，转换为受限节点树。代码、公式、习题、段落和插图保留独立锚点。优先沿用上游 ID，否则以节点类型、原文散列及同内容出现顺序产生。重排重复段落或改动原文时须复核映射。
3. 运行 `node scripts/book/editions.mjs --probe` 查看新引用、定界符和路径问题。按来源重新检查版权与图注，尤其是第三方数据和附件。用 `npm run import:editions -- --write` 更新转换产物。对照原书逐页核验差异，移除不再使用的资源，复核后才更新 [版本锁](../../../books/editions.lock.json)。版本锁的 SHA-256 是 manifest.json 的原始 LF 字节摘要。
4. `npm run build` 不需要网络访问教材站点。它复查导入文件摘要、各语言的实际页面、可用版本、全部公式数量、图片字节及本地链接，生成 editions-audit.json。公式排版成功不保证数学结论或语义正确。练习提取数量也不表示已通过评估验收。

## 接入分章译本

以英文原文为例，复制该章的节点树到 `books/<id>/zh/<chapter>.json`。翻译文字并保留锚点、对象次序、TeX 和资源 ID。在同目录 index.json 中以章节 ID 为键写入以下字段。

|字段|内容|
|---|---|
|version、title、author、license|译本版本、标题、署名与合规授权|
|upstream|该章对应的英文页面 SHA-256|
|digest|译本 JSON 原始字节 SHA-256|
|review|draft 或 approved|

只有已审定且匹配当前原文章节的记录进入阅读器。原文更新只使受影响章节回退。译本对象不一致或文件散列错误会中止构建。中文单语书使用 original 为 zh，英文增量译本放在 en。导入其他学科时同时填写书架学科映射与独立核验清单。

Calculus with Julia 保持原有 URL、双语 DOM、离线记录与计算入口。新书复用相同的界面语言、搜索、站内链接与离线协议，按书分别生成原文全文、TeX 和结构索引。索引不会改动旧书 13,602 处公式和 3,006 个正文 Julia 单元的冻结分母。
