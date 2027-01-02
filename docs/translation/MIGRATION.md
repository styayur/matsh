# 迁移交接（MATSH 微积分中文译本 · 施工状态快照与恢复说明）

生成日期：2027-01-02（UTC）。本文件是**交接用快照**，不是进度台账的替代品：
逐项进度见 `PROGRESS.md`，逐条缺陷见 `ERRATA.md`，下一阶段任务见 `NEXT_TASK.md`，
可执行提示词见 `CONTINUATION_PROMPT.md`。本文件中每一个数字都在生成当天由仓库内命令实测得到，
未复核的历史数值一律标注为「旧值/已废弃」。

> 新环境恢复说明（2027-01-02）：用户已推送 `calc-zh-editions`；本次直接从
> `origin/calc-zh-editions` 恢复，并实查远端及本地检查点均为
> `92ed8a6dc906b678db6725be5b5bb1a8b4c6b4db`。不再导入 bundle。
> 当前认证、门禁、PR 与续作结果以 `PROGRESS.md` 的“本次续作”节为准；
> 本快照有关无凭据、远端分支不存在的描述仅适用于旧环境。
> 第 8 节保留原始基线用于对照，不用新结果改写旧基线。

## 1. 交付形态与状态口径

- 唯一正式阅读平台：`https://styayur.github.io/matsh/zh-CN/library/`。不新建仓库、不建独立教材站、不重设计 Matsh。
- 教材资源经 Matsh 自身的 GitHub Releases 以独立标签 + 附件分发，不抢占应用 `Latest`、不无故改应用版本号。
- 本环境（生成快照的沙箱）**没有任何 GitHub 凭据**：`gh` 未登录、无 `GITHUB_TOKEN` / `GH_TOKEN`、无
  credential helper、无 `~/.git-credentials`、`/run/secrets` 不存在。实测：读 `git ls-remote origin` exit 0，
  写 `GIT_TERMINAL_PROMPT=0 git push --dry-run origin calc-zh-editions` exit 128（`could not read Username`），
  且 `git ls-remote --heads origin calc-zh-editions` 返回空。因此**远端没有该分支、没有 PR、没有部署、没有 Release**，
  全部译本的最终状态只能是 `TRANSLATION_IN_PROGRESS` + 发行 `RELEASE_BLOCKED`。
- 状态四档必须严格区分：**翻译草稿**（`drafts/*.json` 已填但未 `apply`）→ **已校勘译文**（`zh/index.json` 中
  `review: "approved"` 且 `blank 0 / skipped 0 / residual 0`）→ **可发布版本**（通过 `verify-editions.mjs` 与全套门禁）→
  **正式发行版本**（Release 标签 + 附件 + 匿名线上复验）。当前只有 `active-calculus-single` 前 12 节达到第二、三档；
  第四档为 0。
- 单元状态取值：`PENDING / TRANSLATED / LANGUAGE_REVIEWED / MATH_REVIEWED / BUILT / VERIFIED / BLOCKED`。
  当前 `LANGUAGE_REVIEWED` 与 `MATH_REVIEWED` 均为 **0**（无人工审校，也不得宣称有）。

## 2. Git 事实（生成快照时）

