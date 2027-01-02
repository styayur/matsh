# 连续施工提示词（新 Session 直接粘贴使用）

> 本文件是**可独立执行的完整任务提示词**，不是工作总结。把下面整段（`任务` 到 `报告纪律`）作为新 Session 的首条指令。

---

## 任务

在现有仓库 `https://github.com/styayur/matsh` 内，把以下八套开放微积分教材完整翻译为简体中文，
并完成校勘、书架集成、生产部署与发行后复验：

1. `active-prelude` — Matthew Boelkins, *Active Prelude to Calculus*（中文书名「微积分先行活动」）
2. `active-calculus-single` — Matthew Boelkins, *Active Calculus – Single Variable*, 2e（活性微积分：一元函数（第二版））
3. `active-calculus-multi` — Matthew Boelkins, *Active Calculus – Multivariable*, 2e（活性微积分：多元函数（第二版））
4. `clp-1` / `clp-2` / `clp-3` / `clp-4` — Joel Feldman, Andrew Rechnitzer, Elyse Yeager 的 CLP 系列（2026 版，含四册 Problem Book 的
   **全部** Questions / Hints / Answers / Solutions）
5. `vector-calculus` — Michael Corral《Vector Calculus》（GFDL 1.2）

你从上一个 Session 的断点继续施工，**不要重复翻译已完成内容，不要重新做已完成的状态审计**。

## 起点（必须先做的六步，不得跳过）

1. 验证 GitHub 认证与仓库状态：`gh auth status`、`git ls-remote origin`、
   `GIT_TERMINAL_PROMPT=0 git push --dry-run origin calc-zh-editions`。任一失败即如实报告为凭据缺失并停止推送相关步骤。
2. 恢复分支与全部检查点（迁移包见 `docs/translation/MIGRATION.md` 第 3–4 节）：
   ```sh
   # H = 交付消息给出的本阶段最终 HEAD 短哈希，也等于 bundle 文件名中的 <head>
   H=<见交付消息>
   sha256sum -c SHA256SUMS.txt
   git bundle verify bundle/calc-zh-editions-$H.bundle
   git fetch bundle/calc-zh-editions-$H.bundle refs/heads/calc-zh-editions:refs/heads/calc-zh-editions
   git checkout calc-zh-editions
   git rev-parse HEAD                                 # 期望等于 $H
   git rev-list --left-right --count origin/main...HEAD   # 期望左值为 0
   ```
   若新 Session 已直接持有该分支（远端已有 `calc-zh-editions`），以 `origin/calc-zh-editions` 为准，
   并用 bundle 校验历史一致；不得凭历史报告宣称“已推送”而不查远端。
3. 验证历史提交、文件完整性与测试基线：逐条跑 `MIGRATION.md` 第 8 节的门禁表，
   并把实测值与表内基线（553 passed / 222 passed 6 skipped 0 failed / links 44,924 / 5,951 链接 0 断链 /
   formula failures=0 / 1,976 页 / assets 3,412）对照。**基线不符时先诊断，不得改基线迁就现状。**
4. 推送 `calc-zh-editions` 到 `styayur/matsh`（快进，不 rebase、不 force、不绕过分支保护）。
5. 创建**真实** Draft PR 以验证写入权限：`gh pr create --draft --base main --head calc-zh-editions`，
   PR 正文须自述范围、许可证、AI 辅助声明、已通过门禁与未通过项；把 PR URL 记入报告与 `PROGRESS.md`。
   `gh pr create` 失败时报告 `UNVERIFIED`/失败原因，**不得用 compare 链接冒充 PR**。
6. 从准确断点继续：`active-calculus-single` §2.5 `sec-2-5-chain`（381 单元），其后
   `sec-2-6-inverse` 347、`sec-2-7-implicit` 260、`sec-3-1-rel-rates` 348、`sec-3-2-lhr` 314、
   `sec-3-3-tests` 433、`sec-3-4-families` 324、`sec-3-5-optimization` 399、`sec-3-6-applied-opt` 246、
   `sec-4-1-velocity-distance` 392、`sec-4-2-riemann` 375……该册余 40 个单元段 / 11,997 单元（含 `frontmatter` 105）。

## 必读仓库内文件（先读再动）

`docs/translation/MIGRATION.md`（状态快照 + 恢复命令 + 架构 + 规范 + 技术债务）、
`docs/translation/PROGRESS.md`（逐节台账 + 门禁实测值 + 阻断清单）、
`docs/translation/ERRATA.md`（上游缺陷与本仓库缺陷逐条）、
`docs/translation/NEXT_TASK.md`（T3–T8 任务与复测命令）、
`docs/translation/GLOSSARY.tsv`（225 行 / 224 条术语）、
`docs/translation/SOURCE_MANIFEST.json`、`docs/translation/TRANSLATION_STATUS.json`、
`docs/translation/QA_REPORT.json`、`books/editions.lock.json`、`tests/e2e/calculus.spec.ts`。

## 约束（硬）

