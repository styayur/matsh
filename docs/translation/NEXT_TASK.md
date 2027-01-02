# 下一步任务（NEXT_TASK）

按优先级排列；每条给出验收命令。凡因环境或授权无法执行的，如实标注 `BLOCKED` 并写明所需输入。

## T1 全量自然语言翻译（7 册，72,673 单元待译）

已完成 7,042 单元（保守口径；册内登记 7,043，含 1 个专有名词单元 `WeBWorK`），
即 `active-calculus-single` §1.1–§1.8、§2.1–§2.7、§3.1–§3.5 共二十节整节译毕并 `review: approved`。
待译数由 `python3 -B -c "import json;d=json.load(open('docs/translation/TRANSLATION_STATUS.json'));print(d['totals']['translationUnits']-d['totals']['translatedUnits'])"`
得出（`79715 - 7042 = 72673`）。
以节为批次推进，每批后跑完整门禁，立即提交、快进推送并更新 Draft PR `styayur/matsh#44`。
本次直接从远端检查点恢复，不再导入 bundle；基线复测见 `PROGRESS.md` 顶部。

```sh
export PATH=/root/.npm/_npx/361c55be1121897e/node_modules/node/bin:$PATH   # 本次环境 Node 22.23.4
node scripts/book/translate.mjs dump <book> <section> > /tmp/w.tsv     # 待译单元（id<TAB>英文）
# 逐单元翻译写成 TABLE.json（键为单元 id；块标签按 GLOSSARY.tsv 取值）
python3 -B scripts/book/fill-from-table.py <book> <section> TABLE.json /tmp/f.tsv
node scripts/book/translate.mjs fill <book> <section> < /tmp/f.tsv
node scripts/book/translate.mjs apply <book> <section>                 # 须报 <n>/<n> ready
node scripts/book/translate.mjs sync <book>                            # 须报 needs retranslation 0 vanished 0
python3 -B scripts/book/link-audit.py
node --experimental-strip-types scripts/book/formula-check.mjs
npm run check && npm run validate:content && npm run test && npm run build
node scripts/book/verify-editions.mjs            # 仅当改动英文树/转换器时才加 --pin
LINKS=... FORMULAS=... CHECK=... VALIDATE=... UNIT=... BUILD=... E2E=... python3 -B scripts/book/status-report.py
```

