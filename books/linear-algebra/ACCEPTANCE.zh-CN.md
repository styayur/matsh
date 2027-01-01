# 《线性代数》第二版简体中文本地化：构建与验收报告

> **Matsh 复核说明**　第 4 节所述 E-14 修订未体现在[Matsh 分发的离线包](README.md)中。第 3 章单射性练习的解答仍含笔误。正确结论见[勘误 E-14](ERRATA.zh-CN.md)。下文保留译本发布时的验收记录。

> 本文收录自线性代数简体中文译本发布仓库（本地提交 `a210ad28ef593e208e69b90a4e8cf004cd386626`，标签 `v1.0.0`）的对应验收文档；文中 `linear-algebra-zh-cn/`、`.build/`、`.qa/` 与 `dist/` 等路径均指原翻译工程目录，用于说明本离线包的测试方法与实测证据。
- 版本：**v1.0.0**（本地分支 `zh-CN`，本地发布标签 `v1.0.0`）
- 原书：André Hensbergen & Nikolaas Verhulst, *Linear Algebra – 2nd edition*, TU Delft OPEN Books (2025)
- DOI：https://doi.org/10.59490/mt.241 ｜ 许可证：**CC BY 4.0**（个别材料例外见下）
- 非官方声明：本中文译本为非官方本地化演绎作品，**未获得原作者或代尔夫特理工大学（TU Delft）的官方认可或背书**。
- 授权边界遵守情况：全程仅在本地完成构建、校验与提交；**未创建公开远程仓库、未向上游提交 PR、未向公开服务部署教材、未执行 `git push`**。

## 1. 跟踪基线与工作区
- 上游源码仓库：`https://github.com/TUDelft-PRIME-Books/Linear-Algebra`
- 跟踪发布分支：`upstream/published` @ `7c01d9742082b1f25fb8bd46284f976fe90fcd62`
- 上游修订参考分支：`upstream/patches_2nd_edition` @ `cc6dac5f02d204ed3e1267bcbde5b394dffa1e6e`（仅用于勘误对照，未并入跟踪基线）
- 本地化工作分支：`zh-CN`（基于 `published` 建立，按可验证单元分批提交）

## 2. 翻译覆盖范围
- **正文源文件**：55 个纳入上游教材的 Markdown 文件（第 1–9 章全部节与章引言、`Introduction.md`、`index.md`、`GoC.md`、`Colophon/Acknowledgements.md`、`Appendices/` 全部复数/矩阵定理附录、`genindex.md` 标题等）全部译为简体中文。
- **结构与界面**：`_toc.yml` 目录标题已中文化；`_config.yml` 标题、logo 文本、`language: zh`、页脚中文署名与非官方声明已配置；主题“编辑此页 / 新建议题”按钮已关闭，避免误导读者跳到英文上游在线编辑或提单。
- **术语与风格**：采用现代自然的中国大陆学术中文；关键术语首次出现采用“中文（English）”，统一对照表见根目录 `GLOSSARY.zh-CN.md`（127 行），翻译操作规范见 `TRANSLATION_GUIDE.zh-CN.md`。
- **Grasple 与交互组件**：所有 Grasple 折叠标题（`:description:`）与图注、习题说明均已翻译；保留全部 Grasple 题库 UUID、openla 模型路径与参数逻辑。
- **按规则保留英文的部分**：Markdown `%` / `%%` 行注释、HTML 注释、代码块、`:url:` 等 `:name:` 选项值、以及上游跨行 `$` 错位配对吞入的英文短语（见第 4 节勘误政策）。残留英文启发式检查命中的可读句子经逐条定位，均位于 `%`/`%%` 注释行内。

## 3. 数学与结构完整性验证
### 3.1 源文件级检查
- 官方静态门禁 `qa/check_translation.py`：**files checked = 55，total math nodes (zh) = 11,779，HARD FAILS = 0**（退出码 0）。
  数学节点（空白归一化）、标签集合、grasple/applet `:url:` 与 `upstream/published` 完全一致；结果保存于 `qa/zh/check.json`。
- 逐文件 `qa/check_one.py`：55/55 正文文件单独运行均打印 `PASS`。

