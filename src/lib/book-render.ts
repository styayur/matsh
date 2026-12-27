import {insert} from '../mathesis/insert';
import {formula} from '../mathesis/document';
import {annotate} from '../mathesis/render';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import katex from 'katex';
import { parseFragment } from 'parse5';
import type { BookPage } from './book';

export function sourceHTML(page: BookPage, lang: 'zh'|'en') {
  const html = readFileSync('books/julia/'+lang+'/'+page.slug+'.html','utf8').replaceAll('\r\n','\n');
  if (createHash('sha256').update(html).digest('hex') !== page[lang].sha256) throw Error('Source changed '+page.file);
  return html;
}

// Keep TeX available for copy/search and ship accessible, static MathML.
export function renderBody(page: BookPage, lang: 'zh'|'en', prefix='') {
  let count = 0;
  const label = lang === 'en' ? 'Julia source' : 'Julia 源码';
  // Keep results and illustrations in the text, including with scripting disabled.
  let html = annotate(sourceHTML(page,lang)).replace(
    /(<div class="code-cell" id="cell-\d+">)(<pre class="julia" [^>]+>[\s\S]*?<\/pre>)/g,
    '$1<details><summary>'+label+'</summary>$2</details>');
  html = html.replace(/(<p id="para-1"><a href="\.\.\/common-code\/">[^<]+<\/a><\/p>)\s*(<p id="para-2">(?:本节使用以下附加包：|This section uses these add-on packages:)<\/p>)\s*(<div class="code-cell" id="cell-1"><details><summary>[^<]+<\/summary>)/,
    (_,link,description,cell)=>cell.replace(/<summary>.*<\/summary>/,
      '<summary>'+(lang==='en'?'Julia setup':'Julia 环境与依赖')+'</summary>')+link+description);
  // Two source badges became empty anchors when the artwork was replaced by attribution links.
  html=html.replace(/<a href="(https:\/\/mybinder\.org\/v2\/[^"]+)"><\/a>/g,
    '<a href="$1">'+(lang==='en'?'Open Binder':'打开 Binder')+' ↗</a> · ');
  if (prefix) html = html.replace(/( id="| href="#)/g, '$1'+prefix);
  html = html.replace(/<span id="([^"]+)" class="math (inline|display)">([\s\S]*?)<\/span>/g,
    (_, id:string, mode:string, encoded:string) => {
      const node=parseFragment(encoded).childNodes[0];
      if (!node || !('value' in node)) throw Error(page.file+' '+id);
      const tex=node.value;
      const math = katex.renderToString(tex,{displayMode:mode==='display',output:'mathml',strict:'ignore',trust:false,throwOnError:true});
      count++;
      const expr=formula(tex).expression;
      const data=expr&&!id.includes('math-note-')?' data-expression="'+expr+'"':'';
      return '<a class="formula '+mode+'"'+data+' href="#'+id+'" id="'+id+'" title="'+encoded.replaceAll('"','&quot;')+'">'+math+'</a>';
    });
  if(count!==page[lang].formulas)throw Error('Formula loss '+page.file+' '+count);
  return insert(html,page.slug,lang==='en',prefix);
}
