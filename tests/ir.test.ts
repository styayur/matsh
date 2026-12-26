import { expect,it } from 'vitest';
import { validateGraph, type Graph } from '@/math/ir';

it('keeps source constraints serializable and rejects forward references',()=>{
  const graph: Graph={source:'x/x',nodes:[{op:'x'},{op:'call',name:'/',args:[0,0]}],domain:[{at:0,test:'nonzero'}]};
  expect(validateGraph(JSON.parse(JSON.stringify(graph)))).toEqual(graph);
  expect(()=>validateGraph({...graph,domain:[{at:2,test:'positive'}]})).toThrow();
  expect(()=>validateGraph({...graph,nodes:[{op:'call',name:'sin',args:[0]}]})).toThrow();
});
