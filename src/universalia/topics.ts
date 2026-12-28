// Each line identifies a source, then the two mathematical tools used
// there and the setting in which those links apply. No keyword matching.
export const foundations=`
polynomial c precalc-polynomial 多项式 Polynomial |function derivative|power rule over the reals
inverse c precalc-inversefunctions 反函数 Inverse function|function continuity|continuous strictly monotone real interval
rational c precalc-rational-functions 有理函数 Rational function|polynomial limit|quotient away from denominator zeros and its limiting behavior
exp c precalc-exp-log-functions 指数函数 Exponential function|function derivative|positive base, natural exponential for unit growth
log c precalc-exp-log-functions 对数 Logarithm|inverse exp|positive argument, base positive and different from one
trig c precalc-trig-functions 三角函数 Trigonometric functions|function derivative|radians, at regular points
ivt c limits-intermediate-value-theorem 介值定理 Intermediate value theorem|continuity limit|continuous on a closed interval
mvt c derivatives-mean-value-theorem 微分中值定理 Mean value theorem|continuity derivative|continuous on the closed interval and differentiable inside
linearization c derivatives-linearization 线性化 Linearization|derivative taylor|differentiable at the expansion point
implicit c derivatives-implicit-differentiation 隐函数求导 Implicit differentiation|function derivative|continuously differentiable relation with nonzero dependent partial
rate c derivatives-related-rates 相关变化率 Related rates|implicit derivative|differentiable time-dependent constraint
ftc c integrals-ftc 微积分基本定理 Fundamental theorem of calculus|derivative integral|continuous integrand on a compact interval
parts c integrals-integration-by-parts 分部积分 Integration by parts|derivative integral|continuously differentiable factors
substitution c integrals-substitution 积分换元 Substitution|ftc derivative|continuous integrand and continuously differentiable substitution
improper c integrals-improper-integrals 广义积分 Improper integral|integral limit|finite limit at each singular endpoint separately
volume c integrals-volumes-slice 截面法 Volume by slicing|integral function|integrable cross-sectional area
moment c integrals-center-of-mass 质量矩 Mass moment|integral function|finite mass and integrable distance-weighted density
arc c integrals-arc-length 弧长 Arc length|derivative integral|continuously differentiable parametrization
orthogonal c integrals-orthogonal-polynomials 正交多项式 Orthogonal polynomials|polynomial integral|positive weight with finite required moments
ode c odes-odes 常微分方程 Ordinary differential equation|function derivative|classical differentiable solutions
euler c odes-euler 显式欧拉法 Explicit Euler method|ode linearization|one step with slope at the current state
finite-difference c derivatives-numeric-derivatives 有限差分 Finite difference|derivative limit|nonzero step approaching zero within the domain
counting r foundations-structures 组合计数 Combinatorial counting|sets events|finite equiprobable outcomes
sigma r foundations-measurable 可测空间 Measurable space|sets events|events form a sigma algebra
lebesgue r foundations-integral 测度积分 Measure integral|measure sigma|nonnegative measurable functions
conditional-law r dist-conditional 条件分布 Conditional distribution|joint conditional|conditioning on a positive-mass discrete value
transform r dist-transformations 分布变换 Distribution transformation|variable function|measurable map on the state space
sample-var r sample-variance 样本方差 Sample variance|mean estimator|independent identically distributed observations with finite variance and n greater than one
order-stat r sample-orderstatistics 次序统计量 Order statistic|sample cdf|independent identically distributed real observations
student r special-student 学生分布 Student t distribution|normal chi-square|normal numerator independent of positive chi-square denominator factor
chi-square r special-chisquare 卡方分布 Chi-square distribution|normal independence|sum of squared independent standard normals
bernoulli r bernoulli-introduction 伯努利试验 Bernoulli trial|mass events|indicator of one event
poisson r poisson-poisson 泊松分布 Poisson distribution|mass exp|nonnegative rate and integer count
process r poisson-introduction 泊松过程 Poisson process|poisson independence|homogeneous process with independent increments
markov r markov-general 马尔可夫性 Markov property|conditional-law variable|discrete states and positive-probability histories
unbiased r point-unbiased 无偏性 Unbiasedness|estimator expectation|expectation exists under every parameter value
sufficient r point-sufficient 充分统计量 Sufficient statistic|sample conditional-law|conditional sample distribution independent of parameter
paired i inference-paired-means 配对均值推断 Paired inference|student mean|independent normally distributed pair differences
anova i inference-many-means 方差分析 Analysis of variance|sample-var test|independent normal groups with equal positive variances
contingency i inference-tables 列联表检验 Contingency table test|chi-square independence|independent observations and sufficiently large expected cell counts
proportion i inference-one-prop 样本比例推断 Proportion inference|bernoulli sampling|independent trials at a common success probability
quantile i explore-numerical 分位数 Quantile|order-stat cdf|empirical distribution with a specified quantile convention
`.trim().split('\n');

