# 质量检查与验收（zh-CN）

> 本文收录自线性代数简体中文译本发布仓库（本地提交 `a210ad28ef593e208e69b90a4e8cf004cd386626`，标签 `v1.0.0`）的对应验收文档；文中 `linear-algebra-zh-cn/`、`.build/`、`.qa/` 与 `dist/` 等路径均指原翻译工程目录，用于说明本离线包的测试方法与实测证据。
所有检查均为可复现脚本，证据落盘在 `qa/` 下。下文命令的工作目录约定为仓库的**父目录**
（本工程中为 `D:\user\Documents\TU Delft Linear Algebra`，内含 `.build`、`.qa` 两个隔离虚拟环境与 `browsers/`）。
若在其他机器上复现，将解释器路径替换为相应的虚拟环境 Python 即可。

## 环境
- 构建环境：`.build/`（按 `requirements.txt` 安装 Jupyter Book 1.0.4.post1 / Sphinx 7.4.7 等，Python 3.11）
- 测试环境：`.qa/`（`playwright`、`beautifulsoup4`，Python 3.11）
- 浏览器：`browsers/`（`acceptance.py` 自动把 `PLAYWRIGHT_BROWSERS_PATH` 设为仓库父目录下的 `browsers`）

## 1. 干净构建
```bash
cd linear-algebra-zh-cn
rm -rf _build
PYTHONUTF8=1 PYTHONIOENCODING=utf-8 ../.build/Scripts/jupyter-book.exe build .
```
- 产物：`linear-algebra-zh-cn/_build/html/`；构建错误须为 0。
- 上游基线固有警告：干净构建会产生 27 条 `myst.xref_missing` 警告（如 `Item:LinInd:...`、`It:InjSurj:...` 等），
  与英文基线干净构建（27 条同类警告）完全一致，见 `ERRATA.zh-CN.md` 的 E-32。
  若构建时出现 tippy 抓取 Wikipedia/DOI 提示数据的网络超时或 SSL 警告，属外部服务瞬时波动，非正文翻译问题。

## 2. 一键静态门禁（翻译一致性 + 结构清单）
```bash
bash linear-algebra-zh-cn/qa/run_all.sh
```
也可分开单独运行：
```bash
.qa/Scripts/python.exe -I linear-algebra-zh-cn/qa/check_translation.py linear-algebra-zh-cn/qa/zh/check.json
.qa/Scripts/python.exe -I linear-algebra-zh-cn/qa/inventory.py linear-algebra-zh-cn/qa/zh/inventory.json \
    linear-algebra-zh-cn/qa/en/inventory.json
```

### 2.1 `check_translation.py` 检查口径与边界
- **硬失败（退出码 1）**：与 `upstream/published` 相比数学节点序列、标签集合、grasple/applet `:url:` 任一不一致。
- **边界说明**：其 `extract_math` 先以 `^```.*?^```` 剔除反引号代码围栏，因此以 ```` ```{...} ```` 反引号围栏书写的
  MyST 指令内部公式不在该脚本提取范围内；跨行 `$` 错位配对区间（上游原有问题）也会被屏蔽。
  因此我们在 HTML 层面额外做了全量精确比对（见第 3 节），并辅以逐文件 `qa/check_one.py` 复核全部 55 个正文文件。

### 2.2 `inventory.py` 检查口径
- 输出每页原始字段（`math`、`math_digest`、`frames`、`headings`、`images`、`exercises`）以及归一化字段
  （`math_norm_digest`：去除全部空白后的公式文本序列哈希；`frames_norm`：剔除插件自动语言参数后的 iframe 列表）。
- **退出码 1 条件**：`math`、`exercises`、`images`、`math_norm_digest`、`frames_norm` 任一与英文基线不一致，
  或除 `genindex.html` 外的 `headings` 不一致，或出现英文基线中不存在的**新增坏链**（`new broken links` 非空）。
- **预期本地化差异（不算失败，如实打印）**：`genindex.html` 的标题数（中文按拼音/字符分组，索引组数与英文不同）；
  插件自动语言参数（openla `lang=zh`、Grasple 不带 `language`）在 `frames_norm` 中归一化。
- **上游固有断链**：`broken` 中保留与英文基线完全相同的 3 处 `#It:OrthoBase:ColsNotNorm` / `ColsNorm`
  （上游 `<li id>` 写为 `...Normal` 而链接少写 `al`，见 E-32）。判定要求是不比英文基线多任何断链。

