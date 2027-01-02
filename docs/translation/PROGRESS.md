# 微积分教材简体中文翻译 · 进度（PROGRESS）

平台（唯一正式阅读地址）：<https://styayur.github.io/matsh/zh-CN/library/>
仓库：<https://github.com/styayur/matsh> ｜ 工作分支：`calc-zh-editions`
机器可读记录：`docs/translation/TRANSLATION_STATUS.json`（schema 2）、`docs/translation/QA_REPORT.json`
来源与许可：`docs/translation/SOURCE_MANIFEST.json` ｜ 勘误：`docs/translation/ERRATA.md` ｜ 待办：`docs/translation/NEXT_TASK.md`

统一声明：**非官方简体中文译本，采用人工智能辅助翻译及校勘，未经原作者或独立人类数学专家全面审定。**
结构指标（覆盖率、映射率、完整率）不等于数学正确率。

## 本次续作（2027-01-02）

以下是新环境实测；后文有关“无凭据、未推送”的记录只描述迁移前环境，不代表当前状态。

- 直接 `git fetch origin && git switch --track origin/calc-zh-editions` 恢复，未导入 bundle。
  `git rev-parse HEAD` 与用户指定检查点 `92ed8a6dc906b678db6725be5b5bb1a8b4c6b4db` 完全一致；
  `git rev-list --left-right --count origin/main...HEAD` = **0 / 22**，`git fsck --full --no-dangling` exit 0。
- `gh auth status`、`git ls-remote origin`、`GIT_TERMINAL_PROMPT=0 git push --dry-run origin calc-zh-editions`
  均 exit 0，认证有效，远端分支已存在且哈希一致。未输出任何凭据。
- 原环境的 Node 路径不存在，新环境默认 Node 22.23.2 不满足要求；
  `npm exec --yes --package=node@22.23.4 -- node -p 'process.execPath'` 恢复 Node 22.23.4，
  `npm ci --silent` 按锁文件安装，均 exit 0，未改锁文件或应用版本。
- `.cache/upstream` 缺失，按 `SOURCE_MANIFEST.json` 的七个完整提交 SHA 从 GitHub 提交归档恢复；
  逐册确认 `sourceDir/mainFile` 存在。不是下载当前主线，不重导入英文树、不重新盖章。
  这些是完整提交归档，不是迁移包的裁剪缓存，文件数和压缩包哈希不能与旧迁移 tar 混用。
  Corral 尚无仓库内锁定源版本，本次未恢复其未导入的缓存。
- 检查点基线复测（日志 `/tmp/matsh-baseline.log`、`/tmp/matsh-baseline-e2e.log`）：

  | 命令 | 本次结果 | 与 MIGRATION §8 基线对照 |
  | --- | --- | --- |
  | `python3 -B scripts/book/link-audit.py` | exit 0；9 册 / 5,951 链接 / 0 断链 / 0 缺页 | 一致 |
  | `node --experimental-strip-types scripts/book/formula-check.mjs` | exit 0；9 册 failures=0 | 一致 |
  | `npm run check` | exit 0；257 files / 0 errors | 一致 |
  | `npm run validate:content` | exit 0；registry is consistent | 一致 |
  | `npm run test` | exit 0；40 文件 / 553 passed | 一致 |
  | `npm run build` | exit 0；1,976 页 / Book pages 222 / assets 3,412 / largest gzip 104538 / 0 断链 | 一致 |
  | `node scripts/book/verify-editions.mjs`（build 后，不带 --pin） | exit 0；assets 3,412 / links 44,924 | 一致 |
  | `npm run test:e2e -- --project=chromium-desktop --project=firefox-desktop --project=mobile-chromium --workers=3` | exit 0；222 passed / 6 skipped / 0 failed | 一致，未改基线迁就现状 |
  | `node --input-type=module -e 'import {webkit} from "@playwright/test"; await webkit.launch()'`（等价捕获异常并退出 1） | exit 1；缺 GTK/Graphene 等系统库，unavailable | 与旧环境限制一致，未计为通过 |
  | 干净环境复建 / 人工全面审校 | null / null，未执行 | 不冒充通过 |

`git push origin calc-zh-editions` exit 0（Everything up-to-date），随后
`gh pr create --draft --base main --head calc-zh-editions --body-file /tmp/matsh-pr-body.md` exit 0：
真实 Draft PR **styayur/matsh#44** — <https://github.com/styayur/matsh/pull/44>。
`gh pr view 44 --json number,url,isDraft,state,baseRefName,headRefName,headRefOid` exit 0，
实查 `OPEN`、`isDraft=true`、base=`main`、head=`calc-zh-editions`、创建时 head SHA 为指定检查点。
因此 PR 创建写入权限已实证，不再是 UNVERIFIED。未推送 main，未合并、部署或创建 Release。

### §2.5 链式法则（本次增量）

- 权威 id 表 `/tmp/t25-byid.json` 经 `python3 -B scripts/book/fill-from-table.py active-calculus-single sec-2-5-chain /tmp/t25-byid.json /tmp/t25-out.tsv`
  覆盖 **381/381** 单元；151 个唯一英文串（`len({u['en'] for u in draft['units']})`），重复串全部同译。
  `fill` 报 set 381 / unknown 0 / remaining 0；`apply` 报 `381/381 ready` / still blank 0。
  `zh/index.json` 实查 `review=approved`、`filled=units=381`、`blank=skipped=residual=0`、`zhTitle=链式法则`。
  `sync active-calculus-single` 报 52 sections / 16,234 units / carried 4,618 / needs retranslation 0 / vanished 0；
  `status` 报 ready 13 / filled 4,618；`npm run gen:coverage` exit 0。
- 每单元用 `Counter(re.findall(r'⟦\d+⟧|⟨[^⟩]*⟩', text))` 对比中英文，381/381 标记多重集相同。
  顺序变化仅在以下 12 单元，经逐项语义核对：
  `1.0.1.0`、`2.4`、`2.5`、`4.9.1`（中文定语前置，所指函数、参数与求导条件不变）；
  `8.19.3.1.0.2.0` / `9.9.3.1.0.2.0`（“当自变量增大时”的条件前置）；
  `8.22.1.1.5.0.0` / `9.12.1.1.5.0.0`、`8.22.1.1.5.2.0` / `9.12.1.1.5.2.0`（时点前置）；
  `8.22.3.1.0.2.0` / `9.12.3.1.0.2.0`（表示函数的方法前置）。TeX 不改，未增删标记。
- 定义处四个括注 `composition` / `inner function` / `outer function` / `chain rule` 各一次；
  所在英文单元 `2.4`、`2.5` 全库唯一，重复五次的标题 `The Chain Rule` 不加括注。
  `GLOSSARY.tsv` 新增 9 条，现 234 行（`len(Path(...).read_text().splitlines())`，含表头）。
  上游 `differention` 拼错按求导语义译；水箱解答原文的体积变化率单位误写 `feet per hour`，
  保留原单位并在两处同译单元添加明确译者注，应为立方英尺每小时。来源与处置见 `ERRATA.md` §3.1。
- 本地成品 `dist/zh-CN/texts/active-calculus-single/sec-2-5-chain/index.html`：415,706 字节；
  `<article>` 内 `<math>` 651、`<img>` 2、`<details>` 66，与英文版逐项相等；
  `mjx-merror` / `katex-parse-error` / 标记泄漏均 0，四个术语括注各 1、单位译者注 2。
  产生命令：`Path.stat().st_size`、正则 `<article\b[\s\S]*?</article>` 内计各标签与错误串，
  并对四个括注及完整译者注逐串 `str.count()`。书架成品实查 `简体中文 (13/52)`。
  中文树按节点 `kind` 计：exercise 39 / statement 38 / task 20 / hint 14 / answer 22 / solution 29；
  这是本地构建与结构对等，不等于上线或数学正确率。
- 检索成品解析 `dist/active-calculus-single-search.json`：48,068 条 / 正文含中文 2,805 / 标题含中文 3,079。
  相对检查点净增 278 / 222 / 278；本节占 1,207 条（tex 651 + text 556，正文含中文 222）。
  口径与复现表达式见 `NEXT_TASK.md` T1。

本节门禁日志 `/tmp/matsh-section-25.log`；三浏览器首轮及修复后日志分别为
`/tmp/matsh-section-25-e2e.log`、`/tmp/matsh-section-25-e2e-rerun.log`。

| 命令 | 本节实际结果 |
| --- | --- |
| `python3 -B scripts/book/link-audit.py` | exit 0；9 册 / 5,951 链接 / 0 断链 / 0 缺页 |
| `node --experimental-strip-types scripts/book/formula-check.mjs` | exit 0；9 册 failures=0，ac-single nodes=67,396 / checked=19,200 |
| `npm run check` / `npm run validate:content` | 均 exit 0；257 files / 0 errors；registry is consistent |
| `npm run test` | exit 0；40 文件 / 554 passed，新增本节结构、标记、同串同译、术语、HTML 与单位注回归 |
| `npm run build` | exit 0；1,976 页 / Book pages 222 / assets 3,412 / largest gzip 104538 / 0 断链 |
| `npm run verify:editions`（build 后，不带 --pin） | exit 0；assets 3,412 / links 44,929；未改英文树或版本锁 |
| `npm run test:e2e -- tests/e2e/calculus.spec.ts --project=chromium-desktop --project=firefox-desktop --project=mobile-chromium --grep 'the chain rule' --workers=3` | 修复后单跑 exit 0；3 passed，实际展开两处含译者注的解答并验证可见 |
| `npm run test:e2e -- --project=chromium-desktop --project=firefox-desktop --project=mobile-chromium --workers=3` | 修复后完整复跑 exit 0；225 passed / 6 skipped / 0 failed（含 calculus 15 条） |

三浏览器首轮实际 **222 passed / 3 failed / 6 skipped**（exit 1）：新增用例直接取 `innerText()`，
原生 `<details>` 尚未展开，因此未读取到解答中的译者注；不是正文或构建缺失。
修复只给新增用例添加实际点击 `<summary>`、断言 `open` 与注释可见，再保留两注计数及其余断言；
既有用例、超时与判定标准未削弱。WebKit 仍 unavailable；干净复建、PDF、全面人工审校与发行后复验均未执行。

### §2.6 反函数的导数（本次增量）

- 权威 id 表 `/tmp/t26-byid.json`（由 158 个唯一英文串 `/tmp/t26-unique.json` 展开为 347 键）经
  `python3 -B scripts/book/fill-from-table.py active-calculus-single sec-2-6-inverse /tmp/t26-byid.json /tmp/t26-out.tsv`
  覆盖 **347/347** 单元，无标记不匹配；重复串全部同译。
  `fill` 报 set 347 / unknown 0 / remaining 0；`apply` 报 `347/347 ready` / still blank 0。
  `zh/index.json` 实查 `review=approved`、`units=filled=347`、`blank=skipped=residual=0`、
  `zhTitle=反函数的导数`、`upstream=9e17bd73…db371`（与英文树一致，故不需 `--pin`）。
  `sync active-calculus-single` 报 52 sections / 16,234 units / carried 4,965 / needs retranslation 0 / vanished 0；
  `status` 报 ready 14 / filled 4,965；`npm run gen:coverage` exit 0。
- 标记核对（`re.findall(r'⟦\d+⟧|⟨[^⟩]*⟩', …)` 逐单元比对 `Counter`）：
  347 单元全部多重集相同，`⟦…⟧` 513 处、`⟨…⟩` 64 处，中英各半，合计 577 处，未增删。
  顺序变化在以下 **18** 个单元，均为中文定语或条件前置，所指对象与数学含义不变，已逐项核对：
  `1.0.2.0`、`4.1`、`4.4.1.3.2.0`、`4.6`、`5.11`、`6.2.0`、`6.10.1`、`7.1`、`7.2`、`7.8`、
  `8.1.0.1.0`、`8.1.0.2.0`、`9.12.3.1.0.1.0`、`10.6.3.1.0.1.0`（仅 `⟦…⟧` 次序）；
  `6.8.0`、`7.4`、`9.12.1.1`、`10.6.1.1` 是把 `⟨…⟩Figure⟨/…⟩` 引用连同其修饰语一起前置，
  `⟨…⟩` 成对标记的相对次序变化 **0**。TeX 一律不改写。
- 术语括注按「英文串在全库唯一」实查（`/tmp/en-index.json`：280 份草稿 / 79,715 单元 / 38,730 唯一串）决定，
  `codomain`、`inverse`、`one-to-one`、`injection`、`onto`、`surjection`、`arcsine`、`arctangent`
  各括注 1 次（成品 `str.count('（<term>')`）；`horizontal line test` 所在单元全库计数为 2 与 4，不括注；
  重复标题 `Derivatives of inverse functions` 不在 `zhTitle` 括注。
  法则名与 §2.1 / §2.5 统一：`sum rule`→和法则（成品 4 次）、`constant multiple rule`→常数倍数法则（2 次），
  弃用「加法法则」（0 次）；`rise` / `run` 沿用 §1.1 / §1.3 的「升高量 / 前进量」，不新增括注。
  `GLOSSARY.tsv` 新增 14 条，现 248 行（`len(Path(...).read_text().splitlines())`，含表头）。
- 上游缺陷与处置登记在 `ERRATA.md`：`sec-2-6-inverse.xml:376` 重复 `applied`、
  `sec-2-6-inverse.xml:538/576` 的「domain of g'」按原文译而不擅改、
  `activities/act-2-6-2.xml:122-126` 与 `act-2-6-3.xml:127` 未闭合括号（只补中文标点）、
  `activities/act-2-6-2.xml:139` `they hypotenuse` 按语义译。标签一律沿用既有同译表。
- 本地成品 `dist/zh-CN/texts/active-calculus-single/sec-2-6-inverse/index.html`：372,941 字节（`Path.stat().st_size`）；
  `<article>` 内 `math` 576、`img` 11、`details` 69、`summary` 69、`h2` 14、`h3` 9、`figcaption` 7、`p` 329，
  与 `dist/en/…/sec-2-6-inverse/index.html` 逐项相等；
  标记泄漏 0、`mjx-merror` 0、`katex-parse-error` 0、节点内「标点前空格」0、
  去括注后 ≥3 词连续英文串 0；正文中文字符 5,563。
  口径：剥离 `<math>` 后按 `>([^<>]+)<` 取文本节点再 `html.unescape` 计数。
  书架成品实查 `简体中文 (14/52)`。
  本节 zh 树节点 `kind` 计数：exercise 27 / statement 31 / task 22 / hint 17 / answer 25 / solution 25 /
  activity 3 / exploration 3 / note 1 / math 576 / image 11 / details 69；
  这是本地构建与结构对等，不等于上线或数学正确率。
- 检索成品解析 `dist/active-calculus-single-search.json`：条目 48,325（§2.5 后 48,068）/
  正文（`kind='text'` 的第 5 字段）含中文 3,007（原 2,805）/ 标题（第 2 字段）含中文 3,336（原 3,079）。
  本节占 1,090 条（`tex` 576 + `text` 514，其中正文含中文 202）。口径见 `NEXT_TASK.md` T1。

本节门禁日志 `/tmp/matsh-section-26-build.log`、首轮 `/tmp/matsh-section-26-e2e.log`、
修复后复跑 `/tmp/matsh-section-26-e2e-rerun.log`；因默认 `node` 为 v22.23.2 不满足 Astro 要求，
全部 node 门禁在 `export PATH=/root/.npm/_npx/361c55be1121897e/node_modules/node/bin:$PATH`（v22.23.4）下复跑。

