import {compute} from './compute';
self.postMessage('ready');
// Dedicated workers receive an empty origin from their creating document.
self.onmessage=(event:MessageEvent)=>{
 if(!event.isTrusted || (event.origin!==self.location.origin && event.origin!==''))return;
 self.postMessage(compute(event.data));
};
