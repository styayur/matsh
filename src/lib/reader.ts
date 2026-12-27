export function initReader(){
 const root=document.querySelector<HTMLElement>('[data-reader]');
 if(!root)return;
 const en=document.documentElement.lang==='en';
 const key='matsh:reader:1:'+document.documentElement.dataset.lang+':'+root.dataset.reader;
 const sections=[...root.querySelectorAll<HTMLElement>('.book-body :is(h2,h3,h4,h5,h6)[id]')];
 const find=(id:string)=>sections.find(n=>n.id===id);
 const toc=[...document.querySelectorAll<HTMLAnchorElement>('[data-sections] a')];
 const translation=root.querySelector<HTMLAnchorElement>('[data-translation]')!;
 const paired=document.documentElement.dataset.lang==='bilingual';
 if(paired)for(const heading of sections){
   const english=heading.id.startsWith('en-');
   const other=find(english?heading.id.slice(3):'en-'+heading.id);
   if(!other||!heading.offsetHeight)continue;
   const link=document.createElement('a');
   link.className='parallel';
   link.href='#'+other.id;
   link.textContent=english?'中文':'EN';
   link.setAttribute('aria-label',english?'跳到对应中文小节':'跳到对应英文小节');
   heading.append(link);
 }
 // Signal horizontal scrolling only where the printed expression exceeds its column.
 const formulas=[...root.querySelectorAll<HTMLElement>('.formula.display')];
 const measure=new ResizeObserver(entries=>{
   // The hint changes the box height. Defer writes until after the observation cycle.
   const widths=entries.map(({target})=>target.scrollWidth>target.clientWidth+1);
   requestAnimationFrame(()=>entries.forEach(({target},i)=>{
     target.classList.toggle('wide-formula',widths[i]);
   }));
 });
 for(const formula of formulas)measure.observe(formula);
 addEventListener('beforeprint',()=>{
   // A4 with 18 mm margins at 11 pt leaves about 44 em. Allow for list indentation.
   for(const formula of formulas){
     const width=formula.querySelector('math')?.getBoundingClientRect().width??0;
     const scale=39*parseFloat(getComputedStyle(formula).fontSize)/width;
     if(scale<1)formula.style.setProperty('--print-scale',String(scale));
   }
 });
 addEventListener('afterprint',()=>{
   for(const formula of formulas)formula.style.removeProperty('--print-scale');
 });
 const saved=new Set<string>();
 const status=document.querySelector<HTMLElement>('#reading-status')!;
 const progress=root.querySelector('progress')!;
 const resume=root.querySelector<HTMLAnchorElement>('#resume')!;
 const list=root.querySelector('#bookmarks')!;
 const unavailable=()=>{status.textContent=en?'Storage unavailable':'浏览器存储不可用'};
 let at=sections[0]?.id??'main';
 function draw(){
   list.replaceChildren();
   for(const id of saved){
     const item=document.createElement('li'),a=document.createElement('a'),remove=document.createElement('button');
     a.href='#'+id;
     a.textContent=find(id)?.textContent?.replace(/§.*$/,'')||id;
     remove.textContent=en?'Remove':'移除';
     remove.onclick=()=>{saved.delete(id);persist();draw()};
     item.append(a,remove);
     list.append(item);
   }
 }
 function persist(){
   try{localStorage.setItem(key,JSON.stringify({at,marks:[...saved],percent:progress.value}));return true}
   catch{unavailable();return false}
 }
 try{
   const previous=JSON.parse(localStorage.getItem(key)||'null');
   if(previous&&find(previous.at)){
     resume.href='#'+previous.at;
     resume.hidden=false;
   }
   if(Array.isArray(previous?.marks))for(const id of previous.marks)if(find(id))saved.add(id);
 }catch{unavailable()}
 draw();
 root.querySelector<HTMLElement>('.reading-controls')!.hidden=false;
 let scheduled=false;
 let current='';
 const localData=root.querySelector<HTMLDetailsElement>('#local-data')!;
 const showTools=()=>{if(location.hash==='#local-data')localData.open=true};
 addEventListener('hashchange',showTools);
 showTools();
 const sectionOrder=new Map(sections.map((h,i)=>[h.id,i]));
 function onScroll(){
   at=sections.filter(h=>h.getBoundingClientRect().top<125).at(-1)?.id??sections[0]?.id??'main';
   const active=at.replace(/^en-/,'');
   if(active!==current){
     current=active;
     translation.hash=active;
     const index=toc.findLastIndex(link=>
       (sectionOrder.get(link.hash.slice(1))??Infinity)<=(sectionOrder.get(active)??-1));
     toc.forEach((link,i)=>{
       if(i===index)link.setAttribute('aria-current','true');
       else link.removeAttribute('aria-current');
     });
   }
   progress.value=Math.round(100*scrollY/Math.max(1,document.documentElement.scrollHeight-innerHeight));
   scheduled=false;
 }
 onScroll();
 addEventListener('scroll',()=>{if(!scheduled){scheduled=true;requestAnimationFrame(onScroll)}},{passive:true});
 addEventListener('pagehide',persist);
 root.querySelector<HTMLButtonElement>('#bookmark')!.onclick=()=>{
   onScroll();saved.add(at);
   if(persist())status.textContent=en?'Saved on this device':'已在本机收藏';
   draw();
 };
 root.querySelector<HTMLButtonElement>('#print')!.onclick=()=>print();
}
