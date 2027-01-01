# Matsh · 可视化微积分

[English](README.md) · [打开数学书架](https://styayur.github.io/matsh/zh-CN/library/) · [试读《反常积分》](https://styayur.github.io/matsh/zh-CN/read/integrals-improper-integrals/#math-1) · [最新发行版](https://github.com/styayur/matsh/releases/latest)

书架收录双语《Calculus with Julia》以及英文《Random》和《Introduction to Modern Statistics》第二版。切换界面语言保留当前章节，缺少译文时显示原文。参阅[教材导入、授权与分章翻译](docs/releases/universalia/editions.md)。

[在线阅读《复分析：可视化与交互式导论》](https://styayur.github.io/matsh/complex-analysis/)，或从[数学书架](https://styayur.github.io/matsh/zh-CN/library/#volume-complex-analysis)进入全部 42 页。支持篇目、中文全文和 TeX 搜索。本非官方简体中文译本沿用 CC BY-NC-SA 4.0，限非商业使用。[离线包与许可](books/complex-analysis/)

[在线阅读《线性代数（Linear Algebra 第 2 版）》](https://styayur.github.io/matsh/linear-algebra/)（André Hensbergen、Nikolaas Verhulst 著），或从[数学书架](https://styayur.github.io/matsh/zh-CN/library/#volume-linear-algebra)进入全部 55 个篇目。支持篇目、中文全文和 TeX 搜索。本非官方译本沿用 CC BY 4.0（无商业使用限制；个别图片/示例另按 CC BY-SA 3.0/4.0），未获原作者或 TU Delft 官方背书。[离线包与许可](books/linear-algebra/)

**Universalia · 2026.12.0** · 书架提供六个学科的 126 个双语模型、数值计算台和《Notes on Diffy Qs》选段。按 **Ctrl+K** 或 **⌘K** 搜索自由符号和算子序列。要离线阅读，请先保存相应章节。原书答案比对、局部函数转换和图像重绘独立标识。

Lectio 默认使用纸白。打开 **Aa** 可选暖白、深色、字号、行距和栏宽，或在章节中开启专注阅读。双语版的小节标题旁可跳转到对应译文。

[比较割线与切线](https://styayur.github.io/matsh/zh-CN/read/derivatives-derivatives/#explore) · [编辑并计算表达式](https://styayur.github.io/matsh/zh-CN/read/basics-calculator/#cell-3)

Mathesis 在正文中加入 25 个探索主题。点选带点线的公式，或展开支持计算的代码单元，即可在本机计算受限表达式。Julia 源码、独立参考和重绘图形各有标注。

[在线学习](https://styayur.github.io/matsh/) · [函数实验室](https://styayur.github.io/matsh/zh-CN/lab/) · [自学路径](https://styayur.github.io/matsh/zh-CN/learn/)

[阅读《Julia 微积分》](https://styayur.github.io/matsh/zh-CN/chapters/) · [数学书架](https://styayur.github.io/matsh/zh-CN/library/) · [练习与工程案例](https://styayur.github.io/matsh/zh-CN/practice/)

中英文收录 Calculus with Julia 0.27 正式构建的全部 73 项。沿教材、随书实验、解题提示和工程模型学习。六个跨学科实验专题由 Matsh 编写，外部读物保留各自的许可条件。使用 Ctrl 或 Cmd 加 K 搜索全站、教材或公式。无需注册。练习和阅读数据保存在设备上。自学档案有独立的导出与清除入口。

[统计与边界](docs/releases/lectio/README.md) · [逐章报告](docs/chapter-coverage.json) · [外部教材审计](docs/research/textbooks.md)

[算法清单](lab/catalog.json) · [测量范围与复现方法](docs/releases/synthesis/README.md) · [可选引用接口](docs/research/integrations.md)

## 状态
查看[集成报告](docs/releases/universalia/README.md)、[CalVer 治理](docs/releases/universalia/versioning.md)与[验收要求](docs/releases/gates.md)。应用代码采用 MIT 许可，[Lebl 选段与导读](books/diffyqs/README.md)采用 CC BY-SA 4.0。上游署名与第三方声明见 [LICENSE](LICENSE) 与 [NOTICE](NOTICE)。

双语阅读器收录原书正式构建的 73 项内容。可检索全文与 TeX、收藏小节、恢复进度和打印。原书未启用的向量分析条目另列。详见[统计与复现](docs/releases/corpus/README.md)。

## 技术栈
Astro 7（静态、islands）· TypeScript（严格模式）· KaTeX（构建期渲染、字体自托管）·
three.js（3D，懒加载并代码分割）· 自研 SVG 绘图引擎 · Vitest · Playwright ·
GitHub Actions + GitHub Pages。
Matsh 应用本身无前端框架、无后端、无数据库、无账号、无付费 API、无运行时 CDN——静态构建本身即是产品。《线性代数》教材页内置本地 MathJax，但保留需联网的 Grasple/openla 外部嵌入和 tippy 提示脚本。《复分析》保留的 GeoGebra 小程序和 YouTube 视频需要联网。

## 目录结构
```
src/
  data/exp/        实验，按主题分簇各一文件（由 glob 自动聚合）
  data/chapters.ts 生成的全书章节映射（中英）
  math/            经测试的数值内核（不依赖框架）
  visualizations/  SVG 2D 引擎、参数/极坐标/数列/向量场、3D 曲面、挂载
  i18n/            语言模型与界面文案
  lib/             共享类型与 KaTeX 富文本渲染
  components/      Rich、CodeBlock、Experiment（规范化的八段式布局）
  layouts/         Base（导航、目录、搜索、信息、语言、状态保持）
  pages/           [lang]/首页、实验、章节；search-index 端点；404
  styles/          global.css 与 tokens.css（纸白、暖白和深色主题）
public/julia/      可复现的 Julia 参考环境
scripts/           gen_chapters.mjs · gen_coverage.mjs · validate_content.mjs · gen_refs.jl · assert_refs_match.mjs
tests/             math.test.ts · content.test.ts · audit.test.ts · coverage.test.ts · refs.test.ts · expr.test.ts · teaching.test.ts · e2e/（Playwright）
docs/              构建、数学核验、多语言、内容模型、已知限制
```

## 开发
在项目根目录使用 Node.js 24 和 npm。

```sh
npm ci
npm run dev            # http://localhost:4321/matsh/
```
`/matsh/` 基路径为必需——整站按 GitHub Pages 项目子路径构建。

首次开发或构建会从 GitHub Releases 下载固定版本的交互教材阅读包——[《线性代数》阅读包](books/linear-algebra/)（36.1 MB）与[《复分析》阅读包](books/complex-analysis/)（96.8 MB）。后续构建校验 SHA-256 后复用 `.cache/` 中的压缩包。

## 验收
```sh
npm run check            # TypeScript + Astro 模板类型检查
npm run validate:content # 注册表 + 章节映射 + 出处一致性报告
npm run test             # Vitest：数值内核 + 内容完整性
npm run build            # 静态生产构建
npm run test:e2e         # Playwright（Chromium/Firefox/WebKit + 移动端）针对构建产物
```
上游同步后重新生成章节映射：`node scripts/gen_chapters.mjs`（需本地 Quarto 目录，见 `docs/`）。

## 部署
向 `main` 推送后，[CI](.github/workflows/ci.yml) 先构建和验证站点，再调用[部署工作流](.github/workflows/deploy.yml)。部署前会确认 `main` 仍指向通过验证的提交，然后将该构建发布到 GitHub Pages 的 `/matsh/` 路径。
