export type NodeSpec<T>={deps:string[]; derive:(...values:T[])=>T};
export function flow<T>(inputs:Record<string,T>,nodes:Record<string,NodeSpec<T>>){
 const initial=new Map(Object.entries(inputs));
 let cache=new Map<string,T>();
 const order:string[]=[],active=new Set<string>();
 function visit(id:string){
  if(initial.has(id)||order.includes(id))return;
  if(!Object.hasOwn(nodes,id)||active.has(id))throw RangeError('cycle or missing dependency '+id);
  active.add(id);nodes[id].deps.forEach(visit);active.delete(id);order.push(id);
 }
 if(Object.keys(nodes).length>128)throw RangeError('node budget');
 for(const id of Object.keys(nodes)){
  if(initial.has(id))throw RangeError('duplicate node');
  visit(id);
 }
 function set(patch:Record<string,T>){
  const next=new Map(cache),dirty=new Set<string>();
  for(const [id,value] of Object.entries(patch)){
   if(!initial.has(id)||typeof value==='number'&&!Number.isFinite(value))throw RangeError('invalid input');
   if(!next.has(id)||!Object.is(next.get(id),value))dirty.add(id);
   next.set(id,value);
  }
  for(const id of order){
   const node=nodes[id];
   if(next.has(id)&&!node.deps.some(d=>dirty.has(d)))continue;
   const value=node.derive(...node.deps.map(d=>next.get(d)!));
   if(!Object.is(value,next.get(id)))dirty.add(id);
   next.set(id,value);
  }
  cache=next;return dirty;
 }
 const reset=()=>set(Object.fromEntries(initial));
 reset();
 return {get:(id:string)=>cache.get(id)!,set,reset};
}
