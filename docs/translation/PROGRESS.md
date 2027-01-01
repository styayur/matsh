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
| 原文英文词 | 1,127,541 |
| 数学环境 | 157,280 |
| 锚点 | 240,868 |
| 图片资源 | 2,961 |
| 习题 / 答案 / 解答 / 提示（块计数） | 4,949 / 4,665 / 5,539 / 2,387 |
| 应译单元 | 77,923 |
| 已译单元 | **1,667（2.14%）** |
| 源文件校改 | 1,781 |
| 内部失效引用 | **0** |
| 已整节译毕并通过闸门的小节 | **5**（`active-calculus-single` §1.1–§1.5） |
| 保留的“填空”空格 | 正文 `fillin` 节点 50（`active-calculus-single` 27、`active-prelude` 23）；公式内空格 346 处（`active-calculus-single` 279、`active-calculus-multi` 67） |

「已译单元」取 `scripts/book/status-report.py` 的保守判据（译文须含中日韩字符）。
`books/active-calculus-single/TRANSLATION_STATUS.json` 报 1,668，差 1 个单元：
`sec-1-5-units` 的 `2.3.1` 单元原文即专有名词 `WeBWorK`，中英同形，无中文字符。

## 2. 分册状态

| 册 | 原书及版次 | 中文书名 | 许可证 | 章节（原/发布） | 翻译单元 | 数学环境 | 图片 | 习题/解答 | 状态 |
| --- | --- | --- | --- | --- | ---: | ---: | ---: | --- | --- |
| `active-prelude` | Active Prelude to Calculus（2026-12-24 源码） | 微积分先行活动 | CC BY-SA 4.0 | 31 / 31 | 0 / 6,644 | 13,644 | 213（节点 265） | 232 / 答案 489、解答 650 | `TRANSLATION_IN_PROGRESS` · 发行 `RELEASE_BLOCKED` |
| `active-calculus-single` | Active Calculus – Single Variable, 2e | 活性微积分：一元函数（第二版） | CC BY-SA 4.0 | 52 / 52 | **1,668** / 16,118 | 33,698 | 328（节点 610） | 1,374 / 答案 964、解答 1,022、提示 471 | `TRANSLATION_IN_PROGRESS` · 发行 `RELEASE_BLOCKED` |
| `active-calculus-multi` | Active Calculus – Multivariable, 2e | 活性微积分：多元函数（第二版） | CC BY-SA 4.0 | 52 / 52 | 0 / 14,289 | 22,599 | 81（节点 111） | 1,004 / 答案 873、解答 1,414、提示 80 | `TRANSLATION_IN_PROGRESS` · 发行 `RELEASE_BLOCKED` |
| `clp-1` | CLP-1 Differential Calculus, 2026 | CLP-1 微分学 | CC BY-NC-SA 4.0 | 47 / 47 | 0 / 11,367 | 20,299 | 506（节点 574） | 695 / 答案 695、解答 695、提示 620 | `TRANSLATION_IN_PROGRESS` · 发行 `RELEASE_BLOCKED` |
| `clp-2` | CLP-2 Integral Calculus, 2026 | CLP-2 积分学 | CC BY-NC-SA 4.0 | 32 / 32 | 0 / 12,966 | 23,632 | 538（节点 579） | 737 / 答案 737、解答 737、提示 721 | `TRANSLATION_IN_PROGRESS` · 发行 `RELEASE_BLOCKED` |
| `clp-3` | CLP-3 Multivariable Calculus, 2026 | CLP-3 多元微积分 | CC BY-NC-SA 4.0 | 32 / 32 | 0 / 9,046 | 24,257 | 788（节点 908） | 497 / 答案 497、解答 575、提示 177 | `TRANSLATION_IN_PROGRESS` · 发行 `RELEASE_BLOCKED` |
| `clp-4` | CLP-4 Vector Calculus, 2026 | CLP-4 向量微积分 | CC BY-NC-SA 4.0 | 34 / 34 | 0 / 7,493 | 19,151 | 507（节点 565） | 410 / 答案 410、解答 446、提示 316 | `TRANSLATION_IN_PROGRESS` · 发行 `RELEASE_BLOCKED` |
| `vector-calculus` | Michael Corral, Vector Calculus（GFDL 源） | 向量微积分 | GFDL 1.2 | 未导入 | — | — | — | — | `TRANSLATION_IN_PROGRESS`（未开始导入） |

