import { neighbors } from '@/algorithms/workbench';
import { compile } from '@/math/expr';

// A dedicated Worker receives messages only from its creator. Browsers use
// an empty origin for this channel. Never execute a graph sent over the wire.
self.onmessage=(event:MessageEvent)=>{
  if(!event.isTrusted || (event.origin!==self.location.origin && event.origin!=='')) return;
  const {sequence,source,at,stride}=event.data??{};
  if(!Number.isSafeInteger(sequence) || typeof source!=='string' || source.length>1024 ||
    !Number.isFinite(at) || Math.abs(at)>4 || !Number.isFinite(stride) || stride<.01 || stride>.25) return;
  const {graph}=compile(source);
  self.postMessage({sequence,rows:neighbors({graph,at,stride})});
};
