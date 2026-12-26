import { units } from './units';
import { topological } from './graph';

export type RecordCard = {attempts:number; correct:number; p:number; due:number; last:boolean; streak:number};
export type Profile = Record<string,RecordCard>;
export const key='vc:learning:v1';
export const day=86400000;
export const prior=.25;
export function update(p:number,right:boolean,guess=.25,slip=.12,learn=.13){
  const known=p*(right?1-slip:slip), novice=(1-p)*(right?guess:1-guess);
  const posterior=known/(known+novice);
  return posterior+(1-posterior)*learn;
}
const entropy=(p:number)=>p<=0||p>=1?0:-p*Math.log2(p)-(1-p)*Math.log2(1-p);
export function gain(p:number,guess:number,slip:number){
  return entropy(p*(1-slip)+(1-p)*guess)-p*entropy(slip)-(1-p)*entropy(guess);
}
export function decode(text:string|null):Profile{
  const out:Profile={};
  try{
    const data=JSON.parse(text??'null');
    for(const id of Object.keys(units)){
      const r=data?.[id];
      if(!r || ![r.attempts,r.correct,r.streak,r.due].every((v:number)=>Number.isSafeInteger(v)&&v>=0) ||
        !Number.isFinite(r.p)|| r.p<0 || r.p>1 || typeof r.last!=='boolean' ||
        r.correct>r.attempts || r.streak>r.correct || r.due>8640000000000000) continue;
      out[id]={attempts:r.attempts,correct:r.correct,p:r.p,due:r.due,last:r.last,streak:r.streak};
    }
  }catch{}
  return out;
}
export function respond(profile:Profile,id:string,right:boolean,now:number,item=0):Profile {
  const r=profile[id],streak=right?(r?.streak??0)+1:0;
  const interval=right?Math.min(30,2**(streak-1))*day:600000;
  return {...profile,[id]:{
    attempts:(r?.attempts??0)+1,correct:(r?.correct??0)+Number(right),
    p:update(r?.p??prior,right,.5,item ? .12 : .06),
    due:now+interval,last:right,streak
  }};
}
export function recommend(profile:Profile,target:string,now:number){
  const path=topological(target);
  const due=path.filter(k=>profile[k]?.due<=now).sort((a,b)=>profile[a].due-profile[b].due)[0];
  const need=path.find(k=>!profile[k]?.last || profile[k].p<.55);
  const id=due??need??target;
  const r=profile[id], p=r?.p??prior;
  const item= r?.attempts ? r.attempts%2 : Number(gain(p,.5,.12)>gain(p,.5,.06));
  return {id, item, path,reason:due?'review':id!==target?'prerequisite':need?'practice':'ready'} as const;
}