CLP 四册配套 Problem Book 的 Questions / Hints / Answers / Solutions 随正文内联导入（附录页已折叠），
计入上表习题/答案/解答/提示列，不另占书架条目。

各册未解决转换项（`source-report.json` 的 `conversionNoteCounts`，出现次数，非样例条数）：
`active-calculus-single` 丢弃动态内容 693 / 静态备选 693 / 交互 3、仅服务器端 提示 372、答案 1、解答 2、
无题干练习 373 / 无题干探究 89、纯标题页 6；
`active-prelude` 丢弃动态 29 / 静态 29、仅服务器端 提示 396 / 答案 6 / 解答 2、无题干练习 140 / 探究 29；
`active-calculus-multi` 丢弃交互 3 / 程序 10、仅服务器端 答案 8 / 解答 64、无题干练习 815、未解析交叉引用 1；
CLP 四册各仅 3 条纯标题页。上述项逐条登记于 `docs/translation/QA_REPORT.json` 的 `books[].pending`，
处置见 `NEXT_TASK.md` T3。

源码地址：`https://github.com/styayur/matsh/tree/main/books/<id>`（尚未推送，见第 5 节）。
在线阅读地址 / PDF 下载地址 / Release 地址：尚未发行，留空。
发行后复验结果：`not released`。

## 3. 本阶段完成

### 3.1 整节翻译（首个可阅读成果）

- `active-calculus-single` §1.1 `sec-1-1-vel`（319 单元）、§1.2 `sec-1-2-lim`（353 单元）、
  §1.3 `sec-1-3-derivative-pt`（407 单元）、§1.4 `sec-1-4-derivative-fxn`（245 单元）、
  §1.5 `sec-1-5-units`（344 单元）**整节译毕**：
  `apply` 报 `ready`，`books/active-calculus-single/zh/index.json` 中该五节 `review: approved`、`blank 0`、`residual 0`。
- 发布闸门（`src/library/editions.ts`）要求 `review === 'approved'` 且 `upstream` 指纹一致，
  因此只有整节 0 空白、0 跳过、0 英文残留才会挂出中文版本；五节均满足。
- 每节译文均按批次写入（`fill`），每批先做 `⟦ ⟧ ⟨ ⟩` 标记计数校验，再做 `sync` 确认
  `carried 1668 / needs retranslation 0 / vanished 0`。同一节内英文完全相同的单元复用同一译文（§1.1 中 44 例）。

### 3.2 发现的真实缺陷与修复

1. `scripts/book/translate.mjs:serialise()`：进入 inline 包装器（`<details>`、脚注）时把 `units` 置空，
   导致包装器内的段落永远不会成为翻译单元（英文残留）。改为沿链下传 `units`/`walk`，
   绝对路径由新参数 `here` 逐层拼接（`blocks(k, under)`）。
2. `scripts/book/pretext.py`（`node()` 的 `url` 分支）：原规则只接受 `https://`，
   丢弃 57 个 `http://` 链接与 1 个无协议主机名。改为接受 `https?|mailto`，无协议主机名补 `https://`，
   与渲染层 `src/library/render-edition.ts:52` 一致。
3. `scripts/book/translate.mjs:apply`：`blank` 在整册循环外累加，使整册 `apply` 时 `complete` 恒为假
   （中文版本永远不发布）。改为每节重置 `blank`，并新增 `left` 汇总。
4. `scripts/universalia/formula-audit.mjs:verifyRenderedFormulas()`：新增 `order` 参数。
   中文版本（`order=false`，见 `scripts/book/verify-editions.mjs:136`）按 id 一一配对，
   要求每个公式出现且仅出现一次且 TeX 逐字节相同；仅允许顺序变化，不允许增删改。
   回归测试：`tests/universalia-integration.test.ts` 新增「lets a translation reorder formulas but never drop, invent or edit one」。
