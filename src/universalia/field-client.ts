import {load,save} from '../mathesis/storage';
import {prepare,grade} from './study';
import {draw,fmt} from '../mathesis/plot';
export function initField(){
 const article=document.querySelector<HTMLElement>('[data-field]')!;
 const scope='fields-'+article.dataset.field;
 const en=document.documentElement.lang==='en';
 const t=(zh:string,eng:string)=>en?eng:zh;
 const key=(kind:string,id:string)=>kind+':'+scope+':'+(en?'en':'zh')+':'+id;
 const blocks=[...article.querySelectorAll<HTMLDetailsElement>('.explore')];
 const resume=document.querySelector<HTMLAnchorElement>('#continue')!;
 const last=key('note','position');
 const prior=blocks.find(b=>b.id===load(last));
 if(prior){resume.hidden=false;resume.href='#'+prior.id;resume.textContent=t('上次阅读','Resume')+' · '+prior.querySelector('summary')!.textContent.trim()}
 const reveal=()=>{
  const block=blocks.find(b=>'#'+b.id===location.hash);
  if(block){block.open=true;block.scrollIntoView()}
 };
 for(const block of blocks){
  const id=block.id,mark=block.querySelector<HTMLButtonElement>('.mark')!,bookmark=key('note','bookmark-'+id);
  const badges=()=>{
   const saved=load(bookmark)==='1';
   mark.setAttribute('aria-pressed',String(saved));
   block.querySelector('small')!.textContent=(saved?' ★':'')+(load(key('done',id))?t(' · 已掌握',' · Mastered'):'');
  };
  mark.onclick=()=>{save(bookmark,load(bookmark)?'':'1');badges()};badges();
  let mounted=false;
  function mount(){
   if(!block.open)return;
   if(block.id!==blocks[0].id||location.hash==='#'+block.id)save(last,id);
   if(mounted)return;
   mounted=true;
   const sample=prepare(block.dataset.src!);
   const slider=block.querySelector<HTMLInputElement>('[type=range]')!;
   const answers=[...block.querySelectorAll('form')];
   const position=key('note','x-'+id);
   slider.value=load(position)??'4';
   const completed=new Set<number>();
   let targets:number[]=[];
   let hints:string[]=[];
   const update=()=>{
    const n=slider.valueAsNumber;
    const {x,h,y,next,slope,secant,error,prediction,picture}=sample(n);
    const q=x+h;
    draw(block.querySelector('svg')!,picture);
    slider.setAttribute('aria-valuetext',String(x));
    block.querySelector('output')!.textContent=String(x);
    block.querySelector('.values')!.textContent='f('+x+') ≈ '+fmt(y)+'   ·   f′('+x+') ≈ '+fmt(slope);
    targets=[Number(block.dataset.answer),next,secant,error];
    hints=[t('回看模型的条件，区分图中读数和题设。','Check the assumptions. The question may use a different input.'),'x + h = '+q,'[f('+q+') − f('+x+')] / '+h,'f('+q+') − [f('+x+') + h f′('+x+')]'];
    block.querySelector('.solution div')!.textContent='1. '+targets[0]+'\n2. f('+q+') ≈ '+fmt(next)+'\n3. '+hints[2]+' ≈ '+fmt(secant)+'\n4. '+hints[3]+' ≈ '+fmt(next)+' − ('+fmt(prediction)+') ≈ '+fmt(error);
    answers.forEach(f=>{f.reset();f.querySelector('output')!.textContent=''});
    completed.clear();
   };
   update();
   slider.oninput=()=>{update();save(position,slider.value);save(last,id)};
   block.querySelector<HTMLButtonElement>('.reset')!.onclick=()=>{
    slider.value='4';update();save(position,'');save(key('done',id),'');badges();
    block.querySelector<HTMLDetailsElement>('.solution')!.open=false;
   };
   answers.forEach((f,j)=>{
    const input=f.querySelector('input')!,out=f.querySelector('output')!;
    input.oninput=()=>{completed.delete(j);out.textContent=''};
    f.onsubmit=e=>{
     e.preventDefault();save(last,id);
     const status=grade(input.value,targets[j]);
     if(status==='correct')completed.add(j);else completed.delete(j);
     out.textContent={correct:t('正确。','Correct.'),sign:t('检查正负号。','Check the sign.'),invalid:t('请填有限小数。','Enter a finite decimal.'),retry:hints[j]}[status];
     if(completed.size===4){save(key('done',id),'1');badges()}
    };
   });
  }
  block.ontoggle=mount;mount();
 }
 reveal();window.addEventListener('hashchange',reveal);
}
