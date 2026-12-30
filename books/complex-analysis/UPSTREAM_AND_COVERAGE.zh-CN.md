# 上游来源、版本记录与覆盖率报告

## 1. 上游来源与锁定版本

| 项目 | 值 |
|---|---|
| 教材名称 | *Complex Analysis: A Visual and Interactive Introduction* |
| 作者 | Juan Carlos Ponce Campuzano |
| 原作 ISBN | 978-0-6485736-0-9（2019 年在线出版） |
| 原作官网 | https://complex-analysis.com/ |
| 上游发布站仓库 | `https://github.com/complex-analysis/complex-analysis.github.io` |
| 上游发布站锁定提交（`english/` 克隆 HEAD） | `58d431ae3c55313c5a10f70bdfcbd9446c4140fc` |
| 上游发布站提交时间 | 2026-12-21 15:04:53 +1100（提交说明 `ok`） |
| 上游源码仓库 | `https://github.com/complex-analysis/source`（含 en/es/it 多语种源码） |
| 上游源码仓库锁定提交（`source/` 克隆 HEAD） | `4d639f2a3ec4366872aff13b92079d00c3297bf1` |
| 上游源码提交时间 | 2026-11-16 16:42:58 +1100（提交说明 `ok`） |
| 原书许可 | Creative Commons Attribution-NonCommercial-ShareAlike 4.0 International（CC BY-NC-SA 4.0） |
| 原书版权声明 | Copyright (c) 2019 Juan Carlos Ponce Campuzano（见分发包 `LICENSE` 文件） |

本译本以**上游发布站仓库 HEAD（`english/`）**为权威英文比对基线，所有正文页在 `site/content/` 中翻译，经 `build.py` 生成最终静态站 `book/`。上游仓库为未改动的独立克隆，便于逐文件 diff 审计。

## 2. 翻译与覆盖率统计

首页和 `content/` 中共有 **45 个教材 HTML 文件**（小程序资源另计）：
- 根目录：`index.html`（首页）1 个；
- `content/` 下：44 个 `.html` 文件，其中 **41 个为带 `<html>`、`<main>` 的独立页面**，**3 个为通过 `w3-include-html` 注入其他页面的 XHR 片段**（`message-modal.html`、`small_screen_message.html`、`fixed_applets_message.html`）。
- 因此全站共 **42 个独立页面** + **3 个动态片段**，合计 45 个 HTML 文件，**中文本地化覆盖 45/45 = 100%**。

按翻译机制细分（`content/` 44 个文件）：

| 类别 | 数量 | 处理方式 | 覆盖情况 |
|---|---|---|---|
| `tr.py` run 级正文翻译页 | 37 | 逐 run 翻译回拼，强制断言 MATH 与 HTML TAG 令牌不变 | 37/37（100%） |
| 自有页面（参考文献 `bibliography`） | 1 | `build.py` 的 `fixed` 文本节点映射 + 词条映射 | 已翻译并构建验证 |
| XHR 片段（`message-modal`、`small_screen_message`、`fixed_applets_message`） | 3 | `translations/message-modal.txt` + `build.py` `fixed` 表 | 3/3 中文注入经 Playwright 验证 |

加上根目录 `index.html` 及 `content/` 中的 `table_of_contents.html`、`thanks.html`、`license.html` 等由 `build.py` 词条/索引映射处理的页面，全部 42 个独立页面经 Playwright 逐一断言：HTTP 200、`<html lang="zh-CN">`、`main` 中文字符数 > 20，全部通过。

### 各页残余英文性质审计

对 `book/` 全部页面去除 `<script>`、HTML 注释后扫描连续 ≥5 词的英文序列，仅剩以下**规范要求或刻意保留**类别：
1. 参考文献条目中的论文/专著标题、期刊名（如 *Bulletin of the American Mathematical Society*、*Visual Complex Functions*），按 P1 规范保留原文；
2. 正文中首次出现术语时的英文原词括注，以及书名原题括注（如 `《Funktionentafeln mit Formeln und Kurven》（函数表、公式与曲线）`、法语论文题名 `Mémoire sur les intégrales définies...`）；
3. 本译本在 `license.html` 中插入的非官方译本声明里对英文原书名的正式引用。

无未翻译的正文散文段落。

## 3. 数学与结构完整性核对

| 检查项 | 方法 | 结果 |
|---|---|---|
| TeX 公式令牌逐字节一致 | `audit/check_en_and_math.py` 使用完整 TeX 正则（匹配 `$$...$$`、`\[...\]`、`(...)`、无歧义 `$...$`）比较 `english/content` 与 `site/content` 下各页的 `<main>`（37 个正文页 2935 个，目录 1 个） | **共 2936 个公式令牌，不一致页数 0（0 差异）** |
| 公式编号与交叉引用 | 公式令牌包含 `\tag`、`\label`、`\ref`；HTML 标签在 `tr.py apply` 时逐一断言相等；`build.py` 对非自有页 `<main>` 用占位符原样回填 | 编号、`\ref` 与内部锚点保持不变 |
| 图片替代文本与提示 | 44 处描述性 `alt`/`title` 中文化，人名加注中文通译 | 纯英文描述性 `alt/title` 为 0 |

## 4. 资源与链接完整性统计

- 本地 `href` / `src` 引用（含 `<a>`、`<link>`、`<script>`、`<img>`、`<iframe>`）：**缺失目标文件数 0**。
- 静态内部锚点：除原书自身缺失文献条目的 1 处 `#cauchy1841`（已原样保留并记录于 `ERRATA.zh-CN.md`）外，**全部存在**；已修正原书 3 处真实链接笔误（见勘误 A 类）。
- 外链资源本地化成果：
  - MathJax 3 → `vendor/mathjax/es5/`（含 `vendor/mathjax/LICENSE`）；
  - Font Awesome 6.5.1 → `vendor/fontawesome-free/`（含 `LICENSE.txt`）；
  - Three.js r135 → `vendor/threejs/three.min.js`（含 MathCell `srcdoc` 模板内引用改写）；
  - p5.js（1.9.1、1.4.0、1.1.9 对应版本）→ `applets/p5js/libraries/`（改写 45 个小程序 HTML 的外部 CDN 引用，并移除其中 googletagmanager 追踪脚本）；
  - 域着色辅助库 `hsluvmin.js`、`Complex.min.js`、`domainColoring.min.js` → `applets/p5js/domain-coloring/iframe/libs/`；
  - 6 张外网肖像/示意图 → `images/external/`；
  - Möbius 展示页与域着色小程序 URL → 本地相对路径。
- 交互组件统计：
  - 本地 iframe 引用：全书共 **19 处 iframe 嵌入引用**（19 个不同的本地地址，全部离线通过渲染测试）。
  - GeoGebra 小程序页面：**22 个章节页**使用 GeoGebra（含 `deployggb.js` + `material_id` 或 GeoGebra 远程 iframe）；联网实测抽样 3 页均成功注入交互容器节点（见验收报告）。
  - YouTube 远程视频 iframe：**1 处**（`julia_set.html`），保留原嵌入地址。

## 5. 原始翻译工程中的核对命令

这些命令使用制作时的源码、英文基线和测试环境。离线阅读包不含这些工程文件。

```bash
# 数学与英文残留核对
.venv/Scripts/python -X utf8 audit/check_en_and_math.py

# 全量 Playwright 验收（输出 audit/qa_results.json 与 audit/shots/*.png）
.venv/Scripts/python -X utf8 qa_playwright.py
```
