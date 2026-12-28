import {readings} from './relations.ts';
import {annotateConcepts,primarySense} from './ontology.ts';
import {foundations,applications} from './topics.ts';
import calculus from '../../books/fields/calculus.json' with {type:'json'};
import linear from '../../books/fields/linear.json' with {type:'json'};
import probability from '../../books/fields/probability.json' with {type:'json'};
import complex from '../../books/fields/complex.json' with {type:'json'};
import ode from '../../books/fields/ode.json' with {type:'json'};
import numerical from '../../books/fields/numerical.json' with {type:'json'};
// Explicit editorial links. Terms alone never infer an edge.
type Source='read'|'texts/random'|'texts/ims';
type Entry=[id:string,zh:string,en:string,book:Source,section:string,aliases?:string];
const c='read',r='texts/random',i='texts/ims';
const entries:Entry[]=[
 ['function','函数','Function',c,'precalc-functions','映射 mapping'],
 ['limit','极限','Limit',c,'limits-limits'],
 ['continuity','连续性','Continuity',c,'limits-continuity'],
 ['series','级数','Series',c,'limits-sequences-series'],
 ['derivative','导数','Derivative',c,'derivatives-derivatives','微分 differentiation'],
 ['optimum','最优化','Optimization',c,'derivatives-optimization','极值 extrema'],
 ['taylor','泰勒多项式','Taylor polynomial',c,'derivatives-taylor-series-polynomials'],
 ['newton','牛顿法','Newton’s method',c,'derivatives-newtons-method','求根 root finding'],
 ['integral','定积分','Definite integral',c,'integrals-ftc','积分 integration'],
 ['quadrature','数值积分','Numerical integration',c,'integrals-numeric-integrals','求积 quadrature'],
 ['vector','向量','Vector',c,'basics-vectors'],
 ['matrix','随机向量与矩阵','Random vectors and matrices',r,'expect-matrices'],
 ['sets','集合','Set',r,'foundations-sets'],
 ['measure','测度','Measure',r,'foundations-measure'],
 ['events','事件','Events',r,'prob-events'],
 ['space','概率空间','Probability space',r,'prob-probability'],
 ['conditional','条件概率','Conditional probability',r,'prob-conditional','贝叶斯公式 Bayes'],
 ['independence','独立性','Independence',r,'prob-independence'],
 ['variable','随机变量','Random variable',r,'dist-introduction'],
 ['mass','概率质量函数','Probability mass function',r,'dist-discrete','离散分布 PMF'],
 ['density','概率密度函数','Probability density function',r,'dist-continuous','连续分布 PDF'],
 ['cdf','累积分布函数','Cumulative distribution function',r,'dist-cdf','分布函数 CDF'],
 ['joint','联合分布','Joint distribution',r,'dist-joint'],
 ['expectation','数学期望','Expected value',r,'expect-properties','期望 expectation'],
 ['variance','方差','Variance',r,'expect-variance','标准差 standard deviation'],
 ['covariance','协方差','Covariance',r,'expect-covariance','相关系数 correlation'],
 ['conditional-mean','条件期望','Conditional expectation',r,'expect-conditional'],
 ['normal','正态分布','Normal distribution',r,'special-normal','高斯分布 Gaussian'],
 ['binomial','二项分布','Binomial distribution',r,'bernoulli-binomial'],
 ['sample','随机样本','Random sample',r,'sample-introduction'],
 ['mean','样本均值','Sample mean',r,'sample-mean'],
 ['lln','大数定律','Law of large numbers',r,'sample-lln','LLN'],
 ['clt','中心极限定理','Central limit theorem',r,'sample-clt','CLT'],
 ['estimator','点估计','Point estimation',r,'point-estimators','估计量 estimator'],
 ['likelihood','最大似然估计','Maximum likelihood estimation',r,'point-likelihood','MLE'],
 ['sampling','抽样分布','Sampling distribution',i,'foundations-mathematical','标准误 standard error'],
 ['normal-approximation','正态近似','Normal approximation',i,'foundations-mathematical'],
 ['confidence','均值置信区间','Confidence interval for a mean',i,'inference-one-mean','置信水平 CI'],
 ['bootstrap','自助法','Bootstrap',i,'foundations-bootstrapping','重抽样 resampling'],
 ['randomization','随机化检验','Randomization test',i,'foundations-randomization','模拟 simulation'],
 ['test','假设检验','Hypothesis test',r,'hypothesis-introduction','原假设 null hypothesis'],
 ['power','检验功效','Statistical power',i,'foundations-errors','第二类错误 type II error'],
 ['regression','简单线性回归','Simple linear regression',i,'model-slr','最小二乘 least squares residual 残差'],
 ['multiple','多元线性回归','Multiple linear regression',i,'model-mlr'],
 ['slope','回归斜率推断','Inference for the slope',i,'inf-model-slr'],
 ['logistic','逻辑回归','Logistic regression',i,'model-logistic']
];
const topics:{from:string;to:string;type:string;condition:string}[]=[];
const settings:Record<string,Source>={c,r,i};
for(const row of [...foundations,...readings]){
 const [meta,targets,condition]=row.split('|');
 const [id,source,section,zh,...en]=meta.trim().split(' ');
 entries.push([id,zh,en.join(' '),settings[source],section]);
 for(const target of targets.split(' ')){
  const [type,to]=target.includes(':')?target.split(':'):['uses',target];
  topics.push({from:id,to,type,condition});
 }
}
const models:Record<string,string[][]>={calculus,linear,probability,complex,ode,numerical};
let field='';
const applied:{id:string;en:string;zh:string;book:string;route:string;aliases:string}[]=[];
for(const row of applications){
 const [key,...targets]=row.split(' ');
 if(!targets.length){field=key;continue}
 const [,zh,en,expression,,reason]=models[field].find(v=>v[0]===key)!;
 const id=field+'-'+key;
 applied.push({id,en,zh,book:'fields/'+field,route:'fields/'+field+'/#'+key,aliases:expression});
 for(const to of targets){
  const type=id==='linear-dual'&&to==='linear-basis'?'dual':
   id==='numerical-newton'&&to==='newton'?'implements':
   id==='probability-bin'&&to==='binomial'?'specializes':'uses';
  topics.push({from:id,to,type,condition:reason});
 }
}
export const concepts=[...applied,...entries.map(([id,zh,en,book,section,aliases=''])=>({id,zh,en,aliases,book,route:book+'/'+section+'/'}))]
 .map(c=>({...c,sense:primarySense(c.id,c.book.startsWith('fields/'))}));
