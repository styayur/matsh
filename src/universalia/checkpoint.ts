// The absolute tolerance belongs to the textbook question, not to the
// separate high-precision check of its mathematical target.
export function gradeCheckpoint(pair:unknown,input:number){
 if(!Number.isFinite(input)||!Array.isArray(pair)||pair.length!==2||
  !pair.every(Number.isFinite)||pair[1]<0)return 'invalid';
 const [answer,atol]=pair;
 if(Math.abs(input-answer)<=atol)return 'match';
 return input<answer?'low':'high';
}