| 项 | 值 |
| --- | --- |
| 仓库 | `https://github.com/styayur/matsh`（沙箱路径 `/data/matsh`） |
| 工作分支 | `calc-zh-editions` |
| 本阶段最终 HEAD | 交接文档所在提交（仓库约定不把分支前沿写进文档，见提交 `d1881dc`；实际值 = 交付的 bundle 文件名 `calc-zh-editions-<head>.bundle` 中的 `<head>`）。最近的翻译提交是 `15fcf79`（§2.4 译毕），其后是 `876f4e1`（审计数值更正） |
| 远端基线 | `origin/main` = `079db88` |
| 领先 / 落后 | `git rev-list --left-right --count origin/main...HEAD` 左值恒为 **0**（可快进推送、无冲突）；右值 = 分支上的提交数 |
| 历史中的合并 | `f2587eb`（并入 `5768307`）、`cfbc02e`（并入 `079db88`） |
| 提交数 | 20 到 `876f4e1` 为止（最早 `bb434b4` 导入八册 → `65864d2` TeX 图 → `2fd3678` 内部引用 → `f1ee9ff` → `df2e989` 四节发布 → `09f6410` 填空 → `e635208` 容器裸文本 → `37aa76c` §1.8 → `f2ee893` §1.7 → `d1881dc`/`f08c779` 文档 → `df948fe` §2.1 → `21ff131` §2.2 → `86dab8b` §2.3 → `15fcf79` §2.4 → `876f4e1` 审计数值更正）；本文件与 `CONTINUATION_PROMPT.md` 的交接提交再 +1，准确值以 `git rev-list --count origin/main..HEAD` 为准 |
| 工作树 | 提交后干净（`git status --porcelain` 空） |

## 3. 迁移包内容与校验

包名 `matsh-calc-zh-<head>.zip`，内部结构：

```
bundle/calc-zh-editions-<head>.bundle     # 全部未推送提交（含两次 merge），唯一的历史载体
upstream/upstream-sources.tar.gz          # 七册上游源 + 三册 publication（.cache/upstream 被 .gitignore 忽略，必须随包交付）
upstream/vc.pdf                           # Corral《Vector Calculus》正式 PDF（GFDL 透明副本 / 参考件，2,707,451 字节）
repo/docs/translation/**                   # PROGRESS / ERRATA / NEXT_TASK / GLOSSARY.tsv / SOURCE_MANIFEST.json /
                                           # TRANSLATION_STATUS.json / QA_REPORT.json / MIGRATION.md / CONTINUATION_PROMPT.md
repo/books/active-calculus-single/**       # en/*.json、zh/index.json、drafts/*.json、TRANSLATION_STATUS.json、source.json
repo/books/editions.lock.json
repo/books/<其余六册>/...                    # 如已存在
repo/scripts/book/**                        # 导入、翻译、审计、发行工具
repo/tests/**                               # 单元与 e2e 用例（含 calculus.spec.ts、universalia-integration.test.ts）
repo/{package.json,package-lock.json,astro.config.mjs,tsconfig.json,playwright.config.ts,.gitignore}
PACKAGE-MANIFEST.txt                        # 打包口径、包含/排除理由
SHA256SUMS.txt                              # 逐文件 SHA-256（含 upstream 包）
```

- **不使用** `git format-patch`：`origin/main..calc-zh-editions` 生成的补丁集约 324 MB（提交内含导入的上游
  `public/texts` 资产），bundle 只需 37 MB 左右且保留合并拓扑。bundle 是唯一历史载体。
- `upstream/upstream-sources.tar.gz` 解压后直接放进仓库根的 `.cache/upstream/`，内含顶层目录
  `ac-single`、`ac-vector`（= Active Calculus **Multivariable**）、`ac-prep`、`CLP1`…`CLP4`、
  `calc3book-src`、`calc3-src.tar.gz`，其中 `ac-*` 三册各带 `source/` 与 `publication/`；
  总计 6,125 个条目（6,023 个文件 + 102 个目录）、**65,974,276 字节**，
  SHA-256 `9a59759c55a298afa878e6b99ec4658b1ca9004bc4502543e194fb756b114501`。
  该 tar 与 Git HEAD 无关，只要上游内容漂移就不再适用，须重新打包并更新哈希。
  `upstream/vc.pdf` 的 SHA-256 为 `73c899d67fec43c2b7748780300a74f0184b43543d5730a27d21ff6a5167d1aa`。
- 包内**不含**任何令牌、Cookie、密码、`~/.git-credentials`、`.env` 或私钥；打包后须用
  `grep -rniE "ghp_|github_pat_|x-oauth|BEGIN .*PRIVATE KEY|password=|token="` 复查（唯一命中应是
  `node_modules` 之外的文档措辞，若有则删除后重打包）。
