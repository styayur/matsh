// Source chapter, concept and explicit mathematics. Prefixes describe the
// direction from the new concept to a target. No inverse copies are emitted.
export const readings=`
relation r foundations-relations 二元关系 Binary relation|sets|subset of a Cartesian product
order r foundations-order 偏序 Partial order|specializes:relation sets|reflexive, transitive and antisymmetric on a set
equivalence r foundations-equivalence 等价关系 Equivalence relation|specializes:relation sets|reflexivity, symmetry and transitivity on the same set
cardinality r foundations-cardinality 基数 Cardinality|sets function|bijections identify sets of equal cardinality
count-measure r foundations-counting 计数测度 Counting measure|specializes:measure cardinality|assign the number of points or infinity to each measurable set
topology r foundations-topology 拓扑 Topology|sets|open sets closed under arbitrary unions and finite intersections
metric r foundations-metric 度量空间 Metric space|topology function|a distance satisfying the metric axioms induces a topology by open balls
measurable r foundations-measurable 可测函数 Measurable function|sigma function|inverse images of measurable sets must be measurable
absolute-continuity r foundations-density 测度绝对连续性 Absolute continuity of measures|measure sets|null sets for the reference measure must remain null
rn r foundations-density 拉东–尼科迪姆导数 Radon–Nikodym derivative|absolute-continuity lebesgue|sigma-finite positive measures, integrating the density recovers the dominated measure
lp r foundations-spaces 可积函数空间 Lp space|lebesgue equivalence|finite p-th absolute moment, p at least one, modulo equality almost everywhere
experiment r prob-experiments 随机试验 Random experiment|space events|choose outcomes and observable events before assigning probabilities
prob-measure r prob-probability 概率测度 Probability measure|specializes:measure sigma|nonnegative countably additive measure of total mass one
almost-sure r prob-convergence 几乎必然收敛 Almost sure convergence|limit prob-measure|pointwise convergence outside a probability-zero set
in-prob r prob-convergence 依概率收敛 Convergence in probability|limit events|probability of deviations exceeding each positive threshold tends to zero
stochastic r prob-processes 随机过程 Stochastic process|variable space|indexed family of random variables on a common probability space
filtration r prob-stop 滤过 Filtration|order sigma|increasing family of sigma algebras ordered by time
stopping r prob-stop 停时 Stopping time|filtration events|whether stopping has occurred by time t is observable by t
mixed r dist-mixed 混合分布 Mixed distribution|density mass|a mixture with discrete and absolutely continuous components
marginal-law r dist-joint 边缘分布 Marginal distribution|joint transform|project a joint vector onto selected coordinates
weak r dist-convergence 依分布收敛 Convergence in distribution|cdf limit|for real laws check convergence at continuity points of the limiting CDF
population-quantile r dist-cdf 总体分位数 Population quantile|cdf order|generalized inverse at probability strictly between zero and one
skew r expect-skew 偏度 Skewness|expectation variance|third absolute moment finite and standard deviation positive
kurt r expect-skew 峰度 Kurtosis|expectation variance|fourth moment finite and variance positive
correlation r expect-covariance 相关系数 Correlation coefficient|covariance variance|both variances finite and positive
pgf r expect-generating 概率生成函数 Probability generating function|expectation series|nonnegative integer argument variable and generating argument of modulus below one
mgf r expect-generating 矩生成函数 Moment generating function|expectation exp|finite exponential moments on an open interval about zero
cov-matrix r expect-matrices 协方差矩阵 Covariance matrix|matrix covariance|finite second moments of all real components
l2 r expect-spaces 二次可积随机变量 Square-integrable random variable|specializes:lp expectation|p equals two on a probability space
uniform-integrability r expect-uniform 一致可积性 Uniform integrability|expectation limit|absolute tail expectations vanish uniformly over the family
kernel r expect-kernels 概率核 Probability kernel|prob-measure measurable|probability law in the second argument, measurable in the first
location-scale r special-locationscale 位置尺度族 Location-scale family|transform cdf|positive scale and real shift preserve order
exp-family r special-generalexponential 指数族 Exponential family|exp likelihood|common support and finite normalizing integral
stable r special-stable 稳定分布 Stable distribution|independence location-scale|positive linear combinations of independent copies agree up to shift and scale
divisible r special-divisible 无限可分分布 Infinitely divisible distribution|independence variable|for every positive integer n represent the law as a sum of n iid terms
power-series-law r special-powerseries 幂级数分布 Power series distribution|mass series|nonnegative coefficients and positive finite normalizing series
multi-normal r special-multinormal 多元正态分布 Multivariate normal law|generalizes:normal cov-matrix|each linear combination is Gaussian, allowing zero variance
gamma r special-gamma 伽马分布 Gamma distribution|density exp|positive shape and rate with positive support
f-law r special-fisher F 分布 F distribution|chi-square independence|ratio of independent chi squares each divided by its degrees of freedom
lognormal r special-lognormal 对数正态分布 Lognormal distribution|normal exp|exponentiate a nondegenerate real normal variable
folded r special-foldednormal 折叠正态分布 Folded normal distribution|normal transform|take the absolute value of a normal variable
rayleigh r special-rayleigh 瑞利分布 Rayleigh distribution|normal independence|norm of two independent centered normals with equal positive variance
maxwell r special-maxwell 麦克斯韦分布 Maxwell distribution|normal independence|norm of three independent centered normals with equal positive variance
levy r special-levy 莱维分布 Lévy distribution|specializes:stable density|positive stable law of index one half up to translation
beta r special-beta 贝塔分布 Beta distribution|density integral|two positive shape parameters on the unit interval
beta-prime r special-betaprime 第二类贝塔分布 Beta prime distribution|beta transform|odds transform of a beta variable
arcsine r special-arcsine 反正弦分布 Arcsine distribution|specializes:beta trig|unit interval and both beta shapes one half
uniform-law r special-uniform 均匀分布 Uniform distribution|measure prob-measure|normalize a reference measure on a set of positive finite measure
uniform-cont r special-uniformcontinuous 区间均匀分布 Continuous uniform distribution|specializes:uniform-law density|constant density on a finite interval of positive length
uniform-disc r special-uniformdiscrete 离散均匀分布 Discrete uniform distribution|specializes:uniform-law count-measure|normalize counting measure on a nonempty finite set
semicircle r special-semicircle 半圆分布 Semicircle distribution|density integral|normalize the upper half of a positive-radius circle by its area
triangle r special-triangle 三角分布 Triangular distribution|density integral|piecewise affine density with a mode between two finite endpoints
irwin-hall r special-irwinhall 欧文–霍尔分布 Irwin–Hall distribution|uniform-cont independence|sum of a positive integer number of independent unit uniforms
laplace r special-laplace 拉普拉斯分布 Laplace distribution|density exp|two exponential tails symmetric about the location
logistic-law r special-logistic 逻辑斯谛分布 Logistic distribution|cdf exp|logistic CDF with positive scale
gumbel r special-extremevalue 极值分布 Extreme value distribution|cdf exp|type I maximum convention uses an exponential of a negative exponential
cauchy-law r special-cauchy 柯西分布 Cauchy distribution|specializes:stable density|location-scale family with no finite first absolute moment
gompertz r special-gompertz 冈珀茨分布 Gompertz distribution|exp cdf|positive exponentially increasing hazard integrated to obtain survival
log-logistic r special-loglogistic 对数逻辑斯谛分布 Log-logistic distribution|logistic-law exp|exponentiate a logistic variable
pareto r special-pareto 帕累托分布 Pareto distribution|cdf improper|positive scale and power tail, mean finite only for shape above one
weibull-law r special-weibull 威布尔分布 Weibull distribution|exp transform|positive power transform of an exponential lifetime with positive scale
benford r special-benford 本福特定律 Benford law|mass log|leading decimal digit with uniform fractional part of the base ten logarithm
zeta r special-zeta 齐塔分布 Zeta distribution|mass series|power weights on positive integers with exponent greater than one
log-series r special-logarithmic 对数级数分布 Logarithmic series distribution|mass log|normalize the logarithmic power series at a parameter between zero and one
sample-cov r sample-covariance 样本协方差 Sample covariance|covariance mean|paired iid observations with finite second moments and sample size at least two
moments r point-moments 矩估计 Method of moments|expectation estimator|match enough finite identifiable moments to their empirical counterparts
bayes-estimator r point-bayes 贝叶斯估计 Bayes estimator|conditional-mean estimator|posterior mean under squared loss with finite second moment
ancillary r point-sufficient 辅助统计量 Ancillary statistic|sample sampling|sampling law independent of the unknown parameter
complete-stat r point-sufficient 完备统计量 Complete statistic|expectation sample|every integrable transform with zero mean at all parameter values vanishes almost surely
credible r interval-bayes 可信集 Credible set|conditional-law prob-measure|posterior mass at least the chosen credibility level
lr-test r hypothesis-likelihood 似然比检验 Likelihood ratio test|test optimum|compare likelihood suprema over nested models with a positive finite full supremum
goodness r hypothesis-chisquare 拟合优度检验 Chi-square goodness of fit|test chi-square|multinomial counts with sufficiently large expected counts and adjusted degrees of freedom
buffon r buffon-buffon 布丰投针 Buffon's needle|uniform-cont trig|needle no longer than line spacing with uniform independent orientation and position
bertrand r buffon-bertrand 贝特朗悖论 Bertrand chord paradox|prob-measure transform|different chord sampling mechanisms induce different probability measures
geometric r bernoulli-geometric 几何分布 Geometric distribution|bernoulli independence|waiting time to first success with fixed positive success probability
negative-binomial r bernoulli-negativebinomial 负二项分布 Negative binomial distribution|generalizes:geometric bernoulli|count trials through the r-th success, r a positive integer
multinomial r bernoulli-multinomial 多项分布 Multinomial distribution|generalizes:binomial counting|fixed number of independent categorical trials with common probabilities
walk r bernoulli-walk 简单随机游走 Simple random walk|bernoulli stochastic|independent increments taking values plus and minus one
beta-bernoulli r bernoulli-betabernoulli 贝塔–伯努利过程 Beta-Bernoulli process|beta bernoulli|trials conditionally independent given a shared beta success probability
hypergeometric r urn-hypergeometric 超几何分布 Hypergeometric distribution|counting uniform-disc|uniform sampling without replacement from a finite two-color population
multi-hyper r urn-multihypergeometric 多元超几何分布 Multivariate hypergeometric distribution|generalizes:hypergeometric counting|sample without replacement from several categories of fixed size
matching r urn-matching 错排问题 Matching problem|uniform-disc counting|fixed point count under a uniformly sampled permutation
birthday r urn-birthday 生日碰撞 Birthday problem|independence uniform-disc|independent uniform draws with replacement from finitely many dates
coupon r urn-coupon 集齐优惠券等待时间 Coupon collector time|geometric expectation|independent uniform draws, waiting for each new type
polya r urn-polya 波利亚罐模型 Pólya urn|conditional stochastic|sample proportional to current counts and reinforce the observed color
secretary r urn-secretary 最优停止选人问题 Secretary problem|stopping uniform-disc|uniformly random arrival order with only relative ranks observed
monty r games-montyhall 蒙提霍尔问题 Monty Hall problem|conditional space|host always reveals a losing unchosen door and offers a switch
exponential-law r poisson-exponential 指数分布 Exponential distribution|process cdf|waiting time to the first arrival at a constant positive rate
thinning r poisson-splitting 泊松稀疏化 Poisson thinning|process bernoulli|independent retention with a constant probability
inhomogeneous r poisson-nonhomogeneous 非齐次泊松过程 Inhomogeneous Poisson process|generalizes:process integral|nonnegative locally integrable intensity and independent increments
compound r poisson-compound 复合泊松过程 Compound Poisson process|process independence|iid jump sizes independent of the arrival process
random-measure r poisson-general 泊松随机测度 Poisson random measure|poisson measure|independent counts on disjoint measurable sets of finite intensity
renewal r renewal-introduction 更新过程 Renewal process|stochastic independence|strictly positive iid interarrival times
renewal-equation r renewal-equations 更新方程 Renewal equation|renewal lebesgue|condition on the first renewal and integrate against its distribution
renewal-limit r renewal-limittheorems 更新计数强大数律 Renewal strong law|derives-from:lln renewal|positive finite mean interarrival time and iid gaps
delayed r renewal-delayed 延迟更新过程 Delayed renewal process|generalizes:renewal independence|independent initial delay may have a different law
alternating r renewal-alternating 交替更新过程 Alternating renewal process|renewal stochastic|iid cycles containing an on and an off period
reward r renewal-reward 更新报酬过程 Renewal reward process|renewal-limit expectation|iid cycles with positive finite mean duration and integrable reward
chain r markov-discrete 离散时间马尔可夫链 Discrete-time Markov chain|markov stochastic|discrete times and time-homogeneous transition probabilities
recurrence r markov-recurrence 常返性 Recurrence|chain stopping|first positive return to the starting state is finite with probability one
period r markov-periodicity 周期性 Periodicity|chain mass|greatest common divisor of the positive return times having positive probability
stationary r markov-limiting 平稳分布 Stationary distribution|chain matrix|row probability vector invariant under the transition matrix
reversal r markov-timereversal 时间反演 Time reversal|stationary conditional|stationary chain on states of positive stationary mass
ehrenfest r markov-ehrenfest 埃伦费斯特链 Ehrenfest chain|chain binomial|uniform choice of a particle to move between two urns has symmetric binomial equilibrium
branching r markov-branching 分枝过程 Branching process|chain pgf|independent identically distributed offspring counts in each generation
birth-death r markov-birthdeath 生灭链 Birth-death chain|specializes:chain conditional|only neighboring moves and holding are possible
walk-graph r markov-walkgraph 图上随机游走 Graph random walk|chain uniform-disc|choose uniformly among the neighbors of each nonisolated vertex
ctmc r markov-continuous 连续时间马尔可夫链 Continuous-time Markov chain|markov exponential-law|time-homogeneous pure jump process with finite positive exit rates
generator r markov-transition 无穷小生成元 Infinitesimal generator|ctmc derivative|differentiate transition probabilities from the right at time zero
poisson-chain r markov-poisson 泊松化链 Poissonized chain|chain process|discrete chain indexed by an independent Poisson clock
martingale r martingales-introduction 鞅 Martingale|filtration conditional-mean|integrable adapted process preserving conditional mean over time
optional r martingales-stop 可选停止定理 Optional stopping theorem|martingale stopping|bounded discrete stopping time for an integrable martingale
martingale-limit r martingales-convergence 鞅收敛 Martingale convergence|martingale uniform-integrability|uniform integrability gives convergence in mean in discrete time
brownian r brown-standard 标准布朗运动 Standard Brownian motion|normal stochastic|continuous paths starting at zero with independent centered normal increments of variance elapsed time
drift r brown-drift 带漂移布朗运动 Brownian motion with drift|generalizes:brownian location-scale|constant drift and positive volatility
bridge r brown-bridge 布朗桥 Brownian bridge|brownian cov-matrix|subtract time times the terminal value on the unit interval, yielding a pinned Gaussian process
gbm r brown-geometric 几何布朗运动 Geometric Brownian motion|drift lognormal|positive initial value and exponential of scaled Brownian motion with drift
design i data-design 随机分配 Random assignment|experiment uniform-disc|complete randomization over a finite set of allocations
two-prop i inference-two-props 两比例差推断 Difference of proportions|proportion independence|independent binomial groups and adequate numbers of successes and failures
two-mean i inference-two-means 独立双样本均值差 Difference of independent means|mean sample-var|independent groups with finite variances and a standard error estimated separately
logit i model-logistic 对数几率 Log odds|log logistic|binary outcome probability strictly between zero and one
`.trim().split('\n');
