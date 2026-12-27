import {equivalence} from '../symbolic/rational';

type Kind='polynomial'|'set'|'interval'|'vector'|'matrix'|'real';
export type Task={id:string;field:string;level:number;kind:Kind;answer:string;zh:string;en:string;why:[string,string]};
export const tasks:Task[]=[
 {id:'critical-points',field:'calculus',level:2,kind:'set',answer:'{-2,2}',zh:'求实函数 x³−12x 的全部驻点横坐标。',en:'Find every real stationary abscissa of x³−12x.',why:['令 3x²−12=0，导数在其余实数处非零。','The derivative 3x²−12 vanishes precisely at these two points.']},
 {id:'tangent-polynomial',field:'calculus',level:1,kind:'polynomial',answer:'3*x-2',zh:'写出 x³ 在 x=1 处的一阶泰勒多项式。',en:'Give the first Taylor polynomial of x³ at x=1.',why:['函数值为 1，斜率为 3，故得 1+3(x−1)。','The value is 1 and the slope is 3, giving 1+3(x−1).']},
 {id:'project-line',field:'linear',level:2,kind:'matrix',answer:'[[0.5,0.5],[0.5,0.5]]',zh:'写出欧氏平面上向直线 y=x 正交投影的标准矩阵。',en:'Give the standard matrix for orthogonal projection onto y=x in the Euclidean plane.',why:['投影把两个坐标都换成它们的平均值。','The image has both coordinates equal to their mean.']},
 {id:'null-coordinate',field:'linear',level:1,kind:'vector',answer:'[-2,1,1]',zh:'求实向量 (a,b,1)，使它与 (1,2,0)、(0,1,−1) 都正交。',en:'Find the real vector (a,b,1) orthogonal to (1,2,0) and (0,1,−1).',why:['两式为 a+2b=0 和 b−1=0。','The dot products give a+2b=0 and b−1=0.']},
 {id:'conditional-coin',field:'probability',level:1,kind:'real',answer:'0.3333333333333333',zh:'独立掷两次公平硬币，已知至少一次正面。两次都是正面的概率是多少？',en:'Two independent fair tosses give at least one head. What is the conditional probability of two heads?',why:['条件下 HH、HT、TH 仍等可能。','HH, HT and TH remain equally likely.']},
 {id:'coupling',field:'probability',level:3,kind:'interval',answer:'[0.3,0.6]',zh:'已知 P(A)=0.7，P(B)=0.6，未假设独立。求 P(A∩B) 所有可取值。',en:'Given P(A)=0.7 and P(B)=0.6, without independence, give the attainable interval for P(A∩B).',why:['并集概率不超过 1，交集概率不超过 0.6。在两端点的联合分布间混合可取遍中间值。','Bound the union by 1 and the intersection by 0.6. Mixtures of the endpoint laws attain the interior.']},
 {id:'mobius-value',field:'complex',level:1,kind:'vector',answer:'[0,1]',zh:'将 (1+i)/(1−i) 表示为 [实部,虚部]。',en:'Express (1+i)/(1−i) as [real part, imaginary part].',why:['分子分母同乘 1+i，得到 2i/2。','Multiply both parts by 1+i to obtain 2i/2.']},
 {id:'square-jacobian',field:'complex',level:2,kind:'matrix',answer:'[[2,-4],[4,2]]',zh:'按实部、虚部排列，求 z² 在 1+2i 的实雅可比矩阵。',en:'Find the real Jacobian of z² at 1+2i in real, imaginary order.',why:['对 (x²−y²,2xy) 分别求偏导。','Differentiate (x²−y²,2xy) with respect to x and y.']},
 {id:'forced-ode',field:'ode',level:2,kind:'polynomial',answer:'x^2+2*x+2',zh:'求 y′=y−x² 的多项式解。',en:'Find the polynomial solution of y′=y−x².',why:['代入二次式比较系数，齐次项 C exp(x) 只能取 C=0。','Match coefficients of a quadratic. The homogeneous term C exp(x) requires C=0.']},
 {id:'logistic-fixed',field:'ode',level:2,kind:'set',answer:'{0,1,3}',zh:'对 y′=y(1−y)(3−y)，列出所有实平衡点。',en:'List all real equilibria of y′=y(1−y)(3−y).',why:['常数解要求右端为零。','Constant solutions require a zero of the right side.']},
 {id:'damping-step',field:'numerical',level:2,kind:'interval',answer:'(0,0.5)',zh:'对 y′=−4y 求显式欧拉法使每个非零解的绝对值严格减小的正步长区间。',en:'For y′=−4y, which positive explicit Euler steps strictly reduce the magnitude of every nonzero state?',why:['需要 |1−4h|<1，两个端点均排除。','Require |1−4h|<1. Neither endpoint contracts.']},
 {id:'rounding-cancellation',field:'numerical',level:3,kind:'real',answer:'0',zh:'IEEE 二进制双精度就近舍入，平局取偶。逐步求 (2⁵³+1)−2⁵³ 的浮点结果。',en:'In binary64 with nearest-even rounding after each operation, evaluate (2⁵³+1)−2⁵³.',why:['加法结果在相邻浮点数正中，舍入到 2⁵³。','The sum is a midpoint and rounds to 2⁵³.']}
];
export function assess(task:Task,input:string):'correct'|'retry'|'invalid'|'domain'|'unknown'{
 const s=input.trim();
 if(!s||s.length>160)return 'invalid';
 const close=(a:number,b:number)=>Math.abs(a-b)<=1e-10*Math.max(1,Math.abs(b));
 const numeric=(v:unknown):v is number=>typeof v==='number'&&Number.isFinite(v);
 function pair(a:unknown,b:unknown):boolean{
  if(numeric(a)&&numeric(b))return close(a,b);
  if(Array.isArray(a)&&Array.isArray(b)&&a.length===b.length)return a.every((v,i)=>pair(v,b[i]));
  return false;
 }
 try{
  if(task.kind==='polynomial'){
   const evidence=equivalence(s,task.answer);
   return evidence==='exact'?'correct':evidence==='conditional'?'domain':'unknown';
  }
  if(task.kind==='matrix'||task.kind==='vector'||task.kind==='real'){
   const answer=JSON.parse(s);
   return pair(answer,JSON.parse(task.answer))?'correct':'retry';
  }
  const read=(raw:string)=>{
   const items=raw.slice(1,-1).split(',').map(v=>v.trim());
   if(items.some(v=>!/^[-+]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(v)||!numeric(Number(v))))throw RangeError('number');
   return items.map(Number);
  };
  const a=read(s),b=read(task.answer);
  if(task.kind==='interval'){
   if(!/^[[(].*[\])]$/.test(s)||a.length!==2||a[0]>a[1])return 'invalid';
   return s[0]===task.answer[0]&&s.at(-1)===task.answer.at(-1)&&pair(a,b)?'correct':'retry';
  }
  if(!s.startsWith('{')||!s.endsWith('}'))return 'invalid';
  const order=(v:number[])=>[...new Set(v)].sort((x,y)=>x-y);
  return pair(order(a),order(b))?'correct':'retry';
 }catch{return 'invalid'}
}
