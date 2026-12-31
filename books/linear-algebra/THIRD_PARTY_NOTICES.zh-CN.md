# 第三方组件与例外许可说明（Linear Algebra 简体中文译本）

本目录及对应 Release 中的离线包、`https://styayur.github.io/matsh/linear-algebra/` 在线交互版包含或引用以下第三方内容。它们各自的许可条款不因 Matsh 应用本身的 MIT 许可而改变。

## 1. 原书及中文译本的例外许可

原书主体及本中文译本采用 **CC BY 4.0**（<https://creativecommons.org/licenses/by/4.0/>），但以下局部材料适用不同的知识共享许可：

| 位置 | 内容 | 适用许可 |
| --- | --- | --- |
| `Chapter1/Cross_Product.html`（源文件 `Chapter1/Cross_Product.md`） | 右手定则插图 | CC BY-SA 3.0（署名—相同方式共享 3.0） |
| `Chapter2/LinearIndependence.html`（源文件 `Chapter2/LinearIndependence.md`） | 足球联赛（积分表）示例 | CC BY-SA 4.0（署名—相同方式共享 4.0） |

对上述材料进行改编或再分发时，除署名外还须遵守相应的“相同方式共享”义务；原书图注与元数据中的署名信息在译本中原样保留。

## 2. 随包内嵌的软件

- **MathJax 3.2.2**（Apache License 2.0）：离线包与 Matsh 在线交互页均使用随书分发的本地副本，位于 `_static/mathjax/es5/`；其许可证全文随组件保留在 `_static/mathjax/LICENSE`。数学公式渲染不依赖外部 CDN。
- **Jupyter Book / Sphinx pydata-sphinx-theme 相关静态资源**：按上游构建输出原样打包，相关组件许可证见各文件头部注释与上游项目声明。
- **OpenDyslexic 等字体**：主题自带字体，许可证随对应字体/CSS 文件声明。

## 3. 运行时外部引用与第三方在线服务

- **Grasple 交互练习**（`embed.grasple.com`）：通过 `<iframe>` 原样嵌入上游题目，题库 UUID 与内容未改动。版权与使用条款归 Grasple 所有，**加载需要联网**。
- **openla 线性代数交互小程序**（`openla.ewi.tudelft.nl`，由 `sphinx_prime_applets` 插件引用）：通过 `<iframe>` 原样嵌入，仅将插件语言参数随原书机制设为 `zh`。版权与使用条款归 TU Delft 相应服务所有，**加载需要联网**。
- **tippy.js 6**（MIT License）：页面提示气泡脚本从 `https://unpkg.com/tippy.js@6` 加载（上游 Sphinx 配置原样保留）。断网时提示气泡不可用，正文与公式不受影响。
- **Creative Commons 许可图标**：页脚许可徽章图片链接自 `https://i.creativecommons.org/l/by/4.0/88x31.png`，同时提供文字版 CC BY 4.0 链接。
- 页内部分外链（如 Wikipedia 词条提示数据、参考文献 DOI 链接）指向各自第三方站点，遵循其各自条款。

## 4. 非背书声明

本简体中文译本为独立社区改编版本，未获原作者 André Hensbergen、Nikolaas Verhulst 或代尔夫特理工大学（TU Delft）的官方认可或背书；上述第三方项目与服务的名称仅用于准确指称所引用的资源。
