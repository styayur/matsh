import manifest from '../../books/complex-analysis/interactive.json';

const {pages,...metadata}=manifest;
const chapters=pages.map(({id,zh,en})=>{
 const file=id==='index'?'index.html':'content/'+id+'.html';
 return {id,title:{zh,en},route:'complex-analysis/'+(id==='index'?'':file),source:metadata.url+file};
});

// Only the titles are bilingual. All three Matsh interfaces share one complete Chinese edition.
export const complexAnalysis={
 schema:2,
 metadata:{...metadata,extent:'full',format:'interactive',language:'zh-CN'},
 chapters,coverage:{en:0,zh:chapters.length}
};
