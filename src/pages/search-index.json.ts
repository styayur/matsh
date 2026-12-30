import { EXPERIMENTS } from '@/data/experiments';
import { PARTS } from '@/data/chapters';
import { lessons } from '@/math/chapters';
import { reading } from '@/lib/book';
import { units } from '@/cognition/units';
import { problems } from '@/cognition/practice';
import { cases } from '@/cognition/cases';
import { studies } from '@/library/studies';
import {fields,notes,terms} from '../universalia/books';
import diffy from '../../books/diffyqs/selection.json';
import {textbooks} from '@/library/editions';
import {linearAlgebra} from '@/library/linear-algebra';
import {complexAnalysis} from '@/library/complex-analysis';
import {tasks} from '@/universalia/assessment';
import {concepts} from '@/universalia/concepts';

export const prerender = true;
interface Row { en: string; zh: string; kind: string; href: string; tags: string; }
export function GET():Response{
 const rows:Row[]=[];
 const {metadata:laMeta,chapters:laChapters}=linearAlgebra;
 for(const {id,title,route} of laChapters){
  const label=id==='index'?{zh:laMeta.nameZh,en:laMeta.name}:title;
  rows.push({...label,kind:'book',href:route,tags:[laMeta.nameZh,laMeta.name,laMeta.author,title.zh,title.en,id,'矩阵 向量 特征值 线性方程组'].join(' ')});
 }
 const {metadata:caMeta,chapters:caChapters}=complexAnalysis;
 for(const {id,title,route} of caChapters){
  const label=id==='index'?{zh:caMeta.nameZh,en:caMeta.name}:title;
  rows.push({...label,kind:'book',href:route,tags:[caMeta.nameZh,caMeta.name,caMeta.author,title.zh,title.en,id].join(' ')});
 }
 for(const {id,en,zh,aliases} of concepts.filter(c=>!c.book.startsWith('fields/')))rows.push({en,zh,kind:'study',href:'library/#concept-'+id,tags:aliases});
 for(const {zh,en,id,field,kind} of tasks)rows.push({zh,en,kind:'practice',href:'practice/#'+id,tags:field+' '+kind});
 for(const {manifest,sections} of textbooks)for(const s of sections){
  rows.push({...s.title,kind:'book',href:s.route,tags:manifest.name+' '+manifest.author+' '+s.file});
 }
 for(const b of reading)rows.push({en:b.en.title,zh:b.zh.title,kind:'book',href:'read/'+b.slug+'/',tags:b.file+' '+b.id});
 for(const s of studies)rows.push({...s.title,kind:'study',href:'library/#'+s.id,tags:[s.field.en,s.field.zh,s.question.en,s.question.zh,s.tex,s.id].join(' ')});
 for(const p of problems)rows.push({...p.ask,kind:'practice',href:'practice/#'+p.id,tags:[p.concept,p.kind.en,p.kind.zh,units[p.concept].title.zh,units[p.concept].title.en].join(' ')});
 for(const c of cases)rows.push({...c.name,kind:'engineering',href:'practice/#case-'+c.id,tags:[c.premise.zh,c.premise.en,c.formula,c.id].join(' ')});
 for(const l of lessons)rows.push({...l.goal,kind:'investigation',href:'read/'+l.slug+'/#investigate',tags:[l.topic,l.expression,l.why.en,l.why.zh,l.derivation].join(' ')});
 for(const [id,u] of Object.entries(units))rows.push({...u.title,kind:'path',href:'learn/?goal='+id,tags:[id,u.intro.en,u.intro.zh,u.formula].join(' ')});
 rows.push({en:'Function lab',zh:'函数与计算实验室',tags:'derivatives functions graphs 导数 计算 曲线',kind:'lab',href:'lab/'});
 for(const e of EXPERIMENTS)
   rows.push({en:e.title.en,zh:e.title.zh,kind:'experiment',href:'experiments/'+e.id,tags:[e.chapterId,e.summary.en,e.summary.zh,e.formula].join(' ')});
 for(const p of PARTS)
   for(const c of p.chapters)
     rows.push({en:c.title.en,zh:c.title.zh,kind:'chapter',href:'chapters#'+c.id,tags:[p.id,p.title.en,c.file].join(' ')});
 for(const field of fields)for(const lesson of field.lessons)rows.push({...lesson.title,kind:'study',href:lesson.route,tags:[field.title.zh,field.title.en,lesson.expression,lesson.reason.zh,lesson.reason.en,lesson.task.zh,lesson.task.en].join(' ')});
 diffy.blocks.forEach((b,i)=>rows.push({...notes[i],kind:'book',href:'fields/ode/#'+b.anchor,tags:diffy.title+' '+b.tex}));
 for(const term of terms)rows.push({en:term.en,zh:term.zh,kind:'study',href:term.route,tags:term.symbol});
 return Response.json(rows);
}