- 包内不含 `node_modules/`、`dist/`、`.astro/`、`.cache/`、`test-results/`、`playwright-report/`。
- 最终 zip 的实际字节数与 SHA-256 以随包 `SHA256SUMS.txt` 和交付消息为准（本文件不写死，避免自指哈希）。
- 已交付过的上一版（对应 `15fcf79`）：bundle 37,349,508 字节
  `f2601dcdb3026be360798e4ee20c705c189771a08c2cd7a17a950cfd3000dd23`；zip 41,509,582 字节
  `de8e36a9dd04b11c5e3c20036b49c0c7838e3383f6544ffccbbd46654e56cdd2`。**这两个值只描述旧包**，与新 HEAD 的包不同。

## 4. 在新 Session 恢复工程的准确命令

```sh
# H = 本阶段最终 HEAD 的短哈希，等于交付的 bundle 文件名 calc-zh-editions-<H>.bundle 中的 <H>
# （仓库约定不把分支前沿写进文档，见提交 d1881dc；此处以交付消息给出的值为准）
H=<见交付消息>
unzip -q matsh-calc-zh-$H.zip -d matsh-zh && cd matsh-zh/repo

# 1) 校验包内容未被改动
sha256sum -c SHA256SUMS.txt

# 2) 用 bundle 建分支：先克隆已有 main 的仓库，再取 bundle 内的历史
#    （若新 Session 已 clone 了 styayur/matsh，直接跳到步骤 3）
git clone https://github.com/styayur/matsh.git ../matsh-git && cd ../matsh-git
git fetch ../matsh-zh/bundle/calc-zh-editions-$H.bundle \
  refs/heads/calc-zh-editions:refs/heads/calc-zh-editions
git bundle verify ../matsh-zh/bundle/calc-zh-editions-$H.bundle   # 必须打印 "is okay"

# 3) 切到交接分支并核对状态
git checkout calc-zh-editions
git rev-parse HEAD                                   # 期望等于 $H
git rev-list --left-right --count origin/main...HEAD # 期望 0   <本文档 §2 的提交数>
git status --porcelain                               # 期望为空

# 4) 还原上游缓存（重导入 / 重新盖章时需要；.cache 不在 Git 内）
mkdir -p .cache/upstream
tar -xzf ../matsh-zh/upstream/upstream-sources.tar.gz -C .cache/upstream
tar -tzf ../matsh-zh/upstream/upstream-sources.tar.gz | sha256sum   # 列表指纹，防包内容被改动
ls .cache/upstream   # ac-single ac-vector ac-prep CLP1 CLP2 CLP3 CLP4 calc3book-src calc3-src.tar.gz

# 5) 依赖与基线（沙箱内 Node 需 ≥ 22.23.4；本快照用的是 /opt/node 下该版本）
export PATH=/opt/node/node-v22.23.4-linux-x64/bin:$PATH
npm ci
npm run check && npm run validate:content && npm run test && npm run build
node scripts/book/verify-editions.mjs                # 不带 --pin：纯校验
npx playwright test --project=chromium-desktop --project=firefox-desktop --project=mobile-chromium --workers=3
python3 -B scripts/book/link-audit.py
node --experimental-strip-types scripts/book/formula-check.mjs

# 6) 推送并开 Draft PR（需要用户在该 Session 完成 GitHub 认证）
git push -u origin calc-zh-editions
# 先写 /tmp/pr-body.md：范围、许可证、AI 辅助声明、已通过门禁、未通过项（人工审校 / 干净环境复建 / webkit）
gh pr create --draft --base main --head calc-zh-editions \
  --title "Simplified-Chinese editions of eight open calculus texts (AI-assisted, unreviewed)" \
  --body-file /tmp/pr-body.md
```

`verify-editions.mjs` **必须**在 `npm run build` 之后单独运行，否则 `:76` 的
`assert.deepEqual(entry.chapters, sections)` 会给出假失败（`dist/` 缺失）。
这些门禁命令会重写 `books/<id>/TRANSLATION_STATUS.json` 的 `generated` 时间戳；若 `git diff` 只剩时间戳，
提交前 `git checkout --` 还原，不要把纯时间戳噪声写进历史。

