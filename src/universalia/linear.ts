type Matrix=number[][];
const dot=(u:number[],v:number[])=>u.reduce((s,x,i)=>s+x*v[i],0);
const columns=(a:Matrix)=>a[0].map((_,j)=>a.map(row=>row[j]));
const identity=(n:number)=>Array.from({length:n},(_,i)=>Array.from({length:n},(_,j)=>Number(i===j)));
function check(a:Matrix){
 if(!Array.isArray(a)||!a.length||a.length>16||!Array.isArray(a[0])||!a[0].length||a[0].length>16||
 a.some(r=>!Array.isArray(r)||r.length!==a[0].length||r.some(v=>!Number.isFinite(v)||Math.abs(v)>1e12||v!==0&&Math.abs(v)<1e-12)))throw RangeError('matrix bounds');
}
export function elimination(a:Matrix){
 check(a);
 const b=a.map(r=>r.slice()),m=a.length,n=a[0].length,pivots:number[]=[];
 const eps=Math.max(...a.flat().map(Math.abs))*1e-12;
 let det=1;
 for(let j=0;j<n&&pivots.length<m;j++){
  const i=pivots.length;
  let p=i;
  for(let k=i+1;k<m;k++)if(Math.abs(b[k][j])>Math.abs(b[p][j]))p=k;
  if(Math.abs(b[p][j])<=eps)continue;
  if(i!==p){[b[p],b[i]]=[b[i],b[p]];det=-det}
  const d=b[i][j];det*=d;
  b[i]=b[i].map(x=>x/d);
  for(let k=0;k<m;k++)if(k!==i)b[k]=b[k].map((x,l)=>x-b[k][j]*b[i][l]);
  pivots.push(j);
 }
 const rank=pivots.length;
 const nullspace=identity(n).flatMap((v,j)=>{
  if(pivots.includes(j))return [];
  pivots.forEach((k,i)=>v[k]=-b[i][j]);return [v];
 });
 return {rref:b,rank,determinant:m===n?(rank===n?det:0):null,nullspace,threshold:eps,warning:rank<Math.min(m,n)?'rank deficient or ill-conditioned':undefined};
}
// Twice-orthogonalized modified Gram-Schmidt. Requires full column rank.
export function qr(a:Matrix,target?:number[]){
 check(a);
 const cols=columns(a),q:Matrix=[],r=identity(cols.length);
 const scale=Math.max(...cols.map(c=>Math.hypot(...c)));
 cols.forEach((v,j)=>{
  for(let pass=0;pass<2;pass++)q.forEach((u,i)=>{
   const c=dot(u,v);r[i][j]+=c;v=v.map((x,k)=>x-c*u[k]);
  });
  const d=Math.hypot(...v);
  if(d<=scale*1e-12)throw RangeError('rank deficient or ill-conditioned');
  r[j][j]=d;q.push(v.map(x=>x/d));
 });
 if(target&&(!Array.isArray(target)||target.length!==a.length||!target.every(Number.isFinite)))throw RangeError('target');
 const Q=columns(q);
 const y=target&&q.map(u=>dot(u,target));
 const projection=y&&Q.map(row=>dot(row,y));
 const leastSquares=y&&backward(r,y);
 const residual=projection&&target&&Math.hypot(...projection.map((p,i)=>p-target[i]));
 return {Q,R:r,projection,leastSquares,residual};
}
function backward(r:Matrix,b:number[]){
 const x=b.slice();
 for(let i=r.length-1;i>=0;i--){
  for(let j=i+1;j<x.length;j++)x[i]-=r[i][j]*x[j];
  x[i]/=r[i][i];
  if(!Number.isFinite(x[i]))throw RangeError('nonfinite solution');
 }
 return x;
}
// Partial pivoting with a relative cutoff. The permutation indexes rows of A.
export function lu(a:Matrix,b?:number[]){
 check(a);
 const n=a.length;
 if(a[0].length!==n)throw RangeError('square matrix required');
 if(b!==undefined&&(!Array.isArray(b)||b.length!==n||!b.every(Number.isFinite)))throw RangeError('right-hand side');
 const u=a.map(row=>row.slice()),l=identity(n),p=a.map((_,i)=>i);
 const scale=Math.max(...a.flat().map(Math.abs));
 const threshold=scale*1e-12;
 for(let i=0;i<n;i++){
  let best=i;
  for(let j=i+1;j<n;j++)if(Math.abs(u[j][i])>Math.abs(u[best][i]))best=j;
  if(Math.abs(u[best][i])<=threshold)throw RangeError('singular or ill-conditioned');
  [u[i],u[best]]=[u[best],u[i]];
  [p[i],p[best]]=[p[best],p[i]];
  for(let j=0;j<i;j++)[l[i][j],l[best][j]]=[l[best][j],l[i][j]];
  for(let j=i+1;j<n;j++){
   l[j][i]=u[j][i]/u[i][i];
   for(let k=i+1;k<n;k++)u[j][k]-=l[j][i]*u[i][k];
   u[j][i]=0;
  }
 }
 const factors={permutation:p,L:l,U:u,threshold,growth:Math.max(...u.flat().map(Math.abs))/scale};
 if(!b)return factors;
 const y=p.map(i=>b[i]);
 for(let i=0;i<n;i++)for(let j=0;j<i;j++)y[i]-=l[i][j]*y[j];
 const x=backward(u,y);
 const residual=Math.max(...a.map((row,i)=>Math.abs(dot(row,x)-b[i])));
 if(!Number.isFinite(residual))throw RangeError('residual overflow');
 return {...factors,x,residual};
}
// One-sided Jacobi rotations, never forming A^T A. Return compact factors.
export function svd(a:Matrix){
 check(a);
 const b=columns(a),v=identity(b.length);
 let sweeps=0;
 for(;sweeps<64;sweeps++){
  let changed=false;
  for(let i=0;i<b.length;i++)for(let j=i+1;j<b.length;j++){
   const x=dot(b[i],b[i]),y=dot(b[j],b[j]),z=dot(b[i],b[j]);
   if(Math.abs(z)<=1e-14*Math.sqrt(x*y)||Math.min(x,y)<1e-60)continue;
   const tau=(y-x)/(2*z),t=(tau<0?-1:1)/(Math.abs(tau)+Math.hypot(1,tau));
   const c=1/Math.hypot(1,t),s=c*t;
   for(const m of [b,v]){
    const u=m[i],w=m[j];
    m[i]=u.map((x,k)=>c*x-s*w[k]);m[j]=u.map((x,k)=>s*x+c*w[k]);
   }
   changed=true;
  }
  if(!changed)break;
 }
 if(sweeps===64)throw RangeError('no convergence');
 const all=b.map((col,i)=>({i,d:Math.hypot(...col)})).sort((x,y)=>y.d-x.d);
 const kept=all.filter(o=>o.d>all[0].d*1e-12);
 const U=a.map((_,k)=>kept.map(({i,d})=>b[i][k]/d)),S=kept.map(o=>o.d),Vt=kept.map(o=>v[o.i]);
 return {U,S,Vt,sweeps,warning:kept.length<Math.min(a.length,b.length)||S.at(-1)!<S[0]*1e-9?'rank deficient or ill-conditioned':undefined};
}
export function eigen2(a:Matrix){
 check(a);
 if(a.length!==2||a[0].length!==2||a[1][0]!==a[0][1])throw RangeError('symmetric 2×2 required');
 const [[x,b],[,y]]=a,theta=Math.atan2(2*b,x-y)/2,c=Math.cos(theta),s=Math.sin(theta);
 return [[c,s],[-s,c]].map(vector=>({vector,value:dot(vector,a.map(row=>dot(row,vector)))}));
}
