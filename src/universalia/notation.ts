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