## 5. 架构、数据格式与工具链

```
books/<id>/
  source.json            # 上游元数据：id/name/author/version/license/url/terms/revision/sourceDir/main/
                         #   assetDirs/notice/macroFiles；sourceDir 指向 .cache/upstream/<...>
  en/<section>.json      # 英文节点树（PreTeXt → 数组化树）+ upstream 内容指纹
  zh/index.json          # 已发布中文树：按章节聚合，每节含 review（draft|approved）与 units
  drafts/<section>.json  # 待译清单：[{id, en, zh, ...}]，由 worklist 生成、fill 写回
  TRANSLATION_STATUS.json# gen:coverage 生成（本节标题、units/filled/pct/review/residual）
  source-report.json     # 导入期的未解决转换项计数（conversionNoteCounts）
books/editions.lock.json # 每册 manifest 指纹 + pages/formulas/images/linkedImages 计数
docs/translation/        # 台账（PROGRESS / TRANSLATION_STATUS / SOURCE_MANIFEST / GLOSSARY.tsv / QA_REPORT /
                         #   ERRATA / NEXT_TASK / MIGRATION / CONTINUATION_PROMPT）
scripts/book/            # pretext.py, pretext-import.py, translate.mjs, fill-from-table.py,
                         #   status-report.py, link-audit.py, formula-check.mjs, verify-editions.mjs,
                         #   audit.mjs / compare.mjs / editions.mjs / import.mjs / recheck.mjs / texrender.py ...
src/library/editions.ts  # 发行闸门：:44 —— translations[key].review==='approved' && entry.upstream===chapter.upstream
```

- 占位符约定：行内公式/图片等以 `⟦n⟧`（`\u27e6`/`\u27e7`）标记，其它不可译片段用 `⟨ ⟩`；
  `fill-from-table.py` 校验逐单元标记计数一致，`apply` 前必须 `blank 0 / skipped 0 / residual 0`。
- 表格 `t*-byid.json` 是**权威**：`fill-from-table.py` 会用它覆盖 `OUT.tsv`，直接改 `OUT.tsv` 再重跑 fill 会丢失编辑。
- `LINKS` 环境变量给 `status-report.py` 的 `gates.internalLinks` 时必须是 JSON（`{"links":N,"broken":0}`）。
- `translate.mjs worklist <book>`（不带 section）会重建**全部**草稿，禁止用于增量推进；增量只写
  `worklist <book> <section>`。
- 节点树遍历坑：树根是节点列表；属性字典之后才是子节点，故须从第 3 项起取字符串；判定属性字典要先
  `isinstance(n[0], str)`；文档内做字符串替换前先 `assert s.count(a) == 1`。
- 教材页容器是 `<article>`（e2e/解析脚本据此定位），不是 `<main>`。
- 改英文树或转换器后：必须对**全部已发布节**重新 `apply`，再 `verify-editions.mjs --pin` 重新盖章；
  纯中文改动不需要 `--pin`。`src/library/editions.ts:44` 的指纹一致是发布前提，缺章会在构建期抛错。

## 6. 规范

- **术语**：优先全国科学技术名词审定委员会与中国大陆主流教材；重要术语**首次出现**在定义它的那个单元
  括注英文原名一次，且该单元英文须在全库唯一（用 `grep -c` 于 `drafts/*.json` 先证唯一）；重复英文句必须同译；
  小节 `zhTitle` 不带括注。`docs/translation/GLOSSARY.tsv` 当前 **225 行 / 224 条**。
- **公式**：`⟦n⟧` 位置可换位但不得增删、不得改写 TeX；`formula-check.mjs` 9 册 `failures=0` 是硬门禁。
- **插图**：一律使用上游原图（含 `fig*.mp`/`fig*.eps` 经 `texrender.py` 编译出的 TeX 图源）；
  **禁止**用生成式图片代替精确数学图形；`linkedImages` 计数在锁文件中跟踪。
