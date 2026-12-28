import {expect,it} from 'vitest';
import {createHash} from 'node:crypto';
import {bookChapter,importFragment,importPackagedChapter,alignTranslation} from '../src/universalia/book-ir';
import {concept,concepts,edges,notes,paths} from '../src/universalia/concepts';
import {senses} from '../src/universalia/ontology';

const origin={book:'example',chapter:'first',revision:'2',source:'https://example.org/first',license:'MIT',language:'en'};
it('maps teaching notes and every directed step without adding fictitious textbook concepts',()=>{
 expect(new Set([...concepts,...notes].map(c=>c.sense))).toEqual(new Set(Object.keys(senses)));
 expect(new Set([...concepts,...notes].map(c=>c.id)).size).toBe(concepts.length+notes.length);
 for(const note of notes)expect(note.source).toEqual(concept(note.to).route);
 for(const edge of edges)expect(edge.direction).toEqual('from-to');
 for(const path of paths)path.links.forEach((e,i)=>{
  const pair=[path.steps[i].id,path.steps[i+1].id];
  expect(path.traversal[i]==='reverse'?pair.reverse():pair).toEqual([e.from,e.to]);
 });
});
it('restores the display order of Pluto cells and preserves opaque Julia source',()=>{
 const one='c9388da1-0685-4020-8479-21325d8bca83',two='25e1289f-4c3e-4786-b5ac-83ff023ac710';
 const text=['### A Pluto.jl notebook ###','# v0.20.0','# ╔═╡ '+one,'x = sqrt(2)','# ╔═╡ '+two,
  'md"""Value"""','# ╔═╡ Cell order:','# ╟─'+two,'# ╠═'+one].join('\r\n');
 const {blocks}=importFragment(origin,'pluto',text);
 expect(blocks.map(b=>[b.id,b.kind])).toEqual([[two,'paragraph'],[one,'cell']]);
 expect(blocks[1].source).toBe('x = sqrt(2)');
 expect(()=>importFragment(origin,'pluto',text.split('# ╠═')[0])).toThrow(/missing cell/);
 expect(()=>importFragment(origin,'pluto',text.replaceAll(one,two))).toThrow(/cell id/);
 expect(importFragment(origin,'markdown','$$x$$\n$$x$$').blocks).toHaveLength(2);
});
it('retains packaged originals, rejects tampering, cycles and misaligned translations',()=>{
 const raw='<m>x</m>';
 const row={path:'a.ptx',raw,sha256:createHash('sha256').update(raw).digest('hex'),blocks:[{kind:'math' as const,id:'m',source:'x'}],blocksSha256:''};
 row.blocksSha256=createHash('sha256').update(JSON.stringify([row.path,row.sha256,row.blocks])).digest('hex');
 const source=importPackagedChapter(origin,row);
 expect(source.document.raw).toBe(raw);
 expect(source.blocks[0].ir?.anchor).toBe('example/first#m');
 const translation=importPackagedChapter({...origin,language:'zh'},row);
 expect(alignTranslation(source,translation)).toEqual([{id:'m',translation:'m'}]);
 expect(()=>importPackagedChapter(origin,{...row,raw:'changed'})).toThrow(/fingerprint/);
 expect(()=>importPackagedChapter(origin,{...row,blocks:[{...row.blocks[0],source:'y'}]})).toThrow(/fingerprint/);
 expect(()=>bookChapter({...origin,chapter:'other'},source.blocks)).toThrow(/formula mismatch/);
 expect(()=>bookChapter(origin,[{kind:'cell',id:'c',digest:' '}])).toThrow(/digest/);
 expect(()=>alignTranslation(source,importFragment({...origin,language:'zh'},'html','<math id="m">y</math>'))).toThrow(/mismatch/);
 expect(()=>bookChapter(origin,[{kind:'unit',id:'a',parent:'b'},{kind:'proof',id:'b',parent:'a'}])).toThrow(/cyclic/);
});
