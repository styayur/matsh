import { neighbors,type Neighborhood } from '@/algorithms/workbench';

self.onmessage=({data}:{data:{sequence:number;query:Neighborhood}})=>{
  self.postMessage({sequence:data.sequence,rows:neighbors(data.query)});
};
