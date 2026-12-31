import calculus from '../../books/fields/calculus.json';
import linear from '../../books/fields/linear.json';
import probability from '../../books/fields/probability.json';
import complex from '../../books/fields/complex.json';
import ode from '../../books/fields/ode.json';
import numerical from '../../books/fields/numerical.json';
import glossary from '../../books/fields/glossary.json';
import diffy from '../../books/diffyqs/selection.json';
import julia from '../../books/julia/index.json';
import source from '../../docs/corpus/source.json';
import {textbooks} from '../library/editions';
import {linearAlgebra} from '../library/linear-algebra';
import {complexAnalysis} from '../library/complex-analysis';

export type Localized={zh:string;en:string};
const title=(zh:string,en:string)=>({zh,en});
type Metadata={id:string;version:string;revision:string;license:string;author:string;url:string;extent:'full'|'selection'|'original'};
export type Chapter={id:string;title:Localized;route:string;prerequisite?:string;symbols?:string[];source?:string};
export interface BookAdapter<T>{
 schema:1; metadata:Metadata; chapters:(input:T)=>Chapter[];
}
export function importBook<T>(adapter:BookAdapter<T>,input:T){
 const {metadata,schema}=adapter;
 if(schema!==1||!Object.values(metadata).every(Boolean)||!/^https:\/\//.test(metadata.url)||!/^[a-z0-9-]+$/.test(metadata.id))throw Error('book metadata');
 const chapters=adapter.chapters(input);
 const ids=new Set<string>();
 for(const c of chapters){
  if(ids.has(c.id)||!c.id||!c.title.zh||!c.title.en||!/^[\w/-]+\/(#[\w:-]+)?$/.test(c.route))throw Error('chapter '+c.id);
  ids.add(c.id);
 }
 if(!ids.size)throw Error('empty book');
 return {schema,metadata,chapters};
}
const cwj:BookAdapter<typeof julia>={
 schema:1,metadata:{id:'calculus-with-julia',version:source.version,revision:source.rev,license:'MIT · NOTICE',author:'John Verzani and contributors',url:'https://github.com/jverzani/CalculusWithJuliaNotes.jl',extent:'full'},
 chapters:pages=>pages.filter(p=>p.kind!=='setup').map(p=>({id:p.slug,title:title(p.zh.title,p.en.title),route:'read/'+p.slug+'/',source:p.file}))
};
export const notes=[
 title('给定每一点的斜率，能否反推出高度？若斜率只依赖横坐标，所有解只相差一个常数。','Given a slope at each point, can we recover height? When the slope depends only on x, solutions differ by a constant.'),
 title('先选初值。让积分上下限相等就能检查初值，再对上限求导检查方程。这里假设 f 连续。','Choose the initial value. Equal bounds recover that value. For continuous f, differentiate with respect to the upper limit to check the equation.'),
 title('当斜率还依赖 y，把与 y 成正比的一项移到左侧。在 p 和 f 连续的区间上寻找积分因子。','For a linear dependence on y, move that term to the left. Seek an integrating factor on an interval of continuity of p and f.'),
 title('令 P(x) 为从初始点到 x 的 p 的积分。乘以 exp(P) 后左侧是乘积的导数。积分后再除以该因子。令 p=0 可回到第二式。','Let P integrate p from the initial point to x. Multiplying by exp(P) makes the left side a product derivative. Integrate and divide by the factor. Setting p to zero recovers the second formula.')
];
const selection:BookAdapter<typeof diffy>={
 schema:1,metadata:{id:diffy.id,version:diffy.version,revision:diffy.revision,license:diffy.license,author:diffy.author,url:diffy.url,extent:'selection'},
 chapters:b=>b.blocks.map((v,i)=>({id:v.anchor,title:notes[i],route:'fields/ode/#'+v.anchor,source:v.source}))
};
const groups=[
 ['calculus','微积分与力学','Calculus and mechanics','derivatives-derivatives',calculus],
 ['linear','线性代数与几何','Linear algebra and geometry','basics-vectors',linear],
 ['probability','概率与实验误差','Probability and measurement','limits-limits',probability],
 ['complex','复平面与解析函数','Complex maps and analysis','precalc-trig-functions',complex],
 ['ode','微分方程与动力系统','Differential equations and dynamics','odes-euler',ode],
 ['numerical','数值计算与误差','Numerical methods and error','derivatives-numeric-derivatives',numerical]
] as const;
export const fields=groups.map(([id,zh,en,foundation,rows])=>{
 const lessons=rows.map((row,i)=>{
  if(row.length!==9||row.some(s=>!s)||!Number.isFinite(Number(row[8]))||!/^[a-z0-9-]+$/.test(row[0]))throw Error('lesson '+id+' '+i);
  const [key,zh,en,expression,explain,explainEn,task,taskEn,answer]=row;
  const prerequisite=i?'fields/'+id+'/#'+rows[i-1][0]:'read/'+foundation+'/';
  return {id:key,title:title(zh,en),expression,reason:title(explain,explainEn),task:title(task,taskEn),answer:Number(answer),prerequisite,route:'fields/'+id+'/#'+key};
 });
 return {id,title:title(zh,en),foundation,lessons};
});
export type Lesson=typeof fields[number]['lessons'][number];
const original:BookAdapter<typeof fields>={
 schema:1,metadata:{id:'fields',version:'1.0',revision:'fields-1',author:'Matsh',url:'https://github.com/styayur/matsh/tree/main/books/fields',extent:'original',license:'MIT'},
 chapters:subjects=>subjects.flatMap(s=>s.lessons.map(l=>({...l,id:s.id+'/'+l.id})))
};
const calculusText=importBook(cwj,julia);
export const volumes=[{...calculusText,coverage:{en:calculusText.chapters.length,zh:calculusText.chapters.length}},
 importBook(selection,diffy),importBook(original,fields),
 ...textbooks.map(({manifest:{chapters:_,...metadata},sections,coverage})=>({
  schema:2,metadata:{...metadata,extent:'full'},chapters:sections,coverage
 })),linearAlgebra,complexAnalysis];
export const terms=glossary.map(([en,zh,lesson,symbol])=>{
 const chapter=volumes[2].chapters.find(c=>c.id===lesson);
 if(!chapter)throw Error('missing glossary reference '+lesson);
 return {en,zh,symbol,route:chapter.route};
});
export const catalog={schema:2,volumes,terms};
