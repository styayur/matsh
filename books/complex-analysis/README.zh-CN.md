# 《复分析：可视化与交互式导论》非官方简体中文译本

**原书名**：*Complex Analysis: A Visual and Interactive Introduction*
**原作者**：Juan Carlos Ponce Campuzano
**原书官网**：https://complex-analysis.com/
**ISBN**：978-0-6485736-0-9（2019 年在线出版）
**原书许可**：知识共享署名—非商业性使用—相同方式共享 4.0 国际许可协议（CC BY-NC-SA 4.0），Copyright © 2019 Juan Carlos Ponce Campuzano

> **重要声明**：本项目是上述教材的**非官方简体中文翻译与本地化改编本（UNOFFICIAL Chinese Translation）**。本译本未获原作者认可、赞助或背书，与原作者不存在任何隶属或合作关系。本译本仅用于非商业学习与教学交流，依据原书 CC BY-NC-SA 4.0 条款以**相同方式共享（CC BY-NC-SA 4.0）**发布。

---

## 1. 快速开始（Windows 推荐方式）

Matsh 分发的是可直接阅读的静态站。离线包解压后，`index.html`和`Run.bat`都在根目录。下文第 3、4 节中的翻译工程、构建脚本和测试环境仅供了解制作过程，未随阅读包分发。

### 方式 A：一键启动（推荐）

1. 确保电脑已安装 **Python 3**（安装时勾选 “Add python.exe to PATH”）。
2. 双击 **`Run.bat`**。
3. 脚本会自动在本地启动 HTTP 服务（默认 `127.0.0.1:8765`，端口占用时自动换用空闲端口）并打开默认浏览器。

请勿直接双击 `book/index.html` 以 `file://` 协议打开。原因：原书使用 `w3-include-html` 机制通过 XHR 动态加载模态框与提示片段（如 `message-modal.html`、`small_screen_message.html`），浏览器在 `file://` 下会拦截本地 XHR 请求，导致部分弹窗内容无法载入。

### 方式 B：命令行启动

在本目录（或离线压缩包解压后的根目录）执行：

```bash
python -m http.server 8000 --bind 127.0.0.1
```

随后访问 `http://127.0.0.1:8000/index.html`（若从项目工程根目录启动且页面位于 `book/` 下，请访问 `http://127.0.0.1:8000/book/index.html`）。

---

## 2. 离线能力与联网边界（如实说明）

### 可完全离线使用的内容

- 全部 42 个独立页面的中文正文、定理/证明/例题/习题、参考文献结构、目录搜索（目录页搜索框）、上一节/下一节导航、明暗模式切换。
- 全部数学公式渲染：MathJax 3 已完整内置于 `vendor/mathjax/`。
- 字体图标 Font Awesome 6.5.1：已内置于 `vendor/fontawesome-free/`。
- 本地交互小程序：所有本地 p5.js 小程序（含域着色、曼德勃罗集/朱利亚集、茹科夫斯基变换、流场、级数展开等）、CindyJS 小程序、MathCell（Three.js 已本地化至 `vendor/threejs/`）、Möbius 变换展示页、访问者地图（amCharts）及域着色依赖库（`hsluvmin.js`、`Complex.min.js`、`domainColoring.min.js`）均已本地化，断网可运行。
- 原书引用的 6 张外链图片（欧拉、柯西、黎曼、魏尔斯特拉斯、哈密顿肖像及洛朗图示）已下载至 `images/external/` 离线可用。
- 已剥离 Google Analytics（gtag）统计脚本；原 Mobius/域着色页面的绝对链接已改写为相对路径。

### 必须联网才能加载的内容

- **GeoGebra 小程序**：涉及约 22 个章节页面。这些小程序通过 `https://www.geogebra.org/apps/deployggb.js` 与远程 `material_id` 从 GeoGebra 官方服务器拉取，另有 3 个直接指向 `geogebra.org/material/iframe/...` 的远程 iframe。断网时，页面的中文正文、图片和 MathJax 公式仍正常阅读，但 GeoGebra 交互画布无法显示（控制台可能出现 `GGBApplet is not defined`，属预期的远程依赖缺失）。
- **YouTube 视频**：`content/julia_set.html` 内嵌 1 个 YouTube 视频（`u9GAnW8xFJY`），需联网观看。

