# Matsh v1.5.0 — Mathesis

从[割线趋近切线](https://styayur.github.io/matsh/zh-CN/read/derivatives-derivatives/#explore)开始。调节 n，比较左右差商，再展开推导并作答。可从[函数绘图](https://styayur.github.io/matsh/zh-CN/read/precalc-plotting/#cell-6)展开 Matsh 重绘，修改表达式、切换运算，或回到教材原式。带点线的公式可直接打开表达式编辑区。阅读位置和草稿保存在本机，章首信息入口可导出、替换和清除。旧书签和自学档案保留原有独立管理方式。

## 校验和复现

- 在仓库根目录运行 `npm ci`、`npm run check`、`npm run validate:content`、`npm run gen:coverage`、`npm test` 和 `npm run build`。各章清单位于 dist/documents。运行 `npx playwright test --workers=3` 验证浏览器路径。
- 原生参考使用 Julia 1.10，无额外包。执行 `julia --startup=no scripts/mathesis/replay.jl replay.json` 可独立得到审核过的标量原式与图形采样。执行 `node scripts/mathesis/check-references.mjs` 会在临时目录重算并核对两组参考。原有 66 项另由 scripts/gen_refs.jl 与 scripts/assert_refs_match.mjs 核对。
- 浏览器端支持的是 Matsh 表达式。按英文单元 ID 计数，分母 3,006，另列 8 个公共单元。42 处标量原式可在本机批量复算，20 处图形为数学重绘。在线实时 Julia 执行为 0。预计算核对与浏览器表达式可重叠，不相加。未经审核的依赖、题目脚本、禁用示例和未知上下文保留源码。原书习题可自由作答，新增自动判题仅覆盖 Matsh 原创题。
- 25 个章节各配一项推导和一道迁移练习。每个 n 从 1 到 6 验证计算值与作答目标。多项式目标另取五个输入对照 Julia，实际判题按精确有理式处理。样本核对不能代替证明。源课文和 13,602 个非编者公式使用两版哈希与有序 TeX 对照。
- `node scripts/mathesis/probe.mjs cells --port 4395` 在本地逐一打开中英文的可计算单元。用 soak 替换 cells 可运行五分钟连续交互并记录垃圾回收后的堆变化。测量目录为 .cache/m15。页面负载对照用 `node scripts/mathesis/reading.mjs reading.json --port 4396`，按四章各七次全新 Chromium 上下文统计。

[架构决策与限制](ADR.md) · [教材授权及导入](../corpus/README.md) · [版本记录](../../../CHANGELOG.md) · [发行证据](https://github.com/styayur/matsh/releases/tag/v1.5.0)

完整离线阅读需要事先保存构建产物并从本机启动 preview。未添加离线缓存服务，首次断网访问没有保证。公开 GitHub Pages 仅提供静态资源。正式部署、主线提交和匿名复验结果以发行附件为准。