### 3.2 指令栅栏与 HTML 构建产物全量复核（关键质量事件）
在 P4/P5 交叉验收阶段，除官方脚本外额外执行了基于真实 HTML 渲染产物的比对，发现并彻底修复了两类 Markdown 结构问题：
1. **`grasple` 指令漏闭合 `::::` 栅栏**：`Chapter7/LeastSquares.md` 与 `Chapter8/QuadraticForms.md` 中共 14 处 `grasple` 块漏了闭合栅栏（英文原书每个 grasple 块均仅有选项、以 `::::` 闭合），导致后续指令嵌套进前一个 grasple，触发 `'grasple': Has content, but none permitted` 构建警告，并吞掉了 14 个 Grasple 习题 iframe 与部分后续内容。全部按上游结构补齐后，中文版 grasple 构建警告降为 **0**，内嵌 Grasple iframe 数恢复至 **636**（与英文基线逐页列表完全一致）。
2. **`$$` 前后及块级 HTML 标签周围漏空行**：部分章节在段落与 `$$` 之间漏了空行（CommonMark / MyST 中缺少空行会使 `$$` 被当作段内定界符，或使文本并入 HTML 块），曾导致 6 个页面的 HTML 公式数偏差及 Diagonalizability 页面异常标题。统一对齐英文原书补齐空行后全部消除。
3. **相邻行内公式语序**：少数句子在中文重排语序时互换了相邻数学节点的出现顺序（如 `$i$` 与 `$\mathbf{v}$`、$\mathcal{L}$ 与方向向量、化学方程式中碳与硫酸钠顺序），或将两个节点合并为一个节点。已仅调整中文句式而不改动任何 LaTeX 公式内容，使渲染后的数学节点顺序与英文完全一致。

**最终 HTML 级全量比对结果**：在独立临时 worktree 中对 `upstream/published` 用同一构建环境干净构建英文 HTML，逐页比对全部 57 个非 `_` 前缀 HTML 页面的 `<article>`：
- `.math` 文本去空白后的完整序列（顺序与内容）：**0 页存在差异**（全部 57 页公式序列与数量逐一相同）；
- `<img>` `src` 序列、`<iframe>` `src` 序列（仅归一化上游插件按语言配置自动写入的参数）、`.exercise` 练习数、非索引页标题数：**全部一致**；
- 唯一预期差异：`genindex.html` 的索引分组标题数（中文 112 vs 英文 24），原因是 Sphinx `language: zh` 对中文索引词条按拼音/字符规则分组，词条本身完整。

### 3.3 结构清单与断链（`qa/inventory.py`）
- 覆盖 57 个构建 HTML 页面，链接总数 11,325；`unexpected differences: []`；`new broken links vs EN baseline: []`。
- `broken` 保留与英文基线**完全相同**的 3 处上游固有锚点失效（`Chapter7/OrthoBase.html` 的 `#It:OrthoBase:ColsNotNorm` 2 次、`#It:OrthoBase:ColsNorm` 1 次），上游将 `<li id>` 写成 `...NotNormal`/`...Normal` 而链接少写 `al`，已登记为 **E-32**。

## 4. 上游勘误政策与记录（`docs/ERRATA.zh-CN.md`）
- 严格遵循“不静默篡改上游数学公式”原则：所有 LaTeX 公式保持与 `published` 基线一致，上游原书中的笔误统一登记在 `docs/ERRATA.zh-CN.md`（共 **E-1 至 E-32**）。
- 勘误类型涵盖：行列式/矩阵符号笔误（如漏负号、下标错位、向量符号误写）、特征值/动力系统条件不等式符号笔误（如 `|\lambda_i| < 0` 应为 `< 1`）、回代分母笔误、自引用标签、洛伦兹时间变换系数笔误、跨行 `$` 断裂产生伪数学节点或吞入英文短语、以及 HTML 锚点名称不一致等。
- 少数纯英文叙述笔误（非公式内容，如 E-14、E-22）已在勘误表中明确说明正文按正确物理/数学含义译出的处理；公式内部问题一律不改动原公式。

