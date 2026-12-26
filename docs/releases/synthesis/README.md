# Synthesis 施工记录

同一个函数与观察点驱动曲线、取样表、导数与差分、计算图、定义域和推导。读者可从图上点选，也可以用键盘调节 x，或选择表中的邻点。表格中横线表示数据不可用。棕线练习辨认当前斜率，链接按当前定义域、可导状态及案例选择自学目标，进入自学后按本机设置提供建议。读图练习不写学习档案。

## 课堂案例

|案例|模型与适用范围|初始读数与解释|
|---|---|---|
|小车|匀加速直线运动，位移 2t+0.5t² m，0 至 4 s|1 s 时速度 3 m/s|
|拉杆|长度 1 m，面积 10 mm²，弹性模量 200 GPa，静力轴拉，0 至 4 kN 内假设线弹性小变形|2 kN 时伸长 1 mm，柔度 0.5 mm/kN|
|圆管|稳态不可压，流量 π×10⁻⁴ m³/s，半径 0.5 至 4 cm|2 cm 时平均速度 0.25 m/s，变化率 −0.25 (m/s)/cm|
|冷却|均温，环境恒温，温差 10 exp(−0.1t) K，0 至 4 min|1 min 时斜率约 −0.905 K/min|
|温度场|稳定二次场，沿 y=1 m 截线，x 从 −4 至 4 m|x=1 m 时梯度的 x 分量为 2 K/m|
|围栏|周长 8 m，宽从 0 至 4 m，两端视为退化|宽 1 m 时斜率 2 m²/m，宽 2 m 时面积最大|

课堂假设和数值由本项目设计，不作为工程设计值。参考 [OpenStax 导数定义](https://openstax.org/books/calculus-volume-1/pages/3-1-defining-the-derivative)、[应力应变](https://openstax.org/books/university-physics-volume-1/pages/12-3-stress-strain-and-elastic-modulus)与[流量守恒](https://openstax.org/books/college-physics-2e/pages/12-1-flow-rate-and-its-relation-to-velocity)。仅参考通用数学与物理关系，文字、算例、图、代码均自编。未收录外部教材段落、模型权重或数据。六个初始斜率由 Julia 独立公式重算，另在每个案例的 79 个内点与差分对照。

## 性能与失败机制

- 打开取样表才创建 Worker，主线程忽略旧响应。禁用线程、加载失败或 2.5 秒无结果时回退到同步计算。无 WebGL2 时用可调截面表显示三维函数。图表主要采用 SVG，首页不下载工程模型、线程脚本或 Three.js。
- 缓存 8 个表达式与 3 个视图。32 次调整步长、函数与视图固定，重新解析采样合计约 18.56 ms，复用约 0.37 ms，两次校验和相同。这是单次内核测试，未计 DOM、网络或绘制。见[原始结果](../../../benchmarks/synthesis.json)。
- 图像使用浮点计算。展开表格按精确有理式复算十进制输入，超出预算时标明未得到精确值。消去示例在 x=1 时浮点为 0，精确复算为 1。有限采样仍可能遗漏高频、孤立点或窄峰。取余跳点与 atan2 分支切口另做分割。
- [浏览器实验](../../../benchmarks/backends.json)以 4096 个 Float32 输入测试平方，比较相同存储精度下的最大绝对误差。四次 Wasm 检测结果均为 0 误差。默认三种无头内核未取得 WebGPU 适配器。完整 Chromium 取得适配器，首批 GPU 初始化、编译、执行和回读约 410.6 ms，误差 0。计时器分辨率可能显示 0 ms。样本不能说明通用加速比，Wasm 与 GPU 仅在离线实验中使用。
- 浏览器基准需先 npm run build，再 npm run bench:backends。数学实验运行 npm run bench:lab。测试环境需要安装 Playwright 的 Chromium、Firefox 和 WebKit。正式站点没有计算服务依赖。

## 验收范围

脚本对三种语言检查不可导点、工作线程或 CPU 表格、管流切换和查询串，并验证旧分享参数、历史、重载、真实 404、无脚本公式与章节。Chromium 枚举所有旧实验，其余配置逐语言抽验实验，均验证每个章节锚点。可设置 VC_CHROME=1 增加本机 Chrome。发行完成后，带实际提交、部署及线上复验记录的证据另附于 Release。

[研究维护与可选联动](../../research/integrations.md) · [机器清单](../../../lab/catalog.json)
