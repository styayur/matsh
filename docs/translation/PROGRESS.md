# 微积分教材简体中文翻译 · 进度（PROGRESS）

平台（唯一正式阅读地址）：<https://styayur.github.io/matsh/zh-CN/library/>
仓库：<https://github.com/styayur/matsh> ｜ 工作分支：`calc-zh-editions`
机器可读记录：`docs/translation/TRANSLATION_STATUS.json`（schema 2）、`docs/translation/QA_REPORT.json`
来源与许可：`docs/translation/SOURCE_MANIFEST.json` ｜ 勘误：`docs/translation/ERRATA.md` ｜ 待办：`docs/translation/NEXT_TASK.md`

统一声明：**非官方简体中文译本，采用人工智能辅助翻译及校勘，未经原作者或独立人类数学专家全面审定。**
结构指标（覆盖率、映射率、完整率）不等于数学正确率。

## 1. 总览（全部数值来自仓库命令，非人工填写）

| 项 | 值 |
| --- | ---: |
| 计划教材 | 8 套（`vector-calculus` 尚未导入） |
| 已导入并进入构建管线 | 7 册 |
| 已发布章节页 | 280 |
| 原文英文词 | 1,127,459 |
| 数学环境 | 157,280 |
| 锚点 | 240,860 |
| 图片资源 | 2,961 |
| 习题 / 答案 / 解答 / 提示（块计数） | 4,949 / 4,665 / 5,539 / 2,387 |
| 应译单元 | 77,003 |
| 已译单元 | **150（0.19%）** |
| 源文件校改 | 1,781 |
| 内部失效引用 | **0** |

## 2. 分册状态

| 册 | 原书及版次 | 中文书名 | 许可证 | 章节（原/发布） | 翻译单元 | 数学环境 | 图片 | 习题/解答 | 状态 |
| --- | --- | --- | --- | --- | ---: | ---: | ---: | --- | --- |
| `active-prelude` | Active Prelude to Calculus（2026-12-24 源码） | 微积分先行活动 | CC BY-SA 4.0 | 31 / 31 | 0 / 6,613 | 13,644 | 213（节点 265） | 232 / 答案 489、解答 650 | `TRANSLATION_IN_PROGRESS` · 发行 `RELEASE_BLOCKED` |
| `active-calculus-single` | Active Calculus – Single Variable, 2e | 活性微积分：一元函数（第二版） | CC BY-SA 4.0 | 52 / 52 | **150** / 16,059 | 33,698 | 328（节点 610） | 1,374 / 答案 964、解答 1,022、提示 471 | `TRANSLATION_IN_PROGRESS` · 发行 `RELEASE_BLOCKED` |
| `active-calculus-multi` | Active Calculus – Multivariable, 2e | 活性微积分：多元函数（第二版） | CC BY-SA 4.0 | 52 / 52 | 0 / 14,273 | 22,599 | 81（节点 111） | 1,004 / 答案 873、解答 1,414、提示 80 | `TRANSLATION_IN_PROGRESS` · 发行 `RELEASE_BLOCKED` |
| `clp-1` | CLP-1 Differential Calculus, 2026 | CLP-1 微分学 | CC BY-NC-SA 4.0 | 47 / 47 | 0 / 11,173 | 20,299 | 506（节点 574） | 695 / 答案 695、解答 695、提示 620 | `TRANSLATION_IN_PROGRESS` · 发行 `RELEASE_BLOCKED` |
| `clp-2` | CLP-2 Integral Calculus, 2026 | CLP-2 积分学 | CC BY-NC-SA 4.0 | 32 / 32 | 0 / 12,684 | 23,632 | 538（节点 579） | 737 / 答案 737、解答 737、提示 721 | `TRANSLATION_IN_PROGRESS` · 发行 `RELEASE_BLOCKED` |
| `clp-3` | CLP-3 Multivariable Calculus, 2026 | CLP-3 多元微积分 | CC BY-NC-SA 4.0 | 32 / 32 | 0 / 8,886 | 24,257 | 788（节点 908） | 497 / 答案 497、解答 575、提示 177 | `TRANSLATION_IN_PROGRESS` · 发行 `RELEASE_BLOCKED` |
| `clp-4` | CLP-4 Vector Calculus, 2026 | CLP-4 向量微积分 | CC BY-NC-SA 4.0 | 34 / 34 | 0 / 7,315 | 19,151 | 507（节点 565） | 410 / 答案 410、解答 446、提示 316 | `TRANSLATION_IN_PROGRESS` · 发行 `RELEASE_BLOCKED` |
| `vector-calculus` | Michael Corral, Vector Calculus（GFDL 源） | 向量微积分 | GFDL 1.2 | 未导入 | — | — | — | — | `TRANSLATION_IN_PROGRESS`（未开始导入） |

CLP 四册配套 Problem Book 的 Questions / Hints / Answers / Solutions 随正文内联导入（附录页已折叠），
计入上表习题/答案/解答/提示列，不另占书架条目。

