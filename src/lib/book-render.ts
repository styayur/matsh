import checkpoints from '../universalia/checkpoints.json';
import {insert} from '../mathesis/insert';
import {formula} from '../mathesis/document';
import {annotate} from '../mathesis/render';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import katex from 'katex';
import { parseFragment } from 'parse5';
import type { BookPage } from './book';

// Insert only after annotation, so source hashes, ordinal anchors and saved
// student work stay tied to the upstream edition. Fail on stale corrections.
const corrections=[
 {slug:'precalc-polynomials-package',cell:'cell-27',match:'abc[b]((xs .=&gt; [1,2,3])',
  zh:'一次项系数 b 漏了负号。经过 (1, 3)、(2, 1)、(3, 2) 的多项式是 p(x) = 1.5x² − 6.5x + 8。代入三个横坐标即可验算。',
  en:'The coefficient b is missing a minus sign. The polynomial through (1, 3), (2, 1) and (3, 2) is p(x) = 1.5x² − 6.5x + 8. Substitute the three x values to check.'},
 {slug:'alternatives-sciml',cell:'cell-9',match:'234.726 ns',
  zh:'看下面两次计时，NonlinearSolve 用了 234.726 纳秒，Roots 用了 63.121 纳秒。后者在这次记录中耗时更短。两者停止条件不同，不能据此断定哪个包通常更快。',
  en:'The recorded times below are 234.726 ns for NonlinearSolve and 63.121 ns for Roots. Roots took less time in this run. The stopping criteria differ, so this comparison cannot establish which package is generally faster.'},
 {slug:'alternatives-sciml',cell:'cell-14',match:'nextfloat(an[]) == ar',
  zh:'第一个输出是 false。这里的检验没有证实 ar 是 an[] 的下一个浮点数。后两项输出给出了各自的残差。',
  en:'The first result is false. This check does not establish that ar is the next floating-point value above an[]. The other two results are the residuals.'},
 {slug:'alternatives-sciml',cell:'cell-22',match:'op = Dict(x =&gt; 1.5, α =&gt; 1.0)',
  zh:'本例实际使用的初值是 x = 1.5，参数是 α = 1.0。',
  en:'The example uses x = 1.5 as the initial guess and α = 1.0 as the parameter.'},
 {slug:'alternatives-sciml',cell:'cell-30',match:'soln.objective',
  zh:'下方代码从 <code>soln.objective</code> 读取目标函数值。目标函数取面积的相反数，所以 −39.0625 对应的最大面积为 39.0625。',
  en:'The code reads the objective value from <code>soln.objective</code>. The objective is the negative of the area, so −39.0625 corresponds to a maximum area of 39.0625.'},
 {slug:'alternatives-sciml',cell:'cell-56',match:'vol_sphere(2)',
  zh:'换成极坐标后仍要保留前面的系数 2。这里的积分只算了上半球。半径为 2 时，上半球体积为 16π/3，整个球的体积为 32π/3。',
  en:'Keep the factor of 2 when changing to polar coordinates. The integral below covers only the upper hemisphere. At radius 2 its volume is 16π/3, so the whole sphere has volume 32π/3.'},
 {slug:'alternatives-sciml',cell:'cell-57',match:'function G(uv)',
  zh:'旋转公式中多了一个逗号。第二个坐标是 u sin(α) + v cos(α)，与下方代码一致。',
  en:'The rotation formula has an extra comma. Its second coordinate is u sin(α) + v cos(α), as in the code below.'},
 {slug:'alternatives-symbolics',cell:'cell-11',match:'typeof(sin(x))',
  zh:'本版示例中，加法、乘法和正弦表达式打印出的 Julia 类型相同。要查看它们各自调用的运算，可用下文的 <code>operation</code>。',
  en:'In this edition the sum, product and sine expression print the same Julia type. Use <code>operation</code>, introduced below, to identify each operation.'},
 {slug:'alternatives-symbolics',cell:'cell-18',match:'symtype(x / x^2)',
  zh:'看下方输出的最后两项。<code>x/x</code> 的推断类型是 Int64，<code>x / x^2</code> 的推断类型是 Real。',
  en:'Read the last two entries in the output below. The inferred type is Int64 for <code>x/x</code> and Real for <code>x / x^2</code>.'},
 {slug:'alternatives-symbolics',cell:'cell-46',match:'vcat(r, [d[k]',
  zh:'字典中键 1 对应的值已经是常数项 a₀。这里用 <code>vcat</code> 把余项 0 放在了最前面，因此 12 个输出里只有后 11 个是这个十次多项式的系数。',
  en:'The entry for key 1 already holds the constant term a₀. Here <code>vcat</code> puts the zero remainder first. The last 11 of the 12 entries are the coefficients of this degree-10 polynomial.'},
 {slug:'alternatives-symbolics',cell:'cell-80',match:'integrate(ex, x, RischMethod())',
  zh:'下方两种方法都给出了原函数。里施法的结果减去规则法的结果等于常数 −1/24。对任一结果求导，都得到 cos(5x) sin(x)。',
  en:'Both methods below return antiderivatives. The Risch result minus the rule-based result is the constant −1/24. Differentiating either gives cos(5x) sin(x).'},
 {slug:'integrals-integration-by-parts',cell:'cell-5',match:'integrate(cos(x)^10, x)',
  zh:'上文降幂到一次时，余弦的原函数应为 sin(x) + C。对 sin(x) 求导即可得到 cos(x)。',
  en:'When the reduction reaches the first power, the antiderivative of cos(x) is sin(x) + C. Differentiate sin(x) to check the sign.'},
 {slug:'integrals-integration-by-parts',cell:'cell-6',match:'ti, tj = pi/3, pi/3+0.1',
  zh:'图 2 的绘图代码取角度步长 0.1 弧度，矩形高度为 sin(tⱼ)。下文的黎曼和示例取步长 π/8，高度为 sin(tᵢ)。',
  en:'The code for Figure 2 uses a step of 0.1 radians and a rectangle of height sin(tⱼ). The Riemann sum example below uses a step of π/8 and height sin(tᵢ).'},
 {slug:'integrals-integration-by-parts',cell:'cell-10',match:'quadgk(xy′, 0, 2pi)',
  zh:'图 3 的曲线从 (1, 0) 走到 (1, −2π)。下方的 38.2001 是沿整段曲线的积分 ∫x dy。若沿 x = 1 竖直返回起点，须再加 2π 才得到这条闭合路径围成的面积。若只求曲线与横轴围成的面积，积分应在曲线再次与横轴相交时结束。',
  en:'The curve in Figure 3 runs from (1, 0) to (1, −2π). The value 38.2001 below is the integral ∫x dy along the full arc. Closing the path vertically along x = 1 adds 2π to that integral. For the area bounded by the curve and the x-axis alone, stop at the next crossing of the x-axis.'},
 {slug:'derivatives-lhospitals-rule',cell:'cell-7',match:'function lhopitals_picture_graph(n)',
  zh:'这里用的是 0/0 型法则。设 x 从右侧趋于 c 时 f(x) 和 g(x) 都趋于 0，两函数在 (c, b) 内可导且 g′(x) 处处非零。若 f′(x)/g′(x) 的右极限为 L，则 f(x)/g(x) 的右极限也为 L。证明中除以 g′(ξ) 正用到了非零条件。',
  en:'For the 0/0 rule, assume f(x) and g(x) both tend to 0 as x approaches c from the right. Both functions must be differentiable on (c, b), with g′(x) nonzero throughout. If f′(x)/g′(x) tends to L from the right, so does f(x)/g(x). The proof uses the nonzero condition when dividing by g′(ξ).'},
 {slug:'derivatives-lhospitals-rule',cell:'cell-13',match:'limit(u(x)/v(x), x =&gt; oo)',
  zh:'上例中，充分大的 x 满足 u(x)/v(x) = exp(−sin x)。沿 x = π/2 + 2nπ 和 x = 3π/2 + 2nπ，原商分别取 1/e 和 e，故没有极限。分母导数在这两列上都等于零，不能直接使用洛必达法则。',
  en:'For all sufficiently large x, u(x)/v(x) = exp(−sin x). At x = π/2 + 2nπ and x = 3π/2 + 2nπ the ratio is 1/e and e, respectively, so it has no limit. The denominator derivative vanishes along both sequences, preventing direct application of the rule.'},
 {slug:'derivatives-lhospitals-rule',cell:'cell-14',match:'lh_choices = [',
  zh:'上文列举的幂指型未定式应包括 0⁰、1^∞ 和 ∞⁰。正底数和指数都趋于正无穷时，幂必然趋于正无穷。',
  en:'The indeterminate power forms are 0⁰, 1^∞ and ∞⁰. If both the base and the exponent tend to positive infinity, the power also tends to positive infinity.'},
 {slug:'basics-logical-expressions',cell:'cell-19',match:'(x - 5 &lt; -7) || (x - 5 &gt; 7)',
  zh:'Julia 的按位与 <code>&amp;</code> 和乘法同级，按位或 <code>|</code> 和加法同级。下面用到的短路或 <code>||</code> 优先级低于比较运算。',
  en:'In Julia, bitwise AND <code>&amp;</code> has the precedence of multiplication. Bitwise OR <code>|</code> has the precedence of addition. The short-circuit OR <code>||</code> below has lower precedence than comparisons.'},
 {slug:'basics-logical-expressions',cell:'cell-43',match:'Inf &lt; 3.0',
  zh:'请分别计算每个选项里的两条比较，找出两条比较都返回 false 的选项。若把两条比较先做逻辑与，两个选项都会得到 false。',
  en:'Evaluate each comparison separately and pick the option where both comparisons return false. Combining each pair with logical AND would give false for both options.'},
 {slug:'odes-differential-equations',cell:'cell-6',match:'p = (k=1/2, b=2)',
  zh:'图 3 的代码设 k = 1/2，图注写的是 k = 1/3。与图 2 的代码相比，这一段同时改变了两个参数。',
  en:'The code for Figure 3 sets k = 1/2. The caption gives k = 1/3. Compared with the code for Figure 2, both parameters changed.'},
 {slug:'odes-differential-equations',cell:'cell-16',match:'p = (g=9.8, γ=1/4)',
  zh:'上文写作 k 的阻力系数在轨迹方程代码中记作 γ。图 8 取 γ = 1/4。',
  en:'The trajectory code calls the drag coefficient γ. The preceding paragraph calls it k. Figure 8 uses γ = 1/4.'},
 {slug:'derivatives-curve-sketching',cell:'cell-14',match:'170 * sin(2*pi*60*t)',
  zh:'图 8 和图 9 中的 V(t) 表示插座两端的交流电压。峰值为 170 伏，有效值为 170/√2 伏，约合 120 伏。',
  en:'V(t) in Figures 8 and 9 represents the AC voltage across the outlet. Its peak is 170 volts and its root mean square value is 170/√2 volts, about 120 volts.'},
 {slug:'derivatives-curve-sketching',cell:'cell-19',match:'plot(ex, 50, 300)',
  zh:'图 10 的绘图范围是 [50, 300]，其中包含 x = 100e 处的极大值。后文使用更大范围 [75, 1500] 的是图 11。',
  en:'Figure 10 uses [50, 300], which includes the maximum at x = 100e. The wider interval [75, 1500] belongs to Figure 11.'},
 {slug:'derivatives-curve-sketching',cell:'cell-33',match:'plot(f, -1, 2.5, legend=false)',
  zh:'图 13 的代码使用区间 [−1, 2.5]。按图注写的上界 1.25 绘制，就看不到 x = 2 处的零点。',
  en:'The code for Figure 13 uses [−1, 2.5]. The upper bound of 1.25 printed in the caption would hide the root at x = 2.'},
 {slug:'derivatives-curve-sketching',cell:'cell-40',match:'answer = 2',
  zh:'这里加密采样是为了减小直线插值误差。对二阶连续可导的函数，在长度为 h 的区间上，误差上界为 h² max|f″|/8。曲率还取决于斜率，公式为 |f″|/(1 + f′²)^(3/2)。',
  en:'Finer sampling helps control linear interpolation error. For a twice continuously differentiable function on an interval of length h, the error is at most h² max|f″|/8. Curvature also depends on slope and equals |f″|/(1 + f′²)^(3/2).'},
 {slug:'integrals-twelve-qs',cell:'cell-15',match:'scatter!(p, [-1/(4a₀)], [1],',
  zh:'图 6 把菱形标在高度 1。将图中的 a = 7/8 代入下方的形心积分，得到纵坐标 2791/3136 ≈ 0.890。',
  en:'Figure 6 places the diamond at height 1. With a = 7/8 as in the figure, the centroid integral below gives a height of 2791/3136 ≈ 0.890.'},
 {slug:'integrals-twelve-qs',cell:'cell-20',match:'mid = a₀/2 + q₀/2',
  zh:'图 8 标出了弦 PQ 的中点。它的横坐标是 −1/(4a)，纵坐标是两端点高度的平均值，比图注提到的纵截距大 1/(8a²)。',
  en:'Figure 8 marks the midpoint of chord PQ at x = −1/(4a). Its height is the mean of the endpoint heights, which exceeds the y-intercept mentioned in the caption by 1/(8a²).'},
 {slug:'alternatives-plotly-plotting',cell:'cell-3',match:'var trace1 = {',
  zh:'这段 JavaScript 用花括号创建对象，用方括号创建数组。若要得到可传给 JSON 解析器的文本，可在执行这段代码后调用 <code>JSON.stringify(trace1)</code>。',
  en:'This JavaScript example uses braces for an object and brackets for arrays. After running it, call <code>JSON.stringify(trace1)</code> to produce text that a JSON parser can read.'},
 {slug:'alternatives-plotly-plotting',cell:'cell-20',match:'type="scatter", mode="line"',
  zh:'第一个数据系列绘制矩形轮廓。Plotly 的折线模式写作 <code>mode="lines"</code>，末尾有 s。',
  en:'The first trace draws the outline of a rectangle. Use <code>mode="lines"</code> with a final s to draw it as a line in Plotly.'},
 {slug:'alternatives-plotly-plotting',cell:'cell-27',match:'vs = range(0, pi, length=25)',
  zh:'这里的方位角只从 0 变到 π，图中只会出现半个环面。要画完整环面，可用 <code>vs = range(0, 2pi, length=49)</code> 保持原来的角度步长。',
  en:'The azimuth runs from 0 to π, so the plot covers half the torus. Use <code>vs = range(0, 2pi, length=49)</code> to draw the full torus at the same angular spacing.'},
 {slug:'integrals-mean-value-theorem',cell:'cell-6',match:'v_0 t + a',
  zh:'第一项中，代入上下限前的原函数是 v₀u + au²/2。对 u 从 0 到 t 积分，位移为 v₀t + at²/2 = t(v₀ + vₜ)/2。速度始终非负时，这也是路程。',
  en:'In the first choice the antiderivative is v₀u + au²/2. Evaluating it from 0 to t gives the displacement v₀t + at²/2 = t(v₀ + vₜ)/2. This also gives the distance traveled if the velocity stays nonnegative.'},
 {slug:'integrals-partial-fractions',cell:'cell-7',match:'integrate(A*x/((a*x)^2 + 1)^4, x)',
  zh:'上文配方时，平移不改变二次项系数。若 a ≠ 0，取 d = b/(2a)，则 a(x−d)² + b(x−d) + c = ax² + c − b²/(4a)。',
  en:'In the preceding calculation, shifting the variable leaves the leading coefficient unchanged. For a ≠ 0, set d = b/(2a). Then a(x−d)² + b(x−d) + c = ax² + c − b²/(4a).'},
 {slug:'integrals-partial-fractions',cell:'cell-27',match:'x - 2\\\\alpha x',
  zh:'第一项漏写了首项的平方。实数 x、α、β 对应的两个共轭因子的积是 (x−α)² + β² = x² − 2αx + α² + β²。',
  en:'The first choice drops the square on x. For real x, α and β the conjugate factors multiply to (x−α)² + β² = x² − 2αx + α² + β².'},
 {slug:'integrals-area-between-curves',cell:'cell-70',match:'ys = [0, 1.2, 2, 3]',
  zh:'题面第二个顶点是 (1, 1/2)，原代码写成 (1, 1.2)。沿竖直对角线分成两个三角形，高均为 1。按题面面积为 5/2，按代码为 1.8。',
  en:'The second vertex is (1, 1/2) in the question and (1, 1.2) in the code. The vertical diagonal divides the polygon into two triangles of height 1. The areas are 5/2 for the question and 1.8 for the code.'},
 {slug:'limits-continuity',cell:'cell-18',match:'f(2.00001)',
  zh:'这个单元用邻近点作近似。x≠2 时约去 x−2 得 x+2，因此保持连续所需的精确值是 4。',
  en:'This cell samples a nearby point. Cancelling x−2 for x≠2 gives x+2, so the exact value for continuity is 4.'},
 {slug:'basics-numbers-types',cell:'cell-52',match:'bitstring(2.0^(-1023))[2:12], bitstring(2.0^(1024))[2:12]',
  zh:'Float64 正规数的无偏指数为 −1022 至 1023。指数域全零表示零或次正规数，全一表示无穷或 NaN。下例的 2⁻¹⁰²³ 是次正规数，2¹⁰²⁴ 在默认舍入下溢出为正无穷。题目中的 x 是 11 位全一的编码值 2047。',
  en:'Normal Float64 values have unbiased exponents from −1022 to 1023. An all-zero exponent field encodes zero or a subnormal, and all ones indicates infinity or NaN. Here 2⁻¹⁰²³ is subnormal and 2¹⁰²⁴ overflows to positive infinity under default rounding. The requested x is the all-ones field value 2047.'},
 {slug:'basics-calculator',cell:'cell-35',match:'2 * (pi/2) * pi',
  zh:'第二项代码计算的是 π²。上文提出的第一种读法是 <code>2 * (pi^2) * pi</code>，即 2π³ ≈ 62.01255。Julia 对原表达式的读法仍与第四项相同。',
  en:'The second entry evaluates to π². The first alternative in the text is <code>2 * (pi^2) * pi</code>, or 2π³ ≈ 62.01255. Julia still interprets the original expression as the fourth entry.'},
 {slug:'basics-calculator',cell:'cell-23',match:'(60 - 50) / 60 * 100',
  zh:'题面现价为 55 美元，降幅应以原价为分母，(60 − 55) / 60 = 1/12，约为 8.33%。下方两段原书代码都使用了 50 美元，第二段还改用了现价作分母。',
  en:'The question gives a new price of $55. Relative to the original price the decrease is (60 − 55) / 60 = 1/12, about 8.33%. Both code cells below use $50. The second also divides by the new price.'},
 {slug:'basics-logical-expressions',cell:'cell-18',match:'!(A &amp;&amp; B) == !A || !B',
  zh:'Julia 先比较相等性，再做逻辑或。直接验证德摩根律时请写 <code>!(A &amp;&amp; B) == (!A || !B)</code>，并检查四种布尔组合。',
  en:'Julia compares for equality before logical OR. To compare the two sides of De Morgan’s law directly, use <code>!(A &amp;&amp; B) == (!A || !B)</code> and check all four Boolean pairs.'}
];

