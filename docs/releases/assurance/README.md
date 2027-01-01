# Assurance · 入口故障与构建验证

2026-12-26 基线 25cd014。匿名 Chromium 访问 /matsh 经 301 进入 /matsh/，200 文档中的刷新标记实际指向 /zh-CN，丢失项目目录、查询和片段，随后在 github.io 和 styayur.co.uk 两次收到 404。见 [原始导航](production-before.json)。直接打开带语言的目录可以阅读。根目录改为共用首页模板，章节增加 78 个稳定片段，修复滑块和语言切换时的地址丢失。

[逐条审计](security.json)保留 GitHub 33 条告警（3 critical、8 high、17 medium、5 low）。原锁的 npm audit 受影响包为 13 项。升级 Astro 7、KaTeX 0.19、Vitest 5 后还有 SVGO 的风险链，定向覆盖其 css-select 及 css-what 并增加带选择器的 SVG 优化回归。新锁在全新目录 npm ci，npm audit 为零。静态产物未证实存在可由线上访客直接触达的上述漏洞。测试、图片和模板处理均可能在开发或 CI 期间接触不受信任的贡献，仍需更新和审查。

原 Playwright 会复用本地监听端口，首次复验意外命中旧构建，旧 72 项均通过而新入口测试全红。现使用独立回环端口，禁止复用。Astro 7 的 preview 对未带尾斜杠且有查询的基址返回 404，故增加只暴露产物的静态预览，模拟 Pages 对目录的 301。语言断言改为精确匹配完整规范 URL。Pages 工作流直接使用已经测试的构建，发布前核实 main，线上还需验证 revision.json 和实际页面。

CodeQL 原始 SARIF 揭示 gen_coverage 的文件检查与读取存在竞态。现从单次读取的字节计算内容和长度，仅读取失败为不存在或目录时返回缺失。独立审查由维护者明确豁免。
