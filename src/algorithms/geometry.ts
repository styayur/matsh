export type Vec = [number,number];
type Edge=[Vec,Vec];
export const distance=(x:number,y:number,r:number)=>Math.hypot(x,y)-r;
// A 1-Lipschitz SDF bounds each cell by the center value ± half-diagonal.
// Split only possible intersections and linearly interpolate edge zeros.
export function contour(sdf:(x:number,y:number)=>number,depth=6) {
  if(!Number.isInteger(depth)||depth<1||depth>8) throw new RangeError('quadtree depth');
  const segments:Edge[]=[];
  let cells=0;
  function visit(x:number,y:number,h:number,n:number){
    cells++;
    const center=sdf(x+h/2,y+h/2);
    if (!Number.isFinite(center)) throw new RangeError('non-finite field');
    if(Math.abs(center)>h*Math.SQRT1_2+1e-12)return;
    if(n>0){
      for(const i of [0,h/2])for(const j of [0,h/2])visit(x+i,y+j,h/2,n-1);
      return;
    }
    const corners:Vec[]=[[x,y],[x+h,y],[x+h,y+h],[x,y+h]];
    const z=corners.map(p=>sdf(...p)),pts:Vec[]=[];
    for(let i=0;i<4;i++){
      const j=(i+1)%4;
      if((z[i]<0)===(z[j]<0))continue;
      const t=z[i]/(z[i]-z[j]);
      pts.push([corners[i][0]*(1-t)+corners[j][0]*t,corners[i][1]*(1-t)+corners[j][1]*t]);
    }
    if(pts.length===4){
      // Opposite signs at alternate corners. Choose the center-sign topology.
      if((center<0)!==(z[0]<0)) pts.push(pts.shift()!);
      segments.push([pts[2],pts[3]]);
    }
    if(pts.length>=2) segments.push([pts[0],pts[1]]);
  }
  visit(-2,-2,4,depth);
  return {segments,cells};
}
export function streamline(field:(x:number,y:number)=>Vec,start:Vec,h=.02,n=200){
  if(!Number.isInteger(n)||n<0||n>1024) throw new RangeError('steps');
  const path=[start];
  for(let i=0;i<n;i++){
    const [x,y]=path.at(-1)!;
    const [u,v]=field(x,y),[a,b]=field(x+h*u/2,y+h*v/2);
    const next:Vec=[x+h*a,y+h*b];
    if(!next.every(Number.isFinite)||Math.hypot(a,b)<1e-12||Math.max(...next.map(Math.abs))>2)break;
    path.push(next);
  }
  return path;
}
export const rotation=(x:number,y:number):Vec=>[-y,x];
export function convolution(p:Vec,noise:(x:number,y:number)=>number){
  const points=[...streamline(rotation,p,-.02,8).slice(1),...streamline(rotation,p,.02,8)];
  return points.reduce((s,v)=>s+noise(...v),0)/points.length;
}