## 5. 构建与中文阅读体验
- 最终干净构建命令（删除旧 `_build` 后执行）：`jupyter-book build .`（环境：Jupyter Book 1.0.4.post1 / Sphinx 7.4.7，Python 3.11，隔离环境 `.build`）。
- 构建结果：**退出码 0，build succeeded，0 构建错误**。
- 警告说明：最终增量构建（加入行内公式移动端防溢出样式后）为 **27 条警告**，全部是 `myst.xref_missing`，与同一环境干净构建英文基线所得的 27 条目标与次数**完全相同**（上游固有引用目标问题，见 E-32）；此前一次干净构建曾额外出现 1 条构建时 tippy 插件抓取 Wikipedia 词条（Cayley–Hamilton）提示数据的临时 SSL 连接中断警告，后续构建未再出现，属外部网络瞬时波动，与译文无关。
- 中文排版样式 `_static/zhcn.css`：提供中西文字体回退栈、正文与列表行距、标题间距、数学公式与 docutils 表格横向滚动/溢出保护、移动端（≤768px）字号与行距适配，并兼容深色模式（`html[data-mode="dark"]`）。P5 移动端验收中发现 `Appendices/ComplexNumbersCartesian` 页两个不可折行的行内长公式（最宽 397px）在 390px 视口下造成 23px 页面级横向溢出（禁用 `zhcn.css` 时溢出更大，达 39px，属上游公式固有宽度问题）；已通过为 `span.math.notranslate` 增加 `display: inline-block; max-width: 100%; overflow-x: auto` 让长行内公式在自身框内横向滚动修复，修复后该页移动端 `scrollWidth = 390` 与视口宽度完全一致。
- 全量 Playwright 页面测试（下节）实测各正文页横向溢出均为 0（或 ≤2px 容差内），证明中文排版与移动端适配良好。

## 6. 浏览器验收（Playwright：`qa/acceptance.py`）

### 6.1 在线模式全量测试
- 范围：`_toc.yml` 全部页面 + `index` + `genindex`，Chromium 与 Firefox 双内核，桌面 `1366×768` 与移动端 `390×844` 双视口。
- 检查项：HTTP 200、h1、中文正文字符数、横向溢出、MathJax 公式渲染数与 `mjx-merror`、本地静态资源请求、未预期 JS 异常、Ctrl+K 全文搜索弹窗，以及抽样页面 openla / Grasple iframe 跨域内控件加载。
- **实测汇总**（证据文件 `qa/zh/acceptance.jsonl`，由最终 `qa/acceptance.py` 按 5 页切片独立进程产出后合并，对应本地标签 `v1.0.0` 的源码状态）：
  - 记录总数 **220**（55 页 × Chromium/Firefox × 1366×768 / 390×844），**failed = 0**（脚本离线汇总 `fail_reasons` 非空记录数为 0；单组合完整子进程退出码判据一致）。
  - HTTP 状态码：**220/220 均为 200**；首页 Ctrl+K 全文搜索弹窗 **4/4 组合 `search_ok = True`**。
  - 横向溢出：220 条记录 `overflow` **最大值为 0 px**（修复 `span.math` 行内长公式溢出后，移动端也已归零）。
  - MathJax：源公式节点 `mathSrc` 合计 **49,188**（每个组合 12,297），渲染生成的 `mjx-container` 合计 **49,336**（每个组合 12,334，多行对齐环境一个源节点对应多个 `mjx-container`），`mjx-merror` 合计 **0**。四组数据逐组合完全一致。
  - 硬性失败项计数：`local_bad` 总条目 **0**，`other_exc` 总条目 **0**，`fatal` 记录 **0**。
  - 交互组件跨域抽样（`Chapter1/Vectors`、`Chapter6/EigenvaluesEigenvectors`）：共 **16 次** iframe 抽样（openla 8 次、Grasple 8 次），`loaded = True` 占 **16/16（100%）**，内部按钮/控件数均 > 0（openla 实测 13 或 20 个控件，Grasple 实测 3 个控件）。
  - 非失败记录项（如实记账）：上游主题已知报错 `known_theme` 共 1,465 条；浏览器主动取消的预取/懒加载请求 `aborted_req`（`NS_BINDING_ABORTED` 等）共 798 条；外部第三方网络瞬时错误 `external_bad` 共 **8 条**（Grasple 字体 CSS/字体文件连接关闭与跨域模块/字体加载中止，未影响对应页面判定与上述组件抽样成功率）。
  - 切片执行透明说明：44 个 5 页切片中有 **14 个切片**在单次尝试时因第三方跨域 iframe 挂起触发 150 秒外层超时（浏览器进程未完成页面序列），整片丢弃并换用全新浏览器进程重试后均在限次内完整产出 5 页且 `failed=0`；无任何“正常完成但因含失败项被丢弃”的记录。调试期间曾因本地服务器默认监听队列过小及 `local_bad` 口径混入浏览器取消项出现失败记录，修复服务器队列并将纯取消项单列 `aborted_req` 后，对全部 4 组合 220 页次完整重跑得到上述结果（早期失败候选记录未混入最终 `acceptance.jsonl`）。