5. `scripts/book/verify-editions.mjs`：`--pin` 原先只记录新册指纹，重导入后 `expected.manifest` 断言必失败。
   新增 `restamp`（仅 `--pin` 时生效，重记 manifest/pages/formulas/images/linkedImages）与 `restamped` 日志。
6. **`<fillin>` 填空空格被静默丢弃（正文）**：上游 `<fillin characters="N"/>` 无文本，
   导入时先产出空 inline 节点，再被 `scripts/book/pretext-import.py:clean()` 的“清空元素”逻辑删除，
   句子因此缺了作答位置（例：§1.5 汽车速度活动读作“……当汽车已行驶 miles 时……”）。
   修复分两处：`scripts/book/pretext.py:node()` 新增 `fillin` 分支（记 `fillin-blank` 注释并返回
   `['fillin',{'kind':'fillin','characters':N}]`），`pretext-import.py:clean()` 的 `protected` 判定纳入 `fillin`。
   渲染层 `src/library/render-edition.ts` 输出 `class="fillin"` 空位（`role="textbox"`、`aria-label="填空处"`、
   `width:Nch`），`src/library/editions.ts` 的 `Attributes` 增 `characters?`；
   样式写在 `src/pages/[lang]/texts/[book]/[chapter].astro` 的 `article :global(.fillin)`
   ——教材阅读页容器是 `<article>`，放进 `src/styles/reader.css` 的 `.book-body` 作用域不生效。
   复现证据：重导入后 `active-calculus-single` 正文保留 27 个、`active-prelude` 23 个 `fillin` 节点。
7. **`<fillin>` 在数学环境内仍丢失**：上游 208（`active-calculus-single`）/ 49（`active-calculus-multi`）个
   `fillin` 里大多数写在 `<mrow>`/`<md>` 内（如 `f'(x) &= <fillin characters="10"/>`），
   而 `pretext.py:tex()` 的遍历只拼接文本，空元素无痕消失，练习的作答槽位整体缺失。
   修复：`tex()` 的 `walk()` 为 `fillin` 生成 `\underline{\hspace{Nex}}` 并记 `fillin-math-blank` 注释。
   KaTeX 不接受 `ch` 单位，故按“N 个字符宽 = Nex”换算；实测两种下划线写法均通过 `formula-check.mjs`。
   复现证据：重导入后数学空位 279 处（`active-calculus-single`）、67 处（`active-calculus-multi`），
   且 §1.2 的中文树与英文树的该公式 TeX 逐字节一致。
8. **阅读页中文标题取错**：`scripts/book/translate.mjs` 的 `apply` 按“最深单元先应用”的顺序取第一个
   h1–h6，命中的是预习活动/例题标题（§1.5 曾显示「人口增长」）。改为收集全部标题后取最浅者。
   修正后五节标题与 `manifest.json` 英文标题逐一对应：
   我们如何度量速度？／极限的概念／函数在某一点处的导数／导函数／导数的解读、估计与使用。
9. **转换项计数被当成 1**：`source-report.json` 的 `conversionNotes` 是“去重 + 截断到 40 条”的样例，
   按前缀统计会把 693 次 `dropped-dynamic` 记成 1 次，进度文档因此低估残留。
   修复：`pretext-import.py` 另存出现次数 `conversionNoteCounts`，`status-report.py` 改以其为据，
   重导入后 `docs/translation/TRANSLATION_STATUS.json` 的 `pending` 为真实计数。
10. `scripts/book/translate.mjs:status`：未开始翻译的小节在 `zh/index.json` 无记录，单元数被记为 0，
    `active-calculus-multi`、CLP 四册的“待译工作量”因此显示为 0。改为回退到草稿工作清单的单元数。

回归测试：`tests/universalia-integration.test.ts` 新增「carries every fill-in blank of the imported calculus
text into both reader editions」与「keeps a blank written inside a formula identical in both reader editions」；
`tests/e2e/calculus.spec.ts` 新增「fill-in blanks survive the import and the translation, and the reading
title is the section heading」。