| 命令 | 本节实际结果 |
| --- | --- |
| `python3 -B scripts/book/link-audit.py` | exit 0；9 册 / 5,951 链接 / 0 断链 / 0 缺页 |
| `node --experimental-strip-types scripts/book/formula-check.mjs` | exit 0；9 册 failures=0，all formulas typeset cleanly |
| `npm run check` / `npm run validate:content` | 均 exit 0；257 files / 0 errors / 0 warnings / 0 hints；registry is consistent |
| `npm run test` | exit 0；40 文件 / **555 passed**（基线 554，+1 为本节回归）新增结构对等、标记、同串同译、术语括注、法则名统一与上游笔误处置断言 |
| `npm run build` | exit 0；1,976 页 / Book pages 222 / assets 3,412 / largest gzip 104538 / 0 断链 |
| `npm run verify:editions`（build 后，不带 --pin） | exit 0；assets 3,412 / links **44,939**；未改英文树或版本锁 |
| `npm run test:e2e -- tests/e2e/calculus.spec.ts --project=chromium-desktop --project=firefox-desktop --project=mobile-chromium --grep 'inverse-function' --workers=3` | exit 0；3 passed |
| `npm run test:e2e -- --project=chromium-desktop --project=firefox-desktop --project=mobile-chromium --workers=3` | 修复后完整复跑 exit 0；**228 passed / 6 skipped / 0 failed**（5.2m，`grep -c failed` = 0） |

首轮三浏览器同样 **228 passed / 6 skipped / 0 failed**，其后的修复只在译文单元 `6.2.0` 补上
「具有定义域 ⟦5⟧ 与陪域 ⟦7⟧」的定义措辞（成品中该标记已渲染为公式，故按 `⟦⟧` 在草稿层断言）
并统一法则名，再重新 `npm run build` 并复跑，未削弱任何既有用例。WebKit 仍 unavailable（沙箱缺系统库），不计为通过；
干净环境复建、PDF、离线、人工全面审校与发行后复验均未执行。

### §2.7 隐函数的导数（本次增量）

- 权威 id 表 `/tmp/t27-byid.json`（260 键，由 118 个唯一英文串 `/tmp/t27-unique.json` 按英文串展开）经
  `python3 -B scripts/book/fill-from-table.py active-calculus-single sec-2-7-implicit /tmp/t27-byid.json /tmp/t27-out.tsv`
  覆盖 **260/260** 单元；`fill` 报 set 260 / unknown 0 / remaining 0；`apply` 报 `260/260 ready` / still blank 0。
  `zh/index.json` 实查 `review=approved`、`units=filled=260`、`blank=skipped=residual=0`、
  `zhTitle=隐函数的导数`、`upstream=f6053243…4de380`（与英文树一致，故不需 `--pin`）。
  `sync active-calculus-single` 报 52 sections / 16,234 units / carried 5,225 / needs retranslation 0 / vanished 0；
  `status` 报 ready 15 / filled 5,225；`npm run gen:coverage` exit 0。
- 标记核对：`⟦…⟧` 575 处、`⟨…⟩` 30 处（合计 605 处）中英逐项相等，260/260 单元的标记多重集相同，未增删。
  顺序变化在以下 **15** 个单元，均为条件从句或定语前置，所指对象与数学含义不变，已逐个核对（EN/ZH 次序均已打印比对）：
  `1.0.1.0`、`2.3`、`2.4`、`2.6`、`4.2`、`4.6`、`4.7.0`、`4.11`、`4.12`、`4.13.0.2.4.1`、
  `4.13.0.5.4.1`、`4.17.0.3.4.1`、`4.17.0.4.4.1`、`6.21.1.1`、`7.10.1.1`；
  `⟨…⟩` 成对标记的相对次序变化 **0**（`⟨5⟩implicitly⟨/5⟩`、`⟨17⟩implicit function⟨/17⟩`、
  `⟨3⟩implicit⟨/3⟩`、`⟨1⟩⟨1.0⟩Footnote⟨/1.0⟩` 等均整对随其修饰语移动）。TeX 一律不改写。
  `6.21.1.1` 与 `7.10.1.1` 的英文串完全相同（上游同一句出现两处），译文亦逐字相同。
- 术语括注按「所在英文单元在全库唯一」实查（`/tmp/en-index.json`：38,730 个唯一英文串；本节 118 个唯一串中
  75 个全库计数为 1）决定，`explicit function`、`vertical line test`、`implicit function`、
  `folium of Descartes`、`implicit differentiation` 各括注 1 次；
  小节标题 `Implicit Differentiation`（全库重复）与 `unit circle`（154 次）、`power rule`（§2.1 已出现）均不括注，
  `zhTitle` 不括注。`GLOSSARY.tsv` 新增 17 条，现 265 行（`len(Path(...).read_text().splitlines())`，含表头）。
- 上游缺陷登记于 `ERRATA.md`：`activities/act-2-7-2.xml:76` 重复 `equation`、
  `exercises/ez-2-7.xml:263`（及 `ez-2-7-D.xml:224`）`Is is apparent`、
  `exercises/ez-2-7.xml:369`（及 `ez-2-7-D.xml:312`）漏介词 `with`、
  `exercises/ez-2-7.xml:276-277` 与 `activities/act-2-7-1.xml:19` 句末缺句点（后者按原样不加标点，前者只补「。」）。
  一律不改英文树；标签沿用既有同译表（练习 34 / 题目 23 / 解答 17 / 答案 16 / 任务 15 / 提示 10 /
  活动 3 / 探究 3 / 例题 1）。
- 本地成品 `dist/zh-CN/texts/active-calculus-single/sec-2-7-implicit/index.html`：321,295 字节（`Path.stat().st_size`）；
  `<article>` 内 `math` 594、`img` 13、`details` 44、`summary` 44、`h2` 18、`h3` 3、`figcaption` 3、`p` 230，
  与 `dist/en/…/sec-2-7-implicit/index.html` 逐项相等；标记泄漏 0、`mjx-merror` 0、`katex-parse-error` 0、
  节点内「标点前空格」0、去括注后 ≥3 词连续英文串 0；正文中文字符 5,802。
  本节 zh 树节点 `kind` 计数：exercise 34 / statement 23 / solution 17 / answer 16 / task 15 / hint 10 /
  activity 3 / exploration 3 / example 1 / math(formula) 594 / image 13 / details(summary) 44 / server-only 13，
  节点合计 1,106；这是本地构建与结构对等，不等于上线或数学正确率。
  书架成品实查 `简体中文 (15/52)`。
- 检索成品解析 `dist/active-calculus-single-search.json`：条目 48,484（§2.6 后 48,325）/
  正文含中文 3,145（原 3,007）/ 标题含中文 3,495（原 3,336）。
  本节占 912 条（`tex` 594 + `text` 318，其中正文含中文 138）。口径见 `NEXT_TASK.md` T1。

| 命令 | 本节实际结果 |
| --- | --- |
| `node scripts/book/translate.mjs worklist active-calculus-single sec-2-7-implicit` | exit 0；260 units、carried 0（命令带 section） |
| `python3 -B scripts/book/fill-from-table.py … /tmp/t27-byid.json /tmp/t27-out.tsv` | exit 0；260 of 260 units |
| `node scripts/book/translate.mjs apply active-calculus-single sec-2-7-implicit` | exit 0；`260/260 ready` / still blank 0 |
| `python3 -B scripts/book/link-audit.py` | exit 0；9 册 / 5,951 链接 / 0 断链 / 0 缺页 |
| `node --experimental-strip-types scripts/book/formula-check.mjs` | exit 0；9 册 failures=0，all formulas typeset cleanly |
| `npm run check` / `npm run validate:content` | 均 exit 0；257 files / 0 errors / 0 warnings / 0 hints；registry is consistent |
| `npm run test` | exit 0；40 文件 / **556 passed**（基线 555，+1 为本节回归） |
| `npm run build` | exit 0；1,976 页 / Book pages 222 / assets 3,412 / largest gzip 104538 / 0 断链 |
| `npm run verify:editions`（build 后，不带 `--pin`） | exit 0；assets 3,412 / links **44,946**；未改英文树或版本锁 |
| `npm run test:e2e -- tests/e2e/calculus.spec.ts --project=chromium-desktop --project=firefox-desktop --project=mobile-chromium --grep 'implicit-differentiation' --workers=3` | exit 0；3 passed |
| `npm run test:e2e -- --project=chromium-desktop --project=firefox-desktop --project=mobile-chromium --workers=3` | exit 0；**231 passed / 6 skipped / 0 failed**（5.2m，日志 `/tmp/matsh-section-27-e2e.log`，`grep -c '✘\|failed'` = 0） |

首轮即通过，无需复跑；新增用例只添加断言，既有用例、超时与判定标准未削弱。WebKit 仍 unavailable
（沙箱缺系统库），不计为通过；干净环境复建、PDF、离线与人工全面审校仍未执行。

### §3.1 相关变化率（本次增量）

- `node scripts/book/translate.mjs worklist active-calculus-single sec-3-1-rel-rates` 报 348 units / carried 0；
  `dump` 得 `/tmp/s31-dump.tsv`（348 行），去重得 `/tmp/s31-reps.tsv`（**162** 个唯一英文串）。
  权威 id 表 `/tmp/t31-byid.json`（348 键，由 `/tmp/t31-unique.json` 的 162 条按英文串展开）经
  `python3 -B scripts/book/fill-from-table.py active-calculus-single sec-3-1-rel-rates /tmp/t31-byid.json /tmp/t31-fill.tsv`
  覆盖 **348/348** 单元；`fill` 报 set 348 / unknown 0 / remaining 0；`apply` 报 `348/348 ready` / still blank 0。
  `zh/index.json` 实查 `review=approved`、`units=filled=348`、`blank=skipped=residual=0`、
  `zhTitle=相关变化率`、`upstream=66a454e8…98118e`（与英文树一致，故不需 `--pin`）。
  `sync active-calculus-single` 报 52 sections / 16,234 units / carried 5,573 / needs retranslation 0 / vanished 0；
  `status` 报 ready 16 / filled 5,573；`npm run gen:coverage` exit 0。
- 标记核对：`⟦…⟧` 554 对、`⟨…⟩` 52 对（合计 606 处标记）中英逐项相等，348/348 单元的标记多重集完全相同，
  未增删；`⟨…⟩` 成对标记的相对次序变化 **0**。`⟦n⟧` 出现顺序与原文不同的单元 **10** 个
  （`2.5.0.3.1.1`、`4.4.2.3`、`4.12.0.3.1.1`、`4.14.0.6.4.1`、`4.17.0.5.4.1`、`4.17.0.7.4.1`、
  `6.16.3.3`、`6.17.1.1`、`7.8.3.3`、`7.9.1.1`），均为定语或条件从句前置，所指对象与数学含义不变，已逐个比对留痕。
  TeX 一律不改写。修正记录：初稿把单元 `6.15.3.4`（及其同句重复单元 `7.7.3.4`）中的
  `and thus ⟦3⟧ feet per second` 误写成两个 `⟦3⟧`（标记数 6≠5），`fill-from-table.py` 当场以
  marker mismatch 拒绝，已改为「因此 ⟦3⟧ 也是每秒英尺数」后重新展开，两单元仍逐字同译。
- 术语括注按「所在英文单元在全库唯一」实查（`/tmp/en-index.json`：38,730 个唯一英文串；本节 162 个唯一串中
  **119** 个全库计数为 1）决定，`related rates`、`right circular cone`、`instantaneous rate of change`、
  `inverted circular cone`、`similar triangles`、`angle of elevation` 各括注 1 次；
  `family of functions`（18 个串）、`average rate of change`（175）、`instantaneous rate of change` 之外的
  `Pythagorean Theorem`（85）、`implicit differentiation`（41）等全库重复出现，一律不括注；
  `Note`（单元 `4.9.0`，全库 19 次）不括注；`zhTitle=相关变化率` 不括注。
  `GLOSSARY.tsv` 新增 11 条，现 **276** 行（`wc -l`，含表头）。
- 上游缺陷登记于 `ERRATA.md`：`exercises/ez-3-1.xml:360-363`（及 `ez-3-1-D.xml:310-313`）块级公式后缺句点、
  `exercises/ez-3-1.xml:409`（及 `ez-3-1-D.xml:360`）同类缺句点、
  `sec-3-1-rel-rates.xml:138` 交叉引用可见文本仅为 `Section`（无数号）、
  `sec-3-1-rel-rates.xml:192` 指向 `E-ConeRR` 的引用渲染成空锚点（中英各 1 个，完全对等）、
  `sec-3-1-rel-rates.xml:345` 重复 `that`。一律不改英文树；标签沿用既有同译表
  （题目 34 / 练习 31 / 解答 28 / 答案 26 / 任务 22 / 提示 16 / 活动 4 / 探究 3 / 例题 2 / 注记 1 / 工作表 5）。
- 本地成品 `dist/zh-CN/texts/active-calculus-single/sec-3-1-rel-rates/index.html`：298,531 字节（`Path.stat().st_size`）；
  `<article>` 内 `math` 561、`img` 19、`details` 71、`summary` 71、`h2` 16、`h3` 3、`figcaption` 3、`p` 284，
  与 `dist/en/…/sec-3-1-rel-rates/index.html` 逐项相等；标记泄漏 0、`mjx-merror` 0、`katex-parse-error` 0、
  节点内「标点前空格」0、去括注后 ≥3 词连续英文串 0；正文中文字符 8,719（草稿单元合计 8,259）。
  本节 zh 树节点 `kind` 计数：statement 34 / exercise 31 / solution 28 / answer 26 / task 22 / hint 16 /
  activity 4 / exploration 3 / example 2 / note 1 / worksheet 5 / server-only 10 / formula 561 / image 19 /
  details(summary) 71；带标签节点合计 1,200；`x-cardsort` 0、`x-match` 0（中文页仅静态呈现指令，
  不声称拖拽、作图或判分可用）。这是本地构建与结构对等，不等于上线或数学正确率。
  书架成品实查 `简体中文 (16/52)`。
- 检索成品解析 `dist/active-calculus-single-search.json`：条目 **48,674**（§2.7 后 48,484）/
  正文含中文 **3,326**（原 3,145）/ 标题含中文 **3,685**（原 3,495）。
  本节占 **941** 条（`tex` 561 + `text` 380，其中正文含中文 181）。口径见 `NEXT_TASK.md` T1。
  图注「一个圆锥形沙堆」未进入检索索引（实测 0 命中），故回归用例改用正文句「传送带把沙子倾倒在沙堆上」检索，
  命中并跳转到本节锚点。

| 命令 | 本节实际结果 |
| --- | --- |
| `node scripts/book/translate.mjs worklist active-calculus-single sec-3-1-rel-rates` | exit 0；348 units、carried 0（命令带 section） |
| `python3 -B scripts/book/fill-from-table.py … /tmp/t31-byid.json /tmp/t31-fill.tsv` | exit 0；348 of 348 units |
| `node scripts/book/translate.mjs apply active-calculus-single sec-3-1-rel-rates` | exit 0；`348/348 ready` / still blank 0 |
| `python3 -B scripts/book/link-audit.py` | exit 0；9 册 / 5,951 链接 / 0 断链 / 0 缺页 |
| `node scripts/book/formula-check.mjs` | exit 0；9 册 failures=0，all formulas typeset cleanly |
| `npm run check` / `npm run validate:content` | 均 exit 0；257 files / 0 errors / 0 warnings / 0 hints；registry is consistent |
| `npm run test` | exit 0；40 文件 / **557 passed**（基线 556，+1 为本节回归） |
| `npm run build` | exit 0；1,976 页 / Book pages 222 / assets 3,412 / largest gzip 104538 / 0 断链（日志 `/tmp/matsh-section-31-build.log`） |
| `npm run verify:editions`（build 后，不带 `--pin`） | exit 0；assets 3,412 / links **44,959**（日志 `/tmp/matsh-section-31-verify.log`） |
| `npm run test:e2e -- tests/e2e/calculus.spec.ts --project=chromium-desktop --project=firefox-desktop --project=mobile-chromium --grep 'related-rates' --workers=3` | exit 0；3 passed |
| `npm run test:e2e -- --project=chromium-desktop --project=firefox-desktop --project=mobile-chromium --workers=3` | exit 0；**234 passed / 6 skipped / 0 failed**（5.2m，日志 `/tmp/matsh-section-31-e2e-3b.log`，`grep -c '✘\|failed'` = 0） |
| `npx playwright test --grep 'related-rates'`（含 webkit） | webkit-desktop 因沙箱缺系统库（`libx264.so` 等）启动失败；全量裸跑记 234 passed / 6 skipped / 80 failed，80 项全为 `[webkit-desktop]`（日志 `/tmp/matsh-section-31-e2e.log`），不计为通过 |