源码地址：`https://github.com/styayur/matsh/tree/main/books/<id>`（尚未推送，见第 5 节）。
在线阅读地址 / PDF 下载地址 / Release 地址：尚未发行，留空。
发行后复验结果：`not released`。

## 3. 本阶段完成

- **内部失效引用归零**：新增离线审计工具 `scripts/book/link-audit.py`（复刻 `scripts/book/verify-editions.mjs` 的断言），
  收敛过程 23 → 10 → 4 → **0**：`{"books":9,"links":5951,"brokenTargets":0,"missingPages":0}`。
- 转换器 `scripts/book/pretext.py` 五处修复：脚注锚点、`<p>` 内嵌套块拆分、`<table><tabular><row>` 表格与标题、
  行文 `<webwork/>` 名词化、无题干块改 `server-only` 占位。
  效果：`active-calculus-multi` 英文词 +3,935；`active-prelude` 公式 12,837→13,644；`active-calculus-single` 32,287→33,698。
- 导入器 `scripts/book/pretext-import.py`：`backmatter`/`appendix` 纳入页面、未标 `xml:id` 的 division 生成稳定 key、
  仅标题页折叠、索引与 colophon 不入页。
- 渲染层：`src/library/render-edition.ts` 输出 `server-only` 中英双语说明段；
  `src/pages/[lang]/texts/[book]/[chapter].astro` 补该样式。
- 版本锁 `books/editions.lock.json` 覆盖全部 9 册（含既有 `ims`、`random`），由
  `node scripts/book/verify-editions.mjs --pin` 显式更新。
- 清理：删除 282 个孤儿资源、17 个陈旧 `en/*.json`、33 个陈旧 `drafts/*.json`；
  清除一次误操作引入的 128 条 `zh == en` 恒等占位译文。

## 4. 门禁实测（同一环境，Node `/opt/node/node-v22.23.4-linux-x64/bin`）

| 命令 | 结果 |
| --- | --- |
| `python3 -B scripts/book/link-audit.py` | 9 册 / 5,951 链接 / 断链 0 / 缺页 0，exit 0 |
| `npm run check` | 256 files，0 errors 0 warnings |
| `npm run validate:content` | OK |
| `npm run gen:coverage && git diff --exit-code -- docs/chapter-coverage.json` | 无 diff |
| `node --experimental-strip-types scripts/book/formula-check.mjs` | 9 册全部 `failures=0`，`all formulas typeset cleanly` |
| `npm run test` | 40 文件 / **543 passed** |
| `npx astro build` | 1,982 页 |
| `node scripts/book/verify-editions.mjs --pin` | exit 0（资产 3,412、链接 44,778） |
| `npm run build` | 全链 exit 0 |
| `npx playwright test --project=chromium-desktop --project=firefox-desktop --project=mobile-chromium --workers=3` | **210 passed / 0 failed** |
| `npx playwright test --project=webkit-desktop` | **未能运行**：沙箱缺 GTK/Graphene/libevent/libopus/gstreamer/libavif/libmanette 等系统库（见 `ERRATA.md` 第 5 节） |
| 干净环境复建 | 未执行（须先固定 TeX Live 组件与 Node ≥ 22.23.4，见 `NEXT_TASK.md`） |

## 5. 阻断（不掩饰）

1. **无 GitHub 凭据**：`gh` 未登录、无 `GH_TOKEN`、无 `~/.config/gh/hosts.yml`、`/run/secrets` 不存在。
   推送、PR、合并、Pages/Actions 部署、Release 附件与匿名下载 SHA-256 复验**均无法执行**。
   需要用户提供凭据或授权以 push-ready 分支交付。
2. **`webkit-desktop` 无法运行**（系统库缺失）。
3. **`vector-calculus` 未导入**：需新增 LaTeX→节点树转换器与 GFDL 合规处理。
4. **全量自然语言翻译未完成**：77,003 单元中已译 150，其余 76,853 单元为 `PENDING`。
5. **人工审校未开始**：`LANGUAGE_REVIEWED` 与 `MATH_REVIEWED` 均为 0；不宣称等同人类专家校勘。

## 6. 续作入口

```sh
export PATH=/opt/node/node-v22.23.4-linux-x64/bin:$PATH
node scripts/book/translate.mjs status <book>                 # 单元进度
node scripts/book/translate.mjs worklist <book> <section>     # 取某节待译单元
node scripts/book/translate.mjs fill <book> <section> && \
  node scripts/book/translate.mjs apply <book> <section>      # 写回 zh 树
python3 -B scripts/book/pretext-import.py books/<id>/source.json --write   # 仅在改动转换器后重导入
python3 -B scripts/book/link-audit.py
node --experimental-strip-types scripts/book/formula-check.mjs
npm run check && npm run validate:content && npm run test && npm run build
node scripts/book/verify-editions.mjs --pin
LINKS=... FORMULAS=... CHECK=... VALIDATE=... UNIT=... BUILD=... E2E=... python3 -B scripts/book/status-report.py
```

注意：`translate.mjs worklist <book>`（不带 section）会重建全部草稿，禁止用于增量推进。