### 3.3 书架与检索实测

- 新增端到端用例 `tests/e2e/calculus.spec.ts`（4 条 × `chromium-desktop`/`firefox-desktop`/`mobile-chromium` = 12 条全绿）：
  书架中文可用度标记、整节中文版本渲染（`article[data-edition=zh]`、KaTeX `<math>` > 100、无解析错误）、
  **中文全文检索**命中译文锚点、**TeX 公式检索**（`\lim_{x \to a}`）、书名范围检索、
  双语对照页无重复 `id`、**填空空位在中英两版数量一致且阅读标题为节标题**、
  以及**未整节译毕的小节仍以英文呈现**（不得用半中半英冒充）。
- 断言不写死已译节数：书架标记用 `简体中文 (n/52)` 正则，随翻译推进仍成立。

### 3.4 检索与来源核验

- **中文全文检索已打通**：`scripts/book/verify-editions.mjs` 的 `prose(n,label)` 在存在 zh 版本时额外索引中文树
  （锚点与英文原文一致）。重建后 `dist/active-calculus-single-search.json` 含 **1,049 条中文索引行**
  （此前为 0；该文件是单行 JSON 数组，共 45,921 行条目，不可按物理行统计）。
- CLP 四册上游包的 zip 注释即 commit id，与 `git ls-remote https://github.com/arechnitzer/CLP{1..4} HEAD`
  逐册比对**完全一致**；`SOURCE_MANIFEST.json` 升至 schema 2，写入 7 册 `repository` 与 `revisionVerified`，
  `measured` 全部改为从 `books/<id>/{source-report,manifest}.json` 与 `drafts/` 重算。

### 3.5 交付方式授权与分支状态

- 用户授权：**不提供凭据，以 push-ready 分支 `calc-zh-editions` 交付**，各册发行状态保持 `RELEASE_BLOCKED`。
  因此本轮不执行 `git push`、PR、合并、Pages/Actions 部署、Release 上传与匿名下载复验，也不声称任何已上线地址。
