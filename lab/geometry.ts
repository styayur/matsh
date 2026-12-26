// One-cell 3D experiments. Restrict marching cubes to plane cuts
// (a single convex loop, hence no ambiguous face triangulation).
type XYZ=[number,number,number];
export function planeCell(offset:number) {
  if(!(offset>0 && offset<3) || Number.isInteger(offset)) throw new RangeError('degenerate slice');
  const vertices:XYZ[]=[];
  for(let i=0;i<8;i++)for(const bit of [1,2,4]){
    if(i&bit)continue;
    const p:XYZ=[i&1,(i>>1)&1,(i>>2)&1];
    const d=offset-p[0]-p[1]-p[2];
    if(d<=0||d>=1) continue;
    p[Math.log2(bit)]=d;
    vertices.push(p);
  }
  const angle=([x,y,z]:XYZ)=>Math.atan2((x+y-2*z)/Math.sqrt(6),(x-y)/Math.SQRT2);
  vertices.sort((a,b)=>angle(a)-angle(b));
  return vertices.slice(2).map((p,i)=>[vertices[0],vertices[i+1],p]);
}
// QEF for orthogonal Hermite samples of a sharp corner, diagonal normal matrix.
export function dualCorner(planes:{axis:number;value:number}[]) {
  const sum=[0,0,0],count=[0,0,0];
  for(const {axis,value} of planes) {sum[axis]+=value;count[axis]++;}
  if(count.includes(0))throw new RangeError('rank deficient');
  return sum.map((v,i)=>v/count[i]);
}
// Connected component counts of the sublevel sets along a sampled line.
export function components(data:number[],t:number) {
  return data.filter((v,i)=>v<=t && (i===0||data[i-1]>t)).length;
}
