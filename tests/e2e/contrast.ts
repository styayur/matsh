// This function runs in the browser. Resolve inherited colours at the painted
// node, including MathML operators, SVG labels and highlighted Julia tokens.
export function contrast() {
  const rgb = (value: string) => value.match(/[\d.]+/g)!.map(Number);
  function luminance(color: number[]) {
    const [r,g,b] = color.map(v => {
      const c=v/255;
      return c<=.04045 ? c/12.92 : ((c+.055)/1.055)**2.4;
    });
    return .2126*r + .7152*g + .0722*b;
  }
  function over(top: number[], bottom: number[]) {
    const alpha=top[3]??1;
    return bottom.map((v,i)=>alpha*top[i]+(1-alpha)*v);
  }
  const backgrounds=new Map<Element,number[]>();
  function paper(el: Element): number[] {
    const prior=backgrounds.get(el);
    if(prior)return prior;
    const color=rgb(getComputedStyle(el).backgroundColor);
    const value=over(color,el.parentElement?paper(el.parentElement):[255,255,255]);
    backgrounds.set(el,value);
    return value;
  }
  const minima: Record<string,number>={};
  const failures=new Set<string>();
  for(const el of document.body.querySelectorAll('*')){
    if(el.matches('script,style,option,annotation,:disabled') || !el.getClientRects().length)continue;
    if(!el.matches('input:not([type=range],[type=checkbox]),select,textarea') &&
       ![...el.childNodes].some(n=>n.nodeType===3 && n.textContent?.trim()))continue;
    const style=getComputedStyle(el);
    if(style.visibility!=='visible'||el.closest('[hidden]'))continue;
    const group=el.closest('math,.katex,.ms-eq,.ms-steps')?'math':
      el.closest('code,pre')?'code':el.closest('svg')?'chart':
      el.closest('.book-body :is(p,li,td,th)')&&!el.closest('a,.ms-cell,summary')?'prose':'ui';
    const ink=el instanceof SVGElement ? style.fill : style.color;
    const bg=paper(el);
    const fg=over(rgb(ink),bg);
    const a=luminance(fg)+.05,b=luminance(bg)+.05;
    const ratio=Math.max(a/b,b/a);
    minima[group]=Math.min(minima[group]??21,ratio);
    if(!(ratio >= (group==='prose'||group==='math'?7:4.5))){
      failures.add([group,el.tagName,ink,bg.join(','),ratio.toFixed(2)].join(' '));
    }
  }
  return {minima,failures:[...failures],overflow:document.documentElement.scrollWidth-innerWidth};
}
