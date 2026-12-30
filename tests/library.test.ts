import {expect,it} from 'vitest';
import {catalog,topics,buildCatalog,volumes} from '@/library/library';
import {readStudy,studies,stable} from '@/library/studies';
import {topological} from '@/cognition/graph';
import refs from './fixtures/julia_refs.json';

it('separates linked editions, complete text and authored studies',()=>{
 expect(volumes.filter(b=>b.status==='book').map(b=>b.id)).toEqual(expect.arrayContaining(['cwj','random','ims','linear-algebra','complex-analysis']));
 const la=volumes.find(b=>b.id==='linear-algebra')!;
 expect(la.coverage).toEqual({zh:55,en:0});
 expect(la.sections).toHaveLength(55);
 expect(la.sections[0].route).toBe('linear-algebra/');
 expect(la.sections.every(s=>s.title.zh&&s.title.en&&s.origin.startsWith(la.url))).toBe(true);
 const ca=volumes.find(b=>b.id==='complex-analysis')!;
 expect(ca.coverage).toEqual({zh:42,en:0});
 expect(ca.sections).toHaveLength(42);
 expect(ca.sections[0].route).toBe('complex-analysis/');
 expect(ca.sections.every(s=>s.title.zh&&s.title.en&&s.origin.startsWith(ca.url))).toBe(true);
 expect(volumes[0].sections).toHaveLength(73);
 expect(new Set(studies.map(s=>s.course)).size).toBe(6);
 expect(()=>buildCatalog([...volumes,volumes[0]])).toThrow();
 expect(()=>buildCatalog([{...volumes[0],rights:''}])).toThrow();
 const second={...volumes[0],id:'another',sections:volumes[0].sections.map(c=>({...c,id:c.id.replace('cwj/','another/')}))};
 const shared=buildCatalog([...volumes,second]).index.find(c=>c.id==='area')!.sections;
 expect(shared.some(id=>id.startsWith('another/'))).toBe(true);
 expect(shared.some(id=>id.startsWith('cwj/'))).toBe(true);
 expect(shared.some(id=>id.startsWith('matsh-'))).toBe(true);
 for(const s of studies){
  expect(topological(s.id,topics).at(-1)).toBe(s.id);
  for(const src of s.sources)expect(catalog.references.find(x=>x.id===src)?.url).toMatch(/^https:\/\//);
 }
});
for(const s of studies)it(s.id+' agrees with Julia on all discrete values',()=>{
 const r=refs[('study.'+s.id) as keyof typeof refs] as {atol:number;value:number[]};
 expect(r.value).toHaveLength(s.max-s.min+1);
 for(let k=s.min;k<=s.max;k++)expect(Math.abs(readStudy(s,k)-r.value[k-s.min])).toBeLessThanOrEqual(r.atol);
 for(const k of [s.min-1,s.max+1,.3,NaN])expect(()=>readStudy(s,k)).toThrow();
});
it('separates numerical cancellation from the continuous extension',()=>{
 const s=studies.find(s=>s.id==='cancellation')!;
 for(const [i,v] of refs['study.stable'].value.entries())expect(Math.abs(v-stable(i+1))).toBeLessThanOrEqual(refs['study.stable'].atol);
 expect(s.value(18)).toBe(0);
 expect(stable(18)).toBe(.5);
});