首轮即通过（检索用例除外：图注不在索引内，已改用正文句并复跑通过）；新增用例只添加断言，
既有用例、超时与判定标准未削弱。`untranslated` 哨兵已移至 `sec-3-2-lhr`。
干净环境复建、PDF、离线与人工全面审校仍未执行。

### §3.2 用导数求极限（本次增量）

- `node scripts/book/translate.mjs worklist active-calculus-single sec-3-2-lhr` 报 314 units / carried 0；
  `dump` 得 `/tmp/s32-dump.tsv`（314 行），去重得 `/tmp/s32-reps.tsv`（**139** 个唯一英文串）。
  权威 id 表 `/tmp/t32-byid.json`（314 键，由 `/tmp/t32-unique.json` 的 139 条按英文串展开，138 条不同译文）经
  `python3 -B scripts/book/fill-from-table.py active-calculus-single sec-3-2-lhr /tmp/t32-byid.json /tmp/t32-fill.tsv`
  覆盖 **314/314** 单元；`fill` 报 set 314 / unknown 0 / remaining 0；`apply` 报 `314/314 ready` / still blank 0。
  `zh/index.json` 实查 `review=approved`、`units=filled=314`、`blank=skipped=residual=0`、
  `zhTitle=用导数求极限`、`upstream=eca5ebd7…cdf279b`（与英文树一致，故不需 `--pin`）。
  `sync active-calculus-single` 报 52 sections / 16,234 units / carried 5,887 / needs retranslation 0 / vanished 0；
  `status` 报 ready 17 / filled 5,887；`npm run gen:coverage` exit 0。
- 标记核对：`⟦…⟧` 738 对、`⟨…⟩` 46 对（合计 784 处标记）中英逐项相等，314/314 单元的标记多重集完全相同，
  未增删；`⟨…⟩` 成对标记的相对次序变化 **0**。`⟦n⟧` 出现顺序与原文不同的单元 **47** 个
  （`2.1`、`2.5.0.5.1.1`、`2.5.0.7.1.1`、`4.1.0`、`4.2`、`4.4`、`4.7`、`4.10.0.4.2.1`、`4.10.0.4.4.1`、
  `4.10.0.5.4.1`、`4.11`、`4.14`、`4.15.0.3.4.1`、`5.2`、`5.4`、`5.5`、`5.6`、`5.10`、`5.12`、`5.14.2.1`、
  `5.17.1`、`5.20`、`5.21.0.2.2.1`、`5.21.0.2.4.1`、`5.21.0.3.2.1`、`5.21.0.6.4.1`、`5.22`、`6.1.0.1.0`、
  `6.1.0.2.0`、`7.16.1.1`、`7.17.1.1`、`7.17.3.2`、`7.18.1.1`、`7.18.3.1.0.2.0`、`7.19.1.1.14.3.0`、
  `7.19.1.1`、`7.19.3.1.0.0.0`、`7.19.3.1.0.1.0`、`8.6.1.1`、`8.7.1.1`、`8.7.3.2`、`8.8.1.1`、
  `8.8.3.1.0.2.0`、`8.9.1.1.14.3.0`、`8.9.1.1`、`8.9.3.1.0.0.0`、`8.9.3.1.0.1.0`），
  均为定语从句、条件从句或「因为…」插入语前置，所指对象与数学含义不变，已逐个比对留痕。TeX 一律不改写。
  修正记录（三处初稿缺陷 + 一处术语偏差，全部留痕于 `ERRATA.md`）：
  ① 单元 `4.4` 漏写 `⟦19⟧⟦21⟧`（标记数 12≠14），`fill-from-table.py` 当场以 marker mismatch 拒绝，
  改为「⟦17⟧ 关于 ⟦19⟧ 是常数，因此 ⟦21⟧」后覆盖 314/314；
  ② 单元 `2.1` 残留英文「work」，改为「推算」；
  ③ 单元 `5.7` 的 `（vertical asymptote）`/`（horizontal asymptote）` 括注位置重写为紧跟各自术语；
  ④ `hole` 初稿译「洞」（`7.17.2.1`、`7.17.3.3`、`8.7.2.1`、`8.7.3.3` 共 6 处）与 `GLOSSARY.tsv`
  既定的「空洞」（§1.2、§1.7 已用）不一致，已改表重新 `fill`＋`apply`，成品页实测「空洞」6 处、裸「洞」0 处。
- 术语括注按「所在英文单元在全库唯一」实查（`/tmp/en-index.json`：38,730 个唯一英文串；本节 139 个唯一串中
  **81** 个全库计数为 1）决定，`indeterminate form`（单元 `2.1`）、`L'Hôpital's Rule`（`4.5`）、
  `infinity`（`5.1`）、`vertical asymptote` 与 `horizontal asymptote`（`5.7`）、`end behavior`（`5.8`）、
  `dominates`（`5.22`）各括注 1 次；`rational function`（全库 185 个串）、`asymptote`（212）、
  `indeterminate form` 之外的重复串、`concave up`（176）等一律不括注；`zhTitle=用导数求极限` 不括注。
  `GLOSSARY.tsv` 新增 10 条并回写 3 条既有条目的备注（洛必达法则、未定式、空洞），现 **286** 行（`wc -l`，含表头）。
- 上游缺陷登记于 `ERRATA.md`：`activities/act-3-2-2.xml:110` 的 `whose for which` 与缺句点、
  `exercises/ez-3-2.xml:376-384`（及 `ez-3-2-D.xml:308-312`）块级公式后缺句点、
  `ez-3-2.xml:469`、`:539`（及 `ez-3-2-D.xml:401`、`:471`）同类粘连、
  `ez-3-2.xml:63`、`:77`（及 `ez-3-2-D.xml:19`、`:33`）练习标题 `L'Hopital` 缺抑扬符、
  单元 `5.16` 的四层嵌套脚注标记。一律不改英文树；标签沿用既有同译表
  （练习 33 / 题目 30 / 解答 21 / 答案 20 / 任务 18 / 提示 12 / 活动 3 / 探究 3 / 例题 1 / 工作表 4 / 脚注 1）。
- 本地成品 `dist/zh-CN/texts/active-calculus-single/sec-3-2-lhr/index.html`：417,722 字节（`Path.stat().st_size`）；
  `<article>` 内 `math` 764、`img` 13、`details` 54、`summary` 54、`h2` 14、`h3` 6、`figcaption` 4、`p` 289，
  与 `dist/en/…/sec-3-2-lhr/index.html` 逐项相等（锚点亦 11 = 11，空锚点 0 / 0）；标记泄漏 0、
  `mjx-merror` 0、`katex-parse-error` 0、节点内「标点前空格」0、去括注后 ≥3 词连续英文串 0；
  正文中文字符 6,430（`[\u4e00-\u9fff]` 计数；草稿单元合计 5,878）。
  本节 zh 树节点 `kind` 计数：exercise 33 / statement 30 / solution 21 / answer 20 / task 18 / hint 12 /
  activity 3 / exploration 3 / example 1 / footnote 1 / worksheet 4 / server-only 12 / formula 764 / image 13 /
  details(summary) 54；带标签节点合计 1,412；`x-cardsort` 0、`x-match` 0，另有 `x-assemblage` 2（作业装配）。
  中文页仅静态呈现这些指令，不声称拖拽、作图、提交或判分可用。这是本地构建与结构对等，不等于上线或数学正确率。
  书架成品实查 `简体中文 (17/52)`。
- 检索成品解析 `dist/active-calculus-single-search.json`：条目 **48,883**（§3.1 后 48,674）/
  正文含中文 **3,502**（原 3,326）/ 标题含中文 **3,894**（原 3,685）。
  本节占 **1,182** 条（`tex` 764 + `text` 418，其中正文含中文 176）。口径见 `NEXT_TASK.md` T1。
  回归检索短语「哪个函数支配另一个」实测 6 命中，全部位于 `sec-3-2-lhr`；「空洞」14 命中分布在
  `sec-1-7-lim-cont-diff` 与 `sec-3-2-lhr`，与术语表一致。

| 命令 | 本节实际结果 |
| --- | --- |
| `node scripts/book/translate.mjs worklist active-calculus-single sec-3-2-lhr` | exit 0；314 units、carried 0（命令带 section） |
| `python3 -B scripts/book/fill-from-table.py … /tmp/t32-byid.json /tmp/t32-fill.tsv` | exit 0；314 of 314 units |
| `node scripts/book/translate.mjs apply active-calculus-single sec-3-2-lhr` | exit 0；`314/314 ready` / still blank 0 |
| `python3 -B scripts/book/link-audit.py` | exit 0；9 册 / 5,951 链接 / 0 断链 / 0 缺页（日志 `/tmp/matsh-section-32b-cov.log` 同批） |
| `node --experimental-strip-types scripts/book/formula-check.mjs` | exit 0；9 册 failures=0，all formulas typeset cleanly（`active-calculus-single nodes=67396 checked=19200 failures=0`，日志 `/tmp/matsh-section-32b-formula.log`） |
| `npm run check` / `npm run validate:content` | 均 exit 0；257 files / 0 errors / 0 warnings / 0 hints；registry is consistent |
| `npm run test` | exit 0；40 文件 / **558 passed**（基线 557，+1 为本节回归） |
| `npm run build` | exit 0；1,976 页 / Book pages 222 / assets 3,412 / largest gzip 104538 / 0 断链（日志 `/tmp/matsh-section-32b-build.log`） |
| `npm run verify:editions`（build 后，不带 `--pin`） | exit 0；assets 3,412 / links **44,970**（日志 `/tmp/matsh-section-32b-verify.log`） |
| `npm run test:e2e -- tests/e2e/calculus.spec.ts --project=chromium-desktop --project=firefox-desktop --project=mobile-chromium --grep 'lhopital' --workers=3` | exit 0；3 passed（日志 `/tmp/matsh-section-32b-e2e-grep.log`） |
| `npx playwright test --project=chromium-desktop --project=firefox-desktop --project=mobile-chromium --workers=3` | 见下（修正后复跑，日志 `/tmp/matsh-section-32b-e2e-3b.log`）；修正前的同命令全量跑为 237 passed / 6 skipped / 0 failed（5.3m，日志 `/tmp/matsh-section-32-e2e-3b.log`） |
| `npx playwright test`（含 webkit） | webkit-desktop 因沙箱缺系统库（GTK/Graphene/`libx264.so`）启动失败，不计为通过 |

首轮即通过（术语偏差为本次自查发现，非用例失败：修 `hole` 译名后重建复跑）；新增用例只添加断言，
既有用例、超时与判定标准未削弱。`untranslated` 哨兵已移至 `sec-3-3-tests`。
干净环境复建、PDF、离线与人工全面审校仍未执行。

### §3.3 用导数识别极值（本次增量）

- `node scripts/book/translate.mjs worklist active-calculus-single sec-3-3-tests` 报 433 units / carried 0；
  `dump` 得 `/tmp/s33-dump.tsv`（433 行），去重得 `/tmp/s33-list.tsv` 与 `/tmp/s33-reps.tsv`
  （**205** 个唯一英文串，其中 **113** 个在全库索引 `/tmp/en-index.json`（38,730 串）中计数为 1）。
  权威 id 表 `/tmp/t33-byid.json`（433 键，由 205 条按英文串展开、204 条不同译文——
  `The second derivative test` 与标题 `Second Derivative Test` 同译「二阶导数检验」）经
  `python3 -B scripts/book/fill-from-table.py active-calculus-single sec-3-3-tests /tmp/t33-byid.json /tmp/t33-fill.tsv`
  覆盖 **433/433** 单元；`fill` 报 set 433 / unknown 0 / remaining 0；`apply` 报 `433/433 ready` / still blank 0。
  `zh/index.json` 实查 `review=approved`、`units=filled=433`、`blank=skipped=residual=0`、
  `zhTitle=用导数识别极值`、`upstream=93d34c7ebc5d…c7627489`，与 `manifest.json` 及草稿 `source` 完全一致；
  上一轮记录的 `units 425 / upstream 9eb5fd61…` 是 `apply` 之前的过期索引条目，本轮已被覆盖并核对（无需 `--pin`，纯中文改动）。
  `sync active-calculus-single` 报 52 sections / 16,234 units / carried 6,320 / needs retranslation 0 / vanished 0；
  `status` 报 ready 18 / filled 6,320；`npm run gen:coverage` exit 0（`docs/chapter-coverage.json` 无变化）。
- 标记核对：`⟦…⟧` 1,195 对、`⟨…⟩` 96 对（合计 1,291 处标记）中英逐项相等，433/433 单元的标记多重集完全相同，
  未增删；`⟨…⟩` 成对标记的相对次序变化 **0**。`⟦n⟧` 出现顺序与原文不同的单元 **62** 个
  （`2.3.0`、`2.4.1.1`、`2.6.1.1`、`2.7`、`2.11.0.1.0`、`2.11.0.1.1.0`、`2.11.0.2.1.1`、`2.11.0.3.1.1`、
  `2.11.0.6.1.1`、`2.11.0.7.1.1`、`2.11.0.8.1.1`、`2.11.0.9.1.1`、`4.4.1.1`、`4.9.2.3`、`4.9.2.4.0`、`4.10.0.5.3.1.0`、
  `4.10.0.5.4.2.0`、`5.3`、`5.5.7.1.0`、`5.7.2.1`、`5.7.2.2.0`、`5.7.2.4`、`5.7.2.5.0`、`5.7.2.7`、
  `5.7.2.8.0`、`5.7.2.10`、`5.8`、`5.9.1.1`、`5.11`、`5.12.0.2.1.1`、`5.12.0.2.4.1`、`5.12.0.3.1.1`、
  `5.12.0.4.1.1`、`5.12.0.4.4.1`、`5.15.0.2.1.2`、`5.15.0.3.1.1`、`5.15.0.3.2.1`、`5.15.0.3.3.1`、`5.15.0.3.4.1`、`5.15.0.4.3.1`、
  `5.15.0.4.4.1`、`6.1.0.0.0`、`7.17.1.1.11.1.0`、`7.18.1.2.0.0.2.0`、`7.18.2.1.0.3.0`、`7.18.3.1.0.2.0`、`7.18.3.1.0.3.0`、`7.19.3.1.0.1.0`、
  `7.19.3.1.0.2.0`、`7.19.3.1.0.3.0`、`7.19.3.1.0.4.0`、`7.20.3.1.0.2.0`、`8.9.1.1.11.1.0`、`8.10.1.2.0.0.2.0`、`8.10.2.1.0.3.0`、`8.10.3.1.0.2.0`、
  `8.10.3.1.0.3.0`、`8.11.3.1.0.1.0`、`8.11.3.1.0.2.0`、`8.11.3.1.0.3.0`、`8.11.3.1.0.4.0`、`8.12.3.1.0.2.0`），
  均为定语从句、条件从句、「当…时」从句与「因为…」插入语前置，所指对象与数学含义不变，已逐个比对留痕。TeX 一律不改写。
  译文批次 `/tmp/t33-b1.json`…`/tmp/t33-b8.json` 全部通过 `python3 -B /tmp/check33.py`（0 problems：
  标记多重集、`⟦⟧`/`⟨⟩` 平衡、去括注后 ≥3 词英文残留、标点前空格、无中文）。
