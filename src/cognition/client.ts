import { units } from './units';
import { key, decode, respond, recommend, type Profile } from './model';
import { pick } from '@/i18n';
import type { Lang,Loc } from '@/lib/types';

export function mountLearning(){
  const lang = document.documentElement.dataset.lang as Lang;
  const local=(loc:Loc)=>pick(loc,lang);
  const t=(zh:string,en:string)=>local({zh,en});
  const el=(id:string)=>document.getElementById(id)!;
  const goal=el('goal') as HTMLSelectElement;
  const enabled=el('adaptive') as HTMLInputElement;
  const storageWarning=()=>{el('storage').textContent=t('存储不可用，本页会话内仍可练习。','Storage unavailable. Continue in this session.');};
  let state:Profile={};
  try {
    enabled.checked=localStorage.getItem(key+':enabled')==='1';
    if(enabled.checked) state=decode(localStorage.getItem(key));
  } catch {storageWarning();}
  function save(){
    if(enabled.checked) try{localStorage.setItem(key,JSON.stringify(state));}catch{storageWarning();}
  }
  const requested=new URLSearchParams(location.search).get('goal');
  goal.value=requested && Object.hasOwn(units,requested)?requested:'slope';
  function summary(){
    const p=recommend(state,goal.value,Date.now());
    const label=local(units[p.id].title);
    const reasons={
      review:t('到了复习时间','Due for review'),prerequisite:t('前置概念还需练习','Practice a prerequisite'),
      practice:t('继续检查这个概念','Check this concept again'),ready:t('这条路径已有练习记录，可以自主探索','This path has practice history. Explore freely')
    };
    el('why').textContent=enabled.checked ? reasons[p.reason]+' · '+label : t('自主学习 · 可在下方开启本机建议','Self-directed · enable local suggestions below');
    el('path').textContent=p.path.map(k=>local(units[k].title)).join(' → ');
    el('follow').style.display=enabled.checked?'':'none';
    const list=el('records');list.replaceChildren();
    for(const [k,r] of Object.entries(state)){
      const li=document.createElement('li');
      li.textContent=local(units[k].title)+' · '+r.correct+'/'+r.attempts+t(' · 建议复习 ',' · Due ')+new Date(r.due).toLocaleString()+t(' · 模型估计 ',' · Model estimate ')+r.p.toFixed(2);
      list.append(li);
    }
    return p;
  }
  function show(direct:boolean){
    const proposed=summary(), id=direct||!enabled.checked?goal.value:proposed.id;
    document.querySelectorAll<HTMLElement>('[data-lesson]').forEach(s=>{s.hidden=s.id!==id;});
    const lesson=el(id), u=units[id];
    const idx=id===proposed.id?proposed.item:(state[id]?.attempts??0)%2;
    const [prompt,correct,hint]=u.questions[idx];
    const q=(selector:string)=>lesson.querySelector<HTMLElement>(selector)!;
    q('.counter').textContent=t('去实验室检验','Check in the lab')+' →';
    q('.question').textContent=local(prompt);
    q('.feedback').textContent=''; q('.hint').textContent='';
    let depth=0;
    q('[data-hint]').onclick=()=>{q('.hint').textContent=[local(hint),u.numbers,local(u.theorem)][Math.min(depth++,2)];};
    const buttons=lesson.querySelectorAll<HTMLButtonElement>('[data-answer]');
    buttons.forEach(b=>{
      b.disabled=false;
      b.onclick=()=>{
        for(const btn of buttons) btn.disabled=true;
        const ok=(b.dataset.answer==='yes')===correct;
        if(enabled.checked) {state=respond(state,id,ok,Date.now(),idx);save();}
        q('.feedback').textContent=(ok?t('答对了。','Correct. '):t('再想一想。','Try again. '))+local(hint)+' '+local(u.theorem);
        q('.counter').textContent=(ok?t('去实验室检验','Check in the lab'):t('用反例辨析','Explore a counterexample'))+' · '+local(u.confusion)+' →';
        summary();
      };
    });
  }
  goal.onchange=()=>show(true);
  el('follow').onclick=()=>show(false);
  el('direct').onclick=()=>show(true);
  enabled.onchange=()=>{
    try{
      localStorage.setItem(key+':enabled',enabled.checked?'1':'0');
      if(enabled.checked) state=decode(localStorage.getItem(key));
      else state={};
    }catch{storageWarning();}
    show(!enabled.checked);
  };
  el('erase').onclick=()=>{
    try {localStorage.removeItem(key);localStorage.removeItem(key+':enabled');}catch{storageWarning();}
    state={};enabled.checked=false;show(true);
  };
  el('download').onclick=()=>{
    let data=state;
    if(!enabled.checked) try{data=decode(localStorage.getItem(key));}catch{storageWarning();}
    const a=document.createElement('a');
    a.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));
    a.download='visualcalculus-learning.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
  };
  show(!enabled.checked);
}
