import {compile} from '@/math/expr';
import {euler} from '@/math/calculus';
import type {investigate} from '@/math/chapters';
import {svgEl} from '@/visualizations/svg';

type State=ReturnType<typeof investigate>;
// SVG uses separate data windows and equal axis scales for the level sets.
export function drawInvestigation(svg:SVGSVGElement,{lesson,n,at}:State){
 const topic=lesson.topic;
 const f=compile(lesson.expression).fn;
 svg.replaceChildren();
 const green='#255f51',orange='#994820',gray='var(--figure-axis)';
 const [xmin,xmax,ymin,ymax]={
   range:[-.1,1.1,-.1,1.15],limit:[-1.1,1.1,.78,1.06],slope:[-.1,2.1,-1.2,4.3],
   area:[-.05,1.05,-.1,1.15],series:[-1,n+1,-.25,4.35],field:[-4,4,-2,2],ode:[-.05,1.05,.8,2.9],
 }[topic];
 const X=(x:number)=>20+560*(x-xmin)/(xmax-xmin),Y=(y:number)=>300-280*(y-ymin)/(ymax-ymin);
 const line=(x:number,y:number,a:number,b:number,stroke=gray)=>svgEl('line',{x1:X(x),y1:Y(y),x2:X(a),y2:Y(b),stroke,'stroke-width':2},svg);
 const dot=(x:number,y:number,fill=orange)=>svgEl('circle',{cx:X(x),cy:Y(y),r:4,stroke:orange,fill},svg);
 const path=(pts:number[][],stroke:string)=>svgEl('polyline',{points:pts.map(([x,y])=>X(x)+','+Y(y)).join(' '),fill:'none',stroke,'stroke-width':2.6},svg);
 const label=(s:string,x:number,y:number)=>{svgEl('text',{x,y,fill:green,'font-size':17},svg).textContent=s};
 line(xmin,Math.max(0,ymin),xmax,Math.max(0,ymin));line(0,ymin,0,ymax);
 label(topic==='series'?'n':lesson.variable,584,313);
 label(String(+ymax.toFixed(2)),6,16);
 label(String(xmin),4,318);
 label(String(xmax),532,318);
 if(topic==='field'){
   const radius=Math.hypot(at,1);
   for(const r of [.5,1,1.5,radius])svgEl('circle',{cx:X(0),cy:Y(0),r:X(r)-X(0),fill:'none',stroke:r===radius?green:gray,'stroke-width':1.8},svg);
   // Arrow parallel to the gradient, length scaled to 0.5 in domain units.
   line(-2,1,2,1);
   const x=at+.5*at/radius,y=1+.5/radius;
   line(at,1,x,y,orange);dot(at,1);
   for(const sign of [-1,1])line(x,y,x-(.14*at+sign*.07)/radius,y-(.14-sign*.07*at)/radius,orange);
   label('T = '+(1+at*at).toPrecision(4),390,260);
   return;
 }
 if(topic==='series'){
   line(0,4,n,4,green);label('4',4,Y(4));
   let sum=0;
   for(let k=0;k<n;k++){sum+=f(k);dot(k+1,sum)}
   return;
 }
 if(topic==='area'){
   for(let i=0;i<n;i++){
     const y=f((i+.5)/n);
     svgEl('rect',{x:X(i/n),width:X(1/n)-X(0),y:Y(y),height:Y(0)-Y(y),fill:'#f0d7bd',stroke:orange,'stroke-width':1},svg);
   }
 }
 const curve=(a:number,b:number)=>path(Array.from({length:201},(_,i)=>{const x=a+(b-a)*i/200;return [x,f(x)]}),green);
 if(topic==='limit'){
   curve(-1,-.0001);curve(.0001,1);
   line(-1,1,1,1);
   dot(-at,f(-at));dot(at,f(at));dot(0,1,'white');
 }else if(topic==='slope'){
   curve(0,2);
   line(0,-1,2,3,green);
   line(1,1,1+1/n,f(1+1/n),orange);dot(1,1);dot(1+1/n,f(1+1/n));
 }else{
   curve(0,1);
   if(topic==='range')for(let i=0;i<=n;i++)dot(i/n,f(i/n));
   if(topic==='ode')path(euler((_t,y)=>y,0,1,1/n,n),orange);
 }
}