export const otherSections:Record<string,string[]>={
 function:['texts/random/foundations-functions/'],
 normal:['texts/ims/foundations-mathematical/'],
 confidence:['texts/random/interval-normal/'],
 proportion:['texts/random/interval-bernoulli/'],
 conditional:['texts/ims/explore-categorical/'],
 regression:['texts/random/sample-covariance/'],
 contingency:['texts/random/hypothesis-chisquare/'],
 integral:['texts/random/foundations-integral/'],
 test:['texts/ims/foundations-errors/'],
 quantile:['texts/random/dist-cdf/'],
 'sample-var':['texts/ims/explore-numerical/']
};
export function concept(id:string){
 const item=concepts.find(v=>v.id===id);
 if(!item)throw Error('Unknown concept '+id);
 return item;
}
const connections={
 requires:['limit function','continuity limit','derivative limit','series limit','integral function','matrix vector','measure sets','events sets','space events','conditional space','independence space','variable space','mass variable','density variable','cdf variable','joint variable','expectation variable','variance expectation','covariance expectation','covariance joint','conditional-mean conditional','conditional-mean expectation','sample variable','mean sample','estimator sample','test sample','power test','slope regression'],
 uses:['newton derivative','bootstrap sampling','optimum derivative','taylor derivative','normal-approximation normal','sampling variance','regression covariance','regression optimum','likelihood optimum','confidence sampling','randomization test','slope sampling','clt variance','lln expectation','density integral','logistic likelihood'],
 implements:['quadrature integral'],
 specializes:['normal density','binomial mass','mean estimator','likelihood estimator','regression multiple'],
 theorem:['normal-approximation clt','confidence clt','lln mean','clt mean'],
 contrasts:['density mass','lln clt','randomization bootstrap','expectation mean','variance covariance']
};
const bridges=[
 ['lebesgue','integral','generalizes','Integration with respect to Lebesgue measure agrees with Riemann integration for continuous functions on a compact interval'],
 ['calculus-direction','linear-dual','uses','For a differentiable scalar field, the differential at a point is a covector acting on the direction'],
 ['linear-tensor','calculus-direction','uses','Tensor a fixed vector with the differential of a scalar field to get a linear map of rank at most one'],
 ['linear-wedge','linear-dual','uses','In a finite-dimensional space, alternating products of dual basis elements form a basis of alternating forms'],
 ['calculus-polar','linear-wedge','uses','On a positively oriented polar chart with r > 0, dx ∧ dy pulls back to r dr ∧ dθ'],
 ['complex-cr','complex-conjugate','contrasts','Conjugation is real differentiable but fails the Cauchy–Riemann equations everywhere'],
 ['complex-cr','linear-dual','uses','The two row differentials of a real differentiable planar map act on the same increment'],
 ['ode-saddle','numerical-euler','contrasts','For a stable real eigenmode with λ < 0, Euler contracts only for 0 < h < −2/λ. A positive eigenmode grows for every positive step'],
 ['test','sampling','uses','For a one-sample mean test, calibrate the statistic against its sampling law under the specified null'],
 ['expectation','lebesgue','equivalent','integrate the random variable over its probability space when absolutely integrable'],
 ['binomial','bernoulli','uses','count successes in independent trials with common probability'],
 ['goodness','multinomial','uses','fixed sample size and mutually exclusive exhaustive categories'],
 ['contingency','goodness','specializes','fit independence probabilities using the two observed margins and adjust degrees of freedom'],
 ['regression','linear-normal','uses','least squares with a full-rank design gives the unique orthogonal projection coefficients'],
 ['binomial','counting','uses','choose the k successful positions among n trials'],
 ['newton','linearization','derives-from','the intercept of the tangent gives the next step if its slope is nonzero'],
 ['ode-harmonic','complex-euler','uses','take real parts of complex oscillations at a real positive frequency'],
 ['numerical-implicit','numerical-euler','contrasts','compare step amplification for the same negative real test eigenvalue'],
 ['mean','variance','uses','iid data with finite variance give sample mean variance equal to population variance divided by n'],
 ['sampling','mean','uses','use the distribution of the mean over independent repeated samples of fixed size'],
 ['confidence','normal-approximation','uses','normal quantiles for large iid samples with finite positive variance and consistent standard error'],
 ['quadrature','density','uses','approximate mass on a compact interval for a continuous probability density'],
 ['expectation','density','uses','integrate x times the density of an absolutely continuous law with finite first absolute moment'],
 ['randomization','lln','uses','independent random permutations under the null, averaging exceedance indicators estimates the tail probability'],
 ['logit','probability-odds','uses','take the natural logarithm of positive finite odds'],
 ['proportion','binomial','uses','divide a binomial count by its positive sample size'],
 ['anova','f-law','uses','under equal normal means and common positive variance the ratio of mean squares follows an F law'],
 ['two-mean','student','uses','pooled t statistic under independent normal groups with common positive variance'],
 ['chi-square','gamma','specializes','shape equals degrees of freedom divided by two and rate equals one half'],
 ['quadrature','uniform-cont','uses','for a uniform sample the interval length times the sample average estimates an integral of a bounded function'],
 ['exponential-law','gamma','specializes','shape one and positive rate'],
 ['logistic','bernoulli','uses','conditional binary responses with the logistic success probability']
];
for(const [from,to,type,condition] of bridges)topics.push({from,to,type,condition});
const conditions:Record<string,string>={
 limit:'function defined in a punctured neighborhood of an accumulation point',
 continuity:'limit at the point exists and equals the function value',
 derivative:'finite limit of the difference quotient',
 series:'finite limit of the sequence of partial sums',
 integral:'integrable function on the chosen interval',
 matrix:'finite real random vector with finite required moments',
 measure:'nonnegative countably additive function on a sigma algebra',
 events:'measurable subsets of the outcome space',
 space:'event sigma algebra equipped with a probability measure',
 independence:'probability of the intersection equals the product for a pair of events',
 variable:'measurable map on a probability space',
 mass:'random variable taking at most countably many values',
 cdf:'real-valued random variable with lower half-line events',
 joint:'tuple of variables on a common probability space',
 expectation:'integrable real variable, sample average distinguished from the population integral',
 sample:'jointly independent observations with common law',
 estimator:'statistic of the sample independent of unknown parameter values in its definition',
 test:'specified sample model, null hypothesis and decision rule',
 quadrature:'bounded integrand with the regularity required by the selected numerical rule',
 normal:'positive variance, continuous density on the real line',
 'normal-approximation':'standardized sums in the central limit regime',
 confidence:'independent observations with finite positive variance, known SD or consistent estimate for large samples',
 clt:'iid summands with finite nonzero variance and standardization',
 lln:'iid integrable real summands',
 regression:'least squares with intercept and a nonconstant predictor',
 slope:'independent normal errors with constant positive variance for exact t inference',
 logistic:'binary response and logistic link, finite identifiable fit',
 sampling:'sampling distribution of a mean with finite variance',
 bootstrap:'independent sampling and a statistic admitting bootstrap approximation',
 randomization:'exchangeability under the null',
 likelihood:'specified parametric model with an attainable maximum',
 covariance:'random variables with finite second moments',
 density:'absolutely continuous real distribution',
 binomial:'independent trials with common success probability',
 newton:'differentiable function at an iterate with nonzero derivative',
 taylor:'derivatives through the requested order at the center',
 optimum:'interior differentiable extremum for the stationary point test',
 variance:'square integrable random variable',
 'conditional-mean':'integrable random variable',
 conditional:'conditioning on an event with positive probability',
 mean:'nonempty sample of real observations',
 power:'specified decision rule and alternative distribution'
};
export const edges=[...topics,...Object.entries(connections).flatMap(([type,rows])=>rows.map(row=>{
 const [from,to]=row.split(' ');
 return {from,to,type,condition:conditions[from]};
}))].map(edge=>({...edge,status:'authored',direction:'from-to',sources:[concept(edge.from).route,concept(edge.to).route]}));
export const notes=annotateConcepts(concept);
export const paths=[
 ['从内积到微分与张量积','From dot products to differentials and tensors','linear-dot calculus-direction linear-tensor'],
 ['从向量基到交替形式','From bases to alternating forms','vector linear-basis linear-dual linear-wedge'],
 ['从外积到极坐标积分','From wedge products to polar integration','linear-wedge calculus-polar integral'],
 ['实微分与复可微性','Real and complex differentiability','derivative linearization complex-cr complex-conjugate'],
 ['从特征模态到离散稳定性','From eigenmodes to discrete stability','linear-eigen ode-saddle numerical-euler numerical-implicit'],
 ['从概率到检验功效','From probability to test power','space variable sample mean sampling test power'],
 ['从伽马分布到方差分析','From gamma laws to ANOVA','gamma chi-square f-law anova'],
 ['从试验到两组比例','From trials to two proportions','bernoulli binomial proportion two-prop'],
 ['从抽样到双样本推断','From sampling to two-sample inference','normal chi-square student two-mean'],

 ['从随机游走到生成元','From walks to generators','walk-graph chain markov ctmc generator derivative'],
 ['从期望到鞅停止','From expectation to stopping','integral lebesgue expectation conditional-mean martingale optional'],
 ['从增长到对数正态模型','From growth to lognormal models','exp lognormal gbm drift brownian'],
 ['从离散分布到拟合优度','From discrete laws to goodness of fit','mass bernoulli binomial multinomial goodness contingency'],
 ['从正交投影到回归','From projection to regression','linear-dot linear-column linear-normal regression slope'],
 ['从计数到样本比例','From counting to proportions','counting binomial bernoulli proportion'],
 ['从局部近似到迭代','From local approximation to iteration','derivative linearization newton numerical-newton'],
 ['从复指数到振动','From exponentials to oscillations','trig complex-expmap complex-euler ode-harmonic'],
 ['从常微分方程到步长稳定性','From ODEs to stability','ode euler numerical-euler numerical-implicit'],
 ['从方差到模拟精度','From variance to simulation precision','variance sampling probability-standard numerical-mc'],
 ['从正态样本到配对检验','From normal samples to paired tests','normal chi-square student paired'],
 ['从特征方向到鞍点动力学','From eigenlines to saddle dynamics','vector linear-eigen ode-saddle'],

 ['从面积到正态近似','From area to normal approximation','integral density normal normal-approximation'],
 ['从总体矩到样本不确定性','From population moments to sampling uncertainty','expectation variance mean sampling bootstrap'],
 ['从极限定理到区间估计','From the central limit theorem to estimation','clt normal-approximation confidence'],
 ['从极值到最小二乘估计','From extrema to least squares estimation','derivative optimum regression slope'],
 ['从求积到模拟检验','From quadrature to simulation tests','quadrature density expectation lln randomization']
].map(([zh,en,ids])=>{
 const steps=ids.split(' ').map(concept);
 const links=steps.slice(1).map((step,i)=>{
  const prior=steps[i];
  const edge=edges.find(e=>e.from===prior.id&&e.to===step.id||e.from===step.id&&e.to===prior.id);
  if(!edge)throw Error('Missing learning path relation '+prior.id+' / '+step.id);
  return edge;
 });
 return {zh,en,steps,links,traversal:links.map((edge,i)=>edge.from===steps[i].id?'forward':'reverse')};
});