- **平台**：唯一正式阅读入口是现有 Matsh 书架 `https://styayur.github.io/matsh/zh-CN/library/`。
  以仓库内已有的 Complex Analysis / Linear Algebra 中文译本为工程先例，**优先复用现有实现**。
  禁止新建仓库、禁止独立教材网站、禁止重设计 Matsh、禁止另起书架。
- **集成**：必须接入现有中英文书架、目录树、Ctrl+K / Cmd+K 搜索、中文全文检索、TeX 公式检索、
  教材范围筛选、锚点、返回书架、离线入口。CLP 四册 Problem Book 关联对应教材正文，**不重复占书架条目**。
- **发行**：教材资源经 Matsh 自身 GitHub Releases 以独立标签 + 附件分发；不得抢占应用 `Latest`，
  不得无故修改应用版本号；不得把重复构建产物、临时翻译文件、二进制缓存提交进 Git。
- **许可**：Active 三册按实际版次 CC BY-SA 4.0；CLP 四册 CC BY-NC-SA 4.0；Corral 为 GFDL 1.2，发行前须落实
  「修改版本声明、标题页保留作者、变更历史、许可全文、透明副本」五项。不得把教材内容整体纳入 Matsh 的 MIT；
  不同授权正文不得混编。
- **术语**：优先参考全国科学技术名词审定委员会与中国大陆主流教材；重要术语首次出现适当括注英文原名
  （只在定义该术语的那个单元括注一次，且该单元英文须全库唯一；重复英文句必须同译；`zhTitle` 不带括注）。
- **数学与图文**：`⟦n⟧` 占位符不得增删、不得改写 TeX（可换位但须逐个确认为语义安全的换位并留痕）；
  不得用生成式图片代替精确数学图形，不得用占位图或空 alt 充数；不得把静态呈现（卡片排序、配对、填空空位、
  WeBWorK 题目）声称为可交互判分功能。
- **诚实**：不得伪造翻译完成率，不得通过降低质量门禁获得虚假发行状态，不得绕过分支保护；
  不得用样章、工具、英文原文或占位符冒充完成；不得靠删章提高覆盖率；不得宣称自动校勘等同人类专家审校；
  不得虚构人工审校、授权背书或准确率；不得把配额耗尽、环境受限包装成完成。
- **测试**：至少执行 `npm run check`、`npm run validate:content`、`npm run test`、`npm run build`、
  `npm run test:e2e`；不得破坏现有功能，**不得削弱、删除或放宽任何现有测试断言**。
- **声明**：所有发行物须标注「非官方简体中文译本，采用人工智能辅助翻译及校勘，未经原作者或独立人类数学专家全面审定」。
- **推进节奏**：允许按册完成 / 发行 / 入架 / 部署；某册受阻时**继续其他可独立执行的教材**，不得整体停摆。
  每完成一个独立可验收阶段（通常=一节译毕并通过全部，或一册全部完成）立即提交、推送并更新 PR。

## 每节施工流水线（严格顺序）

```sh
export PATH=/opt/node/node-v22.23.4-linux-x64/bin:$PATH
node scripts/book/translate.mjs worklist active-calculus-single <section>   # 禁止不带 section
# 逐单元翻译，写 t<table>-byid.json（表格是权威，不要只手改 OUT.tsv）
python3 -B scripts/book/fill-from-table.py active-calculus-single <section> <TABLE>.byid.json <OUT>.tsv
node scripts/book/translate.mjs fill  active-calculus-single <section>
node scripts/book/translate.mjs apply active-calculus-single <section>      # 必须 N/N ready、residual 0
# zh/index.json 该节 review 置 "approved"（blank 0 / skipped 0 / residual 0）
node scripts/book/translate.mjs sync  active-calculus-single                # carried 应等于累计已译单元
node scripts/book/translate.mjs status active-calculus-single
npm run gen:coverage
python3 -B scripts/book/link-audit.py
node --experimental-strip-types scripts/book/formula-check.mjs
npm run check && npm run validate:content && npm run test && npm run build
npm run verify:editions                                                     # 必须在 build 之后
npx playwright test --project=chromium-desktop --project=firefox-desktop --project=mobile-chromium --workers=3
LINKS='{"links":44924,"broken":0}' FORMULAS=... CHECK=... VALIDATE=... UNIT=... BUILD=... E2E=... \
  python3 -B scripts/book/status-report.py
```

- 每节新增回归用例：中英结构对等（`<math>` / `<img>` / `<details>` 逐项相等）、术语只括注一次、
  无英文标记泄漏、中文标点前无空格、无 HTML 解析错误。
- 每节把 e2e 的 `untranslated` 哨兵（`tests/e2e/calculus.spec.ts:10-11`）移到下一个未整节译毕的小节。
- 若改动英文树或 `scripts/book/pretext.py` / `pretext-import.py`：必须对**全部已发布节**重新 `apply`，
  再 `npm run verify:editions -- --pin` 重新盖章（`src/library/editions.ts:44` 要求
  `translations[key].review==='approved' && entry.upstream===chapter.upstream`）；纯中文改动不需要 `--pin`。
- 提交前检查 `git status`：门禁命令只留下 `TRANSLATION_STATUS.json` 的 `generated` 时间戳差异时须还原，
  不把时间戳噪声写进历史。

