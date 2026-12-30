# 许可与第三方声明（License & Third-Party Notices）

## 1. 原书版权与译本许可

- **原书**：*Complex Analysis: A Visual and Interactive Introduction*
- **作者**：Juan Carlos Ponce Campuzano
- **原站**：https://complex-analysis.com/
- **原书版权**：Copyright © 2019 Juan Carlos Ponce Campuzano
- **原书许可**：Creative Commons Attribution-NonCommercial-ShareAlike 4.0 International（**CC BY-NC-SA 4.0**）。原书许可声明随本译本一并分发（`LICENSE`）。[完整许可条款](https://creativecommons.org/licenses/by-nc-sa/4.0/legalcode)。
- **本译本（修改/改编部分）许可**：遵循 CC BY-NC-SA 4.0 的“相同方式共享”要求，本非官方简体中文译本整体以 **CC BY-NC-SA 4.0** 授权发布，仅限非商业用途。
- **非官方声明**：本译本由第三方独立完成，**未获 Juan Carlos Ponce Campuzano 授权代表其官方版本，亦不代表作者对译文准确性的认可或背书**。读者如发现译本问题，请优先对照英文原版，不应将译本文本误归于作者原意。

### CC BY-NC-SA 4.0 第 3 条要求的修改标示（Modification Statement）

本译本相对上游英文版本作出的主要修改已在以下位置公开说明：
1. 全站 `content/` 页面 `<main>` 散文、定理/证明、图注、导航、按钮与 ARIA 标签的中文化（公式令牌不变）；
2. `index.html`、`table_of_contents.html`、`license.html`、`thanks.html`、`bibliography.html` 与 XHR 片段的中文化，并在 `license.html` 页面中内嵌了专门的《非官方简体中文译本声明》区块，在每个页面页脚附加 `非官方简体中文译本 · English · CC BY-NC-SA 4.0` 标识及原站英文版链接；
3. 部分小程序界面文本中文化、外部脚本/图片/字体资源路径的本地化、Google Analytics 统计代码的移除，以及 `ERRATA.zh-CN.md` 中明示的 3 处非数学链接锚点修正。

## 2. 第三方开源库与许可证

以下组件随站点本地分发或通过原站配置引用，各自权利归其原作者所有：

| 组件 | 用途 | 许可证（以随附文件/源码头部为准） | 来源 |
|---|---|---|---|
| MathJax 3 | 数学公式渲染 | Apache License 2.0（`vendor/mathjax/LICENSE` 随包附带） | https://www.mathjax.org/ |
| Font Awesome 6.5.1 (Free) | 图标字体 | 图标：CC BY 4.0；字体：SIL OFL 1.1；代码：MIT（`vendor/fontawesome-free/LICENSE.txt` 随包附带） | https://fontawesome.com/ |
| LaTeX.CSS | 基础排版样式（含本译本在其 `style.css` 副本上修改的伪元素标签与中文样式） | MIT License | https://latexcss.com/ |
| Prism.js | 代码高亮 | MIT License | https://prismjs.com/ |
| p5.js（1.4.0、1.1.9、1.9.1 等本地文件） | 本地交互绘图小程序 | LGPL-2.1（库头部版权与 p5.js 官方许可一致） | https://p5js.org/ |
| Three.js（r135，经 threejs-with-controls 构建的 `three.min.js`） | MathCell 三维图形渲染 | MIT License（文件头含 `SPDX-License-Identifier: MIT`） | https://threejs.org/ |
| MathCell | 可交互微积分/复变数学组件（含 `content/js/mathcell.js` 与 `applets/mathcell/`） | MIT License（上游 `paulmasson/mathcell` GitHub 仓库 API 返回 `spdx_id: MIT`） | https://github.com/paulmasson/mathcell |
| CindyJS（含 `applets/cindyjs/` 下 Cindy.js / CindyGL.js） | 交互几何与域着色小程序 | 源码头部声明：“Mostly licensed under the Apache License 2.0, but subprojects may use different licensing”（© 2014-2016 The CindyJS Project） | https://cindyjs.org/ |
| domainColoring 类（`applets/p5js/domain-coloring/iframe/libs/domainColoring.min.js`） | 域着色绘制 | 文件头声明 CC BY-SA 4.0（链接 `creativecommons.org/licenses/by-sa/4.0/`），作者 Juan Carlos Ponce Campuzano (2020) | https://www.dynamicmath.xyz/complex/dctools/ 与原书作者 |
| HSLuv（`hsluvmin.js`） | 域着色色彩空间转换 | MIT License（HSLuv 项目标准许可） | https://www.hsluv.org/ |
| Complex.js（`Complex.min.js`） | 复数运算库 | MIT License（Complex.js 项目标准许可） | https://github.com/rawify/Complex.js |
| amCharts（`applets/maps-info/colors/js/`） | 页脚/致谢处访问者世界地图 | amCharts 免费版许可条款（免费版本要求保留 amCharts 品牌署名链接；其品牌署名功能未移除） | https://www.amcharts.com/ |
| GeoGebra 小程序与 `deployggb.js`（远程 `geogebra.org` 加载） | 远程交互几何画布 | GeoGebra 许可（非商业用途免费使用条款，按 GeoGebra 官方许可使用） | https://www.geogebra.org/ |
| YouTube 嵌入视频（`julia_set.html` 远程 iframe） | 作者讲解视频嵌入 | YouTube 标准嵌入服务条款（版权归视频作者） | https://www.youtube.com/ |

## 3. 外部图片本地化来源与归属

以下 6 张原书外链图片已下载并存放于 `images/external/` 以便离线阅读，其原始 URL 与来源平台如下（版权归原作者/维基共享资源上传方所有，许可以各原页面标注为准；历史人物肖像如欧拉、柯西、魏尔斯特拉斯、黎曼的经典画像多属公有领域，具体以原文件页声明为准）：

| 本地文件 | 内容 | 原始 URL | 来源平台 |
|---|---|---|---|
| `images/external/f1a48a184a.jpg` | Leonhard Euler（莱昂哈德·欧拉）肖像 | https://upload.wikimedia.org/wikipedia/commons/d/d7/Leonhard_Euler.jpg | Wikimedia Commons |
| `images/external/d52a9a284f.png` | William Rowan Hamilton（威廉·罗恩·哈密顿）肖像 | https://upload.wikimedia.org/wikipedia/commons/f/f6/William_Rowan_Hamilton_portrait_oval_combined.png | Wikimedia Commons |
| `images/external/5625e289b2.jpg` | Augustin-Louis Cauchy（奥古斯坦-路易·柯西）肖像 | https://upload.wikimedia.org/wikipedia/commons/d/d3/Augustin-Louis_Cauchy_1901.jpg | Wikimedia Commons |
| `images/external/8f2335f328.jpg` | Karl Weierstrass（卡尔·魏尔斯特拉斯）肖像 | https://upload.wikimedia.org/wikipedia/commons/f/f1/Karl_Weierstrass.jpg | Wikimedia Commons |
| `images/external/40610004f2.jpeg` | Georg Friedrich Bernhard Riemann（伯恩哈德·黎曼）肖像 | https://upload.wikimedia.org/wikipedia/commons/8/82/Georg_Friedrich_Bernhard_Riemann.jpeg | Wikimedia Commons |
| `images/external/999ec6ed0c.svg` | 洛朗级数/圆环域示意图（diagram-laurent.svg） | https://s3.amazonaws.com/media-p.slid.es/uploads/1304482/images/7253947/diagram-laurent.svg | slides.com / slid.es 用户上传媒体 |

## 4. 非商业使用限制提醒

由于原书采用 CC BY-NC-SA 4.0，第三方组件另按各自条款使用，**本交付包（包括静态站与离线 zip）仅限非商业学习与教学使用，不得作为商业出版物或商业付费产品分发**。若需商业使用，须另行取得原作者及相关权利人书面许可。
