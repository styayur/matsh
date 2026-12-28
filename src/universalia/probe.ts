import type {MathIR,Tree} from './ir.ts';

// Reader probes are approximate and never evidence for a symbolic identity.
// A literal, a label or a predicate is not a computation.
export function numericProbe(ir:MathIR){
 if(ir.status!=='complete'||!ir.tree||ir.dependencies.length||ir.semantics.sort!=='scalar'||
   ir.semantics.confidence!=='determined'||['Number','Constant','Negate','Positive'].includes(ir.tree.op))return;
 let budget=128;
 function visit(n:Tree):number{
  if(--budget<0)throw Error('budget');
  const a=()=>visit(n.args[0]),b=()=>visit(n.args[1]);
  let value:number;
  switch(n.op){
   case 'Number':value=Number(n.value);break;
   case 'Constant':if(n.value!=='\\pi')throw Error('constant');value=Math.PI;break;
   case 'Percent':value=a()/100;break;
   case 'Negate':value=-a();break;
   case 'Positive':value=a();break;
   case 'Abs':value=Math.abs(a());break;
   case 'Sqrt':value=Math.sqrt(a());break;
   case 'Add':value=a()+b();break;
   case 'Subtract':value=a()-b();break;
   case 'Multiply':value=a()*b();break;
   case 'Divide':{
    const denominator=b();
    if(Math.abs(denominator)<1e-12)throw Error('denominator');
    value=a()/denominator;break;
   }
   case 'Power':{
    const x=a(),p=b();
    if(!Number.isInteger(p)||Math.abs(p)>16||x===0&&p<=0)throw Error('power');
    value=x**p;break;
   }
   default:throw Error('unsupported');
  }
  if(!Number.isFinite(value)||Math.abs(value)>2**52||value!==0&&Math.abs(value)<1e-100)throw Error('magnitude');
  return value;
 }
 try{return visit(ir.tree)}catch{return}
}
