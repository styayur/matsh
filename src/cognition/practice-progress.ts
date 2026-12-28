import type {Task} from '../universalia/assessment';

// Use the last graded result for each *distinct* problem. Repeating one
// successful item does not establish transfer to a second learning task.
export function progressByConcept(tasks:Pick<Task,'id'|'concept'>[],history:Record<string,{done:boolean}>){
 const attempts=new Map<string,Map<string,boolean>>();
 for(const {id,concept} of tasks){
  if(!concept||!Object.hasOwn(history,id))continue;
  const results=attempts.get(concept)??new Map<string,boolean>();
  results.set(id,history[id].done);
  attempts.set(concept,results);
 }
 const statuses=new Map<string,'review'|'first'|'transfer'>();
 for(const [id,results] of attempts){
  const missed=[...results.values()].includes(false);
  statuses.set(id,missed?'review':results.size>1?'transfer':'first');
 }
 return statuses;
}
