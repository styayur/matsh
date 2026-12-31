import {reading} from '@/lib/book';
import {units,l} from '@/cognition/units';
import {concept} from '@/cognition/graph';
import {studies} from './studies';
import type {Loc} from '@/lib/types';
import {textbooks} from './editions';
import {linearAlgebra} from './linear-algebra';
import {complexAnalysis} from './complex-analysis';

interface Reference {
 id:string; name:string; version:string; rights:string; url:string;
}
export const references:Reference[]=[
 {id:'stax',name:'OpenStax · Calculus Volume 3',version:'Web',rights:'CC BY-NC-SA 4.0',url:'https://openstax.org/books/calculus-volume-3/pages/preface'},
 {id:'ila',name:'Interactive Linear Algebra',version:'Georgia Tech 1553',rights:'GNU FDL 1.3',url:'https://textbooks.math.gatech.edu/index.html'},
 {id:'ocw',name:'MIT OCW · 18.03',version:'2010 Spring',rights:'CC BY-NC-SA 4.0 · exceptions',url:'https://ocw.mit.edu/courses/18-03-differential-equations-spring-2010/'},
 {id:'ims',name:'Introduction to Modern Statistics',version:'2e',rights:'CC BY-SA 3.0',url:'https://openintrostat.github.io/ims/'},
 {id:'random',name:'Random',version:'Web',rights:'CC BY 2.0 / CC BY 1.0 (Credits)',url:'https://www.randomservices.org/random/'},
 {id:'siegrist',name:'Probability, Mathematical Statistics and Stochastic Processes',version:'LibreTexts 2021',rights:'CC BY 2.0',url:'https://stats.libretexts.org/Bookshelves/Probability_Theory/Probability_Mathematical_Statistics_and_Stochastic_Processes_%28Siegrist%29'},
 {id:'lebl',name:'Tasty Bits of Several Complex Variables',version:'LibreTexts 2022',rights:'CC BY-SA 4.0 · cover separately',url:'https://math.libretexts.org/Bookshelves/Analysis/Tasty_Bits_of_Several_Complex_Variables_%28Lebl%29'},
 {id:'fnc',name:'Fundamentals of Numerical Computation',version:'Julia 2022',rights:'© SIAM',url:'https://tobydriscoll.net/fnc-julia/home.html'},
];
export interface Section{
 id:string; title:Loc; route:string; concepts:string[]; origin:string;
}
export interface Volume extends Reference{
 course:string; status:'book'|'experimental'; sections:Section[];
 coverage?:{en:number;zh:number};
}
const rev='9916ae48a3ea873d47d9c50b9bad3439af3de409';
// The interactive editions keep the upstream pages; each keeps its own license string.
const interactiveBooks=[
 {book:linearAlgebra,rights:linearAlgebra.metadata.author+' · CC BY 4.0（部分图片/示例 CC BY-SA 3.0/4.0）'},
 {book:complexAnalysis,rights:complexAnalysis.metadata.author+' · '+complexAnalysis.metadata.license},
];
export const volumes:Volume[]=[
 {id:'cwj',course:'calculus',name:'Calculus with Julia',version:'0.27',rights:'MIT · John Verzani · 简中 styayur',status:'book',
  url:'https://github.com/jverzani/CalculusWithJuliaNotes.jl/tree/'+rev+'/quarto',
  coverage:{en:reading.length,zh:reading.length},sections:reading.map(p=>{
   const topic=concept(p.id);
   return {id:'cwj/'+p.slug,title:l(p.zh.title,p.en.title),route:'read/'+p.slug+'/',concepts:topic?[topic]:[],origin:rev+'/quarto/'+p.file};
  })},
 ...textbooks.map(({manifest:m,sections,coverage})=>({
  id:m.id,course:m.course??({ims:'probability',random:'probability'} as Record<string,string>)[m.id]??'general',name:m.name,version:m.version,url:m.url,status:'book' as const,
  rights:m.author+' · '+m.license,coverage,
  sections:sections.map(s=>({id:m.id+'/'+s.id,route:s.route,title:s.title,concepts:[],origin:m.url+s.file}))
 })),
 ...interactiveBooks.map(({book,rights})=>({
  id:book.metadata.id,course:book.metadata.course,name:book.metadata.name,version:book.metadata.version,
  url:book.metadata.url,rights,status:'book' as const,
  coverage:book.coverage,
  sections:book.chapters.map(c=>({id:book.metadata.id+'/'+c.id,title:c.title,route:c.route,origin:c.source,concepts:[]}))
 })),
 ...studies.map(s=>({
   id:'matsh-'+s.course,course:s.course,name:s.field.en,version:'1',rights:'MIT · Matsh',status:'experimental' as const,
   url:'https://github.com/styayur/matsh/blob/v0.10.0/src/library/studies.ts',
   sections:[{id:'matsh-'+s.course+'/'+s.id,title:s.title,route:'library/#'+s.id,concepts:[s.id,...s.needs,...s.related],origin:'Matsh original'}]
 })),
];
export const topics:Record<string,{title:Loc;needs:string[]}>=Object.fromEntries([
 ...Object.entries(units).map(([k,u])=>[k,{title:u.title,needs:u.needs}]),
 ...studies.map(s=>[s.id,{title:s.title,needs:s.needs}])
]);
export function buildCatalog(books:Volume[]){
 const sections=books.flatMap(b=>b.sections);
 const ids=new Set<string>();
 for(const b of books){
   if(!b.course||!b.rights||!b.version||!b.sections.length||ids.has(b.id))throw Error('invalid book '+b.id);
   ids.add(b.id);
   for(const s of b.sections){
     if(!s.id.startsWith(b.id+'/')||!s.origin||ids.has(s.id)||s.concepts.some(k=>!topics[k]))throw Error('invalid section '+s.id);
     ids.add(s.id);
   }
 }
 const index=Object.entries(topics).map(([id,t])=>({
   id,...t,sections:sections.filter(s=>s.concepts.includes(id)).map(s=>s.id),
   references:studies.filter(s=>[s.id,...s.needs,...s.related].includes(id)).flatMap(s=>s.sources)
 }));
 return {schema:1,books,references,index};
}
export const catalog=buildCatalog(volumes);
