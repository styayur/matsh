import {createHash} from 'node:crypto';
import {createHighlighter} from 'shiki';
import {parseFragment} from 'parse5';
import {classify} from './document';
const highlighter=await createHighlighter({langs:['julia'],themes:['github-light']});
const escape=(s:string)=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const colors=new Map([['#D73A49','kw'],['#005CC5','num'],['#6F42C1','fn'],['#6A737D','note'],['#032F62','str']]);
const cache=new Map<string,string>();
function highlight(src:string){
 const prior=cache.get(src);
 if(prior)return prior;
 const lines=highlighter.codeToTokens(src,{lang:'julia',theme:'github-light'}).tokens;
 const result=lines.map(line=>line.map(t=>{
  const k=colors.get(t.color??'');
  return k?'<span class="jl-'+k+'">'+escape(t.content)+'</span>':escape(t.content);
 }).join('')).join('\n');
 cache.set(src,result);
 return result;
}
export function annotate(html:string){
 let previous:string|undefined;
 const history:string[]=[];
 let p=0,img=0;
 return html.replace(/<p(?=[ >])(?![^>]*\bid=)/g,()=>'<p id="para-'+(++p)+'"')
 .replace(/<img (?![^>]*\bid=)/g,()=>'<img id="figure-'+(++img)+'" ')
 .replace(/<pre class="julia" data-line="(\d+)"><code>([\s\S]*?)<\/code><\/pre>/g,(_,line,encoded)=>{
  const src=parseFragment(encoded).childNodes.map(n=>'value' in n?n.value:'').join('');
  const {expression,domain,outputs,reason,requires,converted,references,fragment,answerKey,program}=classify(src,Number(line),'',previous,history);
  history.push(createHash('sha256').update(src).digest('hex'));
  previous=src;
  const expr=expression??converted??fragment;
  const data=expr?' data-expression="'+escape(expr)+'" '+(domain?'data-range="'+domain.join(',')+'"':'data-reference="'+(references?.join(', ')??outputs[0].value)+'"'):'';
  const input=program?.offsets?' data-offsets="'+program.offsets.join(',')+'"':'';
  const quiz=program&&JSON.stringify(program.ast).includes('["question",')?' data-numeric-question="true"':'';
  const check=program?input+quiz+(program.polynomial?' data-polynomial="true"':'')+(program.previous?' data-previous="'+program.previous+'" data-depth="'+(program.dependencies?.length??1)+'"':'')+' data-program="'+escape(JSON.stringify(program.ast))+'" data-reference="'+escape(JSON.stringify(program.ref))+'"':
   answerKey?' data-self-check="'+escape(answerKey.join(','))+'"':'';
  return '<pre class="julia" data-line="'+line+'" data-mode="'+(fragment?'fragment':reason)+'" data-needs="'+escape(requires.join(', '))+'"'+data+check+'><code>'+highlight(src)+'</code></pre>';
 });
}
