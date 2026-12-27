# 数学对象和可选联动

实验室的“保存这个数学对象”导出 JSON。schema 为 visualcalculus/1。graph 保留 source、拓扑序 nodes 与 domain 约束，at 和 h 是观察点与差分步长，steps 是逐节点数值、导数和规则。model 为匹配的案例标识，derivation 为规则、条件和证据。无法确认的非有限值序列化为 null，读取方禁止当作零。大小与适用域按原解析器和模型检查。导出不含个人记录、浏览历史、来源参数或存储键。读取第三方对象时应使用受限解析器重新解析 source，不执行内容。本站不接受跨窗指令。

可分享[温度截线](https://styayur.github.io/matsh/zh-CN/lab/?expression=x%5E2%2B1&at=1#graph)，外部网页也可用标准 iframe 引用。链接含表达式和视图参数，分享或访问深链会把查询串交给站点托管方。请勿在公式中填写私人信息。

```html
<iframe title="沿截线观察变化率" loading="lazy" referrerpolicy="no-referrer"
  src="https://styayur.github.io/matsh/zh-CN/lab/?expression=x%5E2%2B1&amp;at=1#graph"
  width="100%" height="720"></iframe>
```

|项目|可选接口和边界|
|---|---|
|Jielliuq|将截线的一阶与二阶数据作为切向量和曲率的输入，另行提供参数化与坐标系|
|Pearlite727|引用 rod 案例，参数必须附单位、材料状态和线弹性假设，保留浅纸色与低对比装饰|
|V2Wpro|引用 field 截线与等高线演示，单方向斜率不足以重建全梯度|
|AnamaAura|可在用户侧索引静态 search-index.json、章节链接和概念关系，禁止提交学习档案|
|Atelier|通过深链或上方嵌入示例引用，保留版本、条件和来源|

这些是可选的文件与链接接口，未声称外部项目已实现适配。没有修改相邻仓库。

## 研究清单维护

每次替换算法前按 lab/catalog.json 的 id 追溯记录，在原始论文或维护者文档核查边界和许可证。先保留可反驳的输入与期望，再在 lab 独立实现。将对照结果放入 benchmarks，记录环境、预算、失败条件和决定。更新清单与课程解释，同时运行 npm test 校验唯一标识、来源、阶段、字段和证据文件。候选退回或淘汰时保留失败结果，避免重复试错。

后续优先比较高频区间包围与别名检测、可微编程的反向模式、受限证明助手，以及约束生成的最小反例。程序合成和神经符号系统须先提供可检查的证据与资源上限。本地小模型需要得到授权的真实学习数据才能校准，当前实验不作学习效果推断。

## 1.0 静态接口

- Pearlite727 可链接 [轴向伸长](https://styayur.github.io/matsh/zh-CN/practice/#case-bar)。传递材料状态或几何数据仍需单独协定，默认不交换。
- Jielliuq 可引用 [投影与残差](https://styayur.github.io/matsh/zh-CN/library/#projection) 的方向约定。使用实验室导出时，先核实参数化、定义域与坐标单位。
- AnamaAura 可在用户选择后读取 [library.json](https://styayur.github.io/matsh/library.json)。按 schema、课程、书目和篇目 ID 关联，区分 book、experimental 和独立的 references。链接相对语言根目录解析。
- Atelier 可使用带锚点的只读深链。需要固定内容时记录 [revision.json](https://styayur.github.io/matsh/revision.json) 的版本和提交，并链接相应的 GitHub 标签。生产 URL 随发布更新。

以上接口只需静态文件或普通链接。没有安装跨项目依赖、引入自动同步或写入相邻项目。外部应用未做端到端联调。
