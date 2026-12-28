import {compute,validate,failure} from './compute';
self.postMessage('ready');
// Dedicated workers receive an empty origin from their creating document.
self.onmessage=async(event:MessageEvent)=>{
 if(!event.isTrusted || (event.origin!==self.location.origin && event.origin!==''))return;
 if(event.data?.op==='kernel'&&validate(event.data)){
  try{
   const {calculate}=await import('../universalia/kernel');
   self.postMessage({value:calculate(event.data.target,event.data.src),conditions:[],status:'ok'});
  }catch(error){
   self.postMessage({...failure('invalid'),value:error instanceof RangeError?error.message:'Invalid arguments'});
  }
 }else self.postMessage(compute(event.data));
};
