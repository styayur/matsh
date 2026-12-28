import {expect,it} from 'vitest';
import {scaleFailures,requireGraph,requireStructures} from '../scripts/universalia/gates.mjs';
import {concepts,edges,notes,paths} from '../src/universalia/concepts';

it('discloses concurrent scale failures and keeps each lower bound',()=>{
 const counts={whole:1000,distinct:1000,independent:1000,exercises:500,fields:6,explorations:150};
 expect(scaleFailures(counts)).toEqual([]);
 for(const [key,n] of Object.entries(counts))expect(scaleFailures({...counts,[key]:n-1})).toHaveLength(1);
 expect(scaleFailures({...counts,whole:227,distinct:223,independent:88,exercises:213})).toHaveLength(4);
 expect(()=>requireStructures([{id:'one',formulas:10,structures:{complete:11}}],{complete:13000})).toThrow();
});
it('rejects changed direction, missing sources and fictitious cross-book steps',()=>{
 const graph={concepts,edges,paths,notes};
 expect(()=>requireGraph(graph)).not.toThrow();
 expect(()=>requireGraph({...graph,notes:[{...notes[0],source:'absent/'}]})).toThrow();
 const [first,...others]=paths;
 expect(()=>requireGraph({...graph,paths:[{...first,traversal:first.traversal.map(s=>s==='forward'?'reverse':'forward')},...others]})).toThrow();
 expect(()=>requireGraph({...graph,paths:[{...first,steps:first.steps.map(s=>({...s,book:'texts/ims'}))},...others]})).toThrow();
});
