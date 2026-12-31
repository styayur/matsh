import manifest from '../../books/linear-algebra/interactive.json';

const {pages,...metadata}=manifest;
const chapters=pages.map(({id,zh,en})=>({
 id,
 title:{zh,en},
 route:'linear-algebra/'+(id==='index'?'':id+'.html'),
 source:metadata.url+(id==='index'?'index.html':id+'.html'),
}));

// Only the titles are bilingual. All three Matsh interfaces share one complete Chinese edition.
export const linearAlgebra={
 schema:2,
 metadata:{...metadata,extent:'full',format:'interactive',language:'zh-CN'},
 chapters,coverage:{en:0,zh:chapters.length}
};
