import {link} from './audit.mjs';

// Editorial changes are applied only to hash-verified input. Line numbers are one-based.
export function prepare(file,lang,source,changes){
 const zh=lang==='zh';
 const pick=(en,cn)=>zh?cn:en;
 const lines=source.replaceAll('\r','').split('\n');
 const note=(en,cn)=>'\n::: {.editorial}\n**Matsh · '+pick('Editorial note','编者注')+'**  \n'+pick(en,cn)+'\n:::\n';
 function put(first,last,why,body){
  if(!first||last<first)throw Error(file+' '+why);
  changes.push({first,last,why});
  lines[first-1]=body;
  for(let i=first;i<last;i++)lines[i]='';
 }
 const at=s=>lines.findIndex(x=>x.includes(s))+1;
 const replaceQuote=(i,en,cn)=>put(i,i,'independent restatement',note(en,cn));
 function correction(token,fix,en,cn){
  const i=at(token);
  if(!i)throw Error(file+' missing '+token);
  put(i,i,'Matsh erratum: '+token+' → '+fix,lines[i-1].replace(token,fix));
  let j=i;
  if(en){
   while(lines[j]?.trim())j++;
   put(j+1,j+1,'mark correction',note(en,cn));
  }
 }
 if(file==='index.qmd'){
  put(at('<!--'),at('-->'),'hide author comment','');
  const i=at('www.dropbox.com');
  put(i,i,'avoid redistributing a keyed download link','['+pick('Original PDF link in preface','原书 PDF 下载链接见序言')+']('+link+file+')');
 }
 if(file==='derivatives/newtons_method.qmd')put(at('<!--'),at('<!--'),'hide author comment','');
 if(file==='derivatives/taylor_series_polynomials.qmd'){
  correction('mgR \\cdot (1 - \\theta^2/2)','mgR \\cdot \\theta^2/2',
   'Correction to the energy and the next two equations. Since $1-\\cos\\theta\\approx\\theta^2/2$, the linear restoring torque is negative. The angular frequency is $\\sqrt{g/R}$.',
   '此处和下面两式已勘误。由 $1-\\cos\\theta\\approx\\theta^2/2$ 可知线性回复力矩为负，角频率为 $\\sqrt{g/R}$。');
  correction(' - mgR \\theta\\cdot',' + mgR \\theta\\cdot');
  correction('= \\frac{g}{R}\\theta.','= -\\frac{g}{R}\\theta.');
  correction('f^{(n+1)}(\\xi) \\cdot (x-c)^n','f^{(n+1)}(\\xi) \\cdot (x-c)^{n+1}',
   'The printed exponent $n$ has been corrected to $n+1$. For example, a linear expansion of $x^2$ at zero leaves $x^2$.',
   '原书指数 $n$ 已改为 $n+1$。例如 $x^2$ 在零点的一次展开余下的正是二次项。');
  correction('a_n = \\frac{f^{n}(c)}','a_n = \\frac{f^{(n)}(c)}','Parentheses denote differentiation, not a power.','已补上表示导数阶数的括号。');
 }
 if(file==='integrals/area.qmd')correction('n\\cdot(n-1)\\cdot(2n+1)','n\\cdot(n+1)\\cdot(2n+1)',
   'Corrected the factor $n-1$ to $n+1$. Check $n=1$ and subtract the expression at $n-1$ to recover $n^2$.',
   '把原式中的因子 $n-1$ 改为 $n+1$。可核对 $n=1$，再将相邻两项的部分和相减，差应为 $n^2$。');
 if(file==='limits/intermediate_value_theorem.qmd')correction('\\lim_{y \\rightarrow c+}', '\\lim_{x \\rightarrow c+}',
  'Corrected the variable of approach. Completeness gives a supremum, and closedness places it in $C$ because $f$ is continuous. Check endpoint equality first.',
  '已改正右极限的变量。完备性给出上确界，连续性保证 $C$ 闭，故上确界属于 $C$。等号在端点成立时直接取该端点即可。');
 if(file==='integrals/ftc.qmd'){
  correction('anwwer =','answer =');
  const i=at('a \\cdot b > 0');
  put(i+1,i+1,'clarify power domain',note('Check that the real power exists throughout the interval. For nonnegative integer powers there is no restriction at zero. On the positive side the improper integral at zero converges exactly when $n>-1$.','需先确定实幂在积分区间有定义。非负整数次幂在零点没有限制。在正半轴上，零点处的反常积分当且仅当 $n>-1$ 收敛。'));
 }
 if(file==='integrals/substitution.qmd')correction('\\cos((k+1)\\pi$', '\\cos((k+1)\\pi)$');
 if(file==='limits/limits.qmd'){
  const i=at('2008.07995');
  put(i+1,i+1,'distinguish central angle and circumference',note('Here $\\theta=2\\pi/n$ is the central angle. Both perimeter bounds tend to $2\\pi r$. Divide by the diameter to obtain $\\pi$.','下文的 $\\theta=2\\pi/n$ 是圆心角。两个周长界的极限均为 $2\\pi r$，再除以直径才得到 $\\pi$。'));
 }
 if(file==='integrals/integration_by_parts.qmd'){
  put(at('77_Trap.pdf'),at('sirev56-3_385.pdf')-1,'UCSD excerpt replaced by interpolation argument',
    note('Independent proof. See the [alternative proof cited by the book](https://www.math.ucsd.edu/~ebender/20B/77_Trap.pdf). Assume $f\\in C^2[a,b]$ and $|f\'\'|\\le K$. Let $L$ interpolate both ends of a panel of width $h$. At an interior point $x=u+t$, subtract $L$ and a multiple of $(x-u)(x-u-h)$ from $f$ so that the difference vanishes at $u,x,u+h$. Two applications of Rolle’s theorem show the multiplier is $f\'\'(\\xi)/2$. The integral of $L$ is the trapezoid area. Hence the local absolute error is at most $K\\int_0^h t(h-t)\\,dt/2=Kh^3/12$. Adding $n$ equal panels gives $K(b-a)^3/(12n^2)$.',
    '以下另证，原书所引的[分部积分证明](https://www.math.ucsd.edu/~ebender/20B/77_Trap.pdf)另见来源。设 $f\\in C^2[a,b]$ 且 $|f\'\'|\\le K$。在宽为 $h$ 的小区间上用直线 $L$ 连接两端点。固定内点 $x=u+t$，取常数 $c$ 使 $f(s)-L(s)-c(s-u)(s-u-h)$ 在 $s=x$ 为零。它在两端也为零，连用两次罗尔定理得 $c=f\'\'(\\xi)/2$。直线下的有向面积正好等于梯形公式的值。因此局部绝对误差至多为 $K\\int_0^h t(h-t)\\,dt/2=Kh^3/12$。把 $n$ 个等长小区间的上界相加得 $K(b-a)^3/(12n^2)$。'));
 }
 if(file==='basics/calculator.qmd'){
  const start=at('::: {#tbl-precedence');
  const end=lines.findIndex((s,i)=>i>=start&&s.trim()===':::');
  put(start+1,end,'adapted manual table replaced with worked examples',
    note('In place of the edited manual table, compare `2 + 3 * 4` with `(2 + 3) * 4`. Multiplication binds first in the former, giving 14 instead of 20. Powers group from the right, so `2^3^2` gives 512. Use `Base.operator_precedence(:*)` and `Base.operator_associativity(:^)` to inspect your Julia version. See the linked manual for the full table.',
    '原表请见上方手册。试算 `2 + 3 * 4` 与 `(2 + 3) * 4`，前者先乘得 14，后者先加得 20。幂运算从右结合，故 `2^3^2` 得 512。可用 `Base.operator_precedence(:*)` 和 `Base.operator_associativity(:^)` 核对当前 Julia 版本。'));
 }
 if(file==='limits/intermediate_value_theorem.qmd'){
  const i=at('x^3 = 3^x');
  replaceQuote(i,'For the equation in Strang’s exercise, consider $g(x)=3\\log x-x\\log 3$ on $[3,\\infty)$. What does the sign of $g\'(x)$ tell you about solutions of $x^3=3^x$ beyond 3?',
   '对 Strang 题中的方程，令 $g(x)=3\\log x-x\\log 3$。在 $[3,\\infty)$ 上，$g\'(x)$ 的符号能否排除 $x^3=3^x$ 在 3 右边还有解？');
 }
 const quotes=lines.flatMap((s,i)=>s.startsWith('> ')?[i+1]:[]);
 if(file==='integrals/volumes_slice.qmd'){
   replaceQuote(quotes[0],'Join every point of a planar base to one point off its plane. The swept solid is a cone.','取底面所在平面外的一点，把它与底面内每一点相连，所得线段的并构成锥体。');
   replaceQuote(quotes[1],'Cavalieri’s principle follows by integrating the same cross-sectional area function over the same height interval.','在同一高度区间上，如果两个立体的截面积函数相同，积分就给出相同的体积。这就是卡瓦列里原理。');
   replaceQuote(quotes[2],'Rotate a region of area $A$ about a coplanar line with the region on one side. If its centroid lies at distance $r$ from that line, integrating the shell volumes gives $V=2\\pi rA$.','平面区域在同平面的旋转轴一侧，面积为 $A$，形心距轴为 $r$。对薄壳的体积积分可得 $V=2\\pi rA$。');
 }
 if(file==='limits/limits.qmd'){
  const i=at(zh?'两名警察':'two policemen');
  if(i)replaceQuote(i,'The nickname describes two bounds approaching the same destination.','这个别名借两侧的界趋于同一终点来解释夹逼。');
 }
 if(file==='alternatives/makie_plotting.qmd')replaceQuote(quotes[0],'The name alludes to Japanese maki-e lacquer decoration.','名称源自日本的莳绘漆艺。');
 if(file==='integrals/twelve-qs.qmd'){
  const en=['ordinate of Q','distance PQ','horizontal span PQ','segment area','volume about a vertical line k units outside the segment, on either side, with k positive','centroid height','arc length PQ','mean endpoint height','trapezoid area below the normal and above the axis between P and Q in x','integral of the parabola between the endpoint abscissas','surface area swept around the vertical through P','maximum perpendicular separation of the chord from the arc','volume swept around the horizontal axis','area cut out by the normal, vertical through Q and horizontal axis','area enclosed by the horizontal axis, tangent, normal and vertical through Q'];
  const cn=['Q 的纵坐标','弦长 PQ','PQ 的水平跨度','弓形面积','弓形绕左右任一侧向外偏移 k 个单位的竖线所得的体积，k 为正','形心高度','弧长 PQ','两端点的平均高度','在两端点横坐标之间，法线与横轴所围的梯形面积','在两端点横坐标之间对抛物线积分的值','绕过 P 的竖线旋转所得的曲面面积','弦与弧的最大垂直距离','绕横轴旋转的体积','法线、过 Q 的竖线和横轴围成的面积','横轴、切线、法线和过 Q 的竖线所围的面积'];
  quotes.forEach((n,i)=>replaceQuote(n,'Minimize the '+en[i]+'.','求'+cn[i]+'的最小值。'));
 }
 for(const [idx,line] of lines.entries()){
  const edited=line.replace('title = "','title="').replaceAll('{flalign*}','{aligned}').replace(/^\x60{3}\{(julia|juiia|juila|verbatim|ojs|=html)\}u?\s*$/,(_,kind)=>'```'+(kind.startsWith('j')?'julia':kind.replace('=','')))
   .replace('tilte="','title="').replace('{#fig-plot-eight-curve{','{#fig-plot-eight-curve}')
   .replace('{{{{{{{#fig-plot-hat','{#fig-plot-hat').replace('#fig-makie=slider','#fig-makie-slider')
   .replace('{@fig-implicit-plot-of-F0-L-with-values-found-numerically}','{#fig-implicit-plot-of-F0-L-with-values-found-numerically}')
   .replace(/over-0-5 \$ (.*)\$\[0,5\]/,'over-0-5 $1$$[0,5]$$')
   .replace('$f(x) at $a < c < b$',zh?'$f(x)$，在 $a < c < b$':'$f(x)$ at $a < c < b$')
   .replace(/\*(then|然后|导数|derivative)\$/,'*$1*').replace('*导数* of ','*导数* ').replace('$ over $[0, 5]$ 的','$ 在 $[0, 5]$ 的')
   .replace('$fig-newton-baffler','@fig-newton-baffler')
   .replace('\\frqc','\\frac').replace('\\leg b','\\le b')
   .replace('$a=$`0.5236$','$a=0.5236$').replace('\\sin(t)), where','\\sin(t))$, where')
   .replace('参数化为 (f(t),','参数化为 $(f(t),').replace('\\sin(t))，其中','\\sin(t))$，其中')
   .replace('{{< meta version >}}','0.27').replace('{{< meta date >}}','2026-12-25')
   .replace('{{< include ../_common_code.qmd >}}','['+pick('Shared Julia setup','Julia 公共初始化代码')+'](../_common_code.qmd)');
  if(edited!==line)put(idx+1,idx+1,'Quarto syntax or delimiter repair',edited);
 }
 // Screen out code from other sources. Leave a permalink exactly where the cell was.
 let cell=0;
 for(let i=0;i<lines.length;i++){
  if(!/^```(julia|ojs|html)$/.test(lines[i]))continue;
  const end=lines.findIndex((s,j)=>j>i&&/^```\s*$/.test(s));
  if(end<0)throw Error(file+' fence '+i);
  const body=lines.slice(i+1,end).join('\n');
  const julia=lines[i]==='```julia';
  if(julia)cell++;
  if(!julia||/WisconsinCalculus|<iframe|twitter-tweet|JXG\.|<script/i.test(body)||
      (file==='alternatives/makie_plotting.qmd'&&body.includes('5eps()'))){
    const media=body.match(/https:\/\/www\.youtube\.com\/embed\/[\w-]+/)?.[0];
    put(i+1,end+1,'external cell linked', '['+pick('View external example at source','查看外部示例来源')+']('+(media||link+file+'#L'+(i+1)) +')');
  }else lines[i]='```{.julia #cell-'+cell+' data-line="'+(i+1)+'"}';
  i=end;
 }
 return lines.join('\n');
}
