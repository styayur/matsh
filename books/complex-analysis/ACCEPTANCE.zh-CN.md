# 中文验收报告（Acceptance Report）

本报告对照 P0–P7 工程规范与验收门禁，给出本非官方简体中文译本交付前的实测结果。所有数据均来自实际运行的脚本与 Playwright 测试产物，而非估算。

- 验收对象：`book/` 静态站点、离线压缩包 `Complex-Analysis-zh-CN-offline.zip`
- 英文比对基线：`english/`（上游 `complex-analysis.github.io` 提交 `58d431ae3c55313c5a10f70bdfcbd9446c4140fc`）
- 测试工具：Python 3.12（`.venv`）、BeautifulSoup、正则全量扫描、Playwright（Chromium）
- 测试报告原始 JSON：`audit/qa_results.json`
- 截图证据：`audit/shots/`（桌面浅色、桌面暗色、域着色页、历史页、首页、定理标签特写、GeoGebra 在线渲染、移动端 390px 页面截图）

---

> Matsh 分发说明　以下记录对应译本制作时的本地工程。阅读包只包含成品静态站、启动脚本、许可及说明。发布时修复了 Windows 仅有 python 命令时的启动问题，并核准了文档中的统计口径。教材网页和数学内容保持原样。

## 1. P7 验收门禁逐项核对

| 门禁项 | 判定标准 | 实测结果 | 结论 |
|---|---|---|---|
| 章节/页面 100% 覆盖 | 全部独立页面与动态片段完成中文本地化 | 42 个独立页面（`index` + 41 个 `content` 页面）+ 3 个 XHR 片段 = 45/45（100%）。Playwright 逐一断言 42 个独立页面 HTTP 200、`lang="zh-CN"`、中文字符 > 20 | ✅ 通过 |
| 原文/习题 100% 保留 | 证明、定理、例题、习题不删减，文献条目保留 | `tr.py` 逐 run 回拼强制断言 HTML 标签序列完全一致；参考文献 `<li>` 原文保留；`<main>` 在构建阶段原样回填 | ✅ 通过 |
| 数学核对 100% | EN↔ZH 公式逐一一致，编号与交叉引用不变 | 37 个正文页有 2935 个 TeX 公式令牌，目录有 1 个，**合计 2936 个，0 处字符串差异**（`audit/check_en_and_math.py`） | ✅ 通过 |
| 可运行交互功能 100% 保留 | 不替换为静态截图，交互逻辑不变，断网/联网按性质可用 | 本地 **19 处 iframe 嵌入引用**在完全阻断外网环境下全部 HTTP 200、0 JS 异常、0 本地资源失败，渲染出 canvas 或交互 UI 文本；联网实测 GeoGebra 在抽样页正常注入画布容器 | ✅ 通过（GeoGebra/YouTube 远程部分依赖网络，已如实标注） |
| 内链 0 断裂 | 本地目标文件与内部锚点可达 | 本地 `href`/`src` **缺失文件 0**；内部锚点除原书缺失文献条目本身导致的 `#cauchy1841`（原样保留并单列备案于 `documented_upstream_dangling_anchors`）外 **0 缺失**；另修复原书 3 处真实断链（勘误 A 类） | ✅ 通过（1 处上游文献缺项已明示，非译本引入） |
| 必需本地资源 0 缺失 | 本地 HTTP 资源无 404 / 加载失败 | 在线与离线桌面测试中所有页面的 `local_failed_requests` 均为空列表 `[]` | ✅ 通过 |
| 未解释的致命运行时错误 0 | 无未知 `pageerror` | 在线桌面与离线桌面测试中，非 GeoGebra 远程依赖的 `non_ggb_pageerrors` 全部为 `[]`；离线 GeoGebra 页面仅出现预期的 `GGBApplet` 外部脚本被阻断引用错误（已在 JSON 中逐页记录原因） | ✅ 通过 |
| 许可与署名齐备 | 保留署名、许可、原站、版本与修改声明，标明非官方且许可兼容 | `LICENSE` 随站分发；每页页脚含“非官方简体中文译本 · English 原站链接 · CC BY-NC-SA 4.0”；`license.html` 内含完整非官方与修改声明区块；`THIRD_PARTY_NOTICES.zh-CN.md` 列出全部第三方库与 6 张图片来源及许可 | ✅ 通过 |

---

## 2. P5 Playwright 自动化测试明细

运行命令：`.venv/Scripts/python -X utf8 qa_playwright.py`
最终结果：`TOTAL GATE FAILURES: []`（`qa_results.json` 中 `failures: []`）。

### 2.1 在线桌面测试（1366×900，允许外网以加载 GeoGebra）

