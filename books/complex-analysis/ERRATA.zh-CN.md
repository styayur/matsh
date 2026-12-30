# 原书勘误与译者处理记录（Errata）

按工程规范 P2：**译者绝不静默修改原书数学公式、数据或证明含义**。所有 TeX 公式令牌均与上游英文逐字节一致。以下记录分三类：
- **A 类**：原书存在的链接/锚点缺陷，已作最小修正以保证导航可用（均非数学内容）；
- **B 类**：原书数学或文字笔误，数学式原样保留或仅翻译文字时按正确含义表达，在此如实记录；
- **C 类**：原书已核实存在的失效锚点，因涉及缺失的文献条目内容，不作臆造，原样保留并记录。

---

## A 类：已最小修正的原书链接/锚点缺陷

1. **`brief_history.html`：参考书目内链缺少 `#`**
   - 原文：`<a href="bombelli">`（指向不存在的本地文件 `bombelli`）。
   - 本译本处理：改为 `<a href="#bombelli">`，指向同页 `<li id="bombelli">`（Bombelli 文献条目）。
   - 修正后本地文件引用缺失数为 0。

2. **`continuity.html`：极限性质链接指向错误文件**
   - 原文：`<a href="license.html#limits-properties">极限的性质（原文为 Limits properties）</a>`。
   - 本译本处理：改为 `href="limits.html#limits-properties"`（`limits.html` 中确实存在 `id="limits-properties"`）。

3. **`cauchy_goursat_theorem.html`：`vyborny1979` 锚点拼写不一致**
   - 原文：正文引用为 `href="#vyborny1979"`，而对应 `<li>` 的 id 误拼为 `id="vynorny1979"`（`vynorny`）。
   - 本译本处理：将正文引用改为 `href="#vynorny1979"`，与原有 `id` 对齐，不改动文献列表 id 结构。

---

## B 类：原书数学或文字笔误（公式不改动，仅在此备案）

1. **`conformal_mapping.html`：`maginitude` 拼写错误**
   - 原文：`Thus, the angles θ and φ are equal in maginitude.`
   - 处理：`maginitude` 系 `magnitude` 笔误，中文按正确含义译为“模（大小）相等”；公式令牌不变。

2. **`conformal_mapping.html`：`a squared defined as` 与矩形区域区间可疑**
   - 原文：`In particular, the applet starts with a squared defined as $S=[-0.5,0.5]\times[-0.5,-1.5].$`
   - 说明：
     - `a squared` 显系 `a square`（正方形）笔误；中文译为“正方形区域”。
     - 第二个区间 `[-0.5,-1.5]` 下端点大于上端点，疑为 `[-1.5,0.5]` 或 `[-0.5,0.5]` 之误。**公式 `$S=[-0.5,0.5]\times[-0.5,-1.5].$` 逐字节原样保留，未作改动。**

3. **`fundamental_theorem_of_algebra.html`：主谓单复数语法笔误**
   - 原文：`Since $p(z)$ is a complex numbers for any $z\in \C$ ...`
   - 处理：`a complex numbers` 系语法笔误，中文按“`$p(z)$` 是复数”正确翻译；`$p(z)$`、`$z\in \C$` 等公式不变。

4. **`cauchy_goursat_theorem.html`：`contous` 拼写笔误**
   - 原文：`along one of these new triangular contous`（应为 `contours`）。
   - 处理：中文按“新的三角形围道之一”正确翻译；公式不变。

5. **`complex_differentiation.html`：sin/cos 根段落行内公式定界符跨行断裂**
   - 原文在 $\sin x$ 与 $\cos x$ 的根讨论处存在跨换行的 `$` 定界符分布不规则（换行拆开数学片段），导致常规单行正则切分异常。
   - 处理：全部 TeX 数学片段按字节原样保留；周围英文散文（如“另一方面”“此时有”）在定界符之间的纯文本位置正常中文化。全站 2936 个 TeX 令牌比对结果为 0 差异。
   - 另注：该页公式中 `\text{ whenever }` 属于 TeX 数学令牌内部文本，按 P2 公式 100% 原样保留原则未译，特此说明。

6. **`brief_history.html`：西班牙语页码缩写与措辞**
   - 原文含西班牙语 `pág. 175` 以及 `squared roots of negative numbers`（措辞略不地道，意为 negative numbers 的平方根/虚根相互抵消）。
   - 处理：分别译为“第 175 页”与“负数的平方根（虚根）相互抵消”，人名 Bombelli、文献条目信息保留原文。

7. **`comments.html`：读者来信中的拼写笔误**
   - 原文评论含 `speacially`（specially/especially）、`Standford`（Stanford）、`Shangai`（Shanghai）、`3B-1B`（3Blue1Brown）等笔误。
   - 处理：按读者原意翻译（如译为“斯坦福大学”“上海”），评论者署名/人名与原文风格保留；不改变任何评论立场。

---

## C 类：原样保留的上游悬空锚点（未臆造文献）

- **`cauchy_goursat_theorem.html`：`#cauchy1841`**
  - 原文在积分定理历史注释中有 `[<a href="#bottazzini1984">1</a> pp. 132-133, <a href="#cauchy1841">4</a>, <a href="#smithies1997">13</a> pp. 56-57]`。
  - 经核查：本页文献列表 `<ol class="bbtex-list">` 只有 `id="cauchy1814"` 与 `id="cauchy1825"`，没有 `id="cauchy1841"` 条目；全站参考文献页 `bibliography.html` 中亦无 Cauchy (1841) 条目。即原书缺少编号 `[4]` 对应的文献 `<li>` 条目。
  - 处理：为遵守“文献条目与原文结构 100% 保留、不自行编造文献数据”，保留原引用 `href="#cauchy1841"`。这是全书静态锚点检查中唯一 1 处已核实的上游悬空锚点，Playwright 与静态链接审计已将其单列记录于 `audit/qa_results.json` 的 `documented_upstream_dangling_anchors` 字段中。

---

## D 类：刻意保留英文的内容（非翻译遗漏）

- **HTML 注释**：原文件 `<!-- ... -->` 内的英文注释（包括被注释掉的旧段落）不参与页面渲染，保持原样以便溯源比对。
- **参考文献条目**：作者姓名、论文标题、专著标题、期刊名、出版社、DOI/URL 按学术规范保留原文（正文中首次提及术语时的英文括注亦属刻意保留）。
- **代码块**：Prism 代码示例中的 Python/JavaScript 语法、函数名与变量名保留英文，部分注释已译为中文。
- **GeoGebra 远程小程序内部画布标签**：GeoGebra 小程序由 `geogebra.org` 远程按 `material_id` 加载，其内部画布标签属于上游在线资源内容，不在本地静态文件中（远程 GeoGebra 运行正常，已在验收测试中验证注入）。