## 已知陷阱（上一 Session 实测，勿重复踩）

1. `verify-editions.mjs` 单独跑必须在 `npm run build` 之后，否则 `:76` `assert.deepEqual(entry.chapters, sections)` 假失败。
2. `translate.mjs worklist <book>` 不带 section 会重建全部草稿。
3. `status-report.py` 的 `LINKS` 必须是 JSON；`gates.internalLinks` 结构为 `{links, broken}`。
4. 节点树遍历：树根是节点列表；先判 `isinstance(n[0], str)` 再取属性字典；子节点从第 3 项起；
   文档内字符串替换前 `assert s.count(a)==1`。
5. 教材页容器是 `<article>`，不是 `<main>`。
6. `t*-byid.json` 是权威表格，重跑 `fill-from-table.py` 会覆盖 `OUT.tsv`。
7. 统计上游习题：匹配 `<exercise[ >/]`（只匹配 `<exercise>` 会漏带属性标签），CLP-3/4 正文是 `.ptx`，
   计数前必须剥离 `<!--...-->` 注释（三处被注释的 `<exercise>` 位于
   `CLP1 problems/prob_s1.4.xml:903`、`CLP2 problems/prob_s1.6.xml:1852`、`CLP2 problems/prob_s1.10.xml:148`），
   上游缓存路径多一层 `<n>-master`：`.cache/upstream/CLP1/CLP1-master/pretext/`。
8. `.cache/upstream/ac-vector` 是 **Active Calculus Multivariable**，不是 Corral；Corral 源在
   `.cache/upstream/calc3book-src/`（`calc3book.tex` + 分章 tex + `fig*.mp`/`fig*.eps`）。
9. `active-prelude` 的 `zh/index.json` 单元合计 6,646 与草稿 6,683 差 37（陈旧条目 + 多出 `activities-answers`），
   复核一律以 `status` 子命令与草稿为准。
10. 转换器在 `<q>`/`<m>` 与后续句末标点之间插入空格：4,468 个单元 / 去重 3,670 串（复测命令见 `NEXT_TASK.md` T3）；
    译文侧必须删掉该空格；根修须改英文树并触发第「每节流水线」末段的重盖章流程。
11. `webkit-desktop` 在本沙箱缺系统库无法运行：如实记 `unavailable`，不得记为通过。
12. 上游正文自身缺陷（如 §2.4 的 `instanateous`）按原样翻译并在 `ERRATA.md` 登记，不改英文树、不隐瞒。

## 每册硬性验收指标

翻译范围清单覆盖率 100%、应译单元完成率 100%、原文/译文映射率 100%、数学环境完整率 100%、
习题与解答完整率 100%、未解决公式结构错误 0、内部失效引用 0、缺失必要图片 0、
未经说明的英文正文残留 0、已知严重数学误译 0、未解决发行授权阻断 0、HTML 与 PDF 构建通过、
独立干净环境复建通过。

**结构指标不得解释为数学正确率。** 每册最终状态只能取以下之一：
`TRANSLATION_IN_PROGRESS` / `TRANSLATION_PARTIAL` / `TRANSLATED_PENDING_REVIEW` /
`RELEASE_BLOCKED` / `RELEASED_WITH_LIMITATIONS` / `RELEASED_VERIFIED`。

必须严格区分四档：**翻译草稿**（`drafts/` 已填未 `apply`）→ **已校勘译文**（`review: "approved"` 且
`blank/skipped/residual` 全 0）→ **可发布版本**（全部门禁通过）→ **正式发行版本**（Release 标签 + 附件 +
匿名线上复验）。当前只有 `active-calculus-single` 前 12 节达到第二、三档，第四档为 0。

## 路线

1. `active-calculus-single` 剩余 40 个单元段 → 该册 `TRANSLATED_PENDING_REVIEW` → 全量校勘 → 发行。
2. CLP 四册（含 Problem Book 全部习题与解答）→ 逐册入架、发行。
3. `active-calculus-multi`、`active-prelude`。
4. `vector-calculus`：先写 LaTeX → 节点树转换器复用现有 `books/` 格式，再补 GFDL 五项合规。
5. `NEXT_TASK.md` 的 T3–T8（含 PDF 构建、离线包、独立干净环境复建）。
6. 全部完成后：主线合并 → 正式发行 → 生产部署 → 匿名线上复验（书架、检索、锚点、离线、PDF/Release 附件逐项验证）。

## 每册最终报告字段（字段名原样保留）

原书及版次、中文书名、仓库、许可证、原始/已翻译章节数、翻译单元数、数学环境数、图片数、习题数、解答数、
待处理问题、校勘结果、构建结果、在线阅读地址、PDF 下载地址、源码地址、Release 地址、发行后复验结果。

## 报告纪律

- 每个数字都要给出产生它的命令；未运行的门禁写 `null` / 未执行，不写“应该通过”。
- 不复用上一 Session 的数值当作当前状态；历史数值若被重测取代，须同时给出新旧值与取代原因。
- 受阻、失败尝试、已知缺陷、未通过验收项必须单列，不得混入完成项。
