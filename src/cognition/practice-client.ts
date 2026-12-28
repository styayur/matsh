import {cases,evaluateCase} from './cases';
import {checkAnswer,problems} from './practice';
import {tasks} from '../universalia/assessment';
import {progressByConcept} from './practice-progress';

interface Entry {attempts:number; mistakes:number; done:boolean}
type History=Record<string,Entry>;
const key='matsh:practice:1';
export function startPractice(){
 const tr=(zh:string,en:string)=>document.documentElement.lang==='en'?en:zh;
 const el=(id:string)=>document.getElementById(id)!;
 const remember=el('remember') as HTMLInputElement;
 let history:History={};
 const unavailable=()=>el('memory').textContent=tr('存储不可用，当前仅在页面上保留。','Storage unavailable. Changes remain in this page only.');
 try{
   remember.checked=localStorage.getItem(key+':on')==='1';
   if(remember.checked){
    const raw=JSON.parse(localStorage.getItem(key)||'{}');
    for(const p of [...problems,...tasks]){
     const row=raw?.[p.id];
     if(row&&Number.isSafeInteger(row.attempts)&&Number.isSafeInteger(row.mistakes)&&row.attempts>=row.mistakes&&row.mistakes>=0&&typeof row.done==='boolean'){
      history[p.id]={attempts:row.attempts,mistakes:row.mistakes,done:row.done};
     }
    }
   }
 }catch{unavailable()}
 function render(){
   const list=el('practice-history');
   list.replaceChildren();
   const statuses=progressByConcept(tasks,history);
   const counts={review:0,first:0,transfer:0};
   for(const status of statuses.values())counts[status]++;
   el('concept-progress').textContent=statuses.size?tr(
     '按每道结构化练习的最近一次判定汇总知识点。待复习 '+counts.review+' 个，一题通过 '+counts.first+' 个，多道不同题均通过 '+counts.transfer+' 个。',
     'Topics by latest graded response per structured problem. Review '+counts.review+' · One problem passed '+counts.first+' · Multiple distinct problems passed '+counts.transfer+'.'
   ):'';
   for(const [id,row] of Object.entries(history).sort((a,b)=>Number(a[1].done)-Number(b[1].done))){
     const li=document.createElement('li'),a=document.createElement('a');
     a.href='#'+id;
     const task=tasks.find(t=>t.id===id);
     a.textContent=(task?tr(task.zh,task.en):tr('第 '+(problems.findIndex(p=>p.id===id)+1)+' 题','Problem '+(problems.findIndex(p=>p.id===id)+1)))+
       tr(' · 尝试 ',' · Attempts ')+row.attempts+tr(' · 错误 ',' · Mistakes ')+row.mistakes+
       (row.done?tr(' · 已回顾',' · Reviewed'):tr(' · 待回顾',' · Review'));
     li.append(a);
     const review=el(id).querySelector<HTMLAnchorElement>('a[data-review]');
     if(!row.done&&review){
      const recommendation=review.cloneNode(true) as HTMLAnchorElement;
      recommendation.hidden=false;
      li.append(' · ',recommendation);
     }
     list.append(li);
   }
 }
 function save(){
  render();
  if(remember.checked)try{localStorage.setItem(key,JSON.stringify(history))}catch{unavailable()}
 }
 remember.onchange=()=>{
   try{
    if(remember.checked){localStorage.setItem(key+':on','1');save()}
    else{
      localStorage.removeItem(key+':on');
      localStorage.removeItem(key);
    }
   }catch{unavailable()}
 };
 for(const task of tasks){
  const form=el(task.id).querySelector('form')!;
  form.addEventListener('assessed',event=>{
   const result=(event as CustomEvent).detail;
   if(!['correct','retry','domain','initial','constant'].includes(result))return;
   const row=history[task.id]??={attempts:0,mistakes:0,done:false};
   row.attempts++;
   row.done=result==='correct';
   if(!row.done)row.mistakes++;
   save();
  });
 }
 for(const p of problems){
  const section=el(p.id);
  const done=section.querySelector<HTMLInputElement>('.complete')!;
  done.checked=history[p.id]?.done??false;
  const entry=()=>history[p.id]??={attempts:0,mistakes:0,done:false};
  done.onchange=()=>{entry().done=done.checked;save()};
  const form=section.querySelector('form');
  if(form)form.onsubmit=e=>{
    e.preventDefault();
    const result=checkAnswer(p,form.querySelector('input')!.value);
    const out=section.querySelector<HTMLElement>('[role=status]')!;
    if(result==='invalid'||result==='manual'){
     out.textContent=tr('请输入有限实数常量表达式。','Enter a finite real constant expression.');
     return;
    }
    const record=entry();record.attempts++;
    if(result==='correct')out.textContent=tr('在给定容差内吻合。请核对推导。','Within tolerance. Check the derivation.');
    else{
      record.mistakes++;record.done=false;done.checked=false;
      out.textContent=tr('数值不符。先看第一条提示。','Value differs. Try the first hint.');
    }
    save();
  };
 }
 render();
 for(const c of cases){
  const root=el('case-'+c.id);
  const input=root.querySelector('input')!;
  input.oninput=()=>root.querySelector('output')!.value=input.value+' → '+Number(evaluateCase(c.id,input.valueAsNumber).toPrecision(7))+' '+c.output;
 }
 const readingKeys=()=>Object.keys(localStorage).filter(k=>k.startsWith('matsh:reader:1:'));
 el('export-study').onclick=()=>{
   try{
    const reading=Object.fromEntries(readingKeys().map(k=>[k,localStorage.getItem(k)]));
    const a=document.createElement('a');
    a.href=URL.createObjectURL(new Blob([JSON.stringify({version:1,practice:history,reading},null,2)],{type:'application/json'}));
    a.download='matsh-practice.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
   }catch{unavailable()}
 };
 el('forget-study').onclick=()=>{
   if(!confirm(tr('删除练习记录、书签和阅读进度？','Delete practice records, bookmarks and reading progress?')))return;
   try{
    for(const k of [...readingKeys(),key,key+':on'])localStorage.removeItem(k);
    history={};remember.checked=false;render();
    document.querySelectorAll<HTMLInputElement>('.complete').forEach(x=>x.checked=false);
    document.querySelectorAll<HTMLFormElement>('.practice form').forEach(f=>f.reset());
    document.querySelectorAll<HTMLElement>('.practice [role=status]').forEach(o=>o.textContent='');
    document.querySelectorAll<HTMLElement>('form[data-task] [data-review]').forEach(a=>a.hidden=true);
   }catch{unavailable()}
 };
}
