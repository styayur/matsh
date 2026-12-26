// Synthetic responses illustrate assumptions, not learner outcomes.
import {gain,prior,update} from '../src/cognition/model';
export function compare(responses:boolean[]) {
  let bkt=prior,theta=0, wins=0;
  const trajectory=responses.map((correct,i)=>{
    bkt=update(bkt,correct,.5,.06);
    const rasch=1/(1+Math.exp(-theta));
    theta+=.25*(+correct-rasch);
    wins+=+correct;
    return {bkt,raschBefore:rasch,theta,information:gain(bkt,.5,.06),
      banditUpper:wins/(i+1)+Math.sqrt(2*Math.log(i+2)/(i+1))};
  });
  // FSRS v4 forgetting curve only. S is illustrative and not fitted.
  return {trajectory,retention:[0,1,3,7].map(days=>(1+days/(9*3))**-1)};
}
