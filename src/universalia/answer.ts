import {rational,type Rational,checkRealSolutions} from '../symbolic/rational';

function literal(s:string):Rational{
 const m=/^([+-]?)(\d+(?:\.\d*)?|\.\d+)(?:e([+-]?\d+))?$/i.exec(s.trim());
 if(!m)throw RangeError('number');
 const exponent=Number(m[3]??0)-(m[2].split('.')[1]?.length??0);
 if(Math.abs(exponent)>100)throw RangeError('exponent');
 const v=BigInt(m[2].replace('.',''))*(m[1]==='-'?-1n:1n);
 return rational(v*10n**BigInt(Math.max(0,exponent)),10n**BigInt(Math.max(0,-exponent)));
}
function scalar(s:string):Rational{
 const parts=s.split('/');
 if(parts.length===1)return literal(s);
 if(parts.length!==2)throw RangeError('fraction');
 const [a,b]=literal(parts[0]),[c,d]=literal(parts[1]);
 return rational(a*d,b*c);
}
const abs=(n:bigint)=>n<0n?-n:n;
const diff=([a,b]:Rational,[c,d]:Rational)=>a*d-b*c;
function collection(s:string,open:string,close:string){
 if(!s.startsWith(open)||!s.endsWith(close))throw RangeError('delimiters');
 return s.slice(1,-1).split(',').map(scalar);
}
function parse(kind:string,s:string):Rational[][]{
 if(kind==='real')return [[scalar(s)]];
 if(kind==='truth'){
  if(/^(true|真)$/i.test(s))return [[rational(1n)]];
  if(/^(false|假)$/i.test(s))return [[rational(0n)]];
  throw RangeError('truth value');
 }
 if(kind==='set'){
  if(/^\{\s*\}$/.test(s)||s==='∅')return [[]];
  const sorted=collection(s,'{','}').sort((a,b)=>Number(diff(a,b)));
  return [sorted.filter((a,i)=>!i||diff(a,sorted[i-1]))];
 }
 if(kind==='interval'){
  if(!/^[[(].*[\])]$/.test(s))throw RangeError('interval');
  const row=s.slice(1,-1).split(',').map(scalar);
  if(row.length!==2||diff(row[0],row[1])>0n)throw RangeError('endpoints');
  return [row];
 }
 if(kind==='vector')return [collection(s,'[',']')];
 if(kind!=='matrix'||!s.startsWith('[')||!s.endsWith(']'))throw RangeError('matrix');
 const inner=s.slice(1,-1).trim();
 if(!inner.startsWith('['))return [];
 return inner.slice(1).split(/\]\s*,\s*\[/).map((row,i,rows)=>
  collection('['+row+(i===rows.length-1?'':']'),'[',']'));
}

export function compareAnswer(kind:string,s:string,expected:string,tolerance?:string,probability=false){
 const a=parse(kind,s),b=parse(kind,expected);
 if(kind==='interval'&&(s[0]!==expected[0]||s.at(-1)!==expected.at(-1)))return false;
 if(a.length!==b.length)return false;
 const [eps,scale]=literal(tolerance??'0');
 return a.every((row,i)=>row.length===b[i].length&&row.every(([p,q],j)=>{
  if(probability&&(p<0n||p>q))return false;
  const [r,t]=b[i][j];
  return abs(p*t-r*q)*scale<=eps*q*(abs(r)>t?abs(r):t);
 }));
}

export function solutions(input:string,[left,right]:[string,string]){
 return checkRealSolutions(left,right,parse('set',input)[0]);
}

// Only called on well-formed but incorrect responses. Describe an observed
// difference without speculating about a learner's intentions.
export function explainDifference(kind:string,input:string,expected:string,probability=false){
 const a=parse(kind,input),b=parse(kind,expected);
 if(kind==='truth')return 'concept';
 if(probability&&a.some(row=>row.some(([p,q])=>p<0n||p>q)))return 'probability';
 if(kind==='set')return a[0].some(x=>!b[0].some(y=>!diff(x,y)))?'extra':'missing';
 if(kind==='interval'&&(input[0]!==expected[0]||input.at(-1)!==expected.at(-1)))return 'endpoint';
 if(a.length!==b.length||a.some((r,i)=>r.length!==b[i].length))return 'shape';
 for(const [i,row] of a.entries()){
  for(const [j,x] of row.entries()){
   const [r,t]=b[i][j],d=abs(diff(x,[r,t]));
   if(!d)continue;
   if(!diff(x,[-r,t]))return 'sign';
   if(d*10000n<=x[1]*(abs(r)>t?abs(r):t))return 'precision';
   return 'value';
  }
 }
 return 'value';
}