## 3. HTML 全量逐元素复核（本版本发布前实际执行）
在独立临时 worktree 中构建 `upstream/published` 英文 HTML，对全部 57 个非 `_` 开头 HTML 页面逐一比对 `<article>` 内：
- `.math` 文本去空白后的**完整序列**（顺序与内容均须一致）；
- `<img>` 的 `src` 序列；`<iframe>` 的 `src` 序列（仅归一化上述插件语言参数）；`.exercise` 数量；标题数量（除 `genindex.html`）。
本轮最终结果为 **0 差异页面**，详见 `docs/REPORT.zh-CN.md`。

## 4. 严格浏览器验收（`qa/acceptance.py`，Playwright）

### 4.1 在线模式（全部目录页面 × Chromium/Firefox × 桌面 1366×768 / 移动 390×844）
脚本自身使用 `ThreadingHTTPServer`（避免单线程服务器在高并发预连接下拒绝本地静态资源），
也可连接外部已启动的服务器：
```bash
# 方式 A：使用外部多线程静态服务器（先启动）再运行
.qa/Scripts/python.exe -I linear-algebra-zh-cn/qa/acceptance.py \
    linear-algebra-zh-cn/qa/zh/acceptance.jsonl --base-url http://127.0.0.1:8765/
```
可选参数 `--engines chromium` 或 `--widths 1366` 可只跑指定内核子集或视口宽度子集（默认分别为 `chromium,firefox` 与 `1366,390`）；`--skip N` 配合 `--limit M` 可按 `toc_pages()` 顺序取第 `N..N+M-1` 页切片。实测中发现单进程连续跨页导航含大量 Grasple/openla 跨域 iframe 的页面时，偶发因第三方资源挂起导致长时间无响应；因此本次 v1.0.0 采用每片 5 页、独立浏览器进程执行（超时或页序不完整的片整片丢弃并用全新浏览器进程重试，最多 4 次尝试）再按原始顺序合并，4 个内核/视口组合各 55 页，合计 **220** 条记录写入 `qa/zh/acceptance.jsonl`。所有失败页均如实保留在证据中，绝不通过丢弃失败记录来凑绿。

覆盖 `_toc.yml` 全部正文页、`index` 与 `genindex`（`toc_pages()` 共 55 页，四种内核/视口组合合计 220 条记录）：
- HTTP 200、`h1`、正文汉字数、横向溢出 `overflow`（阈值 ≤ 2px）；
- MathJax 启动完成后统计 `mjx-container` 与 `mjx-merror`（要求 `merror=0` 且 `mathSrc>0` 时 `mjx>0`）；
- 本地静态资源 HTTP ≥ 400 或真实请求失败（`local_bad`）；测试内置/外层本地服务器统一使用 `request_queue_size = 128` 的
  `ThreadingHTTPServer` 子类，避免默认监听队列仅 5 在百级并发静态请求下溢出引发 `ERR_CONNECTION_REFUSED`。
  浏览器主动取消的请求（`net::ERR_ABORTED` / `NS_BINDING_ABORTED` / `NS_ERROR_ABORT`，常见于 Firefox 链接预取与图片懒加载取消）
  单独记录到 `errors.aborted_req`（可见、不计硬失败）；真实连接拒绝、超时与 HTTP 4xx/5xx 仍全部计入 `local_bad` 判失败；