export function sourceHTML(page: BookPage, lang: 'zh'|'en') {
  const html = readFileSync('books/julia/'+lang+'/'+page.slug+'.html','utf8').replaceAll('\r\n','\n');
  if (createHash('sha256').update(html).digest('hex') !== page[lang].sha256) throw Error('Source changed '+page.file);
  return html;
}

// Keep TeX available for copy/search and ship accessible, static MathML.
export function renderBody(page: BookPage, lang: 'zh'|'en', prefix='') {
  let count = 0;
  const label = lang === 'en' ? 'Julia source' : 'Julia 源码';
  // Keep results and illustrations in the text, including with scripting disabled.
  const source=sourceHTML(page,lang);
  let html = annotate(source).replace(
    /(<div class="code-cell" id="cell-\d+">)(<pre class="julia" [^>]+>[\s\S]*?<\/pre>)/g,
    '$1<details><summary>'+label+'</summary>$2</details>');
  html = html.replace(/(<p id="para-1"><a href="\.\.\/common-code\/">[^<]+<\/a><\/p>)\s*(<p id="para-2">(?:本节使用以下附加包：|This section uses these add-on packages:)<\/p>)\s*(<div class="code-cell" id="cell-1"><details><summary>[^<]+<\/summary>)/,
    (_,link,description,cell)=>cell.replace(/<summary>.*<\/summary>/,
      '<summary>'+(lang==='en'?'Julia setup':'Julia 环境与依赖')+'</summary>')+link+description);
  html=html.replace(/<div class="code-cell" id="(cell-\d+)">/g,(marker,id)=>{
    const key=page.slug+'#'+id;
    const item=checkpoints[key as keyof typeof checkpoints];
    if(!item)return marker;
    const note=item[lang].replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
    return marker.slice(0,-1)+' data-checkpoint="'+item.index+'" data-concept="'+item.concept+'" data-guidance="'+note+'">';
  });
  for(const fix of corrections){
    if(page.slug!==fix.slug)continue;
    const marker='<div class="code-cell" id="'+fix.cell+'">';
    const cell=source.split(marker)[1]?.split('</div>')[0];
    if(!cell?.includes(fix.match)||!html.includes(marker))throw Error('Recheck erratum '+page.slug+'#'+fix.cell);
    if(fix.slug==='integrals-area-between-curves'&&
       !source.split(marker)[0].split('<h5').at(-1)?.includes('P_2 = (1, 1/2)'))throw Error('Recheck polygon vertices');
    if(fix.cell==='cell-23'&&(!source.includes(lang==='en'?'60 dollars is now 55 dollars':'60 美元的药现在卖 55 美元')||
       !source.split('id="cell-24"')[1]?.split('</div>')[0].includes('(60 - 50)/50 * 100')))throw Error('Recheck discount example');
    const note='<aside role="note" id="erratum-'+fix.cell+'"><strong>Matsh · '+(lang==='en'?'Correction':'勘误')+'</strong>　'+fix[lang]+'</aside>';
    html=html.replace(marker,()=>note+marker);
  }
  // Two source badges became empty anchors when the artwork was replaced by attribution links.
  html=html.replace(/<a href="(https:\/\/mybinder\.org\/v2\/[^"]+)"><\/a>/g,
    '<a href="$1">'+(lang==='en'?'Open Binder':'打开 Binder')+' ↗</a> · ');
  if (prefix) html = html.replace(/( id="| href="#)/g, '$1'+prefix);
  html = html.replace(/<span id="([^"]+)" class="math (inline|display)">([\s\S]*?)<\/span>/g,
    (_, id:string, mode:string, encoded:string) => {
      const node=parseFragment(encoded).childNodes[0];
      if (!node || !('value' in node)) throw Error(page.file+' '+id);
      const tex=node.value;
      const math = katex.renderToString(tex,{displayMode:mode==='display',output:'mathml',strict:'ignore',trust:false,throwOnError:true});
      count++;
      const expr=formula(tex).expression;
      const data=expr&&!id.includes('math-note-')?' data-expression="'+expr+'"':'';
      return '<a class="formula '+mode+'"'+data+' href="#'+id+'" id="'+id+'" title="'+encoded.replaceAll('"','&quot;')+'">'+math+'</a>';
    });
  if(count!==page[lang].formulas)throw Error('Formula loss '+page.file+' '+count);
  return insert(html,page.slug,lang==='en',prefix);
}
