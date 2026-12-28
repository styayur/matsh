import type {Query,Result} from './compute';

let active:(()=>void)|undefined;
export function run(query:Query,done:(result:Result)=>void,timeout=2500){
 active?.();
 const fail=(status:Result['status']):Result=>({status,value:'',conditions:[]});
 let worker:Worker;
 try{worker=new Worker(new URL('./engine.worker.ts',import.meta.url),{type:'module'})}
 catch{done(fail('unsupported'));return ()=>{}}
 const cancel=()=>finish(fail('cancelled'));
 active=cancel;
 let started=false;
 let timer=setTimeout(()=>finish(fail('timeout')),8000);
 function finish(r:Result){
  if(active!==cancel)return;
  active=undefined;
  clearTimeout(timer);
  worker.terminate();
  done(r);
 }
 worker.onmessage=({data:r})=>{
  if(!started&&r==='ready'){
   started=true;
   clearTimeout(timer);
   timer=setTimeout(()=>finish(fail('timeout')),timeout);
   worker.postMessage(query);return;
  }
  const points=(p:unknown)=>Array.isArray(p)&&p.length<=4096&&p.every(v=>Array.isArray(v)&&v.length===2&&v.every(Number.isFinite));
  const valid=r&&['ok','unsupported','invalid'].includes(r.status)&&typeof r.value==='string'&&r.value.length<(query.op==='kernel'?65536:4096)&&
   Array.isArray(r.conditions)&&r.conditions.every((s:unknown)=>typeof s==='string')&&
   (!r.paths||Array.isArray(r.paths)&&r.paths.length<=4096&&r.paths.every(points))&&(!r.table||points(r.table));
  finish(valid?r:fail('invalid'));
 };
 worker.onerror=()=>finish(fail('unsupported'));
 return cancel;
}