- 未预期控制台/页面异常（`other_exc`）与首页 Ctrl+K 搜索弹窗；
- 抽样实测 `Chapter1/Vectors`、`Chapter6/EigenvaluesEigenvectors` 中 openla / Grasple iframe 的跨域内 `body` 与控件挂载。
- 错误分类：上游主题重复脚本已知报错（`enableFont` 等重声明、`THEBE_JS_URL`、`Package` getter、`Got invalid theme mode`、
  含冒号 ID 导致的 `is not a valid selector`，均与英文基线一致）与外部第三方网络错误只记录、不判失败。
  外部网络错误除 `net::ERR_*` / `Failed to load resource` 外，也包含 Firefox 跨域 iframe 的字体下载失败
  （`downloadable font: download failed`）与动态模块中止加载（`error loading dynamically imported module`）控制台项；
  若其中包含本机 URL 则仍归入 `local_bad` 判失败，本地请求失败同时始终由 `on_response`/`on_reqfail` 独立兜底判定。
  Firefox 在跨域模块加载失败时还会伴随产生 `m.text` 为空字符串的 `console.error`（无文本、非 JS 异常），此类空消息直接忽略。

### 4.2 离线模式（阻断全部非本机网络请求）
脚本内置临时本地 HTTP 服务并对每个浏览器上下文拦截非 `127.0.0.1` / `data:` / `blob:` 请求：
```bash
.qa/Scripts/python.exe -I linear-algebra-zh-cn/qa/acceptance.py \
    linear-algebra-zh-cn/qa/zh/offline_acceptance.jsonl --offline --site-dir dist/linear-algebra-zh-CN-offline
```
- 默认抽取 6 个公式密集型代表页（`Vectors`、`SolutionSets`、`DeterminantsGeometric`、`EigenvaluesEigenvectors`、
  `SingularValueDecomp`、`ComplexNumbersCartesian`），在 Chromium 与 Firefox 各跑一次桌面尺寸（共 12 条记录）。
- 若测试对象是直接 `jupyter-book build` 的原始目录，MathJax 因 CDN 被拦截而必然无法渲染；离线模式应针对
  `qa/build_offline.py` 生成的 `dist/linear-algebra-zh-CN-offline` 目录执行。
- 断网时 tippy.js CDN 不可用导致的 `tippy is not defined` 归入 `offline-tippy-cdn`（外部 CDN 缺失，非致命），
  不计入 `other_exc`；Grasple/openla iframe 请求被拦截归入 `external_bad`，均如实记录、不影响公式离线判定。

## 5. 离线发行包构建
```bash
python -I linear-algebra-zh-cn/qa/build_offline.py
```
- 输入：已构建的 `_build/html`；校验 `mathjax-3.2.2.tgz` 的固定 SHA256（首次自动从 npm 官方 registry 下载并缓存到父目录 `.qa/cache/`）。
- 输出：父目录 `dist/linear-algebra-zh-CN-offline/` 与 `dist/linear-algebra-zh-CN-v1.0.0-offline.zip`，并打印 zip 的 SHA256。

## 6. 门禁汇总
| 项目 | 目标 | 本轮结果 |
| --- | --- | --- |
| 正文源文件翻译覆盖率 | 55/55（100%） | 55/55，全部 PASS |
| 静态数学节点/标签/URL 一致性（`check_translation.py`） | 0 HARD FAIL | 0（11,779 个提取节点） |
| HTML 渲染公式/图片/iframe/习题对英文基线一致性 | 0 差异页 | 0 / 57 页有差异 |
| `inventory.py` 非预期结构差异与新增坏链 | 均为空 | 均为空 |
| 构建错误 | 0 | 0（上游固有 27 条 xref 警告 + 外部提示抓取波动） |
| 浏览器验收（在线全量 + 离线抽验） | `failed=0` | 在线 220/220、离线 12/12，`failed=0`（详见 `docs/REPORT.zh-CN.md` 第 6 节） |
