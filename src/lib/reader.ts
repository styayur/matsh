export function initReader(){
 const root=document.querySelector<HTMLElement>('[data-reader]');
 if(!root)return;
 const en=document.documentElement.lang==='en';
 const key='matsh:reader:1:'+document.documentElement.dataset.lang+':'+root.dataset.reader;
 const sections=[...root.querySelectorAll<HTMLElement>('.book-body :is(h2,h3,h4,h5,h6)[id]')];
 const find=(id:string)=>sections.find(n=>n.id===id);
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
     a.textContent=find(id)?.textContent?.replace(/\u00a7$/,'')||id;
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
 function onScroll(){
   at=sections.filter(h=>h.getBoundingClientRect().top<170).at(-1)?.id??sections[0]?.id??'main';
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
