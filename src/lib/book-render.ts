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
  let html = sourceHTML(page,lang);
  if (prefix) html = html.replace(/( id="| href="#)/g, '$1'+prefix);
  html = html.replace(/<span id="([^"]+)" class="math (inline|display)">([\s\S]*?)<\/span>/g,
    (_, id:string, mode:string, encoded:string) => {
      const node=parseFragment(encoded).childNodes[0];
      if (!node || !('value' in node)) throw Error(page.file+' '+id);
      const tex=node.value;
      const math = katex.renderToString(tex,{displayMode:mode==='display',output:'mathml',strict:'ignore',trust:false,throwOnError:true});
      count++;
      return '<a class="formula '+mode+'" href="#'+id+'" id="'+id+'" title="'+encoded.replaceAll('"','&quot;')+'">'+math+'</a>';
    });
  if(count!==page[lang].formulas)throw Error('Formula loss '+page.file+' '+count);
  return html;
}
