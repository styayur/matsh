type F = (x:number)=>number;
type Estimate = { value:number; estimate:number; cost:number };
function finite(x:number) {
  if (!Number.isFinite(x)) throw new RangeError('non-finite evaluation');
  return x;
}
function limit(n:number, max=4096) {
  if (!Number.isInteger(n) || n<1 || n>max) throw new RangeError('budget');
}
// Positive abscissas of the nested 7/15 Gauss–Kronrod pair, then the center.
const nodes=[.9914553711208126,.9491079123427585,.8648644233597691,.7415311855993945,.5860872354676911,.4058451513773972,.2077849550078985,0];
const kw=[.02293532201052922,.06309209262997855,.1047900103222502,.1406532597155259,.1690047266392679,.1903505780647854,.2044329400752989,.2094821410847278];
const gw=[.1294849661688697,.2797053914892766,.3818300505051189,.4179591836734694];
export function integrate(f:F,a:number,b:number,tol=1e-9,budget=256):Estimate {
  limit(budget);
  if (!(tol>0)) throw new RangeError('tolerance');
  let cost=0;
  function panel(l:number,r:number) {
    if (++cost>budget) throw new RangeError('quadrature budget');
    const m=(l+r)/2, h=(r-l)/2;
    let g=0,k=0;
    nodes.forEach((u,i)=>{
      const v=finite(u===0?f(m):f(m-u*h)+f(m+u*h));
      k+=kw[i]*v;
      if(i%2) g+=gw[(i-1)/2]*v;
    });
    const estimate=Math.abs((k-g)*h);
    return {l,r,value:finite(k*h),estimate:finite(estimate)};
  }
  // Spend the next pair of panels where the embedded rules disagree most.
  // A local tolerance proportional to width can over-refine an endpoint.
  const panels=[panel(a,b)];
  for(;;) {
    const estimate=panels.reduce((s,p)=>s+p.estimate,0);
    if (estimate<=tol) return {value:finite(panels.reduce((s,p)=>s+p.value,0)),estimate,cost:15*cost};
    const worst=panels.reduce((a,b)=>a.estimate>=b.estimate?a:b);
    const mid=(worst.l+worst.r)/2;
    if (mid===worst.l || mid===worst.r) throw new RangeError('floating point resolution');
    panels.splice(panels.indexOf(worst),1,panel(worst.l,mid),panel(mid,worst.r));
  }
}
// Interpolate on [-1,1] at n Chebyshev roots. Evaluate via Clenshaw.
export function chebyshev(f:F,n:number):F {
  limit(n,128);
  const theta=Array.from({length:n},(_,i)=>Math.PI*(i+.5)/n);
  const y=theta.map(t=>finite(f(Math.cos(t))));
  const c=theta.map((_,k)=>y.reduce((v,u,i)=>v+u*Math.cos(k*theta[i]),0)*(k?2:1)/n);
  return x=>{
    if(Math.abs(x)>1) throw new RangeError('outside [-1,1]');
    let b=0,d=0;
    for(let i=n-1;i>=1;i--) [b,d]=[2*x*b-d+c[i],b];
    return finite(x*b-d+c[0]);
  };
}
export function richardson(f:F,x:number,h:number) {
  const diff=(s:number)=>{
    if(x+s===x||x-s===x) throw new RangeError('step below resolution');
    return finite((f(x+s)-f(x-s))/(2*s));
  };
  const a=diff(h),b=diff(h/2);
  return {value:finite(b+(b-a)/3),estimate:Math.abs(b-a)/3,cost:4};
}
// Brent–Dekker safeguarded interpolation. A bracket only implies a root
// under a continuity assumption. Convergence also requires small residual.
export function brent(f:F,a:number,b:number,tol=1e-10,budget=100) {
  limit(budget);
  let u=finite(f(a)),v=finite(f(b));
  if (!(a<b && tol>0) || (u!==0 && Math.sign(u)===Math.sign(v))) throw new RangeError('no bracket');
  function swap(){ [a,b]=[b,a]; [u,v]=[v,u]; }
  if(Math.abs(u)<Math.abs(v)) swap();
  let c=a,w=u,d=c,bisected=true;
  for(let i=0;i<budget;i++) {
    if(v===0 || (Math.abs(b-a)<=tol && Math.abs(v)<=tol)) return {value:b,estimate:Math.abs(v),cost:i+2};
    let s = u!==w && v!==w ?
      a*v*w/((u-v)*(u-w))+b*u*w/((v-u)*(v-w))+c*u*v/((w-u)*(w-v)) : b-v*(b-a)/(v-u);
    const bound=(3*a+b)/4, gap:number=bisected?Math.abs(b-c):Math.abs(c-d);
    bisected=!Number.isFinite(s) || (s-bound)*(s-b)>=0 || Math.abs(s-b)>=gap/2 || gap<tol;
    if (bisected) s=a+(b-a)/2;
    const z=finite(f(s));
    d=c;c=b;w=v;
    if (Math.sign(z)!==Math.sign(u)) {b=s;v=z;} else {a=s;u=z;}
    if(Math.abs(u)<Math.abs(v)) swap();
  }
  throw new RangeError('root budget or discontinuity');
}
// Embedded Dormand–Prince 5(4) tableau. Scalar forward initial-value problem.
const A=[[],[1/5],[3/40,9/40],[44/45,-56/15,32/9],[19372/6561,-25360/2187,64448/6561,-212/729],
  [9017/3168,-355/33,46732/5247,49/176,-5103/18656],[35/384,0,500/1113,125/192,-2187/6784,11/84]];
const B=[5179/57600,0,7571/16695,393/640,-92097/339200,187/2100,1/40];
export function rk45(f:(t:number,y:number)=>number,y:number,end:number,tol=1e-8,budget=512):Estimate {
  limit(budget);
  if(!(tol>0 && end>0 && Number.isFinite(end))) throw new RangeError('time or tolerance');
  let t=0,h=end,estimate=0;
  for(let i=1;i<=budget;i++){
    const k:number[]=[];
    const step=(row:number[])=>finite(y+h*row.reduce((v,a,j)=>v+a*k[j],0));
    for(const row of A) k.push(finite(f(t+h*row.reduce((v,a)=>v+a,0), step(row))));
    const next=step(A[6]), err=Math.abs(next-step(B));
    if(err<=tol) {
      y=next;t+=h;estimate+=err;
      if (t>=end) return {value:y,estimate,cost:i*7};
    }
    h=Math.min(end-t,h*Math.max(.2,Math.min(4,.9*(tol/err)**.2)));
    if(t+h===t) break;
  }
  throw new RangeError('step budget');
}
export function brackets(f:F,a:number,b:number,n:number) {
  limit(n);
  const roots:number[][]=[], turning:number[][]=[];
  let p=NaN,q=f(a);
  for(let i=1;i<=n;i++){
    const h=(b-a)/n,x=a+i*h,r=f(x);
    if(Number.isFinite(q)&&Number.isFinite(r)&&(Math.sign(q)!==Math.sign(r) || q===0)) roots.push([x-h,x]);
    if([p,q,r].every(Number.isFinite) && (q-p)*(r-q)<0) turning.push([x-2*h,x]);
    p=q;q=r;
  }
  return {roots,turning};
}
