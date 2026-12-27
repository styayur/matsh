# Matsh v1.6.0 — Lectio

从[反常积分](https://styayur.github.io/matsh/zh-CN/read/integrals-improper-integrals/#math-1)开始。第一次访问使用白纸黑字。打开 **Aa** 可选暖白或深色，调整正文字号、行距和栏宽，或在教材中开启专注模式。按 Esc 或点页面空白处收起设置。设置保存在当前浏览器的 `matsh:reading`，不会改写旧书签、作答或 Julia 草稿。

- 桌面目录标出当前小节。手机上从章首打开「章内导航与书签」。[双语对照](https://styayur.github.io/matsh/bilingual/read/integrals-improper-integrals/#section-2)在有共同锚点的标题旁提供 EN 和中文链接。
- 单行示例随结果显示。展开 Julia 源码即可查看原文、编辑本机草稿或运行支持的表达式。计算范围见 [Mathesis](../mathesis/README.md)。数据导入、导出与清除位于章末「计算方式与本机数据」。
- 超宽公式可在公式内横向滚动。打印使用纸白，省略导航、编辑器和折叠的源码。需要源码时可先展开。原书图片和固定配色的科学图表保留白底，专题交互图随纸面配色。

## 回归与复核

在 Node 24 环境执行 `npm ci`、`npm run build` 和 `npx playwright install chromium firefox webkit`。用 `npx playwright test lectio.spec.ts --workers=3` 复核三主题，用 `npx playwright test --workers=3` 检查全部浏览器路径。[发行检查](../gates.md)另含 Julia、CodeQL 和匿名生产验收。

- v1.5.0 在系统深色下为背景套用了暗色变量，正文和代码底色却由后面的固定色覆盖。复现时正文为 `#20332f`，背景为 `#16211e`。当前颜色来自 [tokens.css](../../../src/styles/tokens.css)，Shiki 分类映射到语义色，KaTeX 和原生 MathML 共用公式色。
- [对比度检查](../../../tests/e2e/contrast.ts)从实际文本节点沿祖先解析背景，检查正文及公式至少 7∶1、其他采样文字至少 4.5∶1。覆盖中英文教材、代码、表格、实验、练习、目录和书架。它不判定原图内部文字、曲线或所有可能的交互状态。
- [视觉回归](../../../tests/e2e/lectio.spec.ts)使用 Chromium 桌面和手机的正文、Julia、泰勒展开、动态图和 KaTeX 截图。Windows 上比对像素，其他系统比较底色、尺寸、前景覆盖量和分区分布，容许系统字体差异。更换基准时需逐张检查公式两端、图表标签、字距与行距。检查页面时也应浏览完整首屏、切换主题并查看打印布局。

[发行与验收记录](https://github.com/styayur/matsh/releases/tag/v1.6.0)