- **中文文体**：简体中文标点；标点前不得有空格（转换器会在 `<q>`/`<m>` 与句末标点之间插入空格，
  译文侧必须删除）；不得残留未经说明的英文正文；`<details>` 折叠块数量与英文版逐项相等。
- **许可**：Active 三册按实际版次 CC BY-SA 4.0；CLP 四册 CC BY-NC-SA 4.0；Michael Corral《Vector Calculus》
  为 GFDL 1.2 —— 若发行须落实「修改版本声明、标题页保留作者、变更历史、许可全文、透明副本」五项。
  不同授权正文不得混编，也不得把教材内容整体纳入 Matsh 的 MIT。
- **强制声明**（每册发行页与 Release 都要出现）：
  「非官方简体中文译本，采用人工智能辅助翻译及校勘，未经原作者或独立人类数学专家全面审定。」

## 7. 进度台账（`docs/translation/SOURCE_MANIFEST.json` + `TRANSLATION_STATUS.json`，2027-01-02 实测）

来源与许可（`books/<id>/source.json` 实测；`revision` 是导入时记录的上游版本标识）：

| id | 原书及版次 | 作者 | 来源 | 许可证 | 中文书名 |
| --- | --- | --- | --- | --- | --- |
| `active-prelude` | Active Prelude to Calculus（2026-12-24） | Matthew Boelkins | https://activecalculus.org/prelude/ | CC BY-SA 4.0 | 微积分先行活动 |
| `active-calculus-single` | Active Calculus – Single Variable, 2e | Matthew Boelkins | https://activecalculus.org/single/ | CC BY-SA 4.0 | 活性微积分：一元函数（第二版） |
| `active-calculus-multi` | Active Calculus – Multivariable, 2e | Matthew Boelkins, Matthew Austin | https://activecalculus.org/multi/ | CC BY-SA 4.0 | 活性微积分：多元函数（第二版） |
| `clp-1` | CLP-1 Differential Calculus, 2026 | Joel Feldman, Andrew Rechnitzer, Elyse Yeager | https://personal.math.ubc.ca/~CLP/CLP1/ | CC BY-NC-SA 4.0 | CLP-1 微分学 |
| `clp-2` | CLP-2 Integral Calculus, 2026 | 同上 | https://personal.math.ubc.ca/~CLP/CLP2/ | CC BY-NC-SA 4.0 | CLP-2 积分学 |
| `clp-3` | CLP-3 Multivariable Calculus, 2026 | 同上 | https://personal.math.ubc.ca/~CLP/CLP3/ | CC BY-NC-SA 4.0 | CLP-3 多元微积分 |
| `clp-4` | CLP-4 Vector Calculus, 2026 | 同上 | https://personal.math.ubc.ca/~CLP/CLP4/ | CC BY-NC-SA 4.0 | CLP-4 向量微积分 |
| `vector-calculus` | Vector Calculus（**未导入**） | Michael Corral | GFDL 源 `/data/upstream/vc.pdf`、`.cache/upstream/calc3book-src/` | GFDL 1.2 | 向量微积分 |

七册 `revision` 依次为 `29cbc73ba3db`、`72afd3cd90ea`、`c372dbc3c9a8`、`9f0295936d39`、`d84ac1a86f71`、
`f42be00f849d`、`6743bab1648c`；重导入前须核对上游是否漂移，漂移会触发已发布节的指纹失配。

| 册 | 节 | 应译单元 | 已译 | 英文词 | 数学环境 | 图片 | 习题 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `active-calculus-single` | 52 | 16,234 | **4,237（12 节 approved）** | 240,038 | 33,698 | 328（节点 610） | 1,374 |
| `active-calculus-multi` | 52 | 14,364 | 0 | 227,119 | 22,599 | 81（节点 111） | 1,004 |
| `active-prelude` | 31 | 6,683 | 0 | 94,309 | 13,644 | 213 | 232 |
| `clp-1` | 47 | 11,743 | 0 | 149,124 | 20,299 | 506（节点 574） | 695 |
| `clp-2` | 32 | 13,533 | 0 | 181,487 | 23,632 | 538（节点 579） | 737 |
| `clp-3` | 32 | 9,362 | 0 | 129,006 | 24,257 | 788（节点 908） | 497 |
| `clp-4` | 34 | 7,796 | 0 | 107,910 | 19,151 | 507（节点 565） | 410 |
| **合计（7 册已导入）** | 280 | **79,715** | **4,237** | 1,128,993 | 157,280 | 2,961 | 4,949 |

