# Mathematica 稳定版

[阅读教材](https://styayur.github.io/matsh/zh-CN/chapters/) · [数学书架](https://styayur.github.io/matsh/zh-CN/library/) · [函数实验室](https://styayur.github.io/matsh/zh-CN/lab/) · [自学路径](https://styayur.github.io/matsh/zh-CN/learn/) · [练习与工程案例](https://styayur.github.io/matsh/zh-CN/practice/)

从教材的面积一章调节中点矩形，再到练习区求两秒内的累计流量。要从现象追溯公式，可以用 Ctrl 或 Cmd 加 K 切换搜索范围，从标题与关键词切换到教材全文或 TeX。仅在选择正文或公式并输入查询后才取回相应语言的整书索引，查询在本地执行。链接中的表达式和参数会随访问请求发送给托管方。

## 相对 v0.6.0

|能力|Synthesis|Mathematica|
|---|---|---|
|正式教材与正文|目录映射，正文 0|一部双语书，正式构建 73/73 项，含 59 章和 5 篇附录|
|教材数学内容|无完整阅读正文|按英文出现次数计 13,602 个公式、290 个 Example、650 个 Question 和 3,006 个 Julia 单元|
|实验与练习|37 个注册实验、8 个自学单元、16 道诊断题|保留原有内容，新增 7 个随书实验、8 道分步练习、7 个工程案例和 6 个带题解的实验专题|
|发现与复习|章节和实验检索、自学记录|全站分区检索、跨课程先修图、书签、错题回顾与本地导出|

按独立交互入口计 37+7+7+6=57 个，复用挂载不增加数量。相似数学模型可能在不同入口出现，数字不代表 57 种不同算法。通用实验室、内置预设、静态输出与站外资源均不计入。原著单数标题计数排除双语重复，不把子问或代码调用另计为习题。原有 16 道诊断题、8 道分步练习和 6 道专题题单列。

## 验收与边界

每次发布均以主分支 CI 和实际部署的提交为准。验证涵盖 Julia 基准复算、浏览器键盘与窄屏、历史深链、导出格式、内容和依赖安全。发行前后分别记录匿名访问数据。移动布局为模拟，未做实机、完整屏幕阅读器认证或课堂成效研究。数值核验只适用于指定表达式及误差范围。证明题由读者对照论证自查。

教材完整率按授权可用的正式篇目正文计算。独立图片、未复现的问答组件与部分动态输出另记。未重跑完整 Quarto 构建。六个实验专题与站外参考书均不计入正式教材数量。完整方法见 [Corpus](../../releases/corpus/README.md)、[Exegesis](../../releases/exegesis/README.md)、[Praxis](../../releases/praxis/README.md)、[Universalis](../../releases/universalis/README.md) 和[来源审计](../../research/textbooks.md)。

后续优先逐项核实独立素材、在锁定的 Julia 环境重算更大范围的代码，补充真实移动设备和辅助技术测试，并在获得自愿参与后开展学习路径研究。保留[可选的外部接口](../../research/integrations.md)，无需外部账户或付费服务。
上线复验完成后的资料可从 [v1.0.0 发行附件](https://github.com/styayur/matsh/releases/tag/v1.0.0) 获取，包括中文报告、五版 JSON 汇总和附 SHA-256 清单的证据包。CI 原始构建日志仍由 GitHub 按保留策略管理。