- 对照英文基线：`qa/en/baseline-full.jsonl` 英文基线抽样（15 个代表页 × 2 内核 × 2 视口，共 60 条记录）同样 `failed = 0`。上游主题重复加载脚本导致的已知报错（`enableFont` 等标识符重声明、`THEBE_JS_URL`、`Got invalid theme mode`、含冒号 ID 的选择器警告）与外部第三方网络偶发错误（含跨域 Grasple/openla iframe 的字体/动态模块加载中止）仅记录于 `known_theme` / `external_bad` 而不判失败；本地资源失败（`local_bad`）与页面级 JS 运行时异常（`other_exc`）仍为硬性判失败项，未放宽判定强度。执行方式上，为避免单进程连续跨页时偶发第三方 iframe 挂起，采用 5 页小切片独立浏览器进程执行（超时/缺页整片重试，最多 4 次尝试）后按 `toc_pages()` 原序合并。

### 6.2 离线模式测试（阻断全部外网请求）
- 对象：`qa/build_offline.py` 生成的内置本地 MathJax 离线暂存目录 `dist/linear-algebra-zh-CN-offline`。
- 方法：浏览器上下文通过 `route` 拦截并中止全部非 `127.0.0.1` / `data:` / `blob:` 请求；脚本内置 `ThreadingHTTPServer` 提供本地静态文件。
- 抽样页面：`Chapter1/Vectors`、`Chapter2/SolutionSets`、`Chapter5/DeterminantsGeometric`、`Chapter6/EigenvaluesEigenvectors`、`Chapter8/SingularValueDecomp`、`Appendices/ComplexNumbersCartesian`（均为公式密集页），Chromium 与 Firefox 各一次。
- **实测汇总**：共 **12** 条记录（6 页 × 2 内核），**failed = 0**，离线子进程退出码 **0**（证据文件 `qa/zh/offline_acceptance.jsonl`）。全部页面 HTTP 200，最大横向溢出 `0` px；`mathSrc` 合计 **3502**、`mjx-container` 合计 **3502**（页面源公式 **100%** 渲染），`mjx-merror` 合计 **0**。`local_bad` 与 `other_exc` 均为 **0**；`errors.external_bad` 共 91 条，其中包含预期的被拦截外部资源请求（unpkg 的 tippy/Popper、CC 徽章图）以及每个页面各 1 次（共 **12** 次）非致命的 `offline-tippy-cdn`（`tippy is not defined`）降级记录。测试过程中曾发现 QA 文档示例里 `--site-dir` 相对路径多写了一层 `../` 导致对非预期目录返回 404 的情况，已修正 `docs/QA.zh-CN.md` 中的路径示例并对正确目录重跑；上述 12/12 通过记录是在包含最终 CSS 与最新离线包的暂存目录上、采用最终 `acceptance.py` 完整重跑得到的（早期 404 或偶发预取中止记录均未保留在最终证据文件中）。

## 7. 离线发行包
- 生成脚本：`qa/build_offline.py`（不改动在线版 `_build/html`，只修改暂存副本）。
- MathJax 来源与完整性：npm 官方 `mathjax-3.2.2.tgz`，固定 SHA256 `1b9c0a1c44df864e915690558e72adb9cc5203360daefd385084ced3b6c64c09`（Apache-2.0，包内附 `_static/mathjax/LICENSE`）。
- 本地化补丁：暂存区 `_static/mathjax_patch.js` 改为从本地 `_static/mathjax/es5/` 加载 `tex-mml-chtml.js`（Chromium 等）或 `tex-mml-svg.js`（Firefox），含防重复加载保护。
- 交付物路径（位于仓库父目录的 `dist/` 下）：
  - `dist/linear-algebra-zh-CN-offline/`（解压态静态站）
  - `dist/linear-algebra-zh-CN-v1.0.0-offline.zip`
  - 最终 zip 大小：**36,096,184 字节（34.4 MiB）**
  - 最终 zip SHA256：`c9d00c64a32d5d627647be0e3463e35487d1677158972d821c8d507b5528b86c`