- 已发布的 12 节（§ 号 / id / 单元数 / `zhTitle`）：
  `sec-1-1-vel` 320 我们如何度量速度？、`sec-1-2-lim` 353 极限的概念、`sec-1-3-derivative-pt` 407 函数在某一点处的导数、
  `sec-1-4-derivative-fxn` 246 导函数、`sec-1-5-units` 344 导数的解读、估计与使用、`sec-1-6-second-d` 389 二阶导数、
  `sec-1-7-lim-cont-diff` 386 极限、连续与可导、`sec-1-8-tan-line-approx` 369 切线近似、`sec-2-1-elem-rules` 409 基本求导法则、
  `sec-2-2-sin-cos` 294 正弦函数与余弦函数、`sec-2-3-prod-quot` 445 乘积法则与商法则、`sec-2-4-other-trig` 275 其他三角函数的导数。
- `books/*/zh/index.json` 目前只存在于 `active-calculus-single` 与 `active-prelude`；其余五册只有 `drafts/`（从未 `apply`）。
  `active-prelude` 的 `index.json` 单元合计 6,646 与草稿 6,683 差 37（陈旧条目 + 多出的 `activities-answers`），
  **复核一律以 `status` 子命令与草稿为准**。
- CLP 四册 Problem Book 的 Questions/Hints/Answers/Solutions 随正文内联导入，习题数已与上游逐册对平：
  695 / 737 / 497 / 410（源侧须先剥离 XML 注释，见 `PROGRESS.md` 第 2 节）。
- **第 8 册 `vector-calculus` 尚未导入**：`books/vector-calculus` 不存在，`SOURCE_MANIFEST.json` 亦无该条目。
  其 GFDL 源已随包交付：`.cache/upstream/calc3book-src/`（2.7 MB，`calc3book.tex`、`calc3book-chapter1..4.tex`、
  `calc3book-preface.tex`、`appendix{a,b,c}.tex`、`appc1,2.tex`、`gnupdl.tex`、`calc3book.bib`、`fig*.mp`、`fig*.eps`）。
  注意 `.cache/upstream/ac-vector` 是 Active Calculus **Multivariable**，不是 Corral —— 别按目录名猜。

## 8. 门禁基线（本 HEAD 复跑，全部通过）

| 命令 | 结果 |
| --- | --- |
| `python3 -B scripts/book/link-audit.py` | 9 册 / 5,951 链接 / 断链 0 / 缺页 0，exit 0 |
| `node --experimental-strip-types scripts/book/formula-check.mjs` | 9 册 `failures=0` |
| `npm run check` | 257 files，0 errors |
| `npm run validate:content` | OK: registry is consistent（78 chapter ids） |
| `npm run test` | 40 文件 / **553 passed**（未删改、未放宽既有用例） |
| `npm run build` | exit 0；1,976 页 / Book pages 222 / 断链 0 / assets 3,412 / largest gzip 104538 |
| `node scripts/book/verify-editions.mjs`（不带 `--pin`） | exit 0；assets 3,412、links **44,924** |
| `npx playwright test`（chromium-desktop + firefox-desktop + mobile-chromium，76 条 × 3） | **222 passed / 6 skipped / 0 failed**（4.3 m） |
| `npx playwright test --project=webkit-desktop` | **无法运行**：沙箱缺 GTK/Graphene 等系统库（`ERRATA.md` 第 5 节），不得记为通过 |
| 干净环境复建（`cleanRoomRebuild`） | `null`（未执行） |
| 人工审校（`humanCollation`） | `null`（未执行） |

## 9. 已知缺陷、技术债务与失败尝试（不得当作已完成）