- 术语括注按「所在英文单元在全库唯一」实查决定，本节 7 个单元共 11 处括注各 **1** 次：
  `global 或 absolute maximum`（单元 `2.4.1.1`）、`local maximum`/`relative maximum`/`relative minimum`（`2.6.1.1`）、
  `sign chart`（`4.8`）、`critical number`（`4.4.1.1`）、`second derivative test`（`5.3`）、
  `critical point`/`critical value`/`first derivative test`（`4.6`）、
  `inflection point，亦称 反曲点`（`5.9.1.1`，`⟨9⟩`/`⟨12⟩` 标记随术语保留）；
  上述 7 个英文单元串在 `/tmp/en-index.json` 的计数均为 1，已逐条核对。
  重复出现的 `concave up`、`increasing`、`extreme value`、`polynomial`、`without bound` 等一律不括注；
  `zhTitle=用导数识别极值` 不括注。`GLOSSARY.tsv` 新增 13 条并回写 3 条既有条目（临界点、临界数、临界值）的备注，
  现 **299** 行（`grep -c ""`，含表头）。
- 上游缺陷登记于 `ERRATA.md`：`has as a local maximum` 赘介词（`4.10.0.3.1.1`、`7.19.1.1.11.1.0`、
  `8.11.1.1.11.1.0`）、`Is there is`（`5.12.0.4.1.1`）、`such that where`（`2.11.0.8.1.1`）、
  `second dervitive` 拼写与「then the second derivative of … as … increases」缺谓语
  （`7.18.3.1.0.3.0`、`8.10.3.1.0.3.0`）、`We observe that ⟦1⟧ Since …` 缺句点
  （`7.19.3.1.0.3.0`、`8.11.3.1.0.3.0`）、`(solutions to ⟦17⟧.` 括号未闭合（`7.18.3.1.0.0.0`、
  `8.10.3.1.0.0.0`）、转换器插入的 `⟨27⟩⟦27.0⟧ .⟨/27⟩` 空格（`4.9.2.3`）、
  以及 `<q>INC</q>` 图内英文标签与中文「递增」不再逐字对应（`4.9.2.3`；英文页含 `INC` 1 处、中文页 0 处，未改图）。
  一律不改英文树。打印标签沿用既有同译表，中英逐项对等
  （题目 36 / 练习 35 / 任务 19 / 解答 23 / 答案 21 / 提示 11 / 定义 4 / 探究 3 / 活动 3 /
  例题 2（另有图注内 2 处 `Example` 交叉引用同译「例题」）/ 脚注 1）；
  `worksheet` 4、`exercises` 3、`server-only` 10、`layout` 14 为容器节点计数，不打印标签。
- 术语偏差（译者侧，本次自查发现并修正）：初稿把 `corner points` 译作「尖点」（单元 `6.1.0.0.0`），
  而 `GLOSSARY.tsv` 依 §1.7 早已定名「角点」、「尖点」保留给 §1.4 的 `cusp`。按「重复英文必须同译」
  改权威表后重新 `fill`（433 of 433）＋`apply`（`433/433 ready`），成品页实测「角点」1 处、「尖点」0 处。
- 本地成品 `dist/zh-CN/texts/active-calculus-single/sec-3-3-tests/index.html`：502,050 字节
  （`Path.stat().st_size`；英文页 509,838）；`<article>` 内 `math` 1192、`img` 26、`details` 56、`summary` 56、
  `h2` 18、`h3` 6、`figcaption` 14、`p` 381、`ul` 4、`li` 126、`ol` 30、`figure` 14、`section` 4、
  `div` 148、`span` 2384、`table` 0、`code` 0、`a` 23，与 `dist/en/…/sec-3-3-tests/index.html` 逐项相等
  （文内片段锚点 0 = 0，空锚点 0 / 0）；标记泄漏 0、`mjx-merror` 0、`katex-parse-error` 0、
  节点内「标点前空格」0、去括注后 ≥3 词连续英文串 0；正文中文字符 10,340
  （`[\u4e00-\u9fff]` 计数；草稿单元合计 9,880）。
  本节 zh 树节点 `kind` 计数与英文树完全一致：exercise 35 / statement 36 / solution 23 / answer 21 / task 19 /
  hint 11 / activity 3 / exploration 3 / example 2 / footnote 1 / fnote 1 / worksheet 4 / server-only 10 /
  heading 24 / paragraph 269 / label 102 / definition 4 / figure 14 / image 26 / formula 1192 / layout 14 /
  introduction 4 / exercises 3 / x-cardsort 1 / x-match 4 / x-premise 6 / x-response 4 / x-assemblage 2 / x-alert 2；
  带 id 节点合计 1,705。中文页仅静态呈现拖拽配对与卡片排序指令，
  **不声称可拖拽、可提交或可判分**（回归用例断言中文页判分控件数为 0）。
  这是本地构建与结构对等，不等于上线或数学正确率。书架成品实查 `简体中文 (18/52)`。
- 检索成品解析 `dist/active-calculus-single-search.json`：条目 **49,175**（§3.2 后 48,883）/
  正文含中文 **3,790**（原 3,502）/ 标题含中文 **4,186**（原 3,894）。
  本节占 **1,776** 条（`tex` 1,192 + `text` 584，其中正文含中文 288）。口径见 `NEXT_TASK.md` T1。
  回归检索短语「可能取得相对极值的唯一位置」实测 1 命中且位于 `sec-3-3-tests`；
  「角点」13 命中分布在 `sec-1-7-lim-cont-diff`（11）与 `sec-3-3-tests`（2），与术语表一致；
  「临界数」68、「拐点」51 命中全部位于 `sec-3-3-tests`。

| 命令 | 本节实际结果 |
| --- | --- |
| `node scripts/book/translate.mjs worklist active-calculus-single sec-3-3-tests` | exit 0；433 units、carried 0（命令带 section） |
| `python3 -B scripts/book/fill-from-table.py … /tmp/t33-byid.json /tmp/t33-fill.tsv` | exit 0；433 of 433 units |
| `node scripts/book/translate.mjs apply active-calculus-single sec-3-3-tests` | exit 0；`433/433 ready` / still blank 0 / residual 0 |
| `python3 -B scripts/book/link-audit.py` | exit 0；9 册 / 5,951 链接 / 0 断链 / 0 缺页（日志 `/tmp/matsh-section-33-cov.log`） |
| `node --experimental-strip-types scripts/book/formula-check.mjs` | exit 0；9 册 failures=0，all formulas typeset cleanly（`active-calculus-single nodes=67396 checked=19200 failures=0`，日志 `/tmp/matsh-section-33b-formula.log`） |
| `npm run check` / `npm run validate:content` | 均 exit 0；257 files / 0 errors / 0 warnings / 0 hints；registry is consistent（日志 `/tmp/matsh-section-33b-{check,validate}.log`） |
| `npm run test` | exit 0；40 文件 / **559 passed**（基线 558，+1 为本节回归） |
| `npm run build` | exit 0；1,976 页 / Book pages 222 / assets 3,412 / largest gzip 104538 / 0 断链（日志 `/tmp/matsh-section-33b-build.log`） |
| `npm run verify:editions`（build 后，不带 `--pin`） | exit 0；assets 3,412 / links **44,993**（日志 `/tmp/matsh-section-33b-verify.log`） |
| `npm run test:e2e -- tests/e2e/calculus.spec.ts --project=chromium-desktop --project=firefox-desktop --project=mobile-chromium --grep 'extreme-value tests' --workers=3` | exit 0；3 passed（5.3s，日志 `/tmp/matsh-section-33b-e2e-grep.log`） |
| `npx playwright test --project=chromium-desktop --project=firefox-desktop --project=mobile-chromium --workers=3` | exit 0；**240 passed / 6 skipped / 0 failed**（5.3m，基线 237 passed，+3 为本节三浏览器用例；日志 `/tmp/matsh-section-33b-e2e-3b.log`） |
| `npx playwright test`（含 webkit） | webkit-desktop 因沙箱缺系统库（GTK/Graphene/`libx264.so`）启动失败，不计为通过 |

首轮即通过（术语偏差为本次自查发现，非用例失败：修 `corner point` 译名后重建复跑）；
新增用例只添加断言，既有用例、超时与判定标准未削弱。`untranslated` 哨兵已移至 `sec-3-4-families`。
干净环境复建、PDF、离线与人工全面审校仍未执行。

### §3.4 用导数描述函数族（本次增量）

- `node scripts/book/translate.mjs worklist active-calculus-single sec-3-4-families` 报 324 units / carried 0；
  `dump` 得 `/tmp/s34-dump.tsv`（324 行），去重得 `/tmp/s34-list.tsv` 与 `/tmp/s34-reps.tsv`
  （**150** 个唯一英文串，其中 **89** 个在全库索引 `/tmp/en-index.json`（38,730 串）中计数为 1）。
  权威 id 表 `/tmp/t34-byid.json`（324 键，由 150 条按英文串展开；**150 条译文互不相同**，
  不存在「不同英文串得到同一中文」的合并）。
- 与既有小节的「重复英文必须同译」逐条比对：150 条里有 **16** 条在全库已有译文，全部沿用既有中文
  （`Introduction`→引言、`Exploration`→探究、`Task`→任务、`Statement`→题目、
  `PROTEUS exercises`→PROTEUS 练习、`Exercise`→练习、`Example`→例题、`Solution`→解答、
  `Activity`→活动、`Hint`→提示、`Answer`→答案、`Summary`→小结、`The graph of ⟦1⟧.`→⟦1⟧ 的图像。、
  `Don't forget that ⟦1⟧.`→别忘了 ⟦1⟧。、`⟦0⟧ and ⟦2⟧.`→⟦0⟧ 与 ⟦2⟧。、
  `Determine ⟦1⟧ and ⟦3⟧.`→求 ⟦1⟧ 与 ⟦3⟧。）；`Statement`、`Example`、`The graph of ⟦1⟧.`
  在 §1.3/§1.8、§1.1–§2.5、§3.2 曾出现「命题 / 题干」「例」「图形」的早期写法，
  本章第三节起（§3.1–§3.4）一律用「题目」「例题」「图像」，本节按后者执行。
- 译文分 6 批写入 `/tmp/t34-b1.json`…`/tmp/t34-b6.json`，每批 `python3 -B /tmp/check34.py` 校验
  （标记多重集、`⟦⟧`/`⟨⟩` 成对、≥3 词英文残留、标点前空格、必含中文），合计 150 条、0 problems。
- `python3 -B scripts/book/fill-from-table.py active-calculus-single sec-3-4-families /tmp/t34-byid.json /tmp/t34-fill.tsv`
  → `fill 324 of 324 units`；`translate.mjs fill` → `set 324 unknown 0 remaining 0`；
  `translate.mjs apply` → **`apply sec-3-4-families 324/324 ready`**、`applied units: 324 still blank: 0`、
  无 `residual=` 输出（**residual 0**）。
- `translate.mjs sync` → `carried **6644** needs retranslation 0 vanished 0`；
  `translate.mjs status` → `sections=52 units=6644/16234 ready=**19**`。
  `npm run gen:coverage` 重跑后 `git status` 只显示上述四个中文产物与本册 `TRANSLATION_STATUS.json`
  （由 `sync` 改写），覆盖表无变动。
- `books/active-calculus-single/zh/index.json` 的 `sec-3-4-families` 条目现为
  `review=approved`、`units=filled=324`、`blank=skipped=residual=0`、
  `upstream=ed70518c6da6800507c52e66d2d3329267e8441ba2854e514dd80eda9e8ad460`、
  `zhTitle=用导数描述函数族`（此前的 `review=draft / filled=0 / blank=324 / residual=173` 已覆盖）。
- 标记核对（脚本实测 `books/active-calculus-single/drafts/sec-3-4-families.json`）：
  `⟦n⟧` **793 对**、`⟨…⟩` **16 对**（合计 809 处）逐单元与原文多重集全等；`⟨…⟩` 相对次序变化 **0**；
  `⟦n⟧` 出现顺序与原文不同的单元 **34** 个，已逐条语义核对（条件/让步从句前置、`as x→…` 状语前置、
  定语后置三类，所指对象不变）：
  `2.2.0`、`4.2.2.3`、`4.2.2.12`、`4.4.0.2.3.1`、`4.4.0.2.4.1`、`4.4.0.3.1.1`、`4.4.0.4.4.1`、
  `4.5.0.2.4.1`、`4.5.0.3.2.1`、`4.5.0.3.4.1`、`4.5.0.4.2.1`、`4.5.0.5.4.1`、`4.6.0.2.4.1`、
  `4.6.0.3.1.1`、`4.6.0.3.4.1`、`4.6.0.4.2.1`、`4.6.0.4.4.1`、`4.6.0.5.2.1`、`6.12.1.1.5.3.0`、
  `6.12.3.1.0.0.0`、`6.13.3.1.0.0.0`、`6.13.3.1.0.1.0`、`6.13.3.1.0.2.0`、`6.14.1.1.7.2.0`、
  `6.14.3.1.0.3.0`、`6.14.3.1.0.4.0`，以及与之逐字重复的另一组
  `7.7.1.1.5.3.0`、`7.7.3.1.0.0.0`、`7.8.3.1.0.0.0`、`7.8.3.1.0.1.0`、`7.8.3.1.0.2.0`、
  `7.9.1.1.7.2.0`、`7.9.3.1.0.3.0`、`7.9.3.1.0.4.0`。
- 括注实测（成品中文页）：`（parameters）` 1 处（单元 `2.1`，参数的定义句）、`（phase shift）` 1 处
  （单元 `2.3`）；`family of functions`、`sign chart`、`critical number`、`inflection point`、
  `vertical/horizontal asymptote`、`indeterminate form`、`L'Hôpital's Rule`、`rational function`、
  `Pythagorean Theorem` 等均已在 §3.1–§3.3 或全库重复出现，按规则不再括注；
  `zhTitle` 与 `h2`/`h3` 标题不带括注。
- 成品实测：中文页 371,652 字节 / 英文页 375,505 字节；中文树 JSON 141,145 字节（gzip 47,137）。
  `<article>` 内元素计数中英逐项全等（合计 3,055 个元素）：`math` 797、`img` 22、`details` 55、
  `summary` 55、`p` 280、`span` 1,594、`div` 103、`li` 93、`ol` 19、`ul` 2、`a` 5、`h2` 16、
  `h3` 3、`figure` 4、`figcaption` 4、`section` 3；`data-kind` 全等
  （`statement` 27、`exercise` 26、`solution` 21、`answer` 20、`task` 19、`hint` 14、
  `activity` 3、`exploration` 3、`example` 1、`worksheet` 4、`exercises` 3、`label` 79、
  `heading` 19、`paragraph` 194、`layout` 12、`introduction` 4、`figure` 4、`image` 22、
  `objectives` 1、`server-only` 7、`formula` 797）。
- 打印标签实测（`<p data-kind="label">` + `<summary>`）中英对等：题目 27、练习 26、解答 21、
  答案 20、任务 19、提示 14、探究 3、活动 3、例题 1；`引言`、`小结` 在本节是 `h3` 标题而非打印标签。
- 残留与排版：标记泄漏 0、`katex-parse-error`/`mjx-merror` 0、`href="#"` 0、片段锚点 0、
  节点内标点前空格 0、≥3 词英文串 0（`（…）` 括注内除外）；中文页 `CCU` 0、`CCD` 0、
  `L'Hopital` 0、`More over` 0、`尖点` 0、`函数家族` 0、`示意图` 0；`mq` 2 处，全在披露上游排印错误的括注内。
- 字数：中文页正文中文字符 6,952（英文页 0）；中文树文本节点 1,114 个，含中文字符 6,531；
  草稿译文 + 中文树合计 13,161 个中文字符。