- 为满足 push-ready（可无冲突快进推送）：`origin/main` 在本地工作期间两次推进。
  第一次推进到 `5768307`（“docs: explain 33 calculus and Julia examples in both reader languages (#41)”），
  分支与主线曾 5/5 分叉；实查两侧改动文件集合**不相交**（上游 18 个文件 vs 本分支 3,096 个文件，交集为空；
  上游唯一代码改动是向 `src/lib/book-render.ts` 的 `corrections` 数组追加 33 条中文/英文读者订正，
  该数组只服务于 Julia 读者页，与本分支的 `src/library/render-edition.ts` 无关）。
  已 `git merge --no-ff origin/main`（合并提交 `f2587eb`），零冲突。
  随后主线又推进到 `079db88`（“docs: annotate 157 more examples in 27 Calculus with Julia chapters (#43)”），
  本次新增改动**只涉及 `src/lib/book-render.ts` 一个文件**（619 行读者订正），与本分支 3,542 个改动文件的交集为空；
  再次 `git merge --no-ff origin/main`（合并提交 `cfbc02e`），零冲突。
  合并后 `git rev-list --left-right --count origin/main...HEAD` = **0 / 9**，即 `origin/main` 是 HEAD 的祖先；
  全部闸门在合并后复跑，数值与合并前逐项一致（1,976 页、222 教材页、0 断链、546 单测、222 端到端）。
- 合并后全部闸门重跑，下表数值即**合并后**复跑所得，与合并前逐项一致。
- 交付入口：仓库 `https://github.com/styayur/matsh`，分支 `calc-zh-editions`。
  因本环境无凭据、无法推送，分支对象另以带前置条件的 Git bundle 离线交付，命令固定为
  `git bundle create calc-zh-editions-<head>.bundle origin/main..calc-zh-editions`
  （`git bundle verify` 须报 `is okay`，要求接收方已含 `origin/main@079db88`）；
  bundle 文件名与 SHA-256 随该次交付单独记录（`BUNDLE-SHA256.txt`），不写入分支内文档，避免自指。
  推送与后续发行需用户本人执行（见 `NEXT_TASK.md` T7）。

## 4. 门禁实测（同一环境，Node `/opt/node/node-v22.23.4-linux-x64/bin`）

| 命令 | 结果 |
| --- | --- |
| `git merge --no-ff origin/main` | 两次均零冲突（`f2587eb` 并入 `5768307`，`cfbc02e` 并入 `079db88`）；`git rev-list --left-right --count origin/main...HEAD` = 0 / 9 |
| `python3 -B scripts/book/link-audit.py` | 9 册 / 5,951 链接 / 断链 0 / 缺页 0，exit 0 |
| `npm run check` | 257 files，0 errors 0 warnings 0 hints |
| `npm run validate:content` | OK: registry is consistent |
| `npm run gen:coverage` | 无 diff |
| `node --experimental-strip-types scripts/book/formula-check.mjs` | 9 册全部 `failures=0`，`all formulas typeset cleanly` |
| `python3 -B scripts/book/pretext-import.py books/<id>/source.json --write`（7 册全量重导入） | 零失败；`fillin` 空格保留 27 / 23 个正文节点、279 / 67 处数学空位；`node scripts/book/verify-editions.mjs --pin` 重新盖章后，不带 `--pin` 复验通过 |
| `npm run test` | 40 文件 / **546 passed** |
| `npm run build` | exit 0；1,976 页；Book pages 222，broken local links 0 |
| `node scripts/book/verify-editions.mjs` | assets 3,412、links **44,851**、各册 manifest 指纹一致（无 drift） |
| `npx playwright test --project=chromium-desktop --project=firefox-desktop --project=mobile-chromium --workers=3` | **222 passed / 0 failed / 6 skipped**（含 `tests/e2e/calculus.spec.ts` 12 条） |
| `npx playwright test --project=webkit-desktop` | **未能运行**：沙箱缺 GTK/Graphene/libevent/libopus/gstreamer/libavif/libmanette 等系统库（见 `ERRATA.md` 第 5 节） |
| 干净环境复建 | 未执行（须先固定 TeX Live 组件与 Node ≥ 22.23.4，见 `NEXT_TASK.md`） |

## 5. 阻断（不掩饰）

1. **发行授权已确定为 push-ready 分支交付，但推送本身仍未执行**：用户授权不使用凭据，
   分支 `calc-zh-editions`（已含 `origin/main@079db88`，可快进推送；本阶段最终 HEAD 记在交付的
   bundle 文件名 `calc-zh-editions-<head>.bundle` 中，其 SHA-256 随该次交付单独记录，不写入分支）即为交付物。
   本沙箱内 `gh` 未登录、无 `GH_TOKEN`、无 `~/.config/gh/hosts.yml`、`/run/secrets` 不存在，
   因此推送、PR、合并、Pages/Actions 部署、Release 附件与匿名下载 SHA-256 复验**均无法由本环境执行**。
   各册最终状态相应为 `RELEASE_BLOCKED`（不是 `RELEASED_*`），翻译状态 `TRANSLATION_IN_PROGRESS`。
2. **`webkit-desktop` 无法运行**（系统库缺失）。
3. **`vector-calculus` 未导入**：需新增 LaTeX→节点树转换器与 GFDL 合规处理。
4. **全量自然语言翻译未完成**：77,923 单元中已译 1,667（2.14%），其余 76,256 单元为 `PENDING`；
   整节译毕仅 `active-calculus-single` 的前 5 节。
5. **人工审校未开始**：`LANGUAGE_REVIEWED` 与 `MATH_REVIEWED` 均为 0；不宣称等同人类专家校勘。
6. **填空空位是静态排版，不是交互判分**：正文 `class="fillin"` 空位与公式内
   `\underline{\hspace{Nex}}` 只还原原题的作答位置，不接收输入、不判分；上游对应的
   WeBWorK 在线作业（仅服务器端 提示 372 / 396 条等）不在本仓库求值，须在阅读页明示，见 `NEXT_TASK.md` T3。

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
