import {mathIR,type Context,type MathScope,type Statement} from './ir.ts';

export interface TextEnvironment {
 book:string;
 symbols?:Context;
 chapters:Record<string,{symbols?:Context;macros?:Record<string,string>}>;
}
interface LocalEnvironment {
 symbols?:Context;
 statement?:Statement;
 pair?:MathScope['pair'];
}

// Snapshot only the selected book/chapter. Each expression gets its own copy,
// including nested assumptions, so editing a reader pane cannot affect another.
export function chapterEnvironment(text:TextEnvironment,chapter:string){
 if(!text.book||!chapter||!Object.hasOwn(text.chapters,chapter))throw Error('unknown chapter');
 const book=text.book;
 const section=structuredClone(text.chapters[chapter]);
 const common=structuredClone(text.symbols??{});
 return (source:string,id:string,local:LocalEnvironment={})=>{
  const origins:NonNullable<MathScope['origins']>=Object.create(null);
  const context:Context=Object.create(null);
  const layers=[['book',common],['chapter',section.symbols],['local',local.symbols]] as const;
  for(const [level,entries] of layers)for(const [name,entry] of Object.entries(entries??{})){
   if(!/^(?:[A-Za-z]|\\[A-Za-z]+)$/.test(name))throw Error('invalid declaration name');
   context[name]=structuredClone(entry);
   origins[name]=level;
  }
  const scope:MathScope={book,chapter,statement:local.statement??'formula',origins};
  if(local.pair)scope.pair=local.pair;
  const notation=book==='calculus-with-julia'&&!Object.keys(section.macros??{}).length
   ?undefined:{book,macros:{...section.macros}};
  return mathIR(source,book+'/'+chapter+'#'+id,context,notation,scope);
 };
}
