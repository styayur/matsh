import { neighbors,type Neighborhood } from '@/algorithms/workbench';

// A lazy worker handles the secondary table. Main-thread evaluation stays
// available even on pages with disabled workers or a failed worker download.
export function calculator(show:(rows:ReturnType<typeof neighbors>,engine:string)=>void) {
  let worker:Worker | undefined;
  let sequence=0, timeout=0, failed=false;
  let pending:Neighborhood | undefined;
  function cancel(){
    ++sequence;
    clearTimeout(timeout);
    pending=undefined;
  }
  function fallback(){
    failed=true;
    worker?.terminate();
    worker=undefined;
    const request=pending;
    cancel();
    if(request) show(neighbors(request),'cpu');
  }
  function request(query:Neighborhood) {
    cancel();
    pending=query;
    if(failed || typeof Worker==='undefined') return fallback();
    try {
      if(!worker){
        worker=new Worker(new URL('./table.worker.ts',import.meta.url),{type:'module'});
        worker.onmessage=({data})=>{
          if(data.sequence!==sequence || !pending)return;
          cancel();
          show(data.rows,'worker');
        };
        worker.onerror=event=>{event.preventDefault();fallback();};
        worker.onmessageerror=fallback;
      }
      timeout=window.setTimeout(fallback,2500);
      worker.postMessage({source:query.graph.source,at:query.at,stride:query.stride,sequence});
    } catch { fallback(); }
  }
  window.addEventListener('pagehide',()=>{cancel();worker?.terminate();worker=undefined;});
  return {request,cancel};
}
