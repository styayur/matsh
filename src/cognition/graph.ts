import { PARTS } from '@/data/chapters';
import { EXPERIMENTS } from '@/data/experiments';
import { units } from './units';

export function concept(chapter:string){
  if(chapter.endsWith('taylor-series-polynomials') || chapter.endsWith('sequences-series')) return 'series';
  if(chapter==='limits/continuity') return 'continuity';
  return ({
    basics:'function',precalc:'function',limits:'limit',derivatives:'slope',integrals:'area',
    ODEs:'evolution',alternatives:'slope',differentiable_vector_calculus:'field',
    integral_vector_calculus:'field',appendix:'function'
  } as Record<string,string>)[chapter.split('/')[0]];
}
export function topological(target:string,graph:Record<string,{needs:string[]}>=units){
  const seen=new Set<string>(),active=new Set<string>(),path:string[]=[];
  function visit(k:string){
    if(seen.has(k)) return;
    if(active.has(k)||!graph[k]) throw new Error('invalid prerequisite '+k);
    active.add(k);
    for(const id of graph[k].needs) visit(id);
    active.delete(k);seen.add(k);path.push(k);
  }
  visit(target);return path;
}
export function knowledge(){
  const chapters=PARTS.flatMap(p=>p.chapters.map(c=>({...c,scope:p.scope,concept:concept(c.id)})));
  const experiments=EXPERIMENTS.map(e=>({
    id:e.id,chapter:e.chapterId,concept:concept(e.chapterId),title:e.title,
    definition:e.concept,method:e.viz.kind,formula:e.formula,derivation:e.derivation,
    exercise:e.exercise,source:e.source,
  }));
  return {chapters,experiments,units};
}
