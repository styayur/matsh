import type { Graph } from '@/math/ir';
import { evaluateNode } from '@/math/expr';

export type Interval = [number,number];
const bits = new DataView(new ArrayBuffer(8));
export function next(x: number, up=true) {
  if (Number.isNaN(x) || x===(up?Infinity:-Infinity)) return x;
  if (x===0) return up?Number.MIN_VALUE:-Number.MIN_VALUE;
  bits.setFloat64(0,x);
  bits.setBigUint64(0,bits.getBigUint64(0)+((x>0)===up?1n:-1n));
  return bits.getFloat64(0);
}
function hull(...v: number[]):Interval {
  if (v.some(Number.isNaN)) return [-Infinity,Infinity];
  return [next(Math.min(...v),false),next(Math.max(...v))];
}
const mul = ([a,b]:Interval,[c,d]:Interval) => hull(a*c,a*d,b*c,b*d);
export type Range = { bounds: Interval; split: boolean; supported: boolean };
// Outward rounded basic binary64 operations. Literal inputs denote stored
// doubles. Transcendental implementations have no assumed ulp guarantee.
export function enclose(g:Graph, x:Interval):Range {
  const out:Interval[]=[];
  let split=false, supported=true;
  for(const n of g.nodes) {
    if(n.op==='x') { out.push(x);continue; }
    if(n.op==='number') { const v=evaluateNode(n,0,[]); out.push([v,v]);continue; }
    const [i,j]=n.args, [a,b]=out[i], [c,d]=out[j]??[NaN,NaN];
    let h:Interval=[-Infinity,Infinity];
    switch(n.name){
      case 'neg': h=[-b,-a];break;
      case '+':h=hull(a+c,b+d);break;
      case '-':h=hull(a-d,b-c);break;
      case '*':h=mul([a,b],[c,d]);break;
      case '/':
        if(c<=0 && d>=0) split=true;
        else h=hull(a/c,b/c,a/d,b/d);
        break;
      case 'abs':h=[a<=0&&b>=0?0:Math.min(Math.abs(a),Math.abs(b)),Math.max(Math.abs(a),Math.abs(b))];break;
      case '^':case 'pow':
        if(c===d && Number.isInteger(c) && c>=0 && c<=32) {
          h=[1,1];
          for(let t=0;t<c;t++) h=mul(h,[a,b]);
          if(c%2===0) h[0]=Math.max(0,h[0]);
          if(c===0 && a<=0 && b>=0) split=true;
        } else {
          supported=false;
          if(a<=0 && b>=0) split=true;
        }
        break;
      case 'min':h=[Math.min(a,c),Math.min(b,d)];break;
      case 'max':h=[Math.max(a,c),Math.max(b,d)];break;
      case 'sin':case 'cos':h=[-1,1]; break;
      case 'tan':
        if (Number.isFinite(b-a)) split ||= Math.floor(a/Math.PI+0.5)!==Math.floor(b/Math.PI+0.5);
        supported=false;break;
      case 'mod':{
        supported=false;
        if(c<=0 && d>=0) split=true;
        else {
          // Truncation of the quotient changes at non-zero integers.
          const [lo,hi]=hull(a/c,b/c,a/d,b/d);
          split ||= Math.trunc(lo)!==Math.trunc(hi);
        }
        break;
      }
      case 'atan2':
        supported=false;
        split ||= c<=0 && a<=0 && b>=0;
        break;
      case 'floor':case 'ceil':case 'round':case 'sign':{
        const f=Math[n.name];h=[f(a),f(b)];split ||= h[0]!==h[1];break;
      }
      default:
        if (['sqrt','ln','log','log2','log10'].includes(n.name) && a<=0 && b>=0) split=true;
        supported=false;
    }
    out.push(h);
  }
  return {bounds:out.at(-1)!,split,supported};
}