- 书架与检索：`dist/zh-CN/library/index.html` 中 `active-calculus-single` 的 `availability`
  实读为「英文 · **简体中文 (19/52)**」（上一节为 18/52）。
  `dist/active-calculus-single-search.json` 条目 **49,382**（+207）、正文含中文 **3,989**（+199）、
  标题含中文 **4,393**（+207）；`sec-3-4-families` 占 1,211 条（`tex` 797 + `text` 414），
  其中正文含中文 199 条。检索短语「刻画了所有可能的不竖直直线」全库命中 1 条，落在本节
  （`texts/active-calculus-single/sec-3-4-families/`，锚点 `p-b591876fafb58299`）。
  术语检索实测（`dist/` 搜索索引内出现该词的行数，括注不计入英文残留统计）：
  `函数族` 212（本节 207）、`参数` 31（29）、`符号表` 68（26）、`拐点` 84（33）、
  `临界数` 128（60）、`上凹` 118（16）、`下凹` 132（18）、`未定式` 32（5）、
  `洛必达法则` 64（5）、`二重零点` 4（4，全部在本节）。
- 上游缺陷共 9 项登记于 `ERRATA.md`（未定义的 `CCU`/`CCD`、同一句两次 `concave up`、
  句末赘词 `number`、`L'Hopital` 缺抑扬符 2 处、函数名排成 `mq` 2 处、`More over` 2 处、
  行内公式后缺标点 2 处、`ez-3-4.xml` 与 `ez-3-4-D.xml` 两组习题并入导致 55 条英文串节内重复、
  以及「本节无转换器产生的 `⟦27.0⟧ .`」一条负向结论）。
- 术语表：`wc -l docs/translation/GLOSSARY.tsv` = **308**（表头 1 + 术语 307；上一轮为 299 行，
  `git diff b97b71a 71ceadf --numstat -- docs/translation/GLOSSARY.tsv` 为 14 增 / 4 删 = 回写 4 条备注（删 4 增 4）+ 新增 9 条 + 1 个误插入的空行）。
  本轮追加条目时误在第 300 行留了一个空行，已删除（`grep -c '^$' docs/translation/GLOSSARY.tsv` → `0`），
  删除前后术语条数不变；详见 `ERRATA.md` 第 6 节。
- 回归用例：新增 `tests/e2e/calculus.spec.ts:403`
  「the families-of-functions edition keeps its formulas, glosses each term once and reads as Chinese」
  与 `tests/universalia-integration.test.ts` 末条
  「publishes the families-of-functions edition with complete structure, unique glosses and no copied upstream slips」；
  `tests/e2e/calculus.spec.ts:11` 的 `untranslated` 哨兵移至 `sec-3-5-optimization`。
  用例只添加断言，既有用例、超时与判定标准未削弱。

| 门禁 | 结果 |
| --- | --- |
| `python3 -B scripts/book/link-audit.py` | `{"books": 9, "links": 5951, "brokenTargets": 0, "missingPages": 0}`（日志 `/tmp/matsh-section-34-cov.log`） |
| `node scripts/book/formula-check.mjs` | exit 0，9 册 `failures=0`（`active-calculus-single nodes=67396 checked=19200`；日志 `/tmp/matsh-section-34-formula.log`） |
| `npm run check` | exit 0；Result (257 files)：0 errors / 0 warnings / 0 hints（日志 `/tmp/matsh-section-34-check.log`） |
| `npm run validate:content` | exit 0；`OK: registry is consistent.`（日志 `/tmp/matsh-section-34-validate.log`） |
| `npm run test` | exit 0；40 files / **560 passed**（基线 559，+1 为本节 universalia 用例；日志 `/tmp/matsh-section-34-test.log`） |
| `npm run build` | exit 0；**1,976 page(s)**、book pages **222**、largest gzip 104,538、broken local links **0**、assets 3,412（日志 `/tmp/matsh-section-34-build.log`） |
| `npm run verify:editions`（build 后，不带 `--pin`） | exit 0；assets 3,412 / links **44,998**（日志 `/tmp/matsh-section-34-verify.log`） |
| `npx playwright test --grep 'families-of-functions edition' --project=chromium-desktop --project=firefox-desktop --project=mobile-chromium` | exit 0；3 passed（5.2s，日志 `/tmp/matsh-section-34-e2e-grep.log`） |
| `npx playwright test --project=chromium-desktop --project=firefox-desktop --project=mobile-chromium --workers=3` | exit 0；**243 passed / 6 skipped / 0 failed**（5.9m，基线 240 passed，+3 为本节三浏览器用例；日志 `/tmp/matsh-section-34-e2e-3b.log`） |
| `npx playwright test --project=webkit-desktop …` | webkit-desktop 因沙箱缺系统库（GTK/Graphene/`libx264.so`/`libmanette`/`libenchant-2`/`libsecret-1`/`libGLESv2`/`libx264.so`）启动失败，记为 **unavailable**，不计为通过（日志 `/tmp/matsh-section-34-webkit.log`） |

译文与门禁首轮即通过：`npm run test` 560 passed、三浏览器全量 243 passed / 6 skipped、
`link-audit` / `formula-check` / `check` / `validate:content` / `build` / `verify:editions` 全绿。
两处返工都在测试侧而非译文侧：新用例里 `[[…]].entries()` 的解构被 `npm run check` 判为 2 个 TS 错误
（改为显式 `[string, string][]`），以及按实测页面把 `Summary`→小结 从「打印标签对等」断言里移除
（本节它是 `h3` 标题，不是打印标签）。
`webkit-desktop` 在本沙箱不可用，未记为通过。干净环境复建、PDF、离线与人工全面审校仍未执行。

### §3.5 全局最优化（本次增量）

- `node scripts/book/translate.mjs worklist active-calculus-single sec-3-5-optimization` 报
  `worklist 1 sections, 399 units; carried 0`（`/tmp/s35-worklist-check.txt`）；
  `dump` 得 `/tmp/s35-dump.tsv`（399 行），去重得 `/tmp/s35-new.tsv` 与 `/tmp/s35-unique.json`
  （**174** 个唯一英文串，其中 **104** 个在全库索引 `/tmp/en-index.json`（38,730 串）中计数为 1）。
  权威 id 表 `/tmp/t35-byid.json`（399 键，由 174 条按英文串展开；不同英文串之间不存在合并译名，
  唯一共用译文是 `Global optimization` 与 `Global Optimization` 同为「全局最优化」）。
  辅助视图 `/tmp/s35-resolved.tsv`（唯一串 → 单元 id + TeX 解析）只用于检索，
  标记数一律以 `dump` 为准（首轮曾因该视图误判单元 `5.2.2.9` 的子节点数，实测该节点只有
  `⟦1⟧⟦3⟧` 等 4 个子节点）。
- 与既有小节的「重复英文必须同译」逐条比对：174 条里有 **15** 条在全库已有译文，全部沿用既有中文
  （`Introduction`→引言、`Exploration`→探究、`Task`→任务、`Statement`→题目、
  `PROTEUS exercises`→PROTEUS 练习、`Exercise`→练习、`Example`→例题、`Solution`→解答、
  `Activity`→活动、`Hint`→提示、`Answer`→答案、`Summary`→小结、`Let ⟦1⟧.`→设 ⟦1⟧。、
  `Determine ⟦1⟧ and ⟦3⟧.`→求 ⟦1⟧ 与 ⟦3⟧。、`Note`→注记）；
  `Example` 在 §1.1、§1.2、§1.3、§1.5、§2.1、§2.3、§2.5 的早期写法是「例」，
  自 §1.8、§2.7 起（含 §3.1–§3.4）一律「例题」，本节按后者执行，与 §3.4 台账记录一致。
  跨节复核（本轮重跑）：遍历 `books/active-calculus-single/zh/index.json` 与
  `books/active-prelude/zh/index.json` 中 `review=approved` 的小节（前者 20 节含本节、后者 0 节），
  取其 `books/*/drafts/*.json` 得既有英文串→中文映射 2,667 条；本节 174 条唯一串中 15 条命中，
  与既有译名不一致的 **0** 条。
- 译文分 5 批写入 `/tmp/t35-b1.json`…`/tmp/t35-b5.json`（索引 0–158）加复用批 `/tmp/t35-reuse.json`
  （索引 159–173），每批 `python3 -B /tmp/check35.py` 校验
  （标记多重集、`⟦⟧`/`⟨⟩` 成对、≥3 词英文残留、标点前空格、必含中文），合计 174 条、0 problems。
  批次键索引必须与 `/tmp/t35-unique.json` 严格对齐：`b4` 曾整体错位 1，已用
  `range(127,110,-1)` 上移并补回索引 `111` 后复验通过。
- `python3 -B scripts/book/fill-from-table.py active-calculus-single sec-3-5-optimization /tmp/t35-byid.json /tmp/t35-fill.tsv`
  → `fill 399 of 399 units`；`translate.mjs fill` → `set 399 unknown 0 remaining 0`；
  `translate.mjs apply` → **`apply sec-3-5-optimization 399/399 ready`**、`still blank: 0`、
  无 `residual=` 输出（**residual 0**）。
- `translate.mjs sync` → `carried **7043**`；
  `node scripts/book/translate.mjs status active-calculus-single` →
  `sections=52 units=7043/16234 ready=**20**`（本轮收口后复跑同值）。
  `npm run gen:coverage` 重跑后 `git status` 只显示本册四个中文产物（`TRANSLATION_STATUS.json`、
  `drafts/sec-3-5-optimization.json`、`zh/index.json`、`zh/sec-3-5-optimization.json`），覆盖表无变动。
- `books/active-calculus-single/zh/index.json` 的 `sec-3-5-optimization` 条目现为
  `review=approved`、`units=filled=399`、`blank=skipped=residual=0`、
  `upstream=f538dcab15f2dfd18418b6a7537c54f91663b26914a37284a32820a1f3f14374`、`zhTitle=全局最优化`。
- 标记核对（脚本实测 `books/active-calculus-single/drafts/sec-3-5-optimization.json`）：
  `⟦n⟧` **876** 个、`⟨…⟩` **38** 个记号（19 对），合计 **914** 处，逐单元与原文多重集全等（bad 0），
  `⟦`、`⟧`、`⟨`、`⟩` 四种字符中英计数逐个相等（876/876/38/38）。
  `⟨…⟩` 成对标记相对次序变化 **1** 处：单元 `2.2.0` 把 `⟨11⟩near⟨/11⟩` 随「位于 ⟦13⟧ 附近」
  前置于 `⟨1⟩relative⟨/1⟩`，强调对象仍是 *near*，语义不变。
  `⟦n⟧` 出现顺序与原文不同的单元 **42** 个，已逐条语义核对（条件从句前置、`as x→…` 状语前置、
  定语后置三类，所指对象不变）：
  `2.2.0`、`2.6.0.6.1.1`、`4.2`、`4.3.0.4.1.1`、`4.7.1`、`4.8.0.6.4.1`、
  `7.13.1.1.1.0.0`、`7.13.1.1.1.1.0`、`7.13.1.1.1.2.0`、`7.13.1.1.1.3.0`、
  `7.13.3.1.0.1.0`、`7.13.3.1.0.2.0`、`7.14.3.1.0.0.0`、`7.14.3.1.0.1.0`、
  `7.14.3.1.0.2.0`、`7.14.3.1.0.3.0`、`7.15.1.1.7.0.0`、`7.15.1.1.7.1.0`、
  `7.15.1.1.7.2.0`、`7.15.1.1.7.3.0`、`7.15.3.1.0.0.0`、`7.15.3.1.0.2.0`、
  `7.16.1.1`、`7.16.3.1.0.0.0`，以及与之逐字重复的另一组
  `8.7.1.1.1.0.0`、`8.7.1.1.1.1.0`、`8.7.1.1.1.2.0`、`8.7.1.1.1.3.0`、
  `8.7.3.1.0.1.0`、`8.7.3.1.0.2.0`、`8.8.3.1.0.0.0`、`8.8.3.1.0.1.0`、
  `8.8.3.1.0.2.0`、`8.8.3.1.0.3.0`、`8.9.1.1.7.0.0`、`8.9.1.1.7.1.0`、
  `8.9.1.1.7.2.0`、`8.9.1.1.7.3.0`、`8.9.3.1.0.0.0`、`8.9.3.1.0.2.0`、
  `8.10.1.1`、`8.10.3.1.0.0.0`。
- 括注实测（成品中文页）：**0 处**，`（` 起头接拉丁字母的括注 0 个。理由：
  `The Extreme Value Theorem` 全库出现 2 次（本册单元 `4.5.0` 与 `active-calculus-multi` 的
  `s-mv-deriv-optimization` 单元 `6.3.0`）、`Finding the absolute max and min of a surge function
  on a closed interval` 全库 2 次（`ez-3-5.xml:106`、`ez-3-5-D.xml:89`），均非「全库唯一的定义单元」；
  `Global optimization` / `Global Optimization` 各全库 1 次，但都是标题（`zhTitle` 与 `h2`/`h3` 不括注）。
  「最值定理」「尖峰函数」已写入 `GLOSSARY.tsv`，避免后续各册另译。
  绝对/全局、局部/相对沿用 GLOSSARY 第 293/294/291/292 行的既有分工。
- 成品实测：中文页 453,650 字节 / 英文页 458,402 字节（`wc -c`）；中文树 JSON 172,419 字节（gzip 38,428）。
  `<article>` 内保留标签计数中英逐项全等（合计 3,740 个元素），其中 `math` 943、`img` 8、
  `details` 66、`summary` 66；HTML `data-kind` 全等（602 项：`statement` 33、`exercise` 29、
  `solution` 26、`answer` 25、`task` 23、`hint` 15、`label` 93、`heading` 21、`paragraph` 302、
  `layout` 2、`worksheet` 4、`exercises` 3、`introduction` 4、`exploration` 3、`activity` 3、
  `example` 1、`figure` 4、`image` 8、`objectives` 1、`note` 1、`x-assemblage` 1）；
  树级 `kind` 计数 1,553 项逐项相等（含 `formula` 943、`server-only` 8）。
  结构指标只证明对等，不充作数学正确率。
- 打印标签实测（`<p data-kind="label">` 93 个 + `<summary>` 66 个 = 159 对）中英对等：
  题目 33、练习 29、解答 26、答案 25、任务 23、提示 15、探究 3、活动 3、注记 1、例题 1；
  `引言`→Introduction 与 `小结`→Summary 在本节仍是 `h3` 标题（单元 `2.0`、`5.0`），不是打印标签。
- 残留与排版：标记泄漏 0、`katex-parse-error`/`mjx-merror` 0、`<article>` 内 `href="#"` 0、
  `<article>` 内片段锚点 0（页面外壳两版各有 2 个跳转锚点，中英相同）、`aria-checked` 0、
  `input[type=radio|checkbox]` 0、文本节点内标点前空格 0、去括注后 ≥3 词英文串 0；
  `Extreme Value Theorem` 0、`surge` 0、`CCU` 0、`CCD` 0（本节英文原词均未被译成半英文）。
- 字数：`<article>` 内中文字符 8,352（英文页 0）；中文树文本节点 1,329 个、含中文字符 7,984；
  草稿译文含中文字符 7,984，两处合计 15,968。
- 书架与检索：`dist/zh-CN/library/index.html` 中 `active-calculus-single` 的 `availability`
  实读为「英文 · **简体中文 (20/52)**」（上一节为 19/52）。
  `dist/active-calculus-single-search.json` 条目 **49,701**（+319）、正文含中文 **4,239**（+250）、
  标题含中文 **4,712**（+319）；`sec-3-5-optimization` 占 1,581 条（`tex` 943 + `text` 638），
  其中正文含中文 250 条。检索短语「最值定理告诉我们」全库命中 1 条，落在本节
  （`texts/active-calculus-single/sec-3-5-optimization/`，锚点 `p-3213aa5bb1fd2e37`）。
  术语检索实测（搜索索引内含该词的行数，括注不计入英文残留统计；本册 / 本节）：
  `绝对极大值` 56（55）、`绝对极小值` 60（55）、`全局极大值` 65（47）、`全局极小值` 66（51）、
  `最值定理` 3（3）、`尖峰函数` 2（2）、`闭区间` 20（20）、`临界数` 195（67）、
  `一阶导数符号表` 42（3）、`相对极大值` 26（9）、`局部极大值` 81（4）、`全局最优化` 2（2）。
