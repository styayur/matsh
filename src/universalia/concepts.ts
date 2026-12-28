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
for(const row of foundations){
 const [meta,targets,condition]=row.split('|');
 const [id,source,section,zh,...en]=meta.trim().split(' ');
 entries.push([id,zh,en.join(' '),settings[source],section]);
 for(const to of targets.split(' '))topics.push({from:id,to,type:'uses',condition});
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
export const concepts=[...applied,...entries.map(([id,zh,en,book,section,aliases=''])=>({id,zh,en,aliases,book,route:book+'/'+section+'/'}))];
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
const conditions:Record<string,string>={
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
 return {from,to,type,condition:conditions[from]??'Definition of '+concept(from).en+' in the cited chapter'};
}))].map(edge=>({...edge,status:'authored',sources:[concept(edge.from).route,concept(edge.to).route]}));
export const paths=[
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
].map(([zh,en,ids])=>({zh,en,steps:ids.split(' ').map(concept)}));