- 离线包内附中文 `离线阅读说明.txt`（UTF-8 BOM，Windows 记事本可直接打开），说明须用 `python -m http.server` 启动而非双击 `file://` 打开。
- 压缩包完整性：共 658 个条目，统一顶层目录 `linear-algebra-zh-CN-offline/`；已用 `zipfile.ZipFile.testzip()` 全量 CRC 校验通过（`bad_crc = None`），确认包含双引擎 MathJax 渲染器 `tex-mml-chtml.js`、`tex-mml-svg.js` 与 Apache-2.0 `LICENSE` 全文。

## 8. 离线能力边界（如实说明）
- **完全离线可用**：全部中文正文、定理证明、例题习题文字、图片与 SVG 插图、目录导航、深浅色主题、本地全文搜索索引，以及**全部数学公式的本地 MathJax 渲染**。
- **仍需联网**：
  1. **Grasple 交互习题**（`embed.grasple.com`）与 **TU Delft openla 数学模型**（`openla.ewi.tudelft.nl`）iframe——上游架构决定的第三方在线服务，本译本保留其原始题库/模型标识，未改写第三方代码或数据。
  2. 主题从 `unpkg.com` 加载的 tippy.js / Popper 悬停提示脚本——断网时提示气泡退化为普通链接，控制台可能出现非致命 `tippy is not defined` 提示，不影响正文与公式。
  3. 页脚 CC 徽章图片（`i.creativecommons.org`）——离线时仅图片不显示，许可证文字与链接仍在。
- 关于 iframe 语言参数：`sphinx_prime_applets` 强制把 openla 的 `lang` 参数写为 `config.language`（中文版为 `lang=zh`），实测 openla 在 `lang=zh` 下正常加载并渲染交互控件；`teachbooks_sphinx_grasple` 仅在语言为 `en`/`nl` 时附加 `language` 参数，中文版 Grasple URL 不带该参数（由 Grasple 默认语言决定）。以上行为均来自上游插件原代码，未做 monkey-patch。

## 9. 许可证、署名与合规性
- **主许可证**：本译本作为原书的演绎作品继续采用 **CC BY 4.0** 发布；`LICENSE` 保留 CC BY 4.0 英文原文，`LICENSE.zh-CN.md` 提供中英对照的署名、出处、许可证例外与修改说明。
- **单独许可证例外**（在 README 与 `LICENSE.zh-CN.md` 中显式标注）：
  - `Chapter1/Cross_Product.md` 右手定则插图：**CC BY-SA 3.0**；
  - `Chapter2/LinearIndependence.md` 足球积分表例子：**CC BY-SA 4.0**。
- **署名与变更标注**：页脚（`_config.yml` `extra_footer`）、`README.md`、`LICENSE.zh-CN.md` 与离线包说明均注明原作者 André Hensbergen 与 Nikolaas Verhulst、TU Delft OPEN Books 出版信息、DOI、CC BY 4.0 许可证、已进行中文本地化修改的事实，以及**非官方译本、不代表原作者或 TU Delft 官方认可或背书**的声明。
- **第三方代码许可证**：离线包内置 MathJax 3.2.2 为 Apache License 2.0，已随包附带其许可证全文；Grasple、openla 与主题依赖的第三方脚本通过原始引用方式使用，未重新打包其专有服务代码。

## 10. 已知限制与后续维护建议
1. 上游 `published` 固有的 27 个交叉引用目标缺失警告与 3 处列表锚点笔误未擅改（保持与基线一致并记入勘误）。若未来上游在 `patches_2nd_edition` 或新发布版修复，可按 `docs/UPSTREAM_SYNC.zh-CN.md` 增量同步并更新基线 SHA。
2. `qa/check_translation.py` 的 `extract_math` 对反引号围栏 ```` ```{...} ```` 内公式及跨行 `$` 错位区间存在提取盲区；本项目已用“英文干净构建 HTML `.math` 全序列比对”弥补了该盲区。建议后续上游同步时也保留这一 HTML 级复核步骤。
3. 交互式组件内容（Grasple 习题内部题干与 openla 模型界面文字）由第三方平台托管，属于其平台自身语言资源，不在本仓库文本翻译范围内。
