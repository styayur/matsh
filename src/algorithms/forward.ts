import type { Graph } from '@/math/ir';
import { valuesAt } from '@/math/expr';

export type Jet = { value: number; d: number; d2: number; rule: string };
const finite = Number.isFinite;
// Second-order forward mode. Unknown derivative components stay NaN, never 0.
export function trace(g: Graph, x: number): Jet[] {
  const v = valuesAt(g,x), out: Jet[] = [];
  g.nodes.forEach((node,i) => {
    const value = v[i];
    const emit = (d: number, d2: number, rule: string) => {
      const ok = finite(value) && finite(d);
      out.push({ value, d:ok ? d : NaN, d2:ok && finite(d2) ? d2 : NaN, rule });
    };
    if (node.op !== 'call') return emit(Number(node.op==='x'),0,node.op==='x'?'x':node.literal);
    const {name,args:[j,k]} = node;
    const {value:a,d:p,d2:q} = out[j], b=v[k], r=out[k]?.d, s=out[k]?.d2;
    const chain = (first: number, second: number) => emit(first*p, second*p*p+first*q, name);
    const stop = () => emit(NaN,NaN,name);
    if (!finite(value) || !finite(p) || (k!==undefined && !finite(r))) return stop();
    switch(name) {
      case '+': return emit(p+r,q+s,name);
      case '-': return emit(p-r,q-s,name);
      case 'neg':return chain(-1,0);
      case '*':return emit(p*b+a*r,q*b+2*p*r+a*s,name);
      case '/': {
        const d = (p-value*r)/b;
        return emit(d,(q-2*d*r-value*s)/b,name);
      }
      case '^':case 'pow': {
        if (g.nodes[k].op==='number' && Number.isInteger(b)) {
          if (b===0) return a===0 ? stop() : chain(0,0);
          if (b===1) return chain(1,0);
          return chain(b*a**(b-1), b*(b-1)*a**(b-2));
        }
        if (a<=0) return stop();
        const u=r*Math.log(a)+b*p/a;
        return emit(value*u,value*(u*u+s*Math.log(a)+2*r*p/a+b*(q/a-(p/a)**2)),name);
      }
      case 'sin':return chain(Math.cos(a),-value);
      case 'cos':return chain(-Math.sin(a),-value);
      case 'tan':return Math.abs(Math.cos(a))<1e-14 ? stop():chain(1+value**2,2*value*(1+value**2));
      case 'exp':return chain(value,value);
      case 'sqrt':return a<=0 ? stop():chain(0.5/value,-0.25/(a*value));
      case 'cbrt':return a===0 ? stop():chain(1/(3*value**2),-2/(9*value**5));
      case 'sinh':return chain(Math.cosh(a),value);
      case 'cosh':return chain(Math.sinh(a),value);
      case 'tanh':return chain(1-value**2,-2*value*(1-value**2));
      case 'atan':return chain(1/(1+a*a),-2*a/(1+a*a)**2);
      case 'acos':case 'asin':{
        const m=name==='acos'?-1:1;
        return chain(m/Math.sqrt(1-a*a),m*a/(1-a*a)**1.5);
      }
      case 'ln': case 'log':case 'log10':case 'log2':{
        const c=name==='log10'? Math.LN10:name==='log2'?Math.LN2:1;
        return chain(1/(a*c),-1/(a*a*c));
      }
      case 'abs':return a===0 ? stop() : chain(Math.sign(a),0);
      case 'min':case 'max':return a===b ? stop():value===a ? emit(p,q,name):emit(r,s,name);
      case 'floor':case 'ceil':return Number.isInteger(a)?stop():chain(0,0);
      case 'round':return Number.isInteger(a-0.5)?stop():chain(0,0);
      case 'sign':return a===0?stop():chain(0,0);
      default:return stop();
    }
  });
  return out;
}
export function difference(f:(x:number)=>number,x:number,h:number) {
  if (!(h>0) || x+h===x || x-h===x || !finite(f(x))) return NaN;
  const a=f(x+h), b=f(x-h);
  return finite(a)&&finite(b) ? (a-b)/(2*h) : NaN;
}
