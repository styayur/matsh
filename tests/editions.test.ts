import {it,expect} from 'vitest';
import {alignment,chapter,resolveBook,selectEditions,textbooks,type Content} from '../src/library/editions';
import {typeset} from '../src/library/render-edition';
import {requireLibrary} from '../scripts/universalia/gates.mjs';

const manifest=textbooks.find(b=>b.manifest.id==='ims')!.manifest;
it('handles a Chinese original without fabricated English chapters',()=>{
 const book=resolveBook({...manifest,original:'zh'});
 expect(book.coverage).toEqual({zh:38,en:0});
 for(const mode of ['en','zh-CN','bilingual'] as const)expect(selectEditions(book.sections[0].editions,mode)).toEqual(['zh']);
});
it('publishes only matching reviewed translations and falls back per chapter',()=>{
 const [a,b,c]=manifest.chapters;
 const ready={title:'序',upstream:a.upstream,digest:'abc',license:manifest.license,review:'approved' as const,version:'1',author:'翻译组'};
 const {sections,coverage}=resolveBook(manifest,{
  [a.id]:ready,[b.id]:{...ready,upstream:b.upstream,review:'draft'},[c.id]:ready
 });
 expect(coverage).toEqual({en:38,zh:1});
 expect(selectEditions(sections[0].editions,'bilingual')).toEqual(['zh','en']);
 expect(selectEditions(sections[1].editions,'zh-CN')).toEqual(['en']);
 expect(selectEditions(sections[2].editions,'bilingual')).toEqual(['en']);
 expect(()=>resolveBook({...manifest,chapters:[a,a]})).toThrow();
});
it('anchors are independent of translated prose and sensitive to missing or altered objects',()=>{
 const d:Content={macros:{},changes:[],resources:[],tree:[['p',{id:'example'},'Let ',['math',{id:'eq',tex:'1+1'}]]]};
 const translated=structuredClone(d);
 translated.tree.push('译文');
 expect(alignment(translated)).toBe(alignment(d));
 translated.tree.push(['figure',{id:'fig'}]);
 expect(alignment(translated)).not.toBe(alignment(d));
 translated.tree.push(['img',{id:'eq'}]);
 expect(()=>alignment(translated)).toThrow();
 const code:Content={...d,tree:[['code',{id:'example'},'x += 1']]};
 expect(alignment(code)).not.toBe(alignment({...code,tree:[['code',{id:'example'},'x -= 1']]}));
 expect(()=>alignment({...code,tree:[['math',{tex:'x'}]]})).toThrow();
 for(const s of ['\\href{javascript:alert(1)}{x}','\\includegraphics{x}','\\def\\X{1}\\X'])expect(()=>typeset(s,false,{})).toThrow();
});
it('requires three distinct books, just one full bilingual text and no minimum for translations of the rest',()=>{
 const books=textbooks.map(b=>({id:b.manifest.id,coverage:b.coverage,chapters:b.sections.length}));
 const cwj={id:'cwj',chapters:73,coverage:{en:73,zh:73}};
 expect(()=>requireLibrary([...books,cwj])).not.toThrow();
 expect(()=>requireLibrary([...books,{...cwj,coverage:{en:73,zh:72}}])).toThrow();
 expect(()=>requireLibrary([...books,cwj,cwj])).toThrow();
 expect(()=>requireLibrary([books[0],cwj])).toThrow();
 expect(()=>requireLibrary([books[0],cwj,{...books[1],coverage:{en:1,zh:0}}])).toThrow();
 for(const b of textbooks)for(const i of [0,1,b.sections.length-1]){
  expect(chapter(b,i,'en').tree.length).toBeGreaterThan(1);
 }
});
