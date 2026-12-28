// The primary sense of a reading entry. Editorial notes are separate from book counts.
export const senses={
 object:['数学对象','Object'],definition:['定义','Definition'],theorem:['定理','Theorem'],
 axiom:['公理','Axiom'],operation:['运算','Operation'],method:['证明方法','Proof method'],
 algorithm:['数值算法','Numerical algorithm'],model:['应用模型','Model'],
 goal:['学习目标','Learning goal'],misconception:['常见误解','Misconception']
} as const;
export type Sense=keyof typeof senses;
const groups:Partial<Record<Sense,string>>={
 definition:'limit continuity independence conditional sigma absolute-continuity almost-sure in-prob weak unbiased sufficient complete-stat uniform-integrability markov recurrence period stationary power',
 theorem:'ivt mvt ftc lln clt renewal-limit optional martingale-limit',
 operation:'derivative integral lebesgue expectation conditional-mean covariance variance mean sample-var transform substitution parts implicit counting',
 algorithm:'newton quadrature finite-difference euler bootstrap randomization',
 model:'regression multiple logistic process gbm birthday monty buffon bertrand branching ehrenfest'
};
const assigned=new Map(Object.entries(groups).flatMap(([sense,ids])=>ids.split(' ').map(id=>[id,sense as Sense] as const)));
export function primarySense(id:string,application:boolean):Sense{
 return assigned.get(id)??(application?'model':'object');
}
type Commentary={
 id:string;sense:Sense;target:string;relation:'counterexample'|'formulation'|'requires'|'uses';
 zh:string;en:string;
};
// Each note supplies its own reasoning and cites a reading for the underlying concept.
// Neither notes nor their links are textbook concepts or core mathematical edges.
const notes:Commentary[]=[
 {id:'normalization',sense:'axiom',target:'prob-measure',relation:'formulation',
  zh:'归一性公理要求整个样本空间的概率为 1。有限测度若总质量为正，除以总质量即可归一化。',
  en:'Normalization requires probability one for the sample space. Divide a finite measure of positive mass by its total mass to normalize it.'},
 {id:'sandwich',sense:'method',target:'limit',relation:'uses',
  zh:'夹逼法。在去心邻域内给函数找上下界。若两界趋于同一有限值，函数与该值的距离也趋于零。',
  en:'Squeeze a function between two bounds on a punctured neighborhood. When both approach the same finite value, the distance to that value tends to zero.'},
 {id:'test-size',sense:'goal',target:'power',relation:'requires',
  zh:'在同一拒绝域下比较两种概率。原假设成立时求第一类错误概率，给定备择参数时求功效。',
  en:'Keep the rejection region fixed. Compute the type I error probability under the null and power at a specified alternative.'},
 {id:'disjoint-independent',sense:'misconception',target:'independence',relation:'counterexample',
  zh:'互斥并不推出独立。公平硬币正、反面事件的交集概率为零，两概率的乘积却为 1/4。',
  en:'Disjointness does not imply independence. Heads and tails on one fair toss have joint probability zero, but the product is 1/4.'},
 {id:'zero-correlation',sense:'misconception',target:'covariance',relation:'counterexample',
  zh:'零协方差不足以推出独立。令 X 在 −1、0、1 上等概率分布，Y=X²。由对称性 E[XY]=E[X]=0，但 Y=0 恰好意味着 X=0。',
  en:'Zero covariance need not imply independence. For X uniform on −1, 0, 1 and Y=X², symmetry gives E[XY]=E[X]=0, yet Y=0 exactly when X=0.'},
 {id:'density-mass',sense:'misconception',target:'density',relation:'counterexample',
  zh:'密度可以大于 1。在 (0,1/2) 上均匀分布的密度为 2，积分为 1，每个单点的概率为零。',
  en:'A density can exceed one. The uniform density on (0,1/2) equals two, integrates to one and assigns zero mass to every point.'},
 {id:'complex-lines',sense:'misconception',target:'complex-cr',relation:'counterexample',
  zh:'实可微不保证复可微。对于共轭映射，沿实轴和虚轴的差商分别为 1 和 −1。',
  en:'Real differentiability does not ensure complex differentiability. Conjugation gives quotients 1 and −1 along the real and imaginary directions.'},
 {id:'wedge-form',sense:'definition',target:'linear-wedge',relation:'formulation',
  zh:'平面面积形式 dx∧dy 在向量 u、v 上的值为 u₁v₂−u₂v₁。把参数曲面的面积形式拉回参数域时要保留定向。',
  en:'The planar area form dx∧dy evaluates to u₁v₂−u₂v₁ on u and v. Pull back oriented area forms to a parameter domain with the sign of the orientation.'},
 {id:'linear-differential',sense:'definition',target:'calculus-direction',relation:'formulation',
  zh:'对可微实值函数，微分是作用在增量上的线性泛函，即一阶协变张量。欧氏坐标下 df(v)=∇f·v。',
  en:'For a differentiable real-valued function the differential is a linear functional on increments, a covariant tensor of order one. In Euclidean coordinates df(v)=∇f·v.'}
];
export function annotateConcepts(lookup:(id:string)=>{route:string}){
 return notes.map(n=>({...n,from:n.id,to:n.target,source:lookup(n.target).route,status:'authored' as const}));
}
