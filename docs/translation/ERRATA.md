# 勘误与源文件校勘记录（微积分教材译本）

本文件记录**导入与结构校勘阶段**实际发现并处理的问题。所有计数由仓库内命令重新生成，
不是人工估计：

```sh
python3 -B scripts/book/pretext-import.py books/<id>/source.json --write   # 重写 books/<id>/{en,source-report.json}
python3 -B scripts/book/link-audit.py                                     # 内部引用审计
LINKS=... FORMULAS=... CHECK=... VALIDATE=... UNIT=... BUILD=... E2E=... \
python3 -B scripts/book/status-report.py                                  # 重写 TRANSLATION_STATUS.json / QA_REPORT.json
```

> 重要限定：本文件所述“校勘”全部为**自动结构校勘**（可解析性、引用可达性、公式可排版性）。
> 人类数学专家审校尚未开始，因此结构指标不得解读为数学正确率，
> 全部译文均标注“非官方简体中文译本，采用人工智能辅助翻译及校勘，
> 未经原作者或独立人类数学专家全面审定”。

## 1. 上游源文件中的 TeX 缺陷（已修正）

七册共记录 **1,781** 条原文→发布文本改动，保存在 `books/<id>/en/<section>.json` 的
`changes` 数组（元素为 `[before, after]`，超过 180 字符截断），逐条可回溯到章节文件。
一条公式可同时命中多条规则，故下表计数之和大于 1,781。