- 上游缺陷共 8 项登记于 `ERRATA.md` 第 3.1 节：主句缺谓语（`5.2.2.2`）、`<m>h(x) to 0</m>` 缺反斜杠
  2 处（`7.13.3.1.0.2.0`、`8.7.3.1.0.2.0`，TeX 保留原样）、同一例中 `f(x)=e^{-x}` 重复 2 处
  （`7.13.3.1.0.0.0`、`8.7.3.1.0.0.0`）、答案同义异词 4 处（`…is given.` / `…is provided.`）、
  `Absolute max` 与 `Absolute maximum` 混用（12 / 6 个单元）、转换器 `⟦n⟧ ,` 多余空格 3 处
  （`4.10.7.0`、`4.10.7.1`、`4.10.7.2`）、`ez-3-5.xml` 与 `ez-3-5-D.xml` 两组习题并入导致
  63 条英文串节内重复（288 实例）、`surge function` 本册从未定义；另附本节 0 处括注的判定依据。
- 术语表：`wc -l docs/translation/GLOSSARY.tsv` = **313**（表头 1 + 术语 312；上一轮 308 行），
  `git diff --numstat HEAD -- docs/translation/GLOSSARY.tsv` = `5 0`（本轮只追加 5 条：
  全局最优化、最值定理、尖峰函数、绝对极大/绝对极小（简式）、全局极值），
  `grep -c '^$' docs/translation/GLOSSARY.tsv` → `0`（无空行）。
- 回归用例：新增 `tests/e2e/calculus.spec.ts:477`
  「the global-optimization edition keeps its formulas, holds every term untranslated-once and reads as Chinese」
  与 `tests/universalia-integration.test.ts:953`
  「publishes the global-optimization edition with complete structure, reused terms and no copied upstream slips」；
  `tests/e2e/calculus.spec.ts:11` 的 `untranslated` 哨兵移至 **`sec-3-6-applied-opt`**。
  用例只添加断言，既有用例、超时与判定标准未削弱。

| 门禁 | 结果 |
| --- | --- |
| `python3 -B scripts/book/link-audit.py` | exit 0；`{"books": 9, "links": 5951, "brokenTargets": 0, "missingPages": 0}`（日志 `/tmp/matsh-35-doc-cov.log`，译文轮 `/tmp/matsh-section-35-cov.log` 同值） |
| `node scripts/book/formula-check.mjs` | exit 0；9 册 `failures=0`（`active-calculus-single nodes=67396 checked=19200`；日志 `/tmp/matsh-35-doc-formula.log`，译文轮 `/tmp/matsh-section-35-formula.log` 同值） |
| `npm run gen:coverage` | exit 0；`git status` 仅本册 4 个中文产物 + 文档/测试（日志 `/tmp/matsh-35-doc-gencov.log`） |
| `npm run check`（Node v22.23.4：`/root/.npm/_npx/361c55be1121897e/node_modules/node/bin`） | exit 0；Result (257 files)：0 errors / 0 warnings / 0 hints（日志 `/tmp/matsh-35-doc-check.log`；译文轮 `/tmp/matsh-section-35-check.log`、加 e2e 用例后 `/tmp/matsh-section-35-check2.log` 同值） |
| `npm run validate:content` | exit 0；`OK: registry is consistent.`（日志 `/tmp/matsh-35-doc-validate.log`） |
| `npm run test` | exit 0；40 files / **561 passed**（基线 560，+1 为本节 universalia 用例；日志 `/tmp/matsh-35-doc-test.log`） |
| `npm run build`（Node v22.23.4） | exit 0；**1,976 page(s)**、book pages **222**、largest gzip 104,538、broken local links **0**、assets 3,412（日志 `/tmp/matsh-section-35-build.log`；本轮只改测试与文档，`dist/` 未重建） |
| `npm run verify:editions`（build 后，不带 `--pin`） | exit 0；assets 3,412 / links **45,010**（日志 `/tmp/matsh-35-doc-verify.log`；译文轮 `/tmp/matsh-section-35-verify.log` 同值） |
| `npx playwright test --grep 'global-optimization edition' --project=chromium-desktop --project=firefox-desktop --project=mobile-chromium` | exit 0；3 passed（6.1s，日志 `/tmp/matsh-35-e2e-target.log`） |
| `npx playwright test --project=chromium-desktop --project=firefox-desktop --project=mobile-chromium` | exit 0；**246 passed / 6 skipped / 0 failed**（6.0m，上一节全量为 243 passed，+3 为本节三浏览器用例；日志 `/tmp/matsh-35-e2e-full.log`） |
| `npx playwright test --grep 'global-optimization edition' --project=webkit-desktop` | exit 1；webkit 因沙箱缺系统库（GTK/Graphene/`libavif.so.13`/`libmanette-0.2.so.0`/`libenchant-2.so.2`/`libsecret-1.so.0`/`libGLESv2.so.2`/`libx264.so`）启动失败，记为 **unavailable**，不计为通过（日志 `/tmp/matsh-35-e2e-webkit.log`） |
| `python3 -B scripts/book/status-report.py`（带上述门禁实值） | 写出 `docs/translation/TRANSLATION_STATUS.json` 与 `docs/translation/QA_REPORT.json`；报 `units 7042/79715` |

环境备注：本沙箱默认 `node` 为 `/usr/local/node/bin/node` **v22.23.2**，Astro 7 的 `bin/astro.mjs`
硬性要求 `>=22.23.4`（`v24` 以上才跳过 semver 检查），故 `npm run check` / `npm run build` 必须沿用
`PROGRESS.md` 第 6 节记录的 Node v22.23.4；本轮一次未带该 `PATH` 的 `npm run check` 直接以
`Node.js v22.23.2 is not supported by Astro!` 退出（日志 `/tmp/matsh-35-doc-check.log` 已用正确环境重跑覆盖），
上一节记录的 `/opt/node/node-v22.23.4-linux-x64/bin` 路径在当前镜像中已不存在。

本轮返工全部在测试侧：`tests/universalia-integration.test.ts` 新用例首跑因把 `洛必达法则`
列入本节术语断言而失败（实测该词在本节中文树 0 次，属 §3.2/§3.4 术语），已移除；
`draft.units.reduce((n,unit)=>…)` 触发 2 个 TS 隐式 `any` 错误，改为显式标注后 `npm run check` 归零。
`webkit-desktop` 在本沙箱不可用，未记为通过。干净环境复建、PDF、离线与人工全面审校仍未执行。

## 1. 总览（全部数值来自仓库命令，非人工填写）

| 项 | 值 |
| --- | ---: |
| 计划教材 | 8 套（`vector-calculus` 尚未导入） |
| 已导入并进入构建管线 | 7 册 |
| 本地构建章节页（不代表上线） | 280 |
| 原文英文词 | 1,128,993 |
| 数学环境 | 157,280 |
| 锚点 | 240,868 |
| 图片资源 | 2,961 |
| 习题 / 答案 / 解答 / 提示（块计数） | 4,949 / 4,665 / 5,539 / 2,387 |
| 应译单元 | 79,715 |
| 已译单元 | **7,042（8.83%）** |
| 源文件校改 | 1,781 |
| 内部失效引用 | **0** |
| 已整节译毕并通过闸门的小节 | **20**（`active-calculus-single` §1.1–§1.8、§2.1–§2.7、§3.1–§3.5；`status-report.py` 因 §1.5 的 `WeBWorK` 同形单元报 `sectionsTranslatedWhole=19` 加 `partly=1`） |
| 保留的“填空”空格 | 正文 `fillin` 节点 50（`active-calculus-single` 27、`active-prelude` 23）；公式内空格 207 处（`active-calculus-single` 158、`active-calculus-multi` 49） |

「已译单元」取 `scripts/book/status-report.py` 的保守判据（译文须含中日韩字符）。
`node scripts/book/translate.mjs status active-calculus-single` 报 7,043，差 1 个单元：
`sec-1-5-units` 的 `2.3.1` 单元原文即专有名词 `WeBWorK`，中英同形，无中文字符。
「应译单元」较上一版增加 1,792：本阶段修复了容器裸文本不成为翻译单元的缺陷（见 3.2 第 11 条），
原先被静默留在英文的语句现在进入工作清单。
公式内空格数较上一版记录的 279 / 67 减少：旧值把 `source-report.json` 之外的
`books/<id>/en/*.json` 里 `changes`（校改记录）字段中的同名 TeX 片段一并计入，属重复计数；
新值只数 `math` 节点的 `tex`，与转换注释 `fillin-math-blank` 的 158 / 49 逐册吻合。

## 2. 分册状态

| 册 | 原书及版次 | 中文书名 | 许可证 | 章节（原/发布） | 翻译单元 | 数学环境 | 图片 | 习题/解答 | 状态 |
| --- | --- | --- | --- | --- | ---: | ---: | ---: | --- | --- |
| `active-prelude` | Active Prelude to Calculus（2026-12-24 源码） | 微积分先行活动 | CC BY-SA 4.0 | 31 / 31 | 0 / 6,683 | 13,644 | 213（节点 265） | 232 / 答案 489、解答 650 | `TRANSLATION_IN_PROGRESS` · 发行 `RELEASE_BLOCKED` |
| `active-calculus-single` | Active Calculus – Single Variable, 2e | 活性微积分：一元函数（第二版） | CC BY-SA 4.0 | 52 / 52 | **7,043** / 16,234 | 33,698 | 328（节点 610） | 1,374 / 答案 964、解答 1,022、提示 471 | `TRANSLATION_IN_PROGRESS` · 发行 `RELEASE_BLOCKED` |
| `active-calculus-multi` | Active Calculus – Multivariable, 2e | 活性微积分：多元函数（第二版） | CC BY-SA 4.0 | 52 / 52 | 0 / 14,364 | 22,599 | 81（节点 111） | 1,004 / 答案 873、解答 1,414、提示 80 | `TRANSLATION_IN_PROGRESS` · 发行 `RELEASE_BLOCKED` |
| `clp-1` | CLP-1 Differential Calculus, 2026 | CLP-1 微分学 | CC BY-NC-SA 4.0 | 47 / 47 | 0 / 11,743 | 20,299 | 506（节点 574） | 695 / 答案 695、解答 695、提示 620 | `TRANSLATION_IN_PROGRESS` · 发行 `RELEASE_BLOCKED` |
| `clp-2` | CLP-2 Integral Calculus, 2026 | CLP-2 积分学 | CC BY-NC-SA 4.0 | 32 / 32 | 0 / 13,533 | 23,632 | 538（节点 579） | 737 / 答案 737、解答 737、提示 721 | `TRANSLATION_IN_PROGRESS` · 发行 `RELEASE_BLOCKED` |
| `clp-3` | CLP-3 Multivariable Calculus, 2026 | CLP-3 多元微积分 | CC BY-NC-SA 4.0 | 32 / 32 | 0 / 9,362 | 24,257 | 788（节点 908） | 497 / 答案 497、解答 575、提示 177 | `TRANSLATION_IN_PROGRESS` · 发行 `RELEASE_BLOCKED` |
| `clp-4` | CLP-4 Vector Calculus, 2026 | CLP-4 向量微积分 | CC BY-NC-SA 4.0 | 34 / 34 | 0 / 7,796 | 19,151 | 507（节点 565） | 410 / 答案 410、解答 446、提示 316 | `TRANSLATION_IN_PROGRESS` · 发行 `RELEASE_BLOCKED` |
| `vector-calculus` | Michael Corral, Vector Calculus（GFDL 源） | 向量微积分 | GFDL 1.2 | 未导入 | — | — | — | — | `TRANSLATION_IN_PROGRESS`（未开始导入） |

CLP 四册配套 Problem Book 的 Questions / Hints / Answers / Solutions 随正文内联导入（附录页已折叠），
计入上表习题/答案/解答/提示列，不另占书架条目。
迁移审计（2027-01-02）复核该结论：CLP 各册 `pretext/text/` 内不含 `<exercise>`（四册均为 0），习题实际全部
位于 `pretext/problems/`（文件数 48 / 23 / 24 / 41）。源侧标签数与导入后 `books/clp-*/en/*.json` 的
`div/@kind="exercise"` 数已**逐册对平**：695 / 737 / 497 / 410，与上表习题列完全一致，此前记为「待核」的差异
已定位——源文件里有三处被 XML 注释掉的 `<exercise>`，朴素正则会把注释内的标签计入：
`CLP1 problems/prob_s1.4.xml:903`（`<!-- <exercise xml:id="s1_4lastlimit"> ... -->`）、
`CLP2 problems/prob_s1.6.xml:1852`、`CLP2 problems/prob_s1.10.xml:148`，去掉注释后为 696→695、739→737。
统计注意事项：匹配须用 `<exercise[ >/]`（只匹配 `<exercise>` 会漏掉带属性的标签，曾据此误测 CLP-1 为 368）；
CLP-3/CLP-4 的正文是 `.ptx` 而非 `.xml`（只遍历 `.xml` 会误得 0）；计数前必须先剥离 `<!--...-->` 注释；
上游仓库的缓存路径为 `.cache/upstream/CLP<n>/CLP<n>-master/pretext/`（多一层 `<n>-master`）。

各册未解决转换项（`source-report.json` 的 `conversionNoteCounts`，出现次数，非样例条数）：
`active-calculus-single` 丢弃动态内容 693 / 静态备选 693 / 交互 3、仅服务器端 提示 372、答案 1、解答 2、
无题干练习 373 / 无题干探究 89、纯标题页 6；
`active-prelude` 丢弃动态 29 / 静态 29、仅服务器端 提示 396 / 答案 6 / 解答 2、无题干练习 140 / 探究 29；
`active-calculus-multi` 丢弃交互 3 / 程序 10、仅服务器端 答案 8 / 解答 64、无题干练习 815、未解析交叉引用 1；
CLP 四册各仅 3 条纯标题页。上述项逐条登记于 `docs/translation/QA_REPORT.json` 的 `books[].pending`，
处置见 `NEXT_TASK.md` T3。

源码地址：`https://github.com/styayur/matsh/tree/calc-zh-editions/books/<id>`（施工分支，不代表 main 或生产部署）。
机器报告生成器的 `urls.source` 仍为 main 路径，只是目标地址，不能据此认定正文已上主线。
在线阅读地址 / PDF 下载地址 / Release 地址：尚未发行，留空。
发行后复验结果：`not released`。

## 3. 迁移前阶段完成（历史记录；本次结果见顶部）

### 3.1 整节翻译（首个可阅读成果）

- `active-calculus-single` §1.1 `sec-1-1-vel`（320 单元）、§1.2 `sec-1-2-lim`（353 单元）、
  §1.3 `sec-1-3-derivative-pt`（407 单元）、§1.4 `sec-1-4-derivative-fxn`（246 单元）、
  §1.5 `sec-1-5-units`（344 单元）、§1.6 `sec-1-6-second-d`（389 单元）、
  §1.7 `sec-1-7-lim-cont-diff`（386 单元）、
  §1.8 `sec-1-8-tan-line-approx`（369 单元）、
  §2.1 `sec-2-1-elem-rules`（409 单元）、
  §2.2 `sec-2-2-sin-cos`（294 单元）、
  §2.3 `sec-2-3-prod-quot`（445 单元）、
  §2.4 `sec-2-4-other-trig`（275 单元）**整节译毕**：
  `apply` 报 `ready`，`books/active-calculus-single/zh/index.json` 中该十二节 `review: approved`、`blank 0`、`residual 0`。
