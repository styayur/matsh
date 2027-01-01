# 线性代数（Linear Algebra，第 2 版）简体中文译本

[**在线阅读**](https://styayur.github.io/matsh/linear-algebra/) · [内容结构图](https://styayur.github.io/matsh/linear-algebra/GoC.html) · [Matsh 数学书架](https://styayur.github.io/matsh/zh-CN/library/#volume-linear-algebra)

[**下载简体中文离线阅读包（36.1 MB）**](https://github.com/styayur/matsh/releases/download/linear-algebra-zh-CN-2026-12-31/Linear-Algebra-zh-CN-offline.zip) · [发布记录](https://github.com/styayur/matsh/releases/tag/linear-algebra-zh-CN-2026-12-31) · [校验值](SHA256SUMS) · [英文原书](https://interactivetextbooks.tudelft.nl/linear-algebra/) · [DOI](https://doi.org/10.59490/mt.241)

这是 André Hensbergen 与 Nikolaas Verhulst 所著 *Linear Algebra — 2nd edition*（TU Delft OPEN Books，2025）的**非官方简体中文本地化译本**。全书交互版共 55 个目录篇目页面（含首页、引言、内容结构图、9 章正文与导言、附录、索引与致谢）。原书排版、数学公式和交互组件完整保留，使用页面顶部的 Matsh 导航栏可返回数学书架、查看内容结构图或跳转到原书站内搜索。

在 Matsh 按 Ctrl+K 或 ⌘K，搜索范围可选“教材”篇目、“教材全文”或“教材公式 TeX”，并在教材下拉框选择“线性代数”。结果链接到对应静态 HTML 页面或其现有锚点。公式检索基于原始 TeX 字符串，不提供公式结构树或自由符号分析。

> **第 3 章阅读提示**　[单射性练习](https://styayur.github.io/matsh/linear-algebra/Chapter3/Injectivity_and_surjectivity.html#Exc:InjSurj:InjChars)的解答有一处笔误。若矩阵的每一列都有主元，方程组没有自由变量，有解时解唯一。离线包中的网页和 Markdown 源文件都保留了原句，详见[勘误 E-14](ERRATA.zh-CN.md)。

## 离线阅读

1. 下载上方的 `Linear-Algebra-zh-CN-offline.zip`（36,096,184 字节）并完整解压到一个文件夹。GitHub 自动生成的 `Source code` 压缩包是 Matsh 项目源码。
2. 进入解压出的 `linear-algebra-zh-CN-offline` 目录。安装 Python 3 后，在该目录运行：

   ```sh
   python -m http.server 8765 --bind 127.0.0.1
   ```

   Windows 也可使用 `py -m http.server 8765 --bind 127.0.0.1`。
3. 浏览器打开 `http://127.0.0.1:8765/index.html`。阅读期间保持终端运行，结束后按 Ctrl+C。请勿直接双击 HTML 以 `file://` 打开，部分主题脚本和搜索功能依赖 HTTP 服务。

### 离线能力与联网边界

- **离线可用**：全部 55 个篇目页面、中文正文与界面、图片、习题文本与内置搜索；数学公式使用随包本地化的 MathJax 3.2.2（`_static/mathjax/es5/`）离线渲染。
- **需要联网**：Grasple 交互练习（`embed.grasple.com`）和 openla 交互小程序（`openla.ewi.tudelft.nl`）等第三方 iframe，以及 tippy.js 提示气泡（`unpkg.com`）。断网时正文、公式与图片仍可正常阅读。

## 版本与许可

- 原作：© Copyright 2025 André Hensbergen, Nikolaas Verhulst，TU Delft OPEN Books，[DOI 10.59490/mt.241](https://doi.org/10.59490/mt.241)。
- 上游锁定提交：`7c01d9742082b1f25fb8bd46284f976fe90fcd62`（`upstream/published`）；本地化发布提交：`a210ad28ef593e208e69b90a4e8cf004cd386626`（本地标签 `v1.0.0`）。
- 原书与译本主体许可：[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)，商业与非商业使用均可，须署名并说明修改。例外：`Chapter1/Cross_Product` 的右手定则插图为 **CC BY-SA 3.0**；`Chapter2/LinearIndependence` 的足球联赛示例为 **CC BY-SA 4.0**。第三方组件条款见 [THIRD_PARTY_NOTICES.zh-CN.md](THIRD_PARTY_NOTICES.zh-CN.md)。
- 本译本对正文、标题、图注、习题提示与反馈、附录和界面文本作了简体中文翻译，保留全部数学公式、标签、交叉引用与第三方交互 URL，新增中文排版样式 `_static/zhcn.css`（含移动端长行内公式横向滚动适配）。上游原有的个别数学笔误与断链未擅自修改，如实记录在勘误表中。
- **非官方声明**：原作者与 TU Delft 未参与本译本的制作，本译本不代表获得原作者或代尔夫特理工大学的官方认可或背书。

## 验收摘要

- 翻译源文件覆盖 55/55；与英文上游基线逐页比对 57 个 HTML 页面的公式序列（去空白）、图片、iframe 与习题结构：**0 差异页面**；`merror=0`。
- Playwright 严格浏览器验收：Chromium 与 Firefox × 桌面 1366×768 / 移动 390×844 共 **220/220** 通过，离线阻断外部网络抽验 **12/12** 通过。Matsh 书架接入后另通过专项 Playwright 测试（见仓库 `tests/e2e/linear-algebra.spec.ts`）。

## 随附文档

[许可全文](LICENSE) · [中英许可说明](LICENSE.zh-CN.md) · [第三方声明](THIRD_PARTY_NOTICES.zh-CN.md) · [术语表](GLOSSARY.zh-CN.md) · [勘误表](ERRATA.zh-CN.md) · [构建与验收报告](ACCEPTANCE.zh-CN.md) · [QA 复现指南](QA.zh-CN.md) · [SHA-256](SHA256SUMS)
