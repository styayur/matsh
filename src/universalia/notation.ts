// Chapter definitions are data. Interpret only known meanings, never TeX programs.
export type Notation={book:string;macros:Record<string,string>};
const typography=new Map([['\\boldsymbol','\\boldsymbol'],['\\mathscr','\\mathscr'],['\\mathfrak','\\mathfrak']]);
const operators=new Map(Object.entries({
 var:'Variance',cov:'Covariance',cor:'Correlation',sd:'StandardDeviation',
 skew:'Skewness',kurt:'Kurtosis',bias:'Bias',mse:'MeanSquaredError',MSE:'MeanSquaredError'
}));
export function resolveToken(token:string,notation?:Notation){
 if(token==='@')throw Error('unknown token');
 if(!notation||!Object.hasOwn(notation.macros,token))return token;
 const def=notation.macros[token];
 const styled=typography.get(def);
 if(styled)return styled;
 const letter=/^\\mathbb\{([A-Z])\}$/.exec(def)?.[1];
 if(letter){
  if(notation.book==='random'&&letter==='P')return '@Probability';
  if(notation.book==='random'&&letter==='E')return '@Expectation';
  return '@Blackboard'+letter;
 }
 const text=/^\\text\{([a-zA-Z]+)\}$/.exec(def)?.[1];
 if(text&&notation.book==='random'&&operators.has(text))return '@'+operators.get(text);
 throw Error('unresolved macro '+token);
}

// Only a textbook's declared dialect may introduce multi-letter identifiers.
// Preserve label content in an out-of-band table. Source cannot inject a key.
const statistics=new Set('IQR SE SD df SSE SST SSG SSM MSG MSE MSR SSR median slope diff pool boot sim'.split(' '));
export function statisticalTokens(source:string){
 if(/[\uE000-\uF8FF]/.test(source))throw Error('reserved token');
 const terms=new Map<string,{op:string;value:string}>();
 function save(op:string,value:string){
  const id=String.fromCharCode(0xe000+terms.size);
  terms.set(id,{op,value});
  return id;
 }
 const text=source.trim().replace(/[.,]$/,'')
  .replace(/\\(texttt|text|mathrm)\{((?:[a-zA-Z0-9 .'-]|\\_)+)\}/g,(all,kind,label:string)=>{
    if(!label.trim())return all;
    return save(kind==='texttt'?'DataColumn':'Label',label.trim().replaceAll('\\_','_'));
  })
  .replace(/\\[a-zA-Z]+|[a-zA-Z]{2,}/g,word=>statistics.has(word)?save('Statistic',word):word)
  .replace(/\\widehat\b/g,'\\hat').replace(/\\bigg\b/g,'\\big');
 return {text,terms};
}
