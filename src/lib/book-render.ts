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