- 发布闸门（`src/library/editions.ts`）要求 `review === 'approved'` 且 `upstream` 指纹一致，
  因此只有整节 0 空白、0 跳过、0 英文残留才会挂出中文版本；十二节均满足。
  §1.6 在补齐 ProTEUS 卡片语句（380 → 389 单元）后才达到该条件。
- 每节译文均按批次写入（`fill`），每批先做 `⟦ ⟧ ⟨ ⟩` 标记计数校验，再做 `sync` 确认
  `carried 4237 / needs retranslation 0 / vanished 0`（§2.4 填入后；本阶段未改转换器与英文树，
  故已发布节的 `upstream` 指纹未失配，`books/editions.lock.json` 无需重新盖章）。
  同一节内英文完全相同的单元复用同一译文（§1.1 中 44 例；§2.2 中 `Hint` 15 次、`Statement` 29 次、
  `Task` 20 次等标签串一律复用同一中文，`Answer`/`Solution`/`Summary`/`Activity`/`Exercise`/`Exploration` 同理）。
  §2.4 的 275 个翻译单元只由 107 个不同英文串构成（`Statement` 27 次、`Exercise` 24 次、
  `Task` 18 次、`Answer`／`Solution` 各 19 次、`Hint` 13 次），
  全部按同一映射复用同一中文，逐串校验标记多重集一致。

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
   复现证据：重导入后数学空位 158 处（`active-calculus-single`）、49 处（`active-calculus-multi`），
   与转换注释 `fillin-math-blank` 的出现次数逐册一致；§1.2 的中文树与英文树的该公式 TeX 逐字节一致。
8. **阅读页中文标题取错**：`scripts/book/translate.mjs` 的 `apply` 按“最深单元先应用”的顺序取第一个
   h1–h6，命中的是预习活动/例题标题（§1.5 曾显示「人口增长」）。改为收集全部标题后取最浅者。
   修正后当时八节标题与 `manifest.json` 英文标题逐一对应（§2.1 译毕后为九节，新增「基本求导法则」）：
   我们如何度量速度？／极限的概念／函数在某一点处的导数／导函数／导数的解读、估计与使用／二阶导数／极限、连续与可导／切线近似。
9. **转换项计数被当成 1**：`source-report.json` 的 `conversionNotes` 是“去重 + 截断到 40 条”的样例，
   按前缀统计会把 693 次 `dropped-dynamic` 记成 1 次，进度文档因此低估残留。
   修复：`pretext-import.py` 另存出现次数 `conversionNoteCounts`，`status-report.py` 改以其为据，
   重导入后 `docs/translation/TRANSLATION_STATUS.json` 的 `pending` 为真实计数。
10. `scripts/book/translate.mjs:status`：未开始翻译的小节在 `zh/index.json` 无记录，单元数被记为 0，
    `active-calculus-multi`、CLP 四册的“待译工作量”因此显示为 0。改为回退到草稿工作清单的单元数。
    本阶段再修一处同类偏差：已写入 `zh/index.json` 的小节仍取上次 `apply` 时的单元数，
    重导入新增单元后分母不变，进度看起来像“没有新工作量”。改为一律以当前工作清单为准
    （`units = drafted(id) || index.units`），修正后 `status` 与 `status-report.py` 的逐册分母完全相同。
11. **容器裸文本永远译不到（本轮修复的主缺陷）**：上游把 ProTEUS 卡片排序活动的题面
    （`<cardsort><match><premise>the tangent line lies below the graph near the point P</premise>`）
    与 `<alert>` 的标签（“Note well”“Note”）直接写成元素的文本节点。
    `pretext.py:node()` 的通用容器分支原先只在“有子节点”时递归，否则退回 `inline()`，
    产出的 `div` 里挂的是裸字符串，而翻译单元只来自 `p`/`h*`/`li`/`caption` 等文本槽，
    于是这些语句既不进工作清单，也不进 `residual` 统计——§1.6 因此在 `380/380` 已填的情况下仍报 `residual=6`，
    且整册无法发布。修复：通用容器分支改为两条确定路径——
    直接文本且子元素全部属于 inline 集合（`INLINE_TAGS`）时包成**一个** `p`（保留文档顺序，
    公式与文字不换位）；否则按文档顺序把首段文本与每个子元素后的尾随文本各存为独立 `p`。
    旧实现里“丢弃裸文本并记 `container-text-dropped`”的临时版本已废弃，重导入后 7 册该注释均为 0。
    复现证据：`active-calculus-single` 新增 116 个单元（§1.6 卡片 9、§1.1 “Note well” 1、§1.4 “Note” 1 等），
    全库应译单元 77,923 → 79,715；`apply sec-1-6-second-d` 报 `389/389 ready`、`residual 0`。
12. **术语英文原名只在“定义处”括注一次**：§1.7 译毕后发现，若按“字面首次出现”给每个术语加括注，
    会撞上同一节内英文原句重复出现的情形（§1.7 有 30 余个单元的英文完全相同，
    如 `The table below gives values of the difference quotient ...` 在 §1.3 出现 4 次），
    同一英文句在不同单元得到不同中文，属译文自相矛盾。
    故规则定为：括注落在**给出该定义的单元**，且该单元的英文在全库唯一；
    重复出现的句子一律保持同一译文。本轮据此在 §1.3 `4.4.1.0.1` 补「可导（differentiable）」、
    §1.4 `5.1.0.3.0` 补「尖点（cusp）」、§1.7 `1.0.2.0`／`4.2`／`4.3`／`4.4.1.1`／`4.11`／`5.4`／`6.3`
    分别补「局部线性（locally linear）」「跳跃（jump）」「单侧（one-sided）」
    「左极限（left-hand limit）」「右极限（right-hand limit）」「空洞（hole）」
    「连续（continuous）」「尖角（sharp corner）」；
    §1.8 据此在 `1.0.0.0`／`5.1`／`2.2.11.1.0`／`6.1.0.1.0` 补
    「切线近似（tangent line approximation）」「局部线性化（local linearization）」
    「点斜式（point-slope form）」「局部线性原理（principle of local linearity）」，
    共四个括注，逐条在全节出现一次。
    同轮把 `sec-1-8` 的小节标题定为「切线近似」而不带括注：该单元同时是
    `zh/index.json` 的 `zhTitle`，会出现在书架、目录与面包屑里，
    括注留在正文定义处更合适（回归测试断言标题不含英文原句）。
    `docs/translation/GLOSSARY.tsv` 相应由 155 行增至 **179 行**（§1.7 新增 17 条），
    §2.1 再增 11 条至 190 行：基本求导法则／常数函数／幂函数法则／求和法则／
    常数倍数法则／记号（notation）／导数的极限定义／自然对数／自然对数的底数／自变量／
    `dy/dx` 音读（「幂函数」「指数函数」「递增」「递减」等已在更早轮次登记，故不重复添加）；
    §2.2 增 10 条至 200 行、§2.3 增 11 条至 211 行；本轮 §2.4 增 14 条至 **225 行**
    （正切函数、余切函数、正割函数、余割函数、基本三角恒等式、阻尼振动、标准位置、
    勾股定理、直角三角形、倒数、奇数倍、英尺每秒每秒、英寸每秒、约去）；
    含此前缺失的「差商 difference quotient」「对应法则 rule」「角点 corner point」「空心点 open circle」等；
    §1.8 新增 7 条「局部线性化 local linearization」「切线近似 tangent line approximation」
    「局部线性近似 local linear approximation」「高估 overestimate」「低估 underestimate」
    「局部线性原理 principle of local linearity」「减速 slowing down」，
    并把「线性化 linearisation」补充为亦作 `linearization`）。
    两处补注需重新 `apply` §1.3、§1.4：两节仍为 `407/407`、`246/246` `ready`，
    因 `upstream` 指纹取自英文源树，中文改动不影响发布状态。
13. **PreTeXt 的标点空元素被转换器整段丢弃**：§1.8 收尾时先按“上游漏标点”记录了三句
    （`is too large the local linearization overshoots`、`Another important question one that …`），
    核对上游后发现是我方缺陷：PreTeXt 把破折号写成空元素 `<mdash/>`，
    `pretext.py:node()` 无对应分支，落入通用容器分支后因“无文本、无子节点”返回 `None`，
    标点因此在读者页面消失。计数口径（可复现，对 `.cache/upstream/<book>/` 下 `*.xml`、`*.ptx`
    统计 `<mdash\b`、`<ndash\b`）：七册合计 `mdash` **1,202** 处、`ndash` **152** 处，
    `active-calculus-single` 为 28 / 16 处；此前草稿写的「1,740」无法由该口径复现，已更正。
    修复：新增 `TYPO` 表（`mdash`→`—`、`ndash`→`–`、`ellipsis`→`…`、`nbsp`→空格、
    `lq`/`rq`→弯引号、`shortrule`→`—`），在 `inline()`、`inline_only()`、`paragraph()`
    三处行内遍历中展开为**文本叶子**，使它留在翻译单元内、不占用 `⟦ ⟧` 标记位。
    重导入 7 册后：`sections / englishWords / formulas / anchors / images / macros` 与
    应译单元总数 79,715 全部不变（只补回标点，不改结构与工作量）；
    `active-calculus-single` 英文树恢复 `—` 26 处、`–` 2 处。
    英文树指纹随之改变，`sync` 精确列出 7 个受影响单元（§1.1 `5.1`、`7.17.1.2.0.2.0`、
    `8.9.1.2.0.2.0`，§1.5 `5.3`，§1.6 `2.6`，§1.8 `5.10.0.7.4.1`、`5.12`）为需重译，
    重填后四节报 `320/320`、`344/344`、`389/389`、`369/369` `ready`、`blank 0`，
    `sync` 回到 `carried 2814 / needs retranslation 0 / vanished 0`；
    本轮据 `verify-editions.mjs` 第 72 行的断言失败（未 `--pin` 时构建即失败）确认
    改动英文树必须显式重新盖章，`--pin` 后共 7 册 `books/editions.lock.json` 的
    `manifest` 指纹更新，不带 `--pin` 复验 exit 0。
    该缺陷同样存在于其余六册尚未翻译的内容中，因此**修复必须在大批量翻译之前完成**，
    否则每补一次标点就要重译一批单元。
14. **§2.1 发布后端到端哨兵常量失效（我方用例问题，非产品缺陷）**：
    `tests/e2e/calculus.spec.ts` 用 `const untranslated = 'sec-2-1-elem-rules'` 指定一个
    “尚未整节译毕”的小节来断言这类页面只提供英文版。§2.1 译毕后该节已有中文版，
    三条同名用例（`chromium-desktop`、`firefox-desktop`、`mobile-chromium` 各一）失败。
    处置：把哨兵改为本册下一个未译节 `sec-2-2-sin-cos`，**断言本身一字未改、未放宽**
    （仍要求该页只有一个 `article[data-edition]` 且为 `en`）；其余用例改用正则匹配
    `简体中文 (n/52)` 而非写死节数，故不受推进影响。
15. **§2.1 的两处措辞规范化**：`其它记号` → `其他记号`（大陆规范用法，`其它` 全库仅此一处，
    连同 `ERRATA.md` 表内一例一并更正）；`It is important to note that` 译作
    「需要特别注意的是」，与已发布各节 `Note well` → 「特别注意」的口径统一，
    不再使用「务必注意」。`d/dx` 的原文音读 `dee-y dee-x` 按原文保留拉丁字母，
    属读音而非未译正文，回归用例对此显式断言只出现一次。

回归测试：`tests/universalia-integration.test.ts` 新增「carries every fill-in blank of the imported calculus
text into both reader editions」、「keeps a blank written inside a formula identical in both reader editions」
、「turns text written directly inside an upstream container into translatable prose」
与「publishes a section on the terms it defines, with the English original alongside」（断言 §1.7 中英两版 `fillin` 数量相等、
中文树内不存在连续三个以上英文词、九个术语括注全部命中）
、「glosses each key term once and keeps the section title free of English」（断言 §1.8 四个术语括注各出现一次、
剔除括注后正文无连续三个英文词、`title.zh` 为纯中文「切线近似」、渲染页不含 `The tangent line approximation`
与 `is concave down there`、中英两版 `fillin` 数量相等）
、「publishes the elementary derivative rules with Chinese headings and single glosses」（断言 §2.1 中英两版
块类型计数逐项相同且 `<math>` 非零、`求和法则（Sum Rule）`／`常数倍数法则（Constant Multiple Rule）`／
`几个关键记号（notation）` 三个括注各出现一次、剔除括注后无连续三个英文词、音读 `dee-y dee-x` 只出现一次、
`title.zh` 为纯中文「基本求导法则」、渲染页不含 `Elementary derivative rules`／`The Sum Rule`／
`Applying the power rule`／`Some Key Notation`）；
`tests/e2e/calculus.spec.ts` 新增「fill-in blanks survive the import and the translation, and the reading
title is the section heading」。

### 3.3 书架与检索实测

- 新增端到端用例 `tests/e2e/calculus.spec.ts`（4 条 × `chromium-desktop`/`firefox-desktop`/`mobile-chromium` = 12 条全绿）：
  书架中文可用度标记、整节中文版本渲染（`article[data-edition=zh]`、KaTeX `<math>` > 100、无解析错误）、
  **中文全文检索**命中译文锚点、**TeX 公式检索**（`\lim_{x \to a}`）、书名范围检索、
  双语对照页无重复 `id`、**填空空位在中英两版数量一致且阅读标题为节标题**、
  以及**未整节译毕的小节仍以英文呈现**（不得用半中半英冒充）。
- 断言不写死已译节数：书架标记用 `简体中文 (n/52)` 正则，随翻译推进仍成立。
- §1.8 成品页实测（`dist/zh-CN/texts/active-calculus-single/sec-1-8-tan-line-approx/index.html`，
  350,678 字节）：`data-edition="zh"` 1 处、`data-edition="en"` 0 处、`<math>` 770 个（与该节
  数学环境数一致）、`katex-error` 0、四个术语括注各出现 1 次、`⟦ ⟧ ⟨ ⟩` 泄漏 0、
  `The tangent line approximation`／`is concave down there`／`is too large — the local linearization overshoots`
  等英文原句各 0 次。同页含 `—` 9 处（含本轮恢复的破折号）。
  另三节的恢复标点同样实测在页：`sec-1-1-vel` 3 处、`sec-1-5-units` 5 处、`sec-1-6-second-d` 7 处。
- §2.1 成品页实测（`dist/zh-CN/texts/active-calculus-single/sec-2-1-elem-rules/index.html`，
  405,348 字节）：`data-edition="zh"` 1 处、`data-edition="en"` 0 处、`<math>` 730 个（与该节
  数学环境数一致，且与英文版 `<math>` 730、`<img>` 2 逐项相等）、`katex-error` 0、`⟦ ⟧ ⟨ ⟩` 泄漏 0、
  三个术语括注各出现 1 次、`Elementary derivative rules`／`The Sum Rule`／`Applying the power rule`／
  `Some Key Notation`／`Note well` 各 0 次、`dee-y dee-x` 1 次（`d/dx` 的原文音读）、`—` 5 处。
  书架页 `dist/zh-CN/library/index.html` 该册标记已随发布更新为 `简体中文 (9/52)`，
  且「基本求导法则」出现在书架条目中。
- §2.4 成品页实测（`dist/zh-CN/texts/active-calculus-single/sec-2-4-other-trig/index.html`，
  263,522 字节）：`<math>` 363 个、`<img>` 1 个、`<details>` 54 个，与英文版同页逐项相等；
  `mjx-merror`／`katex-parse-error` 0、`⟦ ⟧ ⟨ ⟩` 泄漏 0、公式后紧跟中文标点前无空格（` 。` 0 处）。
  正文含 `正切` 11、`余切` 11、`正割` 9、`余割` 7、`商法则` 22、`基本三角恒等式` 5 处；
  六个术语括注各出现 1 次；页内 `<article>` 中除该六处括注外仅剩数学标注文本里的拉丁字母序列，
  无整句英文残留。块计数（中文树 `div/@kind` 与 `<details>`）：`statement` 27、`exercise` 24、
  `task` 18、`hint` 13、`answer` 19、`solution` 19、`worksheet` 4、`introduction` 4、`exploration` 3、
  `activity` 3、`x-assemblage` 2、`objectives` 1。
  书架页该册标记更新为 `简体中文 (12/52)`，「其他三角函数的导数」出现在书架条目中。

