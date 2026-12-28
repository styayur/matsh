// Constant-first coefficients in Z[x]. Intermediate arithmetic is exact,
// even when the integer products in a convolution exceed binary64 precision.
export type Polynomial={coefficients:number[]};
export function isPolynomial(x:unknown):x is Polynomial{
 return typeof x==='object'&&x!==null&&Object.hasOwn(x,'coefficients');
}
function ensure(ok:unknown):asserts ok{if(!ok)throw RangeError('polynomial domain or degree')}
function integer(v:unknown){
 ensure(typeof v==='number'&&Number.isSafeInteger(v)&&Math.abs(v)<=2**52);
 return BigInt(v);
}
function poly(c:bigint[]):Polynomial{
 ensure(c.length>0&&c.length<=17);
 while(c.length>1&&c.at(-1)===0n)c.pop();
 return {coefficients:c.map(v=>{ensure(v>=-(2n**52n)&&v<=2n**52n);return Number(v)})};
}
function multiply(a:Polynomial,b:Polynomial){
 const n=a.coefficients.length+b.coefficients.length-1;
 ensure(n<=17);
 const coeffs=Array<bigint>(n).fill(0n);
 a.coefficients.forEach((v,i)=>b.coefficients.forEach((w,j)=>coeffs[i+j]+=integer(v)*integer(w)));
 return poly(coeffs);
}
export function evaluatePolynomial(p:Polynomial,x:number){
 const t=integer(x);
 const y=p.coefficients.reduceRight((s,a)=>s*t+integer(a),0n);
 return poly([y]).coefficients[0];
}
export const constructors=new Set(['Polynomial','variable','fromroots','coeffs','degree']);
export function algebra(op:string,args:unknown[]):Polynomial|number|number[]{
 const [a,b]=args;
 if(op==='variable'){
  ensure(!args.length||(args.length===1&&isPolynomial(a)));
  return poly([0n,1n]);
 }
 ensure(args.length>0&&args.length<=16);
 if(op==='Polynomial'||op==='fromroots'){
  ensure(args.length===1&&Array.isArray(a)&&a.length>0&&a.length<=17);
  if(op==='Polynomial')return poly(a.map(integer));
  return a.reduce<Polynomial>((p,x)=>multiply(p,poly([-integer(x),1n])),poly([1n]));
 }
 if(op==='degree'||op==='coeffs'){
  ensure(args.length===1&&isPolynomial(a));
  if(op==='coeffs')return a.coefficients.slice();
  ensure(a.coefficients.some(v=>v!==0));
  return a.coefficients.length-1;
 }
 if(op==='^'){
  ensure(args.length===2&&isPolynomial(a)&&typeof b==='number'&&Number.isInteger(b)&&b>=1&&b<=16);
  let result=a;
  for(let i=1;i<b;i++)result=multiply(result,a);
  return result;
 }
 const terms=args.map(p=>isPolynomial(p)?p:poly([integer(p)]));
 if(op==='*')return terms.reduce(multiply);
 ensure(op==='+'||(op==='-'&&args.length<=2));
 const size=Math.max(...terms.map(p=>p.coefficients.length));
 return poly(Array.from({length:size},(_,i)=>terms.reduce((sum,p,j)=>{
  const v=integer(p.coefficients[i]??0);
  return op==='-'&&(j||args.length===1)?sum-v:sum+v;
 },0n)));
}
