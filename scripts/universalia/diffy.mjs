import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const revision='3c01c3151b1c624b6d9f5fbc252038d92e47acb3';
const file='ch-first-order-ode.tex';
const base='https://github.com/jirilebl/diffyqs/blob/'+revision+'/';
const raw=readFileSync(process.argv[2],'utf8').replaceAll('\r\n','\n').trimEnd()+'\n';
const pick=['ias:inteq','int:eqdef','lineq:eq1','lei:defsol'];
const blocks=[];
for(const m of raw.matchAll(/\\begin\{equation\} \\label\{([^}]+)\}\n([\s\S]+?)\n\\end\{equation\}/g)){
 if(!pick.includes(m[1]))continue;
 const line=raw.slice(0,m.index).split('\n').length;
 const tex=m[2].replace(/^\\mybxbg\{\n~~\n/,'').replace(/\n~~\n\}$/,'').replace(/\s*\.$/,'');
 blocks.push({kind:'formula',anchor:m[1],source:base+file+'#L'+line,tex});
}
assert.deepEqual(blocks.map(b=>b.anchor),pick);
const book={schema:1,id:'diffyqs',version:'6.12',revision,title:'Notes on Diffy Qs',author:'Jiří Lebl',license:'CC BY-SA 4.0',
 licenseUrl:'https://creativecommons.org/licenses/by-sa/4.0/',terms:base+'LICENSE.md',url:base+file,
 sha256:createHash('sha256').update(raw).digest('hex'),extent:'selection',language:'en',blocks};
const path='books/diffyqs/selection.json';
if(process.argv.includes('--write'))writeFileSync(path,JSON.stringify(book,null,2)+'\n');
else assert.deepEqual(JSON.parse(readFileSync(path)),book);