export const applications=`
calculus
spring integral polynomial
fall integral derivative
brake integral polynomial
momentum derivative polynomial
cone volume rate
disk volume integral
shell integral polynomial
centroid moment integral
inertia moment integral
pressure integral polynomial
cable integral polynomial
average integral polynomial
arc arc vector
curvature derivative vector
elasticity derivative rational
marginal optimum rational
ladder implicit rate
direction derivative linear-dot
saddle derivative linear-quadratic
polar integral polynomial
washers volume polynomial
linear
dot vector polynomial
cross vector linear-wedge
volume vector linear-wedge
shear vector linear-dot
basis vector linear-volume
dual linear-basis vector
column linear-dot vector
leftnull linear-column linear-dot
row vector linear-dot
null linear-row vector
wedge vector linear-basis
hodge linear-wedge linear-dot
tensor vector linear-basis
strain linear-tensor linear-dual
quadratic linear-dot trig
eigen vector linear-basis
svd linear-dot linear-eigen
qr linear-dot linear-column
normal linear-column optimum
ridge linear-normal optimum
truss rational function
probability
odds space rational
bern variance bernoulli
bin binomial counting
geo bernoulli expectation
poisson poisson exp
arrivals process cdf
exp cdf process
weibull density exp
normal normal exp
cauchy density rational
uniform variance integral
bayes conditional probability-odds
joint independence space
union events probability-joint
cov covariance variance
standard sampling variance
interval confidence probability-standard
test test probability-standard
bias variance estimator
likelihood likelihood poisson
entropy log bernoulli
complex
modulus vector linear-dot
argument trig inverse
conjugate vector trig
rotation linear-dot trig
square polynomial complex-modulus
cube polynomial complex-argument
inverse complex-conjugate complex-modulus
mobius rational complex-inverse
expmap exp trig
logmap complex-argument log
root complex-argument complex-modulus
euler complex-expmap trig
sine complex-expmap exp
cosine complex-expmap exp
cr derivative linearization
harmonic complex-cr derivative
scale complex-modulus complex-cr
residue limit rational
circle integral complex-expmap
cauchy complex-circle complex-residue
geometric series complex-modulus
ode
growth ode exp
half ode-growth log
cool ode-growth ode
mix ode exp
logistic ode exp
drag ode exp
quadratic ode integral
empty ode substitution
charge ode exp
forcing integral exp
linear integral ode
unique ode derivative
blowup ode limit
harmonic ode trig
damped ode-harmonic exp
critical ode exp
resonance ode-harmonic ode-forcing
orbit vector complex-rotation
saddle linear-eigen exp
fast linear-eigen exp
phase ode derivative
numerical
rounding rational limit
balance optimum numerical-rounding
forward finite-difference taylor
backward finite-difference taylor
richardson taylor finite-difference
newton newton linearization
fixed function derivative
residual mvt derivative
linear polynomial function
lagrange polynomial function
hermite polynomial derivative
runge polynomial rational
trap quadrature numerical-linear
mid quadrature taylor
simpson quadrature polynomial
euler euler ode
implicit ode rational
rk ode taylor
relax numerical-fixed limit
conditioning rational numerical-rounding
mc probability-standard variance
`.trim().split('\n');