`scripts/book/fill-from-table.py` 拒绝两类静默缺陷：整节未覆盖（按 id 列出）与 `⟦ ⟧ ⟨ ⟩` 标记计数不符；
同节内英文完全相同的单元允许复用同一译文，跨节/跨册复用禁止（曾引入 128 条恒等占位）；
术语的英文原名括注只写在**定义处且英文全库唯一**的单元，避免同一英文句出现两种中文（见 `ERRATA.md` 第 6 节）。
禁止：`worklist <book>`（不带 section，会重建全部草稿）；以样章、英文原文或占位符充数；删章提高覆盖率。
建议起始：`active-calculus-single` §3.6 `sec-3-6-applied-opt`（246 单元，`node scripts/book/translate.mjs worklist active-calculus-single sec-3-6-applied-opt` 实跑 → `worklist 1 sections, 246 units; carried 0`）起的剩余章节（`sec-3-6-applied-opt` 246、`sec-4-1-velocity-distance` 392、`sec-4-2-riemann` 375、`sec-4-3-definite-integral` 401、`sec-4-4-ftc` 405，均取自 `books/active-calculus-single/drafts/*.json` 的单元计数；本册待译单元段 32 个、共 9,191 单元，产生命令 `python3 -B -c "import json;d=json.load(open('books/active-calculus-single/TRANSLATION_STATUS.json'));s=d['sections'];print(len(s),d['pendingSections'],sum(x['units'] for x in s if x['review']!='approved'))"`（→ `52 32 9191`））→
`clp-1`…`clp-4` → `active-calculus-multi` → `active-prelude`。
每节译毕后须重建检索索引（`npm run build`）以确认 `dist/<book>-search.json` 中文行随之增加，
并在 e2e 中补一条中文全文检索命中的用例（见 T4）。
索引口径须分写：`entries`、正文（`text` 字段）含中文的行、标题（`title` 字段）含中文的行——
已整节译毕的小节同时索引中英两版正文行，未译小节只有英文行，故“条目净增”远小于该节行数。
§3.5 后实测：条目 **49,701**（§3.4 后 49,382）、正文含中文 **4,239**（3,989）、标题含中文 **4,712**（4,393）；
§3.5 自身占 1,581 行（`tex` 943 + `text` 638，其中含中文 250），净增条目 319、正文含中文净增 250、标题含中文净增 319；
§3.4 后实测：条目 **49,382**（§3.3 后 49,175）、正文含中文 **3,989**（3,790）、标题含中文 **4,393**（4,186）；
§3.4 自身占 1,211 行（`tex` 797 + `text` 414，其中含中文 199），净增条目 207、正文含中文净增 199、标题含中文净增 207；
§3.3 后实测：条目 **49,175**（§3.2 后 48,883）、正文含中文 **3,790**（3,502）、标题含中文 **4,186**（3,894）；
§3.3 自身占 1,776 行（`tex` 1,192 + `text` 584，其中含中文 288），净增条目 292、正文含中文净增 288、标题含中文净增 292；
§3.2 后实测：条目 **48,883**（§3.1 后 48,674）、正文含中文 **3,502**（3,326）、标题含中文 **3,894**（3,685）；
§3.2 自身占 1,182 行（`tex` 764 + `text` 418，其中含中文 176），净增条目 209、正文含中文净增 176、标题含中文净增 209；
§3.1 后实测：条目 **48,674**（§2.7 后 48,484）、正文含中文 **3,326**（3,145）、标题含中文 **3,685**（3,495）；
§3.1 自身占 941 行（`tex` 561 + `text` 380，其中含中文 181），净增条目 190、正文含中文净增 181、标题含中文净增 190；
§2.7 后实测：条目 48,484（§2.6 后 48,325）、正文含中文 3,145（3,007）、标题含中文 3,495（3,336）；
§2.7 自身占 912 行（`tex` 594 + `text` 318，其中含中文 138），净增条目 159、正文含中文净增 138。
§2.6 曾实测：条目 48,325（§2.5 后 48,068）、正文含中文 3,007（2,805）、标题含中文 3,336（3,079）；
§2.6 自身占 1,090 行（`tex` 576 + `text` 514，其中含中文 202），净增条目 257、正文含中文净增 202。
§2.5 曾占 1,207 行（`tex` 651 + `text` 556，其中含中文 222），净增条目 278、正文含中文净增 222。
产生命令：解析 `dist/active-calculus-single-search.json` 为数组，计 `len(rows)`、
`sum(bool(re.search(r'[\u4e00-\u9fff]', r[4])) for r in rows)` 与对 `r[1]` 的同类计数；
节内筛选 `sec-2-5-chain in r[0]`，`Counter(r[3] for r in section)` 分别计 `tex` / `text`。
发布新节后须同步改 `tests/e2e/calculus.spec.ts` 的 `untranslated` 哨兵常量，
否则“未整节译毕的小节仍以英文呈现”用例会因该节已有中文版而失败（断言本身不要放宽）。


## T2 `vector-calculus`（Michael Corral）导入与 GFDL 合规 — `BLOCKED`（需实现）

源在 `.cache/upstream/calc3book-src/`（`calc3book.tex`、`calc3book-chapter1..4.tex`、
`calc3book-preface.tex`、`calc3book-appendix{a,b,c}.tex`、`appc1.tex`、`appc2.tex`、`gnupdl.tex`、
`calc3book.bib`、`fig*.mp`、`fig*.eps`），`\documentclass[letterpaper,11pt,titlepage,openany,twoside]{scrbook}`，
GFDL 1.2 声明位于 `\lowertitleback`，参考 PDF `/data/upstream/vc.pdf`。

1. 新建 `books/vector-calculus/source.json` 与 LaTeX→节点树转换器（`scripts/book/latex-import.py`），须覆盖：
   `\chapter/\section/\subsection`、`\statedefn{label}{}`、`\statethm`、`\statecor`、`\statecomment`、
   `\stateexmp`、`\startexercises`、`\probs{A}` + `\begin{enumerate}[\bfseries 1.]`、`\suspend`/`\resume`、
   `\figvec{...}`（`mpost` 可用，`.mp` → PNG）、`\includegraphics{fig1.1.1.0}`、`\input{fig168}`（EPS）、
   自定义宏 `\Real{2}`、`\Dotprod`、`\clockint`。