- 覆盖全部 **42 个独立页面**。
- 通过情况：状态码、`lang`、公式渲染（含数学页面 `mjx-container` 数量 > 0）、桌面横向溢出、非 GeoGebra `pageerror`、本地失败请求检查 **42/42 全部通过**（`online desktop bad: {}`）。
- GeoGebra 在线注入抽样验证（3 页）：
  - `content/brief_history.html`：注入交互节点 2 个，`pass: true`；
  - `content/cauchy_goursat_theorem.html`：注入交互节点 2 个，`pass: true`；
  - `content/geometric_interpretation_add_mult.html`：注入交互节点 7 个，`pass: true`（并人工查看截图确认二维复平面向量画布、坐标轴 `Re`/`Im`、滑块/按钮正常显示）。

### 2.2 离线测试（拦截全部非本机 HTTP 请求，模拟断网）

- 覆盖全部 **42 个独立页面**：
  - 本地文件失败请求 = 0；
  - 非 GeoGebra 的 JS 运行时异常 = 0；
  - 所有页面均保持中文正文与 MathJax 渲染（含数学页 `mjx-container > 0`）；
  - 桌面横向溢出页面 = 0。
- 本地 iframe 小程序单独离线加载测试：共 **19 处嵌入 URL** 全部状态码 200、0 `pageerror`、0 本地失败请求，canvas/UI 均正常呈现。
- 已本地化至离线的依赖包括：MathJax 3、Font Awesome、Three.js（含 MathCell `srcdoc` 内的引用）、p5.js 多个版本、域着色辅助 JS 库、6 张外网图片。

### 2.3 交互与功能专项测试（离线环境下）

| 测试项 | 实测值 | 结果 |
|---|---|---|
| 目录页搜索框（输入“洛朗”） | 可见目录项从 41 变为 1 | ✅ |
| 明暗模式切换 | `body.latex-dark` 正确切换，暗色背景计算值为 `rgb(41,41,41)`，截图确认暗色文字与公式对比正常 | ✅ |
| 模态框中文片段注入 | `#myModal` 经 XHR 动态载入中文内容 | ✅ |
| 小屏与固定小程序提示片段注入 | `analytic_landscapes.html` 上 `small_screen_message.html` 与 `fixed_applets_message.html` 的中文均注入 DOM（文本断言为 true） | ✅ |
| “下一节”导航 | 从 `limits.html` 点击 `#next-link` 正常跳转新 URL | ✅ |

### 2.4 移动端测试（390×844，`is_mobile=True`）

- 覆盖全部 **42 个独立页面**，`overflow_x` 全为 `false`（横向溢出页数 = 0）。
- 为超宽行间公式补充了 CSS `mjx-container[display="true"]{overflow-x:auto;...}`，实测极限定义式 `(2)` 在移动端完整显示且不再裁切。
- 中英文术语混排字号、行距与标题居中在手机截图中显示正常；所有定理/证明/定义/例题的 CSS 伪元素标签已译为“定理 / 引理 / 推论 / 证明 / 定义 / 例 / 图 / 表”，并将中文定理与证明段落改为直立字形避免仿斜变形。

### 2.5 已知且已如实说明的边界（不构成交付阻塞）

1. GeoGebra 小程序（22 页）与 1 个 YouTube 嵌入视频在**完全断网**时无法加载远程画布/视频，这是上游设计本身依赖远程服务的客观限制；正文、公式与本地小程序不受影响。
2. `#cauchy1841` 为原书缺失文献条目引起的悬空锚点，保留原样并备案，未自行编造文献数据。
3. 本地 HTTP 服务为运行前提（`Run.bat` 已自动完成），不支持直接 `file://` 双击打开时的 XHR 片段加载（浏览器安全策略所致）。

---

## 3. 交付物清单核对

| 交付物 | 路径/位置 | 状态 |
|---|---|---|
| 完整翻译与构建源码 | `site/`、`build.py`、`tr.py`、`translations/` | 齐备 |
| 可直接运行的静态站 | `book/` | 已重建并验证 |
| 离线 zip 包 | `Complex-Analysis-zh-CN-offline.zip` | 已生成并做解压冒烟测试 |
| Windows 一键启动 | `Run.bat` + `serve_local.py`（工程根、`book/` 与 zip 根均有） | 已测试 |
| README | `README.zh-CN.md` | 已编写 |
| 术语表 | `GLOSSARY.zh-CN.md`（含 12 个指定强制术语） | 已编写 |
| 覆盖率与上游版本报告 | `UPSTREAM_AND_COVERAGE.zh-CN.md` | 已编写 |
| 许可与第三方声明 | `THIRD_PARTY_NOTICES.zh-CN.md` + `LICENSE` | 已编写/随附 |
| 原书勘误记录 | `ERRATA.zh-CN.md` | 已编写 |
| 本中文验收报告 | `ACCEPTANCE.zh-CN.md` | 已编写 |
| 测试原始记录与截图 | `audit/qa_results.json`、`audit/shots/` | 已保存 |

**总体结论**：在明确披露 GeoGebra/YouTube 远程资源需联网的前提下，本非官方简体中文译本满足全部本地交付与验收标准，可以正式交付。