| 规则（`scripts/book/pretext.py`） | 命中数 | 问题与处理 |
| --- | ---: | --- |
| `katexify`：`\amp` → `&` | 1,007 | 上游在 `align` 环境中写 `\amp` 以绕过 PreTeXt 校验；KaTeX 不识别该控制序列。示例 `active-calculus-multi/c-vvf-classic-calc-approach`：`f \amp\approx \frac{f(a+h)-f(a)}{h}` → `f &\approx \frac{f(a+h)-f(a)}{h}`。 |
| 正文裸 `$` → `\$` | 283 | 金额被 KaTeX 当作数学定界符，导致整段错位。示例 `active-calculus-multi/s-mv-functions`：`A(1000,7) = $1,419.07` → `= \$1,419.07`。 |
| `hoist`：`\text{}`/`\fbox{}` 内数学提升 | 221 | 上游把数学写进散文组（`\text{for any $a \gt 0$}`、`\fbox{x \gt 0}`），KaTeX 按文本渲染会原样显示控制序列；拆为 `文本 + 数学` 两段。示例 `clp-1/app-highschool`。 |
| `tags`：`\tag{...}` → `\qquad\text{(}\text{X}\text{)}` | 201 | KaTeX 的 `\tag` 在 display 中只允许出现一次且需文本模式；CLP 在一则解答内多次使用 `\tag{E1}`、`\tag{$*$}`、`\tag{$\dagger$}`。改为行尾可见括号标签，保留原标记内容。示例 `clp-1/app-root-finding`。 |
| 行尾裸反斜杠清理 | 199 | 源文件行尾遗留 `\`（被解析成未闭合控制空格）。反复裁剪奇数长度尾部反斜杠串。集中于 `clp-3`（58）、`clp-4`（52）。 |
| `balance`：`\left`/`\right` 配平 | 142 | 上游偶发不成对定界符（跨 `&` 或 `\\`）。按栈补配，不误伤 `\rightarrow`。`active-calculus-multi` 61、`active-calculus-single` 28。 |
| `roots`：`\root n \of{}` → `\sqrt[n]{}` | 83 | 纯 TeX 习语，KaTeX 不支持；操作数按参数扫描而非固定花括号深度（`clp-1/sec-2-11`：`-\root{3}\of{\frac{y_0}{x_0}}` → `-\sqrt[3]{\frac{y_0}{x_0}}`）。 |
| 其他等价重写（空格、花括号、宏展开） | 105 | 见各册 `changes`。 |
| `colours`：xcolor 混合色 → 十六进制 | 2 | `\textcolor{orange!40!black}{…}`（`clp-2/sec-subs`）→ `\textcolor{#996300}{…}`。KaTeX 无 xcolor 混色模型。 |
| `buildrels`：`\buildrel x \over =` → `\mathrel{\genfrac{}{}{0pt}{}{x}{=}}` | 2 | `\buildrel` 未定义于 KaTeX（`clp-3/sec-vectors`）。 |
| `squeeze`：剥离 `\html@mathml{A}{B}`、`\mathchoice` 冗余分支 | 宏层 | 出现在册级宏定义（`clp` 记号宏、`Active Calculus` 的 `\vnabla`）而非单条公式，计入 `source-report.json` 的 `macros`。 |

分册改动数：`active-prelude` 12、`active-calculus-single` 208、`active-calculus-multi` 464、
`clp-1` 315、`clp-2` 401、`clp-3` 260、`clp-4` 121。

## 2. 上游 LaTeX 包缺陷（导入时绕过，未改上游）

| 位置 | 现象 | 处理 |
| --- | --- | --- |
| `active-calculus-multi` 的 `activities.sty` | `activitySolution` 环境重复定义 | 导入器按首次定义取用，不重复展开。 |
| `clp` 各册 `clp_boxes_theorems.sty` | 环境参数跨 `%` 注释行，宏扫描截断 | 注释行按 TeX 规则吞掉行尾后重新扫描。 |
| `calc3book`/CLP 使用的旧内核 | 无 `\lt`、`\gt`（由 `amssymb`/`unicode-math` 提供） | 在导入宏表中映射为 `<`、`>`。 |
| `<latex-image>` 内含 CDATA | 直接注入页面会破坏 XML/HTML 结构 | 提取为独立 TeX 图片并用 `mpost`/`pdflatex` 编译成 PNG（见 `scripts/book` 图片编译记录）。 |
| `active-calculus-multi/ez-S_mv_Linearization.ptx:173` | 公式串中出现孤立的 `\2`（残缺控制序列） | `texFix` 裁剪后该行参与公式检查；未虚构补全。 |

## 3. 结构校勘已修复的渲染缺陷（本仓库转换器的缺陷，非上游）

这些是转换器的错误，已修正并复测：

1. **`\xml:id` 丢失导致脚注断链** — `node()` 的 `fn` 分支原先不登记锚点，CLP 脚注交叉引用失效。改为 `anchor('fn', …)`。
2. **嵌套块被吞** — `<p>` 中嵌套 `<fact>`/`<theorem>`/`<example>`/`<callout>`/列表/表格时，整块内容此前被压成一段。改为拆分为兄弟块（必要时包 `div(kind=flow)`）。恢复后 `active-calculus-multi` 英文词数 +3,935。
3. **表格整体丢弃** — PreTeXt 的 `<table><tabular><row>` 结构此前找不到 `row` 而整表丢弃；改为 `el.findall('row') or el/tabular/row`，并输出 `<caption>` 与表格锚点。恢复后 `active-prelude` 公式 12,837→13,644，`active-calculus-single` 32,287→33,698。
4. **空 `<webwork/>` 造成页面正文过短** — 行文中它是名词（“all non-WeBWorK exercises”），现按 `NOMEN` 转词。
5. **无题干的活动/习题块** — 需要服务端求解的块保留标题并插入 `kind=server-only` 占位说明（中英双语文案见 `src/library/render-edition.ts`），不再静默丢失。
6. **`<url>` 协议过滤过严** — `scripts/book/pretext.py` 的 `node()` 在 `url` 分支只接受 `https://`，
   静默丢弃 57 个 `http://` 链接与 1 个无协议主机名。改为接受 `https?|mailto`，无协议主机名补 `https://`，
   与渲染层 `src/library/render-edition.ts:52` 的白名单一致。修复后需重建全部英文树与版本锁指纹。
7. **inline 包装器内的段落不成翻译单元** — `scripts/book/translate.mjs:serialise()` 进入 `<details>`、脚注等
   inline 包装器时把 `units` 置空，包装器内的段落永远不会被翻译（表现为中文页面上的英文残留）。
   改为沿链下传 `units`/`walk`，绝对路径由新参数 `here` 逐层拼接。修复后应译单元 77,003 → **77,923**
   （prelude +31、ac-single +59、ac-multi +16、clp-1 +194、clp-2 +282、clp-3 +160、clp-4 +178）。
8. **`apply` 的 `blank` 跨节累加** — 整册 `apply` 时 `blank` 在节循环之外汇总，使 `complete` 恒为假，
   已译完的节也永远拿不到 `review: approved`（中文版本不发布）。改为每节重置 `blank` 并新增 `left` 汇总。
9. **`--pin` 与重导入冲突** — `scripts/book/verify-editions.mjs` 原先只记录新册指纹，重导入后
   `expected.manifest` 断言必失败。新增 `restamp`（仅显式 `--pin` 时生效）重记
   manifest/pages/formulas/images/linkedImages 指纹，并输出 `restamped` 清单。
10. **中文版本不得被公式顺序检查误伤** — `scripts/universalia/formula-audit.mjs:verifyRenderedFormulas()`
    新增 `order` 参数；中文版本以 `order=false` 调用（`scripts/book/verify-editions.mjs:136`），
    按 id 配对要求每个公式出现且仅出现一次且 TeX 逐字节相同，只允许顺序变化。
11. **`<fillin>` 填空空格在正文中被静默删除** — 上游 `<fillin characters="N"/>` 无文本，转换后是空 inline
    节点，又被 `scripts/book/pretext-import.py:clean()` 的“清空空元素”逻辑删掉，作答位置整体消失。
    表现为 §1.5 的活动读作“该汽车已行驶 miles 时的瞬时变化率”（数量与单位被吞）。
    修复：`scripts/book/pretext.py:node()` 新增 `fillin` 分支返回 `['fillin',{'kind':'fillin','characters':N}]`
    并记 `fillin-blank`；`clean()` 的 `protected` 判定纳入 `fillin`。
    渲染：`src/library/render-edition.ts` 输出 `class="fillin"`（`role="textbox"`、`aria-label="填空处"`、
    `width:Nch`），`src/library/editions.ts` 的 `Attributes` 增 `characters?:string`，
    样式位于 `src/pages/[lang]/texts/[book]/[chapter].astro` 的 `article :global(.fillin)`
    （教材阅读页容器是 `<article>`，早期写在 `src/styles/reader.css` 的 `.book-body` 作用域内不生效）。
    修复后保留正文空格：`active-calculus-single` 27 个、`active-prelude` 23 个节点。
12. **`<fillin>` 在数学环境内仍被丢弃** — 上游该元素多数写在 `<mrow>`/`<md>` 内
    （`active-calculus-single/source/exercises/ez-8-1.xml:660`：`f'(x) \amp= <fillin characters="10"/>`），
    而 `pretext.py:tex()` 的遍历只拼接节点文本，空元素无痕消失，练习的作答槽位缺失。
    修复：`tex()` 内 `walk()` 为 `fillin` 生成 `\underline{\hspace{<N>ex}}` 并记 `fillin-math-blank`；
    KaTeX 不支持 `ch` 单位，故取“N 个字符宽 = N ex”的换算，且已实测两种下划线空位写法均可排版。
    修复后数学空位：`active-calculus-single` 158 处、`active-calculus-multi` 49 处（上游元素
    208 / 49 个，其余位于未导入的动态/仅服务端内容或按 PreTeXt 的重复包含展开）。
    计数口径订正：本条此前记为 279 / 67 处，原因是统计时把 `books/<id>/en/*.json` 的 `changes`
    字段（源文件校改记录，内含同名 TeX 片段）一并计入，属重复计数；现只数 `math` 节点的 `tex`，
    与导入器注释 `fillin-math-blank` 的出现次数（158 / 49）逐册吻合。
13. **阅读页中文标题不是节标题** — `scripts/book/translate.mjs` 的 `apply` 以“最深单元先应用”的顺序
    取第一个 h1–h6 作为 `zhTitle`，命中的是节内预习活动或例题标题（§1.5 曾显示「人口增长」）。
    改为收集全部标题（含 `depth`、`seq`）后取最浅者。修正后 §1.1–§1.5 与 `manifest.json`
    英文标题逐一对应：我们如何度量速度？／极限的概念／函数在某一点处的导数／导函数／导数的解读、估计与使用。
14. **转换项计数被样例截断误导** — `books/<id>/source-report.json` 的 `conversionNotes` 是
    `sorted(set(...))[:40]`，按前缀统计会把 693 次 `dropped-dynamic` 记为 1 次。
    修复：导入器另存出现次数 `conversionNoteCounts`，`scripts/book/status-report.py` 改以其为 `pending` 依据；
    第 4 节表内数字现取自该字段。
15. **未翻译册的待译工作量显示为 0** — `scripts/book/translate.mjs:status` 只读 `zh/index.json`，
    未 `apply` 过的小节没有条目，单元数记为 0（`active-calculus-multi`、CLP 四册显示 `units=0/0`）。
    改为在无登记时回退到 `drafts/<section>.json` 的单元数；复测七册单元合计 77,923，与
    `docs/translation/TRANSLATION_STATUS.json` 一致。
    订正：该回退只覆盖“完全没有登记”的小节，已经 `apply` 过的小节仍沿用上次登记时的分母，
    重导入新增单元后进度分母不变（`active-calculus-single` 少 105、`active-prelude` 少 39）。
    现改为一律以当前工作清单为分母（`units = drafted(id) || index.units`），
    修正后 `status` 与 `status-report.py` 逐册一致，七册合计 **79,715**。
16. **直接写在容器里的文本永远译不到** — 上游把 ProTEUS 卡片排序活动的题面写成裸文本
    （`source/proteus/proteus-1-6.xml:58`：`<premise> the tangent line lies below the graph near the point P </premise>`），
    把 `<alert>` 的标签写成裸文本（`source/sec-1-1-vel.xml:104`：`<alert>Note well</alert>`，无 `<title>`）；
    `scripts/book/pretext.py:node()` 的通用容器分支只在“有子元素”时递归，否则退回 `inline()`，
    产出的 `div` 直接挂字符串。翻译单元只取自 `p`/`h1`–`h6`/`li`/`caption`/`alt` 等文本槽，
    裸字符串因此既不进工作清单、也不进 `residual` 统计——
    §1.6 在草稿 `380/380` 全部填完的情况下仍报 `residual=6`，整节无法达到发布条件。
    修复分两条路径：容器有直接文本且子元素全属 inline 集合时包成**一个** `p`（保持文档顺序，
    公式与文字不换位）；否则按文档顺序把首段文本与每个子元素之后的尾随文本各存为独立 `p`。
    中途曾出现的“丢弃裸文本并记 `container-text-dropped`”版本已废弃，重导入后 7 册该注释均为 0。
    影响：`active-calculus-single` 新增 116 个可译单元（§1.6 卡片语句 9、§1.1「Note well」1、
    §1.4「Note」1，其余分布在尚未翻译的小节），全库应译单元 77,923 → 79,715；
    `apply sec-1-6-second-d` 现报 `389/389 ready`、`residual 0`。
    回归测试：`tests/universalia-integration.test.ts`
    「turns text written directly inside an upstream container into translatable prose」。
17. **术语括注落在定义处而非字面首次出现处** — 见第 6 节的规则说明；
    该规则使 §1.3 `4.4.1.0.1`、§1.4 `5.1.0.3.0` 与 §1.7 七个单元需要重新 `fill` + `apply`，
    两节仍分别报 `407/407`、`246/246` `ready`。
18. **`<mdash/>` 等标点空元素被整段丢弃** — PreTeXt 用空元素书写标点：`<mdash/>`、`<ndash/>`、
    `<ellipsis/>`、`<nbsp/>`、`<lq/>`、`<rq/>`、`<shortrule/>`。
    `pretext.py:node()` 没有相应分支，落入通用容器分支后因“无文本、无子节点”返回 `None`，
    标点因此从读者页面消失。计数口径（可复现）：对 `.cache/upstream/<book>/` 下全部 `*.xml`、
    `*.ptx` 统计 `re.findall(r'<mdash\b')` 与 `re.findall(r'<ndash\b')`，得
    `active-calculus-single` 28 处 `mdash`、16 处 `ndash`；
    七册合计 **1,202** 处 `mdash`、**152** 处 `ndash`
    （`ac-single` 28/16、`ac-prep` 4/2、`CLP1` 495/71、`CLP2` 420/30、`CLP3` 108/12、
    `CLP4` 133/20、`ac-vector` 14/1）。早期草稿写作「1,740 处 `mdash`」，该数无法由上述口径复现，
    已按实测值更正。
    表现为「`our estimate of <m>f(2.07)</m> is too large <mdash/> the local linearization overshoots`」
    被读成两句粘连，一度被误记为上游文字缺陷。
    修复：新增模块级 `TYPO` 表，在 `inline()`、`inline_only()`、`paragraph()` 三处行内遍历中
    把空的标点元素展开为**文本叶子**（而非节点），使其留在翻译单元内、不占用 `⟦ ⟧` 标记位。
    重新导入 7 册后：`active-calculus-single` 恢复 `—` 26 处、`–` 2 处；
    全书 `sections / words / formulas / anchors / images` 与应译单元总数 79,715 均未变化，
    即修复只补回标点，不改动结构与工作量。英文树指纹随之改变，
    已发布八节中 7 个受影响单元（§1.1 `5.1`、`7.17.1.2.0.2.0`、`8.9.1.2.0.2.0`，
    §1.5 `5.3`，§1.6 `2.6`，§1.8 `5.10.0.7.4.1`、`5.12`）由 `sync` 标记为需重译并重新填写，
    `apply` 后四节仍报 `320/320`、`344/344`、`389/389`、`369/369` `ready`、`blank 0`，
    `sync` 回到 `carried 2814 / needs retranslation 0 / vanished 0`；
    `verify-editions.mjs --pin` 重新盖章后不带 `--pin` 复验通过。

### 3.1 上游正文的文字与标记缺陷（照实译出，不作推断性修正）

- `source/proteus/proteus-1-7.xml:65`：右极限一句写作 `as <m>t</m> gets close to 112`，
  而对应的左极限一句（同文件第 60 行）为 `gets close to <m>112</m>`。上游少了一对 `<m>`，
  112 因此以正文字形出现。译文保留「当 ⟦1⟧ 趋于 112 时的右极限」，既不擅自补数学标记，
  也不改数值语义（112 天正是题干 `after 16 weeks (112 days)` 中的理发当日）。
- `source/exercises/ez-1-7.xml:381`、`source/exercises/ez-1-7-D.xml:327`：
  `the function is not continus at <m>a = -2</m>` — 上游拼写错误（`continus`），语义仍为“不连续”，译文按语义处理，不复制拼写错误。
- `source/activities/act-1-7-1.xml:135`：`\lim_{x \to -2} f(x) does not exists` — 上游语法错误，译文按“不存在”处理。
- `source/sec-1-7-lim-cont-diff.xml:51`、`:70`：交叉引用文字只有 `<xref ref="sec-1-2-lim">Section</xref>`，
  未带节号。译文作「在⟨1⟩该节⟨/1⟩中…」，保留原链接、不补写“§1.2”，以免改变原文所示范围。
- `source/exercises/ez-1-7.xml` 的作图提示保留上游符号：
  `open circles (○) and filled circles (●)` → 「空心点（○）与实心点（●）」。
- `source/activities/act-1-8-3.xml:350`（§1.8 内）：`Since <m>f''(3) = 0.2</m> ande <m>g''(3)=-1</m>` —
  上游把 `and` 误作 `ande`。语义仍是「由于 ⟦1⟧ 且 ⟦3⟧」，译文按语义处理，不复制该拼写错误。
- `source/exercises/ez-1-8.xml:429`、`:464`，`source/exercises/ez-1-8-D.xml:389`、`:424`（§1.8 内）：
  `the object is slowing down as it moves toward toward its starting position` — 上游介词叠写。
  译文作「物体在 ⟦1⟧ 时正朝起始位置运动，且速率在减小（即减速）」，只保留一次方向表述。
- 曾疑为 §1.8 上游缺标点的三句（`is too large the local linearization overshoots`、
  `Another important question one that we study in depth …`）实为**本仓库转换器丢弃
  `<mdash/>` 空元素**所致，上游原文分别带有 `—`（见第 3 节第 18 条），现已修复并重译相应单元。
- `source/exercises/ez-2-2.xml:58`、`source/exercises/ez-2-2-D.xml:47`（§2.2 内）：
  题目标题写作 `Finding and using derivative formulas that involve a trignometric function`，
  `trignometric` 为上游拼写错误（应为 `trigonometric`）。译文作「发现并使用含三角函数的求导法则」，
  按语义处理，不复制拼写错误；回归用例断言中文页不再出现 `trignometric`。
- `source/exercises/ez-2-2.xml:198`、`source/exercises/ez-2-2-D.xml:181`（§2.2 内）：
  `the portfolio's value is decreasing at while the value function is concave down` —
  上游多写一个介词 `at`，句子在此断裂。语义仍为「投资组合的价值正在减少，且价值函数的图像下凹」，
  译文按语义处理，不保留悬空介词。
- `source/exercises/ez-2-2.xml:448`、`:452`（§2.2 内）：显示公式后写作 `</md>..`，
  上游句点叠写。译文以单个中文句号收尾，不复制重复标点。
- `source/exercises/ez-2-2.xml:483`（同 `ez-2-2-D.xml:460`，§2.2 内）：
  前一条显示公式 `</md>` 之后直接以大写 `It suffices …` 起句，上游缺句点。
  译文在对应位置补足「。」（「…似乎 ⟦3⟧ 且 ⟦5⟧。每种情形只需考虑…」），只补句读，不增删语义。
- `source/sec-2-2-sin-cos.xml:127`（§2.2 内）：`careful analysis of the graph of<m>f(x) = 2^x</m>` —
  正文与行内公式之间上游缺空格。译文同样紧邻排版（「仔细分析⟦7⟧的图像」），以免引入原文没有的间隔。
- `source/exercises/ez-2-3.xml:835`、`source/exercises/ez-2-3-D.xml:800`（§2.3 内）：
  `we expect that the car will ues about <m>0.082</m> more liters of fuel per hour` —
  上游把 `use` 误作 `ues`。译文作「每小时大约要多耗 ⟦11⟧ 升燃油」，按语义处理，不复制拼写错误。
- `source/exercises/ez-2-3.xml:388`、`source/exercises/ez-2-3-D.xml:353`（§2.3 内）：
  `For all values of <m>t</m> for which , the product rule applies` —
  `for which` 之后的条件在上游整段缺失，留下悬空逗号。译文作「对所有满足条件的 ⟦1⟧ 值，乘积法则都适用」，
  **不臆测缺失的条件**（该句所在的 (d) 问只讨论分段线性函数 ⟦5⟧ 与 ⟦7⟧，补任何具体条件都是推断）。
- `source/exercises/ez-2-3.xml:744-746`、`source/exercises/ez-2-3-D.xml:709-711`（§2.3 内）：
  `<m>g'(80) = -0.16</m>.` 之后又另起 `kilometers per liter per kilometer per hour.` ——
  上游把一个句子写成两段并叠用句点。译文合为一句「…以及 ⟦2⟧ 千米每升每千米每小时。」，只保留一个句末标点。
- `source/exercises/ez-2-4.xml:161`、`source/exercises/ez-2-4-D.xml:150`（§2.4 内）：
  `feet per second is the instanateous (vertical) velocity of the object` —
  上游把 `instantaneous` 误作 `instanateous`。译文作「英尺每秒就是该物体在 ⟦11⟧ 处的瞬时（竖直）速度」，
  按语义处理，不复制拼写错误；回归用例断言中文页不再出现 `instanateous`。
- `source/activities/act-2-4-3.xml:137`（§2.4 内）：
  `the object's position oscillates in a way that the size of the oscillations decrease` —
  上游主谓不一致（`the size … decrease`，应为 `decreases`）。语义为「振幅不断减小」，
  译文作「它的位置会以振幅不断减小的方式振荡」，不臆测作者另有所指。
- `source/sec-2-4-other-trig.xml:103`（§2.4 内）：
  `Because we know the derivatives of the sine and cosine function` — 应为复数 `functions`。
  译文作「由于我们已知正弦函数与余弦函数的导数」，按语义处理。
- `source/sec-2-5-chain.xml:469`（§2.5 内）：
  `As we gain more experience with differention` — 上游将 `differentiation` 误写为 `differention`。
  译文作「随着求导经验的积累」，不复制拼写错误，不改英文树。
- `source/exercises/ez-2-5.xml:618`、`ez-2-5-D.xml:582`（§2.5 内）：
  水箱习题 (c) 的解答在体积对时间的导数之后写作 `with units <q> feet per hour</q>`；
  体积以立方英尺计、时间以小时计，单位应为立方英尺每小时，而非英尺每小时。
  保留原文单位的译文「英尺每小时」，并在原引用之后加明确的
  「译者注：原文单位如此；此处体积对时间的导数应以立方英尺每小时计。」
  两个重复单元 `8.22.3.1.0.2.0`、`9.12.3.1.0.2.0` 同译；全部 TeX 逐字节保持不变，
  不静默修正原书，也不把上游单位错误包装成译文正确性。新增回归用例验证原单位仍在英文树中、
  两处译者注均可见，且中英文公式多重集完全相同。此为 AI 辅助核对，不声称人类专家审校。
- `source/sec-2-6-inverse.xml:376`（§2.6 内）：
  `and by applying the chain rule applied to the left side` — 上游把 `applied` 重复一次，句子冗余。
  语义即「对左端应用链式法则」，译文作「对左端应用链式法则得 ⟦5⟧」，只说一次，不复制冗余；
  不改英文树。回归用例断言中文页出现「对左端应用链式法则」且不再出现该英文串。
- `source/activities/act-2-6-2.xml:122-126`（§2.6 内）：
  `with legs <m>1</m> and <m>x</m> (so that … the triangle's hypotenuse is <m>\sqrt{1+x^2}</m>, as shown below.` —
  上游左括号 `(so that` 之后没有配对的右括号。译文在括注末尾补足右括号（「…三角形的斜边为 ⟦11⟧），如下图所示。」），
  只补标点，不增删语义与 `⟦⟧` 标记。
- `source/activities/act-2-6-3.xml:127`（§2.6 内）：
  `By two applications of the chain rule (noting particularly that <m>\sin^2(v) = (\sin(v))^2</m>, we have` —
  同一类未闭合括号缺陷。译文作「两次应用链式法则（特别注意 ⟦1⟧），我们得到 ⟦3⟧」，补足右括号。
- `source/activities/act-2-6-2.xml:139`（§2.6 内）：
  `the length of the adjacent leg over the length of they hypotenuse` — 上游把 `the` 误作 `they`。
  语义为「邻边长度比斜边长度」，译文作「一个角的余弦等于该角的邻边长度与斜边长度之比」，
  按语义处理，不复制拼写错误。回归用例断言中文页不再出现 `they hypotenuse`。
- `source/sec-2-6-inverse.xml:538` 与 `:576`（§2.6 内）：
  「for any `x` in the domain of `<m>g'</m>`」与「for any point `x` in the domain of `<m>g'</m>`」——
  反函数求导法则的适用条件通常应指 `g` 的定义域（且要求 `f'(g(x))` 存在且不为零），上游此处写作 `g'`。
  **译文按原样作「对 ⟦3⟧ 定义域内的任意 ⟦1⟧」/「对 ⟦7⟧ 定义域内的任意点 ⟦5⟧」，不擅自改成 `g`**，
  在此登记以免读者误认为译误；`⟦⟧` 标记与 TeX 逐字节保留。
- §2.6 的 `Statement` 标签在本节重复 31 次、`Exercise` 27 次、`Answer` 25 次、`Solution` 25 次、
  `Task` 22 次、`Hint` 17 次，`Activity`/`Exploration` 各 3 次，全部同译
  （题目 / 练习 / 答案 / 解答 / 任务 / 提示 / 活动 / 探究），与既有小节的既有译名一致。
  `PROTEUS exercises` 保留平台名 `PROTEUS`；`⟨…⟩` 强调标记不改。
- §2.6 含 `x-cardsort` 1 个与 `x-match` 7 个静态呈现组件（§2.6 单元 `3.1.1.0` 的拖拽配对）。
  译文保留原文的活动指令（「把它拖到右边与之等价的更简表达式上」），**不声称中文页面可交互判分**。
- `source/activities/act-2-7-2.xml:76`（§2.7 内，另见 `exercises/ez-2-7.xml` 同句）：
  `Because this is a quartic equation (degree 4) equation in <m>y</m>` — 上游把 `equation` 重复一次。
  译文作「由于这是关于 ⟦19⟧ 的四次方程（最高次数为 4）」，只说一次，不复制冗余；括号内的说明保留其释义功能。
  回归用例断言中文不再出现 `a quartic equation`，且 `方程方程` 形态不存在。
- `source/exercises/ez-2-7.xml:263` 与 `source/exercises/ez-2-7-D.xml:224`（§2.7 内两处同句）：
  `Is is apparent from the figure below …` — 系动词 `Is` 重复（应为 `It is`）。
  译文两处同译作「从下面的图形可以清楚看出」，不复制笔误；`⟦⟧` 标记与 TeX 逐字节保留。
- `source/exercises/ez-2-7.xml:369` 与 `source/exercises/ez-2-7-D.xml:312`（§2.7 内两处同句）：
  `Implicit differentiation enables us a different perspective from which to see why the rule … holds` —
  上游漏掉介词 `with`（`enable us a perspective` 不成句）。按语义译「隐函数求导提供了另一个视角，让我们理解……为何成立」，
  两个单元 `6.21.1.1` 与 `7.10.1.1` 英文串完全相同，译文亦相同。
- `source/exercises/ez-2-7.xml:276-277` 与 `ez-2-7-D.xml:235-236`（§2.7 内）：
  `The figure confirms that there are vertical tangent lines at … and <m>(1.1756,-0.379)</m>` 句末缺少句点。
  译文按中文书写补「。」（单元 `6.19.3.5`），只补标点，不增删语义与标记；不改动英文树。
- `source/activities/act-2-7-1.xml:19`（§2.7 内）：
  `Consider the curve defined by the equation …, whose graph is pictured in the following figure` 同样缺少句点，
  而 `act-2-7-2.xml:20` 的同句带句点。译文对 `4.13.0.1.0` 不加句末标点、对 `4.17.0.1.0` 保留「。」，
  即按上游原样差异处理，不统一、不擅改英文树。
- §2.7 的 `Exercise` 标签在本节重复 34 次、`Statement` 23 次、`Solution` 17 次、`Answer` 16 次、
  `Task` 15 次、`Hint` 10 次，`Activity`/`Exploration` 各 3 次、`Example` 1 次，全部同译
  （练习 / 题目 / 解答 / 答案 / 任务 / 提示 / 活动 / 探究 / 例题），与既有小节译名一致；`Summary`→小结、
  `Introduction`→引言、`Footnote`→脚注、`Figure`→图、`Desmos`、`PROTEUS` 保留专名。
- §2.7 引用 `Desmos` 交互窗口 2 处、`server-only`（WeBWorK / PROTEUS）节点 13 个，
  本节不含 `x-cardsort` / `x-match`。中文页面仅静态呈现这些指令与题目文本，
  **不声称拖拽、作图或判分功能可用**；`⟨…⟩` 强调标记与 `⟦n⟧` 换位标记一律原样保留。
- `source/exercises/ez-3-1.xml:360-363` 与 `source/exercises/ez-3-1-D.xml:310-313`（§3.1 内两处同句，
  单元 `6.17.3.4`、`7.9.3.4`）：`…and thus <md>…</md> At the instant <m>x = 30</m>,` —
  块级公式之后直接以大写 `At` 开新句，缺少句点。译文按中文断句作「…从而 ⟦11⟧。在 ⟦13⟧ 的那一刻…」，
  只补标点，不增删语义与 `⟦⟧` 标记，也不改动英文树。
- `source/exercises/ez-3-1.xml:409` 与 `source/exercises/ez-3-1-D.xml:360`（§3.1 内，单元 `6.18.3.2`、`7.10.3.2`）：
  `Thus, <md>V = …</md> Differentiating both sides of this equation with respect to <m>t</m> <md>…</md>.` —
  同一单元内两处「块级公式后缺句点」，且第二个句点落在公式之后而非「with respect to t」之后。
  译文作「于是 ⟦11⟧。将此方程两边关于 ⟦13⟧ 求导，⟦15⟧。」，同样只补标点。
  回归用例断言这两个单元的中文均以「。」收句且标记数与原文一致。
- `source/sec-3-1-rel-rates.xml:138`（§3.1 内，单元 `4.2.2.5`）：
  `<xref ref="sec-2-7-implicit">Section</xref> on implicit differentiation` — 交叉引用的可见文本只有
  `Section`，不含节号，读者无从得知指向何处。译文按语义作「⟨1⟩关于隐函数求导的那一节⟨/1⟩ 中的思想」，
  保留链接标记、不臆造节号（该书的 §2.7 在本站点内没有面向读者的编号）。
- `source/sec-3-1-rel-rates.xml:192`（§3.1 内，单元 `4.4.2.2`）：
  `…into Equation<nbsp/><xref ref="E-ConeRR"/>, to find <md>…</md>` — 被指向的公式没有可显示的编号，
  渲染后是一个**空的行内链接**，中英文页面均如此（实测 `dist/en/…` 与 `dist/zh-CN/…` 各 1 个空锚点，完全对等）。
  译文作「代入式 ⟨14⟩⟨/14⟩，求得 ⟦16⟧」，逐字节保留该标记，不擅自补写编号；在此登记以免误认为译误。
- `source/sec-3-1-rel-rates.xml:345`（§3.1 内，单元 `4.13`）：
  `the fact that the water fills the tank in such a way that that the ratio of radius to depth is constant` —
  上游把 `that` 重复一次。译文作「水填满水箱的方式使半径与深度之比保持恒定」，只说一次，不复制冗余。
  回归用例断言中文不出现「的的」「了了」一类的叠字痕迹。
- §3.1 的 `Exercise` 标签在本节重复 31 次、`Statement` 34 次、`Solution` 28 次、`Answer` 26 次、
  `Task` 22 次、`Hint` 16 次，`Activity` 4 次、`Exploration` 3 次、`Example` 2 次、`Note` 1 次、
  `Worksheet` 5 次（`server-only` 10 个），全部同译（练习 / 题目 / 解答 / 答案 / 任务 / 提示 / 活动 /
  探究 / 例题 / 注记 / 工作表），与既有小节译名一致；`Summary`→小结、`Introduction`→引言、
  `Footnote`→脚注、`Figure`→图，`Desmos`、`PROTEUS`、`Geogebra`、`Marc Renault` 与
  `gvsu.edu/s/…` 短链保留专名。活动标题「Water tower…」「Gravel pile…」「Rocket tracked by a laser
  rangefinder…」等一律意译（「水塔：体积与水位变化的快慢之间的关系」等）。
- §3.1 本节不含 `x-cardsort` / `x-match`（实测 `dist/zh-CN/…/sec-3-1-rel-rates/index.html` 中两者均为 0）；
  `⟨…⟩` 强调标记 52 对、`⟦n⟧` 换位标记 554 对，逐单元与原文多重集全等，`⟨…⟩` 相对次序变化 0，
  `⟦n⟧` 出现顺序与原文不同的单元 10 个（`2.5.0.3.1.1`、`4.4.2.3`、`4.12.0.3.1.1`、`4.14.0.6.4.1`、
  `4.17.0.5.4.1`、`4.17.0.7.4.1`、`6.16.3.3`、`6.17.1.1`、`7.8.3.3`、`7.9.1.1`），
  均已按中文语序逐项语义核对并留痕。
- `source/activities/act-3-2-2.xml:110`（§3.2 内，单元 `4.15.0.4.1.1`）：
  `Assume that <m>r</m> and <m>s</m> are functions whose for which <m>…</m> and <m>…</m> Use the right-hand graph…` —
  上游把关系代词写了两遍（`whose for which`），且块级引用之后直接以大写 `Use` 开新句、缺少句点。
  译文作「设 ⟦1⟧ 与 ⟦3⟧ 是满足 ⟦5⟧ 且 ⟦7⟧ 的函数。利用右图计算…」，只说一次并补上句点，不改动英文树。
- `source/exercises/ez-3-2.xml:376-384` 与 `source/exercises/ez-3-2-D.xml:308-312`（§3.2 内，单元
  `7.18.3.1.0.2.0`、`8.8.3.1.0.2.0`）：
  `Doing so, <md>…</md> Simplifying algebraically, <md>…</md> Hence, it follows that …` —
  两处块级公式之后缺少句点，三个句子连成一串。译文按中文断句处理为
  「如此得 ⟦11⟧ 代数化简后得 ⟦13⟧ 于是可知 ⟦15⟧」，保留原文标记的逐字顺序与数量，不增删 `⟦⟧`；
  这里不额外插入中文标点，是因为该形态与 §2.7 的「缺句点」不同：上游在这两处把公式当作行内接续使用，
  插入标点会改变原文的断句层次，故仅在 `ERRATA` 登记。
- `source/exercises/ez-3-2.xml:469`、`:539` 与 `source/exercises/ez-3-2-D.xml:401`、`:471`（§3.2 内，单元
  `7.19.2.1.0.2.0`、`7.19.3.1.0.2.0`、`8.9.2.1.0.2.0`、`8.9.3.1.0.2.0`）：
  `Consider <m>…</m> By repeated application of LHR, …` 同样缺少句点；译文以「考虑 ⟦1⟧ 反复使用洛必达法则后…」接续，
  不复制英文的粘连、也不擅自改写公式前后的标点结构。
- 上游在 `source/exercises/ez-3-2.xml:63`、`:77` 与 `ez-3-2-D.xml:19`、`:33` 的练习标题里把
  `L'Hopital` 的抑扬符漏掉，正文则写作 `L'Hôpital`。中文一律作「洛必达法则」，
  同一法则只有一个译名（回归用例断言含 `L'Hopital` 的四个单元译文均出现「洛必达法则」），
  既不在中文页留下英文标题，也不借机「修正」英文树。
- §3.2 单元 `5.16` 含上游的嵌套脚注标记 `⟨19⟩⟨19.0⟩Footnote⟨/19.0⟩⟦19.1⟧⟨/19⟩`，
  译文作 `⟨19⟩⟨19.0⟩脚注⟨/19.0⟩⟦19.1⟧⟨/19⟩`，四层标记一一对应、编号不变。
- §3.2 的 `Statement` 标签在本节重复 30 次、`Exercise` 33 次、`Solution` 21 次、`Answer` 20 次、
  `Task` 18 次、`Hint` 12 次，`Activity`/`Exploration`/`Exercises` 各 3 次、`Worksheet` 4 次、
  `Example` 1 次、`Footnote` 1 次，全部同译（题目 / 练习 / 解答 / 答案 / 任务 / 提示 / 活动 / 探究 /
  工作表 / 例题 / 脚注）；`Summary`→小结、`Introduction`→引言、`Figure`→图；
  `PROTEUS` 保留专名（§3.2 实测不含 `Desmos`，此前一行误载，已就地更正）。
- §3.2 本节 `x-cardsort` 0、`x-match` 0，另有 `x-assemblage` 2 个（WeBWorK/PROTEUS 作业装配）与
  `server-only` 节点 12 个；中文页仅静态呈现这些指令与题目文本，**不声称可交互判分或提交**。
- §3.2 的 `⟦n⟧` 标记 738 对、`⟨…⟩` 标记 46 对（合计 784 处）逐单元与原文多重集全等；
  换位单元 **47** 个（把 、分隔的 id 列于 `PROGRESS.md` 的 §3.2 台账），`⟨…⟩` 成对标记相对次序变化 0。
- §3.2 的术语偏差（译者侧，本次修正，不改英文树）：初稿把 `hole` 译作「洞」（单元 `7.17.2.1`、
  `7.17.3.3`、`8.7.2.1`、`8.7.3.3`，成品页 6 处），而 `GLOSSARY.tsv` 早已定名「空洞」
  （§1.2 一处、§1.7 九处）。按「重复英文必须同译」在权威表 `/tmp/t32-byid.json` 改 4 个单元后重新
  `fill`（314 of 314）与 `apply`（`314/314 ready` / still blank 0），成品页实测「空洞」6 处、
  裸「洞」0 处；检索索引 `空洞` 命中 14 行，全部落在 `sec-1-7-lim-cont-diff` 与 `sec-3-2-lhr`。
  `tests/universalia-integration.test.ts` 与 `tests/e2e/calculus.spec.ts` 各加一条断言
  （`/(?<!空)洞/.test(text)` 须为 `false`），既有用例与判定标准未削弱。
- **本仓库转换器的空格缺陷（未修英文树，仅在译文侧规避）**：`<q>`、`<m>` 等行内元素之后若紧跟句末标点，
  转换器的空白归一化会在两者之间插入一个空格，英文树因此出现 `⟦n⟧ .` 形态。
  迁移审计（2027-01-02，命令见 `NEXT_TASK.md` T3）重新测得：全部草稿中该形态共 **4,468** 个单元
  （`active-calculus-single` 83、`active-calculus-multi` 94、`active-prelude` 2、`clp-1` 850、
  `clp-2` 1,323、`clp-3` 1,277、`clp-4` 839），去重后 **3,670** 个不同英文串；
  其中已写入中文的 **74** 个单元（全部在 `active-calculus-single`）均已按下面的规则去掉空格。
  旧记录里的「3,125 个单元（67 个）」是当时按去重串与旧草稿快照统计所得，已由上列数值取代。
  中文译文一律去掉「标点前的空格」：已修 `sec-1-5-units` 的 `5.13.0.3.1.1` 与 `sec-2-3-prod-quot` 的 `4.3.7.0`
  两处，以及 §2.4 定义四个三角函数的那一组 `sec-2-4-other-trig` 的 `2.4.1.0`–`2.4.1.3`
  （英文树作 `⟦2⟧ ;`、`⟦1⟧ .`，上游 `sec-2-4-other-trig.xml:78-96` 行内公式与标点之间并无空格）。
  修根须改英文树，届时须重新 `apply` 全部已发布节并
  `verify-editions.mjs --pin` 重新盖章，故列入 `NEXT_TASK.md` T3 单独处理，不在本轮夹带。
- §3.3 上游正文的文字缺陷（照实译出，不作推断性修正，仅调整中文标点）：
  - 单元 `4.10.0.3.1.1`、`7.19.1.1.11.1.0`、`8.11.1.1.11.1.0`：
    `decide whether ⟦1⟧ has as a local maximum, local minimum, or neither` —
    上游多写一个介词 `as`。译文作「判断 ⟦1⟧ 在每个临界数处取得局部极大值、局部极小值还是两者皆无」，
    不复制这层赘词。
  - 单元 `5.12.0.4.1.1`：`Is there is a local maximum, local minimum, or neither …` —
    上游把 `is` 写了两遍。译文作「函数 ⟦3⟧ 是有局部极大值、有局部极小值、两者皆无，还是无法判断」。
  - 单元 `2.11.0.8.1.1`：`occurs at a point ⟦5⟧ such that where ⟦7⟧ is either zero or does not exist` —
    `such that` 与 `where` 重复。译文只说一次：「都出现在使 ⟦7⟧ 为零或不存在的点 ⟦5⟧ 处」。
  - 单元 `7.18.3.1.0.3.0`、`8.10.3.1.0.3.0`：
    `⟦17⟧ has its largest second dervitive when ⟦19⟧` 拼写错误（`dervitive`），
    同一单元末段 `then the second derivative of ⟦33⟧ as ⟦35⟧ increases` 缺少谓语。
    译文分别作「⟦17⟧ 的二阶导数在 ⟦19⟧ 处最大」与「随着 ⟦35⟧ 增大，⟦33⟧ 的二阶导数随之改变」，
    补出中文所需的谓语而不改动英文树，也不虚构新的数学内容。
  - 单元 `7.19.3.1.0.3.0`、`8.11.3.1.0.3.0`：`We observe that ⟦1⟧ Since ⟦3⟧ as ⟦5⟧ …` —
    `⟦1⟧` 之后缺少句点，两句粘连。译文在 ⟦1⟧ 之后补足中文句点。
  - 单元 `7.18.3.1.0.0.0`、`8.10.3.1.0.0.0`：`So ⟦13⟧ can have at most ⟦15⟧ real roots (solutions to ⟦17⟧.` —
    左括号未闭合。译文作「（即 ⟦17⟧ 的解）」，补全括号。
  - 单元 `4.9.2.3`：本仓库转换器在行内公式与句末标点之间插入空格，英文树作
    `⟨27⟩⟦27.0⟧ .⟨/27⟩`。译文去掉该空格（`⟨27⟩⟦27.0⟧。⟨/27⟩`），根修仍列入 T3。
  - 单元 `4.9.2.3`：上游在正文里引用符号表图内的英文标签，写作 `<q>INC</q>`
    （`source/sec-3-3-tests.xml:306`，标记为 `⟨39⟩INC⟨/39⟩`）。
    译文把它按含义译作「递增」，因此中文正文与该图（沿用上游图像、未改图、不伪造中文图版）
    里印着的 `INC` 字样不再逐字对应；实测英文页含 `INC` 1 处、中文页 0 处。
    此项属图内文字的既有局限，登记备查，不在中文页补入英文原文。
- §3.3 的**打印标签**（实测 `dist/en/…/sec-3-3-tests/index.html` 与中文版
  `<p data-kind="label">` 与 `<summary>` 的逐项计数，中英完全对等）：`Statement` 36 → 题目、
  `Exercise` 35 → 练习、`Task` 19 → 任务、`Solution` 23 → 解答、`Answer` 21 → 答案、
  `Hint` 11 → 提示、`Definition` 4 → 定义、`Exploration` 3 → 探究、`Activity` 3 → 活动、
  `Example` 2 → 例题（另有 2 处图注里的 `Example` 交叉引用同样译作「例题」）、`Footnote` 1 → 脚注；
  `Summary`→小结、`Introduction`→引言、`Figure`→图；`PROTEUS` 保留专名（本节不含 `Desmos`、`WeBWorK`）。
  容器节点 `kind` 计数中另有 `worksheet` 4、`exercises` 3、`server-only` 10、`layout` 14，
  这些不打印标签，仅与英文树逐项相等。
- §3.3 的拖拽配对指令位于单元 `3.1.2.2`
  （`Drag each of the statements on the left onto the equivalent statement on the right. …`），
  本节 `x-cardsort` 1、`x-match` 4、`x-premise` 6、`x-response` 4、`x-assemblage` 2、
  `x-alert` 2（实测 `dist/zh-CN/…/sec-3-3-tests/index.html` 的 `data-kind` 计数，与英文页全等）；
  上游的「把左侧的每个命题拖到右侧」配对指令在页面里只是静态列表，
  中文页**不声称可拖拽、可判分或可提交**，回归用例断言中文页不出现 `input[type=radio]`、
  `input[type=checkbox]`、`[aria-checked]` 一类的判分控件。
- §3.3 的 `⟦n⟧` 标记 1,195 对、`⟨…⟩` 标记 96 对（合计 1,291 处）逐单元与原文多重集全等，
  `⟨…⟩` 成对标记相对次序变化 0；`⟦n⟧` 出现顺序与原文不同的单元 **62** 个
  （完整 id 列于 `PROGRESS.md` 的 §3.3 台账），已按中文语序逐项语义核对并留痕。
- §3.3 的术语偏差（译者侧，本次修正，不改英文树）：初稿把 `corner points` 译作「尖点」
  （单元 `6.1.0.0.0`），而 `GLOSSARY.tsv` 依 §1.7 早已定名「角点」、
  「尖点」保留给 §1.4 的 `cusp`。按「重复英文必须同译」在权威表 `/tmp/t33-byid.json`
  改该串后重新 `fill`（433 of 433）与 `apply`（`433/433 ready` / still blank 0 / residual 0），
  成品页实测「角点」1 处、「尖点」0 处；检索索引 `角点` 命中 13 行，
  全部落在 `sec-1-7-lim-cont-diff`（11 行）与 `sec-3-3-tests`（2 行）。
  `tests/universalia-integration.test.ts` 与 `tests/e2e/calculus.spec.ts` 各加断言
  （中文页须含「水平切线或角点」、`text.split('尖点')` 长度为 1），既有用例与判定标准未削弱。
- §3.4 上游的文字与标记缺陷（照实译出，只在不修正就会误导阅读处加简短译者注，不改英文树）：
  - 单元 `4.4.0.4.3.1`、`4.4.0.4.4.1`：解答正文直接用 **`CCU` / `CCD`** 缩写而不定义，
    图注（`source/sec-3-4-families.xml:198`）也只写 "The corresponding CCU/CCD behavior"。
    译文一律展开为「上凹」「下凹」，中文页 `CCU`、`CCD` 各 0 处。
  - 单元 `4.6.0.3.3.1`（`source/sec-3-4-families.xml:213`）：同一句两次写作 `concave up`
    （「…is concave up for all … and concave up for all other values of …」），
    与本节解答 `4.6.0.3.4.1`「拐点左侧上凹、此后下凹」自相矛盾。译文照录「也上凹」，
    并以括号译者注披露原句与解答不一致，不擅自改写数学结论。
  - 单元 `4.6.0.6.1.1`：句末赘词 `number`（「…depends on ⟦3⟧, ⟦5⟧, and ⟦7⟧ number.」），
    与本节同句式的干净单元 `4.5.0.6.1.1` 对照可断定为排印多余。译文不复制该词，与 `4.5.0.6.1.1` 同译。
  - 单元 `6.13.3.1.0.1.0`、`7.8.3.1.0.1.0`：上游写作 **`L'Hopital's Rule`**（缺抑扬符，
    `source/exercises/ez-3-4.xml:364`、`ez-3-4-D.xml:323`），§3.2 已定名「洛必达法则」，
    此处依「重复英文同译」沿用，中文页不出现 `L'Hopital` 字样。
  - 单元 `6.13.3.1.0.2.0`、`7.8.3.1.0.2.0`：上游把函数名排成 **`mq`**
    （`source/exercises/ez-3-4.xml:380`、`ez-3-4-D.xml:339`，该函数名为 `q`）。
    译文作「不在函数 q 的定义域内」并括注「原文此处排作 mq，应为 q」；实测中文页 `mq` 2 处，全部落在这一披露括注内。
  - 单元 `6.14.3.1.0.1.0`、`7.9.3.1.0.1.0`：上游把 **`Moreover`** 排成两词 `More over`
    （`source/exercises/ez-3-4.xml:522`、`ez-3-4-D.xml:469`），译文作「此外」。
  - 单元 `6.14.3.1.0.0.0`、`7.9.3.1.0.0.0`：行内公式 `⟦5⟧` 之后缺标点，直接接
    `Note that …`（「by the chain rule, ⟦5⟧ Note that…」）。译文保留原文断句，不补句号。
  - 本节把 `source/exercises/ez-3-4.xml` 与 `source/exercises/ez-3-4-D.xml` **两组 ProTEUS 习题
    同时并入**（`source/sec-3-4-families.xml:314-315`），两组多数语句逐字相同：150 条唯一英文串里
    55 条在本节内出现两次（共 229 个实例），七个习题 `h2` 标题也逐字重复
    （`6.5.1`–`6.11.1` 与 `7.0.1`–`7.5.1`）。译文**不合并条目、不改写标题**，
    仅按「重复英文必须同译」保证同一英文串在两处得到完全相同的中文。
  - 本节不含 §3.3 那类转换器产生的 `⟦27.0⟧ .`（标记后多余空格再接句号）：实测
    `⟦…⟧` 后紧跟空白再接 `.` / `,` 的单元 0 个。
- §3.4 的**打印标签**（实测 `dist/en/…/sec-3-4-families/index.html` 与中文版
  `<p data-kind="label">` 与 `<summary>` 的逐项计数，中英完全对等）：`Statement` 27 → 题目、
  `Exercise` 26 → 练习、`Solution` 21 → 解答、`Answer` 20 → 答案、`Task` 19 → 任务、
  `Hint` 14 → 提示、`Exploration` 3 → 探究、`Activity` 3 → 活动、`Example` 1 → 例题；
  本节没有 `Definition`、`Footnote`、`Summary` 型打印标签——`Introduction`→引言与
  `Summary`→小结在本节是 `h3` 标题（单元 `2.0`、`5.0`），`Figure`→图只出现在 `⟨…⟩` 交叉引用里；
  `PROTEUS`、`Desmos` 保留专名（`PROTEUS 练习` 沿用 §1.1 起的译法，本节 1 处）。
  容器节点 `kind` 计数中另有 `worksheet` 4、`exercises` 3、`layout` 12、`heading` 19、
  `paragraph` 194、`introduction` 4、`objectives` 1、`figure` 4、`image` 22、`server-only` 7，
  这些不打印标签，仅与英文树逐项相等。
- §3.4 的 `⟦n⟧` 标记 **793 对**、`⟨…⟩` 标记 **16 对**（合计 809 处）逐单元与原文多重集全等，
  `⟨…⟩` 成对标记相对次序变化 0；`⟦n⟧` 出现顺序与原文不同的单元 **34** 个
  （完整 id 列于 `PROGRESS.md` 的 §3.4 台账），逐条为「条件从句前置」「`as x→…` 状语前置」
  「定语后置」三类中文语序调整，所指对象不变，已逐项语义核对并留痕。
- §3.4 的静态呈现披露：单元 `3.1.1.1` 原文为
  `In the ⟨1⟩Desmos⟨/1⟩ window below, you can experiment with the graph … by adjusting the slider …`，
  另有 `Play with the slider for ⟦1⟧.`（单元 `3.1.1.2.2.0`）一类的作图指令。译文照原意译出
  （「在下面的⟨1⟩Desmos⟨/1⟩窗口中，可以调节参数…的滑块…」），但中文页**只是静态呈现**，
  不声称可拖动滑块、可动态作图或可判分；实测中文页 `input[type=radio]`、`input[type=checkbox]`、
  `[aria-checked]` 共 0 个，且本节英文树不含 `x-cardsort` / `x-match` 一类的交互组件
  （`data-kind` 计数与英文页全等）。
- §3.4 的术语偏差：`fill` 之前的批次自查把「Sketch a plot of a typical member…」由「示意图」
  统一为「图像」（与 §1.6 起 `graph → 图像` 的既有译名一致），未进入成品，无需重跑；
  成品实测中文页「函数家族」0 处、「示意图」0 处。
- §3.5 上游的文字与标记缺陷（照实译出，只在不修正就会误导阅读处补出缺失成分，不改英文树、不改 TeX）：
  - 单元 `5.2.2.2`（`source/sec-3-5-optimization.xml:254`）：
    `we see that the <m>x</m> cm of wire that is used to form the equilateral triangle with three
    sides of length <m>\frac{x}{3}</m>.` 是 `that` 从句，主句**缺谓语**，照字面译会得到半句话。
    译文依上下文（铁丝被围成三角形）补出「长 ⟦3⟧ 厘米的铁丝**用来围成**等边三角形」，并另起一分句
    「它的三条边长都是 ⟦5⟧」；不改动英文树，也不增加原文没有的数值。
  - 单元 `7.13.3.1.0.2.0`、`8.7.3.1.0.2.0`（`source/exercises/ez-3-5.xml:240`、
    `source/exercises/ez-3-5-D.xml:223`）：行内公式写作 **`<m>h(x) to 0</m>`**，`to` 缺反斜杠，
    KaTeX 只能把 `to` 排成三个变量的乘积。本仓库一律**不改写 TeX**（`formula-check` 与
    `verify:editions` 逐项比对 `data-tex`），故中英两树的 `data-tex` 里同样保留 2 处 `to 0`，
    实测 `books/active-calculus-single/zh/sec-3-5-optimization.json` 含 `to 0` 2 处、
    英文侧同 2 处，二者由 `formulas(zh)==formulas(en)` 断言锁死；中文正文不出现该英文残句。
  - 单元 `7.13.3.1.0.0.0`、`8.7.3.1.0.0.0`（`source/exercises/ez-3-5.xml:212-214`、
    `source/exercises/ez-3-5-D.xml:195-197`）：举例的三个函数排为 **`f(x) = e^{-x}`、
    `f(x) = e^{-x}`、`f(x) = x^2`**，第一项重复两次，使「其中只有一个有全局极小值」无法核对
    （照原样应至少两个有全局极小值）。译文照录三项 `⟦1⟧、⟦3⟧ 与 ⟦5⟧`，**不替上游猜测第三个函数**，
    数学结论仍为「始终上凹则不可能有全局极大值」。
  - 答案列表同义异词：`Not enough information is given.`（单元 `7.13.2.1.0.0.0`、
    `8.7.2.1.0.0.0`）与 `Not enough information is provided.`（单元 `7.13.2.1.0.3.0`、
    `8.7.2.1.0.3.0`）指同一结论但英文串不同。译文分别作「所给信息不足。」与「未提供足够信息。」，
    与上游措辞差异一一对应；「重复英文必须同译」只约束逐字相同的串，故此处不构成偏差，
    四处译文已由 `tests/universalia-integration.test.ts` 锁定。
  - `Absolute max` 与 `Absolute maximum` 在本节混用：12 个单元取简式
    （`7.14.2.1.0.1.0`、`7.16.2.1.0.0.0` 等）译「绝对极大 ⟦1⟧；绝对极小 ⟦3⟧」，
    6 个单元取全称（`4.8.0.2.3.1`、`5.3.0.7.3.1`、`7.14.2.1.0.0.0` 等）译「绝对极大值：…」。
    两种排式**保持区分**而不统一，以免中文把上游不一致的记法抹平；译名见 GLOSSARY 第 309–313 行。
  - 转换器产生的 `⟦n⟧` 后多余空格再接逗号：本节 **3** 个单元（`4.10.7.0`、`4.10.7.1`、`4.10.7.2`，
    形如 `On the interval ⟦1⟧ , there are …`）。中文侧一律「在区间 ⟦1⟧ 上，…」不带空格；
    实测 `drafts/sec-3-5-optimization.json` 英文侧该模式 3 处、中文侧 0 处。
  - 本节把 `source/exercises/ez-3-5.xml` 与 `source/exercises/ez-3-5-D.xml` **两组 ProTEUS 习题
    同时并入**（`source/sec-3-5-optimization.xml:414-415`），多数语句逐字相同：174 条唯一英文串里
    63 条在本节内出现两次（共 288 个实例），其中 7.x 与 8.x 两组镜像重复 56 串 234 实例，
    习题 `h2` 标题也逐字重复（`7.11.1` 与 `8.5.1`）。译文**不合并条目、不改写标题**，
    仅按「重复英文必须同译」保证同一英文串在两处得到完全相同的中文。
  - `surge function`（译「尖峰函数」）**在本节乃至本册正文从未定义**，只在两处习题标题
    （`source/exercises/ez-3-5.xml:106`、`ez-3-5-D.xml:89`）出现。译文照字面作
    「求尖峰函数在闭区间上的绝对极大值与绝对极小值」，译名已写入 GLOSSARY 供后续各册沿用，
    不改写标题、不补定义（补定义会替作者添加内容）。
  - 本节 **0 处英文括注**，理由（实测 `/tmp/en-index.json`，38,730 条英文串）：
    `The Extreme Value Theorem` 全库出现 2 次（本册单元 `4.5.0` 与 `active-calculus-multi` 的
    `s-mv-deriv-optimization` 单元 `6.3.0`）、`Finding the absolute max and min of a surge function
    on a closed interval` 全库 2 次（两处 `<title>`），均非「全库唯一的定义单元」；
    `Global optimization` 与 `Global Optimization` 各全库 1 次，但两者都是**标题**（`zhTitle` 与
    `h2`/`h3` 一律不括注）。实测中文页以 `（` 起头接拉丁字母的括注 0 处。
- §3.5 的**打印标签**（实测 `dist/en/texts/active-calculus-single/sec-3-5-optimization/index.html`
  与中文版 `<p data-kind="label">` 加 `<summary>` 的逐项计数，中英完全对等）：`Statement` 33 → 题目、
  `Exercise` 29 → 练习、`Solution` 26 → 解答、`Answer` 25 → 答案、`Task` 23 → 任务、
  `Hint` 15 → 提示、`Exploration` 3 → 探究、`Activity` 3 → 活动、`Note` 1 → 注记、
  `Example` 1 → 例题，共 **159 对**（`data-kind="label"` 93 个 + `<summary>` 66 个）。
  容器节点 `data-kind` 共 602 项逐项相等（`statement` 33、`exercise` 29、`solution` 26、
  `answer` 25、`task` 23、`hint` 15、`label` 93、`heading` 21、`paragraph` 302、`layout` 2、
  `worksheet` 4、`exercises` 3、`introduction` 4、`figure` 4、`image` 8、`objectives` 1、
  `note` 1、`x-assemblage` 1），树级 `kind` 计数 1,553 项逐项相等。
- §3.5 的标记守恒（口径同 §3.2–§3.4：`⟦n⟧` 逐个计，`⟨…⟩` 的开合记号各计一个）：
  `⟦n⟧` **876** 个、`⟨…⟩` **38** 个记号（即 19 对），合计 **914** 处，逐单元与原文多重集全等，
  bad 0；`⟨…⟩` 成对标记相对次序变化 **1** 处——单元 `2.2.0` 把 `⟨11⟩near⟨/11⟩` 随「位于 ⟦13⟧ 附近」
  前置于 `⟨1⟩relative⟨/1⟩`，强调对象仍是 *near*，语义不变；`⟦n⟧` 出现顺序与原文不同的单元
  **42** 个（完整 id 列于 `PROGRESS.md` 的 §3.5 台账），逐条为「条件从句前置」「`as x→…` 状语前置」
  「定语后置」三类中文语序调整，所指对象不变，已逐项语义核对并留痕。
- §3.5 的静态呈现披露：本节 `source/exercises/ez-3-5.xml` 与 `source/exercises/ez-3-5-D.xml`
  各有 **7** 处 `<interactive platform="doenetml">`（合计 14 处，指向
  `source/exercises/doenet/ez-3-5-D-{0,0a,1,2,3,4,10}.doenetml` 共 7 个文件）。本仓库不实现
  DoenetML 求值，这些组件在**中英两树里都不落地**（实测
  `books/active-calculus-single/{en,zh}/sec-3-5-optimization.json` 与两个成品页 `doenet` 字样各
  0 处），其 `<answer><label>` 文字（如 `The exact critical numbers of …`）两版页面均不出现，
  属**结构对等**而非中文漏译。本册第 4 节的 `dropped-interactive` 登记为 3，与本节实测的
  14 处引用**不一致**：`scripts/book/pretext.py:1150-1157` 只在元素缺 https URL 时才追加
  `dropped-*` 记号，故该计数器不是 DoenetML 引用总数的可靠口径，披露时以本节实测为准。
  页面其余部分为静态呈现，实测中文页 `input[type=radio]`、`input[type=checkbox]`、`aria-checked`
  共 0 个，页面不声称可交互作图或自动判分。

## 4. 未解决项（须如实披露，不计为完成）

| 类别 | prelude | ac-single | ac-multi | clp-1 | clp-2 | clp-3 | clp-4 | 说明 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| `dropped-dynamic` | 29 | 693 | 0 | 0 | 0 | 0 | 0 | 上游 `<dynamic>`/交互组件生成的数值，静态导出中不存在。 |
| `dropped-static` | 29 | 693 | 0 | 0 | 0 | 0 | 0 | PreTeXt `<static>` 内容未进入导出树。 |
| `dropped-interactive` | 0 | 3 | 3 | 0 | 0 | 0 | 0 | DoenetML 组件，本仓库不实现求值。 |
| `dropped-program` | 0 | 0 | 10 | 0 | 0 | 0 | 0 | Sage/Python 演示代码块。 |
| `statementless-exercise` | 140 | 373 | 815 | 0 | 0 | 0 | 0 | 题干仅由随机量或 WeBWorK 提供，本地无从还原。**决策：保留标题 + 服务端说明，不猜测数学内容。** |
| `statementless-exploration` | 29 | 89 | 0 | 0 | 0 | 0 | 0 | 同上。 |
| `server-only-hint` | 396 | 372 | 0 | 0 | 0 | 0 | 0 | 提示需运行时计算。 |
| `server-only-answer` | 6 | 1 | 8 | 0 | 0 | 0 | 0 | 同上。 |
| `server-only-solution` | 2 | 2 | 64 | 0 | 0 | 0 | 0 | 同上。 |
| `heading-only-page` | 0 | 6 | 0 | 3 | 3 | 3 | 3 | 仅有标题的容器页，已折叠，不留空页。 |
| `unresolved-xref` | 0 | 0 | 1 | 0 | 0 | 0 | 0 | `active-calculus-multi/S-app-conics` 的空 `xml:id`（圆锥曲线附录）。链接审计已排除该处，**待修复**。 |

另有 **1,947** 个 WeBWorK 题（上游 Active Calculus 习题集）的题目文本不在源文件中，
由在线习题系统渲染；本译本按 `server-only` 说明处理，不虚构题目。

## 5. 发行授权与部署阻断

- **交付方式已获用户授权**：不提供凭据，以 push-ready 分支 `calc-zh-editions` 交付，各册最终状态保持
  `RELEASE_BLOCKED`（翻译状态仍为 `TRANSLATION_IN_PROGRESS`）。为达到 push-ready，已把上游主线
  `origin/main@5768307` 以 `git merge --no-ff` 并入分支（合并提交 `f2587eb`，零冲突；两侧改动文件交集为空，
  上游唯一代码改动是 `src/lib/book-render.ts` 的读者订正数组，与本分支的中文教材渲染路径无关），
  合并后 `git rev-list --left-right --count origin/main...HEAD` = 0 / 9（主线随后又推进到
  `079db88`，已再次 `git merge --no-ff`，合并提交 `cfbc02e`，上游改动仅 `src/lib/book-render.ts`
  一个文件，与本分支改动文件交集为空），全部门禁重跑结果不变。
  本阶段在此之上继续提交进度；第 3 节 11、12、16 条的修复合法改变了英文树，已用
  `node scripts/book/verify-editions.mjs --pin` 重新盖章 `books/editions.lock.json`，
  随后不带 `--pin` 复验通过；本阶段（§1.7 翻译与术语括注）未改英文树，`--pin` 后
  `books/editions.lock.json` 无改动；`git rev-list --left-right --count origin/main...HEAD` 左值为 0，
  Git bundle 按该阶段最终 HEAD 重新导出并给出新 SHA-256。
- **GitHub 凭据缺失**：本沙箱内 `gh` 未登录、无 `GH_TOKEN`、无 `~/.config/gh/hosts.yml`、`/run/secrets` 不存在。
  因此 `git push`、Release 附件上传、Pages 部署、发行后匿名下载与 SHA-256 复验**均未执行**。
  分支对象改由带前置条件的 Git bundle 离线交付（见 `PROGRESS.md` 第 3.5 节、`NEXT_TASK.md` T7）。
- **WebKit 端到端测试不可运行**：沙箱缺少 `libgtk-4.so.1`、`libgraphene-1.0.so.0`、`libevent-2.1.so.7`、
  `libopus.so.0`、`libgstgl-1.0.so.0`、`libgstcodecparsers-1.0.so.0`、`libavif.so.13`、`libmanette-0.2.so.0`，
  `webkit-desktop` 项目无法启动；已实跑 `chromium-desktop`、`firefox-desktop`、`mobile-chromium`。
- **`vector-calculus`（Michael Corral）尚未导入**：`books/vector-calculus/` 不存在，
  LaTeX 转换器与 GFDL 合规项（修改版本、标题页、作者、历史、许可全文、透明副本）为待办，见 `NEXT_TASK.md`。

## 6. 术语与译文质检

- 术语表 `docs/translation/GLOSSARY.tsv`（**313 行**，`wc -l docs/translation/GLOSSARY.tsv`；表头 1 行 +
  术语 312 条；§1.7 一轮新增 17 条、§1.8 一轮新增 7 条、
  §2.1 一轮新增 11 条；§3.3 一轮新增 13 条并回写 3 条备注，§3.4 一轮新增 9 条并回写 4 条备注，
  §3.5 一轮新增 5 条（全局最优化、最值定理、尖峰函数、绝对极大/绝对极小（简式）、全局极值）且无回写，
  `git diff --numstat HEAD -- docs/translation/GLOSSARY.tsv` = `5 0`；
  §3.4 一轮另删除该文件第 300 行的一个空行——它是在追加条目时误插入的，不改变术语条数，
  本轮追加后 `grep -c '^$' docs/translation/GLOSSARY.tsv` 仍为 `0`）
  优先采用全国科学技术名词审定委员会
  公布词与大陆主流教材通行译法，重要术语保留英文原名。
  **括注位置规则**：英文原名只在**给出该术语定义的单元**括注一次，不在字面首次出现处括注。
  原因：同一英文句子在书内会重复出现（§1.7 有 30 余个单元的英文完全相同，
  `The table below gives values of the difference quotient ...` 在 §1.3 出现 4 次），
  若按字面首次出现括注，同一英文句在不同单元会得到不同中文，属译文自相矛盾。
  本轮据此括注了 differentiable（§1.3）、cusp（§1.4），§1.7 的
  locally linear、jump、one-sided、left-hand limit、right-hand limit、hole、continuous、sharp corner，
  以及 §1.8 的 tangent line approximation（`1.0.0.0`）、local linearization（`5.1`）、
  point-slope form（`2.2.11.1.0`）、principle of local linearity（`6.1.0.1.0`），
  以及 §2.1 的 Sum Rule（`12`）、Constant Multiple Rule（`26`）、notation（`16`）——
  三者的英文原文在本节各只出现一次，故括注唯一；「幂函数法则 power rule」出现两次，按规则不括注。
  **小节标题不带括注**：标题单元同时充当书架、目录与面包屑文案，
  `sec-1-8` 的 `zhTitle` 定为「切线近似」、`sec-2-1-elem-rules` 定为「基本求导法则」，
  英文原名留在正文定义处（回归用例已断言）。
- 已定稿 `critical point` 的译法并补入相关条目（此前标为 `check` 的“极值点候选”一行改为）：
  临界点 / critical point、临界数 / critical number、临界值 / critical value，并注明与“驻点 / stationary point”（仅导数为零）的区分；
  依据为上游原文：`active-calculus-single` 对临界数、临界点、临界值的定义，以及 `clp-3` 中
  “a critical point (or a stationary point)” 的并列用法。该词在已整节译毕的 §1.1–§1.4 中尚未出现，不影响既有译文。
- 已清除一次误操作引入的 128 条 `zh == en` 恒等占位译文（例：`Introduction → Introduction`），复核结果：已整节译毕的九节（`active-calculus-single` §1.1–§1.8、§2.1）`residual 0`、`blank 0`。
- 单元状态取值仍为 `PENDING / TRANSLATED / LANGUAGE_REVIEWED / MATH_REVIEWED / BUILT / VERIFIED / BLOCKED`；
  截至本次统计 `LANGUAGE_REVIEWED` 与 `MATH_REVIEWED` 均为 0（已译 3,222 单元全部为 `TRANSLATED`），未虚构任何人工审校。
  两个口径差 1：`books/active-calculus-single/TRANSLATION_STATUS.json` 记 3,223，多出的单元 `2.3.1`
  原文即专有名词 `WeBWorK`，中英同形、不含中文字符，故不计入 `status-report.py` 的保守计数。