2. 选型对比 `pandoc`（`/usr/bin/pandoc` 可用）与自写转换器，以“数学环境完整、习题与解答一一对应、锚点稳定”为准；未验证前不得声称可用。
3. GFDL 五项落实：标注修改版本、标题页保留作者与版权、变更历史、许可证全文随册分发、提供透明副本（源文件与成品）。
4. 接入书架与既有闸门：`pretext-import` 等价的入口、`link-audit`、`formula-check`、`npm run build`、`verify-editions --pin`。

## T3 残余结构问题

- `active-calculus-multi/S-app-conics` 空 `xml:id` → `unresolved-xref: 1`；修复后 `python3 -B scripts/book/link-audit.py` 须仍为 0 断链且 `source-report.json` 不再出现该 note。
- 复核 `dropped-dynamic`（722）、`dropped-static`（722）、`dropped-interactive`（6）、`dropped-program`（10）：
  逐类给出处置说明（不实现 DoenetML 求值的决策已在 `ERRATA.md` 第 4 节记录），不得静默丢弃。
- WeBWorK（上游 1,947 题）文本缺失须在读者页面可见地说明。
- 填空空格已停止丢失（`ERRATA.md` 第 3 节 11–12 条）：正文 `fillin` 节点 27 / 23 个、数学空位 158 / 49 处。
  后续须复核两点：一是空位宽度换算（`ch` 与 `ex`）在 PDF 与窄屏下的排版；二是这些空位为静态呈现，
  不得包装成可交互判分功能。
- 容器裸文本已停止丢失（`ERRATA.md` 第 3 节 16 条）：ProTEUS 卡片题面与 `<alert>` 标签现为可译单元，
  后续各册翻译须覆盖这些新增单元（全库应译单元 77,923 → 79,715）；
  卡片排序、配对一类的上游活动在本译本仍为**静态呈现**，不得声称为可交互判分组件。
- **行内元素后多出一个空格**（`ERRATA.md` 第 3.1 节）：`<q>`/`<m>` 之后紧跟句末标点时，转换器在英文树里写成
  `⟦n⟧ .`，全部草稿共 **4,468** 个单元 / 去重 **3,670** 个英文串（迁移审计 2027-01-02 重测：
  `active-calculus-single` 83、`active-calculus-multi` 94、`active-prelude` 2、`clp-1` 850、
  `clp-2` 1,323、`clp-3` 1,277、`clp-4` 839；旧记录 3,125 / 67 为按旧草稿快照与去重口径所得）。
  复测命令：
  ```sh
  python3 -B -c "
  import json,glob,re,collections
  pat=re.compile(r'\u27e6\d+\u27e7\s+[.,;:!?]'); u=collections.Counter(); q=collections.defaultdict(set)
  for f in glob.glob('books/*/drafts/*.json'):
      b=f.split('/')[1]
      for it in json.load(open(f,encoding='utf-8')).get('units',[]):
          e=it.get('en') or ''
          if pat.search(e): u[b]+=1; q[b].add(e)
  print(dict(u), sum(u.values())); print({k:len(v) for k,v in q.items()}, len(set().union(*q.values())))
  "
  ```
  现仅在中文译文里删除该空格（已修
  `sec-1-5-units` 的 `5.13.0.3.1.1`、`sec-2-3-prod-quot` 的 `4.3.7.0`，以及 §2.4 的
  `sec-2-4-other-trig` `2.4.1.0`–`2.4.1.3` 四个单元——§2.4 写入译文时即按该规则处理，
  回归用例断言中文树任何文本节点都不出现「空格 + 。／；／，」）。修根须改英文树：改后须重新 `apply`
  全部已发布节并 `verify-editions.mjs --pin` 重新盖章，作为独立批次处理，不得与翻译批次混做。
- 标点空元素已停止丢失（`ERRATA.md` 第 3 节 18 条）：PreTeXt 的 `<mdash/>`、`<ndash/>`、
  `<ellipsis/>`、`<nbsp/>`、`<lq/>`、`<rq/>`、`<shortrule/>` 现由 `pretext.py:TYPO` 展开为文本叶子，
  七册重导入后应译单元总数仍为 79,715，`active-calculus-single` 恢复 `—` 26 处、`–` 2 处。
  后续须复核：`shortrule`（CLP 用作答案横线）在中文页以 `—` 呈现是否会被误读为减号，
  必要时改为专用占位样式；`sq`、`degree`、`dollar`、`percent` 等标签尚未判定语义，未纳入 `TYPO`。
  **改英文树必须 `verify-editions.mjs --pin` 重新盖章**：不带 `--pin` 时 `npm run build`
  会在 `scripts/book/verify-editions.mjs:72` 的指纹断言处失败（本轮实测）。
