import type {Point} from '@/algorithms/adaptive';
export interface Picture {
 lines:Point[][]; secondary?:Point[][]; dots?:Point[]; shade?:Point[][]; holes?:Point[]; equal?:boolean;
}
export const fmt=(x:number)=>String(Number(x.toPrecision(7)));
export function draw(svg:SVGSVGElement,scene:Picture){
 const {lines,secondary=[],dots=[],holes=[],shade=[]}=scene;
 const points=[...lines.flat(),...secondary.flat(),...dots,...holes,...shade.flat()];
 if(!points.length||points.some(p=>!p.every(Number.isFinite)))throw RangeError('invalid series');
 const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]);
 let a=Math.min(...xs),b=Math.max(...xs),c=Math.min(0,...ys),d=Math.max(0,...ys);
 if(a===b){a--;b++}
 if(c===d){c--;d++}
 if(scene.equal){
  const size=Math.max((b-a)/444,(d-c)/210);
  const u=(a+b)/2,v=(c+d)/2;
  a=u-222*size;b=u+222*size;c=v-105*size;d=v+105*size;
 }
 if(!Number.isFinite(b-a+d-c))throw RangeError('outside viewport');
 const X=(x:number)=>60+(x-a)/(b-a)*444,Y=(y:number)=>234-(y-c)/(d-c)*210;
 svg.setAttribute('viewBox','0 0 540 275');
 svg.replaceChildren();
 function add(tag:string,attrs:Record<string,number|string>,text=''){
  const el=document.createElementNS('http://www.w3.org/2000/svg',tag);
  for(const [k,v] of Object.entries(attrs))el.setAttribute(k,String(v));
  if(text)el.textContent=text;
  svg.append(el);
 }
 const path=(ps:Point[],color:string,fill='none',dash='')=>{
  if(!ps.length)return;
  const d=ps.map(([x,y],i)=>(i?'L':'M')+X(x).toFixed(3)+' '+Y(y).toFixed(3)).join('');
  add('path',{d,stroke:color,fill,'stroke-width':fill==='none'?2.3:1,'stroke-dasharray':dash});
 };
 for(const y of [c,(c+d)/2,d]){
  add('line',{x1:60,x2:504,y1:Y(y),y2:Y(y),stroke:'var(--line)'});
  add('text',{x:54,y:Y(y)+5,'text-anchor':'end'},String(+y.toPrecision(3)));
 }
 for(const x of [a,(a+b)/2,b]){
  add('text',{x:X(x),y:260,'text-anchor':'middle'},String(+x.toPrecision(4)));
 }
 add('line',{x1:60,x2:504,y1:Y(0),y2:Y(0),stroke:'var(--muted)'});
 if(a<=0&&b>=0)add('line',{x1:X(0),x2:X(0),y1:24,y2:234,stroke:'var(--muted)'});
 for(const p of shade)path(p,'var(--muted)','var(--accent-soft)');
 for(const p of lines)path(p,'var(--accent)');
 for(const p of secondary)path(p,'var(--output)','none','6 4');
 for(const [x,y] of dots)add('circle',{cx:X(x),cy:Y(y),r:4.5,fill:'var(--output)'});
 for(const [x,y] of holes)add('circle',{cx:X(x),cy:Y(y),r:5,fill:'var(--paper)',stroke:'var(--accent)','stroke-width':2});
 return {a,b};
}