### 3.4 检索与来源核验

- **中文全文检索已打通**：`scripts/book/verify-editions.mjs` 的 `prose(n,label)` 在存在 zh 版本时额外索引中文树
  （锚点与英文原文一致）。该文件是单行 JSON 数组、元素为 `[route,title,anchor,kind,text]`，不可按物理行统计。
  两个口径须分开记（口径不同数值差一倍，混用会自相矛盾）：
  **正文（`text`）含中文**的行与**标题（`title`）含中文**的行。
  §1.7 出版后为条目 46,585 / 正文 1,494 / 标题 1,596；§1.8 出版后为
  条目 46,825 / 正文 1,720 / 标题 1,836；§2.1 出版后为
  条目 47,114 / 正文 1,961 / 标题 2,125；§2.2 出版后为
  条目 47,301 / 正文 2,132 / 标题 2,312；§2.3 出版后为
  条目 47,619 / 正文 2,426 / 标题 2,630；§2.4 出版后为
  **条目 47,790 / 正文 2,583 / 标题 2,801**。
  §2.4 自身在索引中占 705 行（`kind=tex` 363 行 + `kind=text` 342 行，其中含中文 157 行），
  本轮条目净增 171、正文含中文净增 157、标题含中文净增 171。
  §2.3 自身在索引中占 1,469 行（`kind=tex` 833 行 + `kind=text` 636 行，其中含中文 294 行），
  当时条目净增 318、正文含中文净增 294、标题含中文净增 318。
  §2.2 自身在索引中占 813 行（`kind=tex` 439 行 + `kind=text` 374 行，其中含中文 171 行、纯英文 203 行），
  本轮条目净增 187、正文含中文净增 171、标题含中文净增 187。
  §2.1 自身在索引中占 1,308 行（`kind=tex` 730 行 + `kind=text` 578 行 = 中文 289 + 英文 289；
  中文行中含中文 241 行，其余为纯公式引用或纯拉丁字母的单元）。
  §1.8 自身在索引中占 1,250 行（`kind=tex` 770 行 + `kind=text` 480 行；480 行正文中
  含中文 226、纯英文 287、中英混排 7——后者是带英文原名括注的译文），逐条带 `sec-1-8-tan-line-approx` 锚点。
  条目净增只有 240（§1.8）与 289（§2.1）而非千余：已整节译毕的小节**同时**索引中英两版正文行（§1.7 为
  542 行正文 = 250 中文 + 306 纯英文 + 6 混排；§2.1 为 578 行 = 289 中文 + 289 英文），未译小节只索引英文行，
  因此发布一节带来的只是中文正文行的增量。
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
- 本阶段改动转换器（3.2 第 11 条）后重新导入 7 册：`node scripts/book/verify-editions.mjs --pin` 重新盖章
  （`books/editions.lock.json` 随之一致），随后不带 `--pin` 复验通过；主线未再推进，
  `git fetch origin main` 仍为 `079db88`，`git rev-list --left-right --count origin/main...HEAD` **左值为 0**
  （`origin/main` 是 HEAD 的祖先，分支可快进推送；右值随本阶段提交数变化，不写入文档以免自指）。
- 交付入口：仓库 `https://github.com/styayur/matsh`，分支 `calc-zh-editions`。
  因本环境无凭据、无法推送，分支对象另以带前置条件的 Git bundle 离线交付，命令固定为
  `git bundle create calc-zh-editions-<head>.bundle origin/main..calc-zh-editions`
  （`git bundle verify` 须报 `is okay`，要求接收方已含 `origin/main@079db88`）；
  bundle 文件名与 SHA-256 随该次交付单独记录（`BUNDLE-SHA256.txt`），不写入分支内文档，避免自指。
  推送与后续发行需用户本人执行（见 `NEXT_TASK.md` T7）。

## 4. 迁移前门禁实测（历史环境，Node `/opt/node/node-v22.23.4-linux-x64/bin`）

| 命令 | 结果 |
| --- | --- |
| `git merge --no-ff origin/main` | 两次均零冲突（`f2587eb` 并入 `5768307`，`cfbc02e` 并入 `079db88`）；此后 `git rev-list --left-right --count origin/main...HEAD` 左值恒为 0（可快进推送） |
| `python3 -B scripts/book/link-audit.py` | 9 册 / 5,951 链接 / 断链 0 / 缺页 0，exit 0 |
| `npm run check` | 257 files，0 errors 0 warnings 0 hints |
| `npm run validate:content` | OK: registry is consistent |
| `npm run gen:coverage` | 仅 `books/active-calculus-single/TRANSLATION_STATUS.json` 变化：本轮 `sec-2-4-other-trig` 由 `0/275 draft` 变为 `275/275 approved residual 0`（words 2,546、formulas 363、anchors 677），整册 `filled 3962 → 4237`、`pct 24.41 → 26.10`、`readySections 11 → 12`、`pendingSections 41 → 40`；同一命令上两轮分别使 `sec-2-3-prod-quot` `0/445 → 445/445`（该节旧条目停留在 §1.8 标点修复前的 `428 单元 / residual 230`，因从未重新 `apply`，属陈旧统计而非单元丢失）、`sec-2-2-sin-cos` `0/294 → 294/294` |
| `node --experimental-strip-types scripts/book/formula-check.mjs` | 9 册全部 `failures=0`，`all formulas typeset cleanly` |
| `python3 -B scripts/book/pretext-import.py books/<id>/source.json --write`（7 册全量重导入） | 零失败；本轮因 `TYPO` 修复重导入，`sections / englishWords / formulas / anchors / images / macros` 与应译单元总数 79,715 逐项不变；`fillin` 空格保留 27 / 23 个正文节点、158 / 49 处数学空位；`container-text-dropped` 仍为 0；`--pin` 重新盖章后不带 `--pin` 复验通过 |
| `node scripts/book/translate.mjs sync <book>` | 本轮只同步 `active-calculus-single`：`needs retranslation 0 / vanished 0`，carried 4,237（`status` 报 `units=4237/16234 ready=12`）。另六册 `carried 0`（尚无译文）亦复跑确认 `needs retranslation 0 / vanished 0`，但该操作会把这些草稿的 `source` 指纹刷新到当前英文树（153 个文件的纯指纹变动，与本轮翻译无关），已 `git checkout --` 还原，留待单独的整理批次处理 |
| `npm run test` | 40 文件 / **553 passed**（本轮新增 §2.4 回归用例，未删改既有用例） |
| `npm run build` | exit 0；1,976 页（页数不因整节译毕而增减：中文页对全部小节本就存在，本轮变化是该页改为中文正文）；Book pages 222，broken local links 0，assets 3,412，largest gzip 104538 |
| `node scripts/book/verify-editions.mjs` | 不带 `--pin`：exit 0；assets 3,412、links **44,924**（§2.1 后 44,912、§2.2 后 44,917、§2.3 后 44,920）、各册 manifest 指纹与锁一致。上一轮因改动英文树（第 3.2 节第 13 条）用 `--pin` 重新盖章；本轮只动中文树与文档，英文树未变，无需重新盖章 |
| `npx playwright test --project=chromium-desktop --project=firefox-desktop --project=mobile-chromium --workers=3` | **222 passed / 0 failed / 6 skipped**（含 `tests/e2e/calculus.spec.ts` 12 条）。上一轮该套首轮曾 **3 条失败**（同一用例在三个 project 各一），原因是 §2.1 译毕后 `untranslated` 哨兵指向已发布的小节，属我方用例常量过期而非产品缺陷；当时改哨兵为 `sec-2-2-sin-cos` 后单跑 12 条全绿（断言未放宽，见第 3.2 节第 14 条）。本轮 §2.4 译毕后先把哨兵改为 `sec-2-5-chain`，整套一次通过（4.0 m），未出现同类失败。上一轮记录的 `mobile-chromium › tests/e2e/unified.spec.ts` 综合检索 30.5 s 触发 30 s 上限的并发抖动本轮未复现（未调超时、未改用例） |
| `npx playwright test --project=webkit-desktop` | **未能运行**：沙箱缺 GTK/Graphene/libevent/libopus/gstreamer/libavif/libmanette 等系统库（见 `ERRATA.md` 第 5 节） |
| 干净环境复建 | 未执行（须先固定 TeX Live 组件与 Node ≥ 22.23.4，见 `NEXT_TASK.md`） |

### 4.1 迁移审计复跑（2027-01-02，HEAD `15fcf79`，仅中文树与文档变动）

上表数值在同一天为封装迁移包而整体复跑一次，逐项一致：`link-audit.py` 9 册 / 5,951 链接 / 断链 0 /
缺页 0；`formula-check.mjs` 9 册 `failures=0`；`npm run check` 257 files / 0 errors；
`npm run validate:content` OK；`npm run test` 40 文件 / 553 passed；`npm run build` exit 0 / 1,976 页 /
assets 3,412；`verify-editions.mjs`（不带 `--pin`）exit 0 / links 44,924；`npx playwright test`
三 project **222 passed / 6 skipped / 0 failed**（4.3 m，76 条 × 3）；`gen:coverage` 无内容变化。
本轮唯一的提交前改动是下列文档更正：第 3.1 节空格缺陷数值 3,125 / 67 → **4,468 单元 / 3,670 去重串 /
已写中文并去空格 74 单元**（`ERRATA.md`、`NEXT_TASK.md` T3 附复测命令）、CLP Problem Book 习题数与源侧
对平并定位三处被注释的 `<exercise>`（第 2 节）、第 5 节第 4 条的已译单元数由旧快照 3,961 更正为
**4,237 / 79,715**。`gh` 未登录与无凭据的状态亦于本轮重新实测：读 `git ls-remote origin` exit 0，
写 `GIT_TERMINAL_PROMPT=0 git push --dry-run origin calc-zh-editions` exit 128（`could not read Username`），
远端不存在 `calc-zh-editions` 分支，因此**无 PR、无 Pages 部署、无 Release**，各册仍为 `RELEASE_BLOCKED`。

## 5. 阻断（不掩饰）

1. **整册发行条件未满足**：本次已从远端恢复分支，并创建真实 Draft PR `styayur/matsh#44`，
   认证与 PR 写入不再阻断；每节通过完整门禁后按用户授权提交、快进推送并更新该 PR。
   各册仍为 `RELEASE_BLOCKED`，翻译状态为 `TRANSLATION_IN_PROGRESS`。
   分支推送与 Draft PR 不等同于合并、生产部署或 Release；后三项尚未执行。
2. **`webkit-desktop` 无法运行**（系统库缺失）。
3. **`vector-calculus` 未导入**：需新增 LaTeX→节点树转换器与 GFDL 合规处理。
4. **全量自然语言翻译未完成**：全库 79,715 个应译单元中，已整节译毕并通过 `apply` 写回中文树的是
   `active-calculus-single` 的前 20 节（§1.1–§1.8、§2.1–§2.7、§3.1–§3.5），合计 7,043 个登记单元（占全库 8.83%；
   `status-report.py` 的保守口径为 7,042 个 `TRANSLATED`，差额为 §1.5 的 `WeBWorK` 同形专有名词）。
   该册其余 32 个单元段（含 `frontmatter` 105 单元）共 9,191 个单元仍为空白，
   按保守口径计作 `PENDING` 9,192；其余六册 63,481 个单元全部 `PENDING`（9,192 + 63,481 = 72,673
   = 79,715 − 7,042，与 `docs/translation/TRANSLATION_STATUS.json` 的 `totals` 一致）。
   产生命令：`node scripts/book/translate.mjs status active-calculus-single`
   （→ `sections=52 units=7043/16234 ready=20`）、
   `python3 -B -c "import json;d=json.load(open('books/active-calculus-single/TRANSLATION_STATUS.json'));s=d['sections'];print(len(s),d['pendingSections'],sum(x['units'] for x in s if x['review']!='approved'))"`
   （→ `52 32 9191`）、`python3 -B -c "import json;d=json.load(open('docs/translation/TRANSLATION_STATUS.json'));print(d['totals']['translationUnits'],d['totals']['translatedUnits'])"`（→ `79715 7042`）。
   计数口径须注意两点：①「应译单元」取各册 `books/<id>/drafts/*.json` 的工作清单之和
   （实测 prelude 6,683、ac-single 16,234、ac-multi 14,364、clp-1 11,743、clp-2 13,533、clp-3 9,362、clp-4 7,796，
   合计 79,715），②`node scripts/book/translate.mjs status <book>` 读的是 `books/<id>/zh/index.json`，
   该册尚无 `zh/index.json` 时（`active-calculus-multi` 实测报 `sections=0 units=0/0 ready=0`）
   该命令不能作为该册进度的依据，只能看 `drafts/` 与 `status-report.py`。
   上一轮此处写作「前 19 节 / 6,644 个登记单元 / 8.33% / 33 个单元段 / 9,590 / `PENDING` 9,591」，
   对应全库未译 73,072；本轮已译增至 7,042，未译随之减至 72,673，减少的 399 恰为 §3.5 一节的单元数。
   更早一轮（`1599a45` 之前）此处曾滞留为「39 个单元段 / 11,616 个单元 / `PENDING` 11,617」，
   该组数值出自提交 `d8007b4`（§2.5 一轮，`readySections=13 / pendingSections=39`），
   核查命令 `git log --format=%h -20 calc-zh-editions -- books/active-calculus-single/TRANSLATION_STATUS.json`。
5. **人工审校未开始**：`LANGUAGE_REVIEWED` 与 `MATH_REVIEWED` 均为 0；不宣称等同人类专家校勘。
6. **填空空位是静态排版，不是交互判分**：正文 `class="fillin"` 空位与公式内
   `\underline{\hspace{Nex}}` 只还原原题的作答位置，不接收输入、不判分；上游对应的
   WeBWorK 在线作业（仅服务器端 提示 372 / 396 条等）不在本仓库求值，须在阅读页明示，见 `NEXT_TASK.md` T3。

## 6. 续作入口

```sh
export PATH=/root/.npm/_npx/361c55be1121897e/node_modules/node/bin:$PATH   # 本次环境 Node 22.23.4
node scripts/book/translate.mjs status <book>                 # 单元进度
node scripts/book/translate.mjs worklist <book> <section>     # 取某节待译单元
node scripts/book/translate.mjs fill <book> <section> && \
  node scripts/book/translate.mjs apply <book> <section>      # 写回 zh 树
python3 -B scripts/book/fill-from-table.py <book> <section> TABLE.json OUT.tsv
  # TABLE.json 以单元 id 为键；fill-from-table 负责覆盖完整性与 ⟦ ⟧ ⟨ ⟩ 计数校验，
  # 生成的 OUT.tsv 再喂给 `translate.mjs fill`。术语括注须写进这张表，否则重跑 fill 会被覆盖。
python3 -B scripts/book/pretext-import.py books/<id>/source.json --write   # 仅在改动转换器后重导入
python3 -B scripts/book/link-audit.py
node --experimental-strip-types scripts/book/formula-check.mjs
npm run check && npm run validate:content && npm run test && npm run build
node scripts/book/verify-editions.mjs --pin   # 仅改动英文树/转换器后需要；纯中文改动不带 --pin
LINKS=... FORMULAS=... CHECK=... VALIDATE=... UNIT=... BUILD=... E2E=... python3 -B scripts/book/status-report.py
```

注意：`translate.mjs worklist <book>`（不带 section）会重建全部草稿，禁止用于增量推进。