- 上游正文的文字与标记缺陷（拼写 `continus`、语法 `does not exists`、`proteus-1-7.xml:65` 缺 `<m>`、
  `<xref>` 文字仅为 “Section”、`act-1-8-3.xml:350` 的 `ande`、`ez-1-8*.xml` 的 `toward toward`）
  已按原文语义照实译出并登记于 `ERRATA.md` 第 3.1 节；
  是否向上游提交勘误属对外可见动作，需用户授权后另行处理，本仓库不擅自“修正”原书。

## T4 书架与检索集成实测（P4/M2/M3）

在本地 `npm run build` 产物上实测并记录：书架条目、教材目录、`Ctrl+K`/`Cmd+K` 搜索、
中文全文检索、TeX 公式检索、教材范围筛选、页面锚点跳转、返回书架导航、双语对齐、离线阅读入口。
验收：`npx playwright test --project=chromium-desktop --project=firefox-desktop --project=mobile-chromium --workers=3` 全绿，且新增用例覆盖上述入口；不得削弱既有断言。
CLP 四册 Problem Books 关联对应教材，不新增书架条目。

## T5 交付物（P5/M5）

每册输出：在线简体中文 HTML、可打印中文 PDF、可编辑中文源文件、离线 HTML ZIP、中英术语表、
章节对应表、版权来源说明、勘误表、`SHA256SUMS`；技术可行时加 EPUB 3
（可复用 `scripts/book/package_reader.py`）。
PDF/EPUB 受阻不得阻塞已合格的在线 HTML 与离线 ZIP。

## T6 独立校勘与干净环境复建（M6）

- 六轮独立校勘：语言、数学术语、公式结构、习题答案一致性、图注与引用、版式。逐轮记录改动与未决项；
  单元状态推进至 `LANGUAGE_REVIEWED`/`MATH_REVIEWED` 仅在有真实审校证据时。
- 干净环境复建：把 TeX Live 组件清单与 Node ≥ 22.23.4 写入仓库文档/CI，从空目录复跑 `pretext-import → build → verify-editions`。

## T7 发行与部署（M6/P7）— `RELEASE_BLOCKED`（整册验收未完成）

本次用户已授权施工提交、快进推送与真实 Draft PR；已直接从
`origin/calc-zh-editions@92ed8a6dc906b678db6725be5b5bb1a8b4c6b4db` 恢复。
`gh auth status` 与分支 dry-run 均 exit 0，真实 Draft PR `styayur/matsh#44` 已创建并核验 `OPEN / isDraft=true`。
不再导入 bundle，不输出任何凭据，不推送 main、不 force/rebase、不绕过保护。
后续每节完整门禁通过后提交、快进推送并更新该 PR；不得把推送成功当成整册发行完成。

当前未合并、未部署、未创建正式 Release；各册仍为 `RELEASE_BLOCKED`，翻译状态为
`TRANSLATION_IN_PROGRESS`。完成整册验收、合规与独立复建后再进行合并、发行与生产部署，
涉及共享状态的动作须在用户授权范围内执行。

```sh
git push origin calc-zh-editions
gh pr edit 44 --repo styayur/matsh --body-file /tmp/matsh-pr-body.md
gh pr view 44 --repo styayur/matsh --json number,isDraft,state,baseRefName,headRefName,headRefOid
```

发行时的硬性标注（每册、每附件）：
“非官方简体中文译本，采用人工智能辅助翻译及校勘，未经原作者或独立人类数学专家全面审定”；
教材资源走 Matsh 独立标签 + 附件，不抢占应用 Latest、不无故改应用版本号；
发行后须匿名回下载全部附件并校验 `SHA256SUMS`，再更新各册 `TRANSLATION_STATUS.json` 至 `RELEASED_VERIFIED`
或 `RELEASED_WITH_LIMITATIONS`（依据复验结果，不得凭推送成功直接判定）。

## T8 环境限制披露

`webkit-desktop` 无法在本沙箱运行（缺系统库）；在 CI 或具备依赖的环境中补跑后再更新 `QA_REPORT.json`。