1. 转换器在 `<q>`/`<m>` 与后续句末标点之间插入空格：全草稿 **4,468 个单元 / 去重 3,670 串**，
   已写中文并去空格的 **74** 个单元全在 `active-calculus-single`；根修要动英文树，之后须重新 `apply` 全部已发布节并 `--pin`。
   旧记录 3,125 / 67 已废弃。
2. 上游正文自身缺陷按原样翻译并在 `ERRATA.md` 逐条登记（如 §2.4 的 `instanateous`、主谓不一致等），不改英文树、不隐瞒。
3. 活动（卡片排序、配对）在本译本为**静态呈现**，不得称为可交互判分组件；填空空位同样只还原作答位置、不判分；
   WeBWorK 在线作业不在本仓库求值，须在阅读页明示。
4. `active-calculus-single` 尚有 40 个单元段 / 11,997 单元未译（含 `frontmatter` 105）；其余六册 63,481 单元未开始。
5. `vector-calculus` 需要先写 LaTeX → 节点树转换器（现有 `pretext.py` 只吃 PreTeXt XML/PTX），外加 GFDL 五项合规。
6. `mobile-chromium › tests/e2e/unified.spec.ts` 的综合检索曾有一次 30.5 s 逼近 30 s 上限的并发抖动，
   两轮未复现；未调超时、未改用例。后续若复现须按产品/并发问题另行诊断，不得直接提高超时掩盖。
7. 曾失败的做法（勿重复）：把 e2e 的 `untranslated` 哨兵指向已发布小节会导致 3 条失败（现为
   `sec-2-5-chain`，`tests/e2e/calculus.spec.ts:10-11`）；`git format-patch` 交付历史（324 MB）；
   只匹配 `<exercise>` 统计习题（CLP-1 误得 368）；把门禁命令产生的时间戳噪声提交进历史。

## 10. 下一断点（严格按此顺序，不要重复已译内容）

1. `active-calculus-single` §2.5 `sec-2-5-chain`（381 单元）—— 链式法则，**从这里开始**。
2. 其后依次：`sec-2-6-inverse` 347、`sec-2-7-implicit` 260、§3.1 348、§3.2 314、§3.3 433、§3.4 324、
   §3.5 399、§3.6 246、§4.1 392、§4.2 375 …… 直至该册 52 节 + `frontmatter` 全部译毕。
3. 每节流程：`worklist` → 逐单元翻译（写 `t*-byid.json` 表格 + 术语括注）→ `fill-from-table.py` →
   `translate.mjs fill` → `apply`（必须 `N/N ready`、`residual 0`）→ `zh/index.json` 置 `review: "approved"` →
   `sync` → `gen:coverage` → 五项门禁 + `verify-editions` → 更新 `GLOSSARY.tsv`/`PROGRESS.md`/`QA_REPORT.json` →
   **提交并推送，同步更新 Draft PR**。
4. 断点每推进一节都要移动 e2e 哨兵 `untranslated`（指向下一个未整节译毕的小节），并新增该节的结构对等回归用例。
5. 该册完成后按 `NEXT_TASK.md` 的顺序推进其余可独立执行的教材（CLP 四册 → `active-calculus-multi` →
   `active-prelude` → `vector-calculus` 导入 + GFDL 处理）。**某一册受阻时继续其他册，不得整体停摆。**

## 11. 需要用户操作 / 风险

- 需用户在新 Session 完成：GitHub 认证（推送与 Draft PR 写入）、Pages/Actions 部署确认、
  Release 标签与附件创建、匿名线上复验。本环境一律无法执行。
- 若新 Session 缺少 `.cache/upstream`（本包已随附），重跑 `pretext-import.py --write` 可能因上游内容漂移导致
  已发布节的 `upstream` 指纹失配，进而需要 `--pin` 重新盖章；请勿在未核对差异的情况下批量重导入。
- 覆盖率、公式完整率等**结构指标不等于数学正确率**；报告时不得包装成准确率，不得虚构人工审校或授权背书。
