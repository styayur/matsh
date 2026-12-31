# 许可证与署名说明（中英对照）

## 原始作品 / Original work
- 书名：*Linear Algebra – 2nd edition*（《线性代数》第二版）
- 作者 / Authors：André Hensbergen、Nikolaas Verhulst
- 出版 / Publisher：TU Delft OPEN Books
- 出版年份 / Year：2025（2025-11-21 出版）
- DOI：https://doi.org/10.59490/mt.241
- 在线教材：https://interactivetextbooks.tudelft.nl/linear-algebra/
- 源码仓库：https://github.com/TUDelft-PRIME-Books/Linear-Algebra

## 许可证 / License
本原始作品依据 **Creative Commons Attribution 4.0 International（CC BY 4.0）**
许可发布（个别材料可能存在例外，见下）。原文：

> © Copyright 2025 André Hensbergen, Nikolaas Verhulst.
> This work is licensed under a Creative Commons Attribution 4.0 International License.

CC BY 4.0 要求：署名（Attribution）、表明变更（Indicate changes）、按相同方式
说明许可证。本中文译本作为对原始作品的**演绎作品（adaptation）**，继续遵循
CC BY 4.0，并额外标注：
- 原作者与原始出处（如上）。
- 本译本为**非官方简体中文本地化译本**，仅供学习使用。
- **本译本不代表获得原作者或代尔夫特理工大学（TU Delft）的官方认可或背书。**

## 已知许可证例外 / Known license exceptions
以下个别材料的许可证与全书不同，改编时须同时遵守其许可证（保留署名、按相同
方式共享等）：
- `Chapter1/Cross_Product.md`：右手定则插图，**CC BY-SA 3.0**。
- `Chapter2/LinearIndependence.md`：足球积分表示例，**CC BY-SA 4.0**。
（详见相应文件内的图注与元数据。）

## 交互式第三方组件 / Third-party interactive components
- 交互式习题由 **Grasple** 嵌入（`embed.grasple.com`）。上游 `teachbooks_sphinx_grasple` 插件在文档语言为 `zh` 时不附加 `language` 查询参数（仅 `en`/`nl` 附加），Grasple 题库 UUID 与题目内容完全未改动。
- 交互式数学模型由 TU Delft 的 **openla** 服务提供（`openla.ewi.tudelft.nl`）。上游 `sphinx_prime_applets` 插件固定将 `lang` 参数覆写为 Sphinx `language` 配置值，故中文版 iframe URL 带 `lang=zh`（英文基线为 `lang=en`）。
- 数学渲染使用 **MathJax**（许可证 **Apache License 2.0**）：在线版 `_build/html` 按上游机制从 jsDelivr CDN 加载；`qa/build_offline.py` 生成的离线包内置 MathJax 3.2.2 `es5` 完整组件及许可证全文（`_static/mathjax/LICENSE`），数学公式可完全离线渲染。
以上第三方交互组件（Grasple、openla）的版权与使用条款归属其各自所有者；本译本通过 `<iframe>` 引用，**未改写其代码或题目数据**。这两个组件**依赖外部网络**，离线环境不可用。

## 中文译本的变更 / Changes in this translation
- 全部正文、标题、图注、练习题提示与反馈、附录、导航与界面文本译为简体中文。
- 保留全部数学公式、证明、例题与习题的原始内容与数值。
- 保留全部标签、交叉引用、grasple/applet 的 URL 与交互逻辑。
- 新增中文排版样式（`_static/zhcn.css`）、术语表与本地化工程文件。
- 未删除或删减任何教材内容。