---

## 3. 目录结构说明

### 在交付源码工程根目录中

```
Complex Analysis/
├─ english/               # 上游发布站英文基线克隆（未改动，用于比对）
├─ source/                # 上游源码仓库克隆（参考）
├─ site/                  # 翻译工作副本（唯一事实源）：content/ 译文、applets/ 本地化、vendor/ 离线依赖
├─ book/                  # 由 build.py 生成的最终静态交付站（可直接部署到任意静态 HTTP 服务器）
├─ translations/          # 自有页（首页、许可、致谢、参考文献、目录、标题导航等）的翻译映射表
├─ audit/                 # 翻译 run 记录、公式/英文扫描脚本与 Playwright 测试报告、截图
├─ tr.py                  # run 级翻译回拼工具（强制断言数学与 HTML 标签令牌不变）
├─ build.py               # site/ → book/ 构建脚本（自有页翻译、导航/ARIA/元数据本地化、离线资源改写、页脚声明）
├─ qa_playwright.py       # Playwright 全量验收测试脚本（在线桌面/离线桌面/移动端/本地 iframe 四部分）
├─ serve_local.py         # 本地 HTTP 阅读服务器脚本
├─ Run.bat                # Windows 一键启动脚本
├─ Complex-Analysis-zh-CN-offline.zip  # 离线阅读压缩包（解压后含独立 book 内容与 Run.bat）
└─ *.zh-CN.md             # 术语表、勘误记录、上游与覆盖报告、第三方声明、验收报告等
```

### 在离线压缩包中

压缩包根目录直接包含完整静态站点（即 `book/` 全部内容，含 `index.html`、`content/`、`applets/`、`images/`、`vendor/`、`LICENSE`）以及 `Run.bat`、`serve_local.py` 与本套说明文档，解压即可通过 `Run.bat` 阅读，无需安装任何第三方 Python 包（仅需 Python 3 标准库）。

---

## 4. 从源码重新构建与测试

工程环境（本仓库 `.venv`）已安装 `beautifulsoup4`、`lxml`、`playwright` 等。若在新机器重建：

```bash
pip install beautifulsoup4 lxml playwright
playwright install chromium
```

执行步骤（在工程根目录）：

```bash
python build.py                      # 从 site/ 重建 book/
python audit/check_en_and_math.py    # 校验 2936 个 TeX 公式令牌零差异并扫描残余英文
python qa_playwright.py              # 运行 Playwright 验收（结果写入 audit/qa_results.json）
python package_release.py            # 复制 Run.bat/文档到 book/ 并生成离线 zip
```

注意：`qa_playwright.py` 中的 GeoGebra 在线注入测试需要能访问 `www.geogebra.org`；离线环境下其余本地断言仍会完整执行。

---

## 5. 翻译与本地化原则摘要

- **完整性**：37 个正文翻译页、5 个辅助页面（首页、目录、致谢、许可、参考文献）与 3 个动态片段均已中文化；参考文献条目的书名、期刊名、作者姓名按学术惯例保留原文。
- **数学零改动**：`<main>` 内全部 **2936 个 TeX 公式令牌**（正文 2935 个，目录 1 个）与英文基线逐一字符串比对，**0 处差异**；定理/公式编号与交叉引用（`\label`/`\ref` 与页面锚点）保持不变。
- **术语规范**：首次出现的核心术语附英文原词括注（如“全纯函数（holomorphic）”）；详细对照见 `GLOSSARY.zh-CN.md`。
- **原文瑕疵处理**：不擅自篡改原书数学式或数据；原书笔误、拼写错误与失效锚点统一记录在 `ERRATA.zh-CN.md`，对确定无误的导航断链作最小修正并明示。
