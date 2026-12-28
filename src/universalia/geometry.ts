import {draw,fmt,type Picture} from '../mathesis/plot';
import {streamline,type Vec} from '../algorithms/geometry';
const grid=(n:number,point:(t:number)=>Vec)=>Array.from({length:n+1},(_,i)=>point(i/n));
const turn=2*Math.PI;
export function figure(field:string,k:number){
 if(!Number.isInteger(k)||k<1||k>20)throw RangeError('slider');
 const a=k/10;
 let value:string,scene:Picture;
 switch(field){
  case 'linear':{
   // The two column vectors give the sides. Project the second onto the first.
   const u:Vec=[a,1],v:Vec=[1,1],z:Vec=[0,0],c=(a+1)/(a*a+1),p:Vec=[a*c,c];
   scene={lines:[[z,u],[z,v]],secondary:[[p,v],[p,z]],shade:[[z,u,[a+1,2],v,z]],dots:[u,v,p],equal:true};
   value='u = ('+a+', 1)   v = (1, 1)   det = '+fmt(a-1)+'   projᵤ v ≈ ('+p.map(fmt).join(', ')+')';break;
  }
  case 'probability':{
   let state=17;
   const u=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)+.5)/4294967296;
   const counts=Array<number>(24).fill(0),n=100*k;
   for(let i=0;i<n;i++){
    const z=Math.sqrt(-2*Math.log(u()))*Math.cos(turn*u());
    const bin=Math.floor(4*(z+3));
    if(bin>=0&&bin<counts.length)counts[bin]++;
   }
   const shade=counts.map((count,i):Vec[]=>{
    const x=i/4-3,y=count*4/n;return [[x,0],[x,y],[x+.25,y],[x+.25,0],[x,0]];
   });
   scene={shade,lines:[grid(120,t=>{const x=t*6-3;return [x,Math.exp(-x*x/2)/Math.sqrt(turn)]})]};
   value='Z ∼ N(0,1)   n = '+n+'   P̂(−3 ≤ Z < 3) = '+fmt(counts.reduce((a,b)=>a+b,0)/n);break;
  }
  case 'complex':{
   const theta=turn*k/20;
   const z:Vec=[Math.cos(theta),Math.sin(theta)],w:Vec=[Math.cos(2*theta)-1,Math.sin(2*theta)];
   scene={lines:[grid(96,t=>[Math.cos(2*turn*t)-1,Math.sin(2*turn*t)]),[[0,0],w]],secondary:[grid(96,t=>[Math.cos(turn*t),Math.sin(turn*t)]),[[0,0],z]],dots:[z,w],equal:true};
   value='z = exp(i·'+fmt(theta)+')   z²−1 ≈ ('+w.map(fmt).join(', ')+')';break;
  }
  case 'ode':{
   const b=(k-10)/10;
   const field=(x:number,y:number):Vec=>[-y-b*x,x-b*y];
   const arrows:Vec[][]=[];
   for(let i=-3;i<=3;i++)for(let j=-3;j<=3;j++){
    const x=i/2,y=j/2,[u,v]=field(x,y);
    arrows.push([[x,y],[x+u*.1,y+v*.1]]);
   }
   const path=streamline(field,[1,0],.02,500);
   scene={lines:[path],secondary:arrows,dots:[path[0],path.at(-1)!],equal:true};
   value='(u′,v′) = (−v−bu, u−bv)   b = '+b+'   r′ = '+fmt(-b)+'r';break;
  }
  case 'numerical':{
   const seq:Vec[]=[[0,.25+a]];
   for(let i=1;i<=6;i++){
    const x=seq.at(-1)![1];seq.push([i,(x+2/x)/2]);
   }
   scene={lines:[seq],dots:seq,secondary:[[[0,Math.SQRT2],[6,Math.SQRT2]]]};
   value='x₀ = '+fmt(seq[0][1])+'   xₙ₊₁ = (xₙ+2/xₙ)/2   |x₃−√2| ≈ '+fmt(Math.abs(seq[3][1]-Math.SQRT2));break;
  }
  case 'calculus':{
   // Orthographic projection of the level surface X² + Y² + (Z/a)² = 1.
   const project=(t:number,p:number):Vec=>[Math.cos(p)*Math.cos(t),.4*Math.cos(p)*Math.sin(t)+Math.sqrt(.84)*a*Math.sin(p)];
   const parallels=Array.from({length:7},(_,i)=>grid(64,t=>project(turn*t,(i-3)*Math.PI/8)));
   const meridians=Array.from({length:12},(_,i)=>grid(32,t=>project(turn*i/12,(t-.5)*Math.PI)));
   scene={lines:[parallels[3]],secondary:[...parallels.filter((_,i)=>i!==3),...meridians],equal:true};
   value='X² + Y² + (Z/a)² = 1   a = '+a+'   V = 4πa/3 ≈ '+fmt(4*Math.PI*a/3);break;
  }
  default:throw RangeError('field');
 }
 return {scene,value};
}
// Hue represents phase, brightness increases with modulus. Black zeros have undefined argument.
function color(canvas:HTMLCanvasElement,k:number){
 const ctx=canvas.getContext('2d');if(!ctx)return;
 const {width:w,height:h}=canvas;
 const pixels=ctx.createImageData(w,h);
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
  const x=(i-w/2)*4/w,y=(h/2-j)*4/w;
  const u=x*x-y*y-1,v=2*x*y,r=Math.hypot(u,v),angle=Math.atan2(v,u);
  for(let c=0;c<3;c++)pixels.data[(j*w+i)*4+c]=255*Math.sqrt(r/(1+r))*(.56+.44*Math.cos(angle-turn*c/3));
  pixels.data[(j*w+i)*4+3]=255;
 }
 ctx.putImageData(pixels,0,0);
 ctx.beginPath();ctx.strokeStyle='white';ctx.lineWidth=2;
 ctx.arc(w/2+w/4*Math.cos(turn*k/20),h/2-w/4*Math.sin(turn*k/20),5,0,turn);ctx.stroke();
}
export function mountFigure(host:HTMLElement){
 const slider=host.querySelector('input')!,canvas=host.querySelector('canvas');
 const update=()=>{
  const k=slider.valueAsNumber,{scene,value}=figure(host.dataset.figure!,k);
  draw(host.querySelector('svg')!,scene);
  host.querySelector('output')!.textContent=value;
  if(canvas)color(canvas,k);
 };
 slider.oninput=update;update();
}
