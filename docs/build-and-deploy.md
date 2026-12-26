# 构建与部署

使用 Node 24、npm ci。npm run check、npm run validate:content、npm test、npm audit、npm run build、npm run test:e2e 依次检查源码和产物。预览使用只监听回环地址的静态服务器复现 Pages 目录规则，以 /matsh/ 为基址，根页和 zh-CN 共用静态 Home 组件。语言链接保留查询串和锚点。章节固定入口采用 chapters/#章节ID。根目录缺少尾斜杠时由 Pages 补齐。无需 JavaScript 跳转。

CI 同时运行 Julia 1.10 独立生成、CodeQL 和完整浏览器测试。主分支只在全部成功后通过可复用工作流发布已测的 dist，拒绝过期 SHA。revision.json 写入 GitHub Actions 的 SHA、构建体积和许可证计数。licenses.txt 包含项目与随站点分发的依赖声明。npm audit 统计受影响包，与 Dependabot 的告警数量不能直接相减。

本地可运行 npm run preview -- --host 127.0.0.1 --port 4370，另一个终端运行 npm run test:routes。线上使用 node scripts/routes.mjs https://styayur.github.io/matsh/ <提交SHA>，将基于本地对应构建的索引核对线上页面并写出 routes.json。Chromium 逐页访问三语所有实验，其余三种配置抽查三语各一项，四个配置都检查所有章节锚点、首页、404 和无脚本入口。浏览器上下文无登录信息。

参考 [Astro 迁移指南](https://docs.astro.build/en/guides/upgrade-to/v7/)、[GitHub Pages 工作流](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)。详见 [门禁表](releases/gates.md)。
