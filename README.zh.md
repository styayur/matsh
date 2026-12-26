# VisualCalculus（可视化微积分）

[在线学习](https://styayur.github.io/matsh/) · [函数实验室](https://styayur.github.io/matsh/zh-CN/lab/) · [自学路径](https://styayur.github.io/matsh/zh-CN/learn/)

从一条切线开始，移动观察点，对照函数值、自动微分、差分与有条件的推导。三个阅读模式覆盖 78 章地图、37 个原有实验、8 个原创学习单元、16 道诊断题和 6 个工程模型。章节映射源自 John Verzani 的 Calculus with Julia 和简中译本。学习建议默认关闭，启用后记录保存在本机，可查看、导出和清除。

[算法清单](lab/catalog.json) · [测量范围与复现方法](docs/releases/synthesis/README.md) · [可选引用接口](docs/research/integrations.md)

## 状态
源码 **0.6.0 — Synthesis**。静态首页、三语深链、依赖与 Pages 产物的[验收要求](docs/releases/gates.md)。MIT 许可。上游署名与第三方声明见 [LICENSE](LICENSE) 与 [NOTICE](NOTICE)。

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
