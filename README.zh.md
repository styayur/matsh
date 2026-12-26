# VisualCalculus（可视化微积分）

**一册以可视化优先的交互式微积分教科书。**
在线地址：[https://styayur.github.io/matsh](https://styayur.github.io/matsh)

VisualCalculus（仓库名 `matsh`）源自开放教材 John Verzani 所著
*Calculus with Julia* 及其已完成的简体中文译本。它**不是**镜像站或模板：每一个可可视化的概念都以一张真正的、可交互的图形开篇——可拖动的点、参数滑块、动画构造——在浏览器里实时计算真正的数学，随后逐层展开为公式、定义、简明讲解、严格推导、原版 Julia 代码、习题与出处。

## 有何不同
- **交互先行，推导按需展开。** 每个概念都是可操作的实验，由经过单元测试的数值内核（`src/math/calculus.ts`）驱动，再展开到教材的推导与正文。
- **同一份内容的三种阅读模式。** 中文 · English · 双语，在**语义块**级别对齐——而非两个 iframe 或左右对照页面。切换语言时会保留章节、阅读位置以及每个实验的全部参数。
- **统一、可复用的可视化系统。** 2D 曲线、多函数比较、可拖动点、割线→切线、向量/箭头、积分区域填充、实时结果面板、播放/暂停/重置动画，以及带轨道控制的 3D 曲面。全部为真实数学——曲线在间断点与渐近线处断开，绝无装饰性曲线。
- **可核验的数学。** 导数与解析值一致、积分按预期速率收敛、牛顿法复现原书自身的根、泰勒系数等于 1/k!，且每个实验都列出其满足的数值 `checks`，并同时给出精确值与近似值、绝对误差与相对误差。机器可读的数学审计矩阵（`docs/math-audit.json`）覆盖全部 37 个实验；纯 Base 的 Julia 参考环境（`public/julia/`）在 CI（GitHub Actions 交叉验证门禁）中独立复算同样的基准值，确保浏览器端数学不会悄然偏离 Julia。

## 状态
源码 **0.5.0 — Abstraction**。静态首页、三语深链、依赖与 Pages 产物的[验收要求](docs/releases/gates.md)。MIT 许可。上游署名与第三方声明见 [LICENSE](LICENSE) 与 [NOTICE](NOTICE)。

关于教材的诚实说明：本站是一张交互式的**章节地图**，配以原创、以可视化驱动的讲解，并非原书全文的重新排版。78 章均以真实来源标注映射，未逐张核验的上游插图有意**不予发布**（见 `docs/chapter-coverage.json`）。

## 技术栈
Astro 7（静态、islands）· TypeScript（严格模式）· KaTeX（构建期渲染、字体自托管）·
three.js（3D，懒加载并代码分割）· 自研 SVG 绘图引擎 · Vitest · Playwright ·
GitHub Actions + GitHub Pages。
无前端框架、无后端、无数据库、无账号、无付费 API、无运行时 CDN——静态构建本身即是产品。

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
  styles/          global.css（Pearlite 风格的浅色设计令牌）
public/julia/      可复现的 Julia 参考环境
scripts/           gen_chapters.mjs · gen_coverage.mjs · validate_content.mjs · gen_refs.jl · assert_refs_match.mjs
tests/             math.test.ts · content.test.ts · audit.test.ts · coverage.test.ts · refs.test.ts · expr.test.ts · teaching.test.ts · e2e/（Playwright）
docs/              构建、数学核验、多语言、内容模型、已知限制
```

## 开发
```sh
npm install
npm run dev            # http://localhost:4321/matsh/
```
`/matsh/` 基路径为必需——整站按 GitHub Pages 项目子路径构建。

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
推送 `main` 触发 `.github/workflows/ci.yml`（验收门禁）与
`.github/workflows/deploy.yml`（校验 → 构建 → 发布到 GitHub Pages 的 `/matsh` 子路径）。
