import {compile} from '@/math/expr';
import {l} from './units';
import type {Loc} from '@/lib/types';

export interface Problem {
 id:string; concept:string; slug:string; kind:Loc; ask:Loc; hints:[Loc,Loc]; solution:Loc; answer?:number;
}
const calculation=l('计算','Calculation'),proof=l('证明','Proof'),counter=l('反例','Counterexample');
export const problems:Problem[]=[
 {id:'grid',concept:'function',slug:'basics-ranges',kind:l('概念','Concept'),
 ask:l('每隔 0.125 秒记录一次，包含 0 秒和 2 秒。应预留几行？','Sample every 0.125 s from 0 to 2 s inclusive. How many rows are needed?'),
 hints:[l('先数时间段。','Count time intervals first.'),l('单独数起点。','Count the initial instant separately.')],
 solution:l('2 ÷ 0.125 = 16 段。包含起点，行数为 17。','There are 2/0.125 = 16 intervals. Include the starting instant for 17 rows.'),answer:17},
 {id:'hole',concept:'limit',slug:'limits-limits',kind:proof,
 ask:l('由极限的定义证明，当 x 趋于 2 时，(x²−4)/(x−2) 趋于 4。','Prove from the definition that (x²−4)/(x−2) tends to 4 as x tends to 2.'),
 hints:[l('先写 0 < |x−2|。','Start with 0 < |x−2|.'),l('把与 4 的距离化简。','Simplify the distance to 4.')],
 solution:l('任给 ε>0，取 δ=ε。若 0<|x−2|<δ，分母非零，故原式等于 x+2，与 4 相距 |x−2|<ε。删心条件允许约分，没有定义 x=2 的函数值。','Given ε>0 take δ=ε. For 0<|x−2|<δ the denominator is nonzero, so the quotient is x+2. Its distance to 4 is |x−2|<ε. No value at the hole is required.')},
 {id:'jump',concept:'continuity',slug:'limits-continuity',kind:counter,
 ask:l('若序列 f(1/n) 收敛到 f(0)，函数必在 0 连续吗？','Does convergence of f(1/n) to f(0) force continuity at zero?'),
 hints:[l('这些点全在零点右侧。','These points lie to the right of zero.'),l('尝试分段常数。','Try a piecewise constant function.')],
 solution:l('取 x≥0 时为 1，x<0 时为 0。样本恒为 1，左极限却为 0，故不连续。','Let f be 1 on x≥0 and 0 on x<0. All samples equal 1, but the left limit is zero. Continuity fails.')},
 {id:'velocity',concept:'slope',slug:'derivatives-derivatives',kind:calculation,
 ask:l('位移 s(t)=t³−2t 米，t 以秒计。在 t=2 时速度是多少 m/s？','Displacement is s(t)=t³−2t meters, time in seconds. Find the velocity at 2 s in m/s.'),
 hints:[l('速度是位移导数。','Velocity differentiates displacement.'),l('t³ 的导数为 3t²。','The derivative of t³ is 3t².')],
 solution:l('s′(t)=3t²−2。代入 2 得 12−2=10 m/s。','s′(t)=3t²−2. At 2 this gives 12−2=10 m/s.'),answer:10},
 {id:'volume',concept:'area',slug:'integrals-area',kind:l('建模','Modeling'),
 ask:l('流量为 1+t² L/s，t 为秒数。前 2 秒累积多少升？','The flow rate is 1+t² L/s, with t measured in seconds. How many liters pass in the first 2 s?'),
 hints:[l('每小段体积约为流量乘时长。','Multiply flow by duration on each small interval.'),l('从 0 到 2 积分。','Integrate from 0 to 2.')],
 solution:l('原函数为 t+t³/3。上下限相减得 2+8/3=14/3 L。','Evaluate t+t³/3 at 2 and subtract its value at 0, giving 14/3 L.'),answer:14/3},
 {id:'tail',concept:'series',slug:'limits-sequences-series',kind:calculation,
 ask:l('从 k=0 起累加 (1/2)ᵏ，取前五项。尾和是多少？','Sum (1/2)ᵏ starting at k=0. What remains after five terms?'),
 hints:[l('第一项被遗漏的指数是 5。','The first omitted exponent is 5.'),l('尾项仍是等比级数。','The tail is itself geometric.')],
 solution:l('首项 1/32，公比 1/2。尾和为 (1/32)/(1−1/2)=1/16。','The tail starts at 1/32 with ratio 1/2, hence (1/32)/(1−1/2)=1/16.'),answer:1/16},
 {id:'growth',concept:'evolution',slug:'odes-euler',kind:l('综合','Synthesis'),
 ask:l('y′=2y，y(0)=1。用步长 1/4 作两次显式欧拉步，求 y(1/2) 的近似值。','For y′=2y, y(0)=1 take two explicit Euler steps of length 1/4. Approximate y(1/2).'),
 hints:[l('每步用旧的 y 求斜率。','Use the previous y in the slope.'),l('每步乘以 1+2h。','Multiply by 1+2h each time.')],
 solution:l('递推 yₖ₊₁=1.5yₖ，得 1.5 与 2.25。精确值 e 更大，不能把两步结果当作解析解。','The multiplier is 1.5. The iterates are 1.5 and 2.25, below the exact endpoint e.'),answer:2.25},
 {id:'steepest',concept:'field',slug:'derivatives-related-rates',kind:proof,
 ask:l('证明 T=x²+y² 在 (3,4) 的最大单位方向导数是 10，并找出方向。','Prove the largest unit directional derivative of T=x²+y² at (3,4) is 10. Identify the direction.'),
 hints:[l('先求梯度。','Compute the gradient.'),l('写成内积，检查柯西不等式取等条件。','Write a dot product and check equality in Cauchy–Schwarz.')],
 solution:l('梯度为 (6,8)。与单位向量的内积不超过 √(36+64)=10。同向单位向量 (3/5,4/5) 取得上界。','The gradient is (6,8). Its dot product with a unit vector is at most √(36+64)=10. Equality holds along (3/5,4/5).')},
];
export function checkAnswer(problem:Problem,input:string){
 if(problem.answer===undefined)return 'manual';
 if(!input.trim()||input.length>120)return 'invalid';
 try{
  const expr=compile(input);
  if(expr.graph.nodes.some(t=>t.op==='x'))return 'invalid';
  const result=expr.fn(0);
  if(!Number.isFinite(result))return 'invalid';
  return Math.abs(result-problem.answer)<=1e-8?'correct':'retry';
 }catch{return 'invalid'}
}
