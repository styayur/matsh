export const examples = [
  ['abs(x)', '连续就一定有切线吗？','Does continuity guarantee a derivative?', '在 0 处，左斜率 −1，右斜率 1。对称差分为 0，左右极限却不相同。', 'At 0 the slopes are −1 and 1. The centered difference is zero despite the unequal limits.'],
  ['x^3','斜率为零就是极值吗？','Does zero slope mean an extremum?', '在 0 处导数为 0，左右函数值却一负一正，曲线继续上升。','At 0 the derivative vanishes. The function still increases through zero.'],
  ['sin(x)/x','极限就是函数值吗？','Is the limit the function value?', '0 处分母为零。夹逼定理给出极限 1，原函数在这里没有值。','The squeeze theorem gives limit 1. Division by zero leaves a hole.'],
  ['-1','定积分总为正吗？','Are integrals always positive?', '从 0 到 1 的有向面积为 −1。几何面积才是 1。','The signed area from 0 to 1 is −1. The geometric area is 1.'],
  ['1/(1-x)','泰勒展开在何处有效？','Where does the Taylor series work?', '在原点展开得到几何级数。x=2 时通项 2ⁿ 不趋零，但函数值为 −1。','The Maclaurin series is geometric. At 2 its terms do not tend to zero, although f(2)=−1.'],
  ['(1e16+x)-1e16','计算结果总是真值吗？','Do computations always give the true value?', '实数域中结果是 x。在 x=1 处，1e16+1 舍入后丢掉了 1，再相减得到 0。','Over the reals this is x. At x=1 the intermediate addition rounds away the unit and subtraction returns 0.'],
  ['1/(x-0.13)','曲线会穿过竖直渐近线吗？','Can this graph cross its vertical asymptote?', '分母在 0.13 为零。左右两支不能相连。','The denominator vanishes at 0.13. Keep the branches separate.'],
  ['exp(-5000*(x-0.25)^2)','放大后能看到什么？','What does zoom reveal?', '峰顶在 0.25。取样太稀会漏掉窄峰。','The maximum lies at 0.25. Coarse sampling may miss a narrow peak.'],
] as const;
