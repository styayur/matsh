import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';

export function parseTrace(text,count){
 const lines=text.replace(/\r?\n$/,'').split(/\r?\n/);
 assert.equal(lines.length,count);
 return lines.map(line=>{
  const fields=line.split('\t').map(s=>Buffer.from(s,'base64').toString('utf8'));
  assert.equal(fields.length,4);
  const [heads,calls,priorMentions]=fields.slice(0,3).map(s=>s?s.split('\0'):[]);
  return {heads,calls,priorMentions,detail:fields[3]};
 });
}

// Features overlap. They are diagnostic clues, never extra locations.
export function features({calls,heads,priorMentions}){
 const groups={
  question:/^(?:radio|button|numeric|yesno|string|checkbox|multiplechoice)q$/,
  graphics:/^(?:plot|scatter|surface|contour|annotate|plotly|gr|ImageFile|lines|vectorfieldplot|plot_parametric|savefig)!?$/,
  symbolic:/^(?:@syms|@variables|simplify|solve|solveset|diff|integrate|factor|expand|dsolve|subs|series|limit|lambdify|Differential|N)$/,
  roots:/^find_zeros?$/,
  integration:/^(?:quadgk|riemann|integrate)$/,
  differential:/^(?:D|Differential|dsolve|ODEProblem|euler)$/,
  external:/^(?:open|include|read|write|download|tempname|savefig)$/,
 };
 const tags=Object.entries(groups).filter(([,re])=>calls.some(name=>re.test(name))).map(([key])=>key);
 if(heads.includes("'"))tags.push('adjoint-or-derivative');
 if(heads.includes('macrocall'))tags.push('macro');
 if(heads.some(h=>h==='using'||h==='import'))tags.push('import');
 if(heads.some(h=>h==='kw'||h==='parameters'))tags.push('keywords');
 if(priorMentions.length)tags.push('earlier-name');
 return tags;
}

// Coarse upper bound for counting. A family may contribute at most one
// objective. A novel shape still needs a separate mathematical reference.
export function family(ast){
 const names=new Map(),defined=new Set();
 function collect(e){
  if(!Array.isArray(e))return;
  if(e[0]==='='&&Array.isArray(e[1])&&e[1][0]==='call')defined.add(e[1][1]);
  for(const child of e.slice(1))collect(child);
 }
 collect(ast);
 function visit(e){
  if(typeof e==='number')return '#';
  if(typeof e==='boolean')return '?';
  if(typeof e==='string'){
   if(!names.has(e))names.set(e,'$'+names.size);
   return names.get(e);
  }
  const [head,...args]=e;
  if(head==='call' || head==='.'){
   const [op,...xs]=args;
   return [head,defined.has(op)?visit(op):op,...xs.map(visit)];
  }
  return [head,...args.map(visit)];
 }
 return createHash('sha256').update(JSON.stringify(visit(ast))).digest('hex');
}

export function summarize(entries){
 const tags={},diagnostics={},groups=new Map(),chapters={};
 for(const e of entries){
  const chapter=chapters[e.source]??={};
  chapter[e.status]=(chapter[e.status]??0)+1;
  if(!e.family)continue;
  const group=groups.get(e.family)??[];
  group.push(e.index);
  groups.set(e.family,group);
 }
 for(const e of entries){
  if(['independent','replay-only'].includes(e.status))continue;
  for(const tag of e.features)tags[tag]=(tags[tag]??0)+1;
  const d=e.trace.detail||e.programDiagnostic||e.method;
  diagnostics[d]=(diagnostics[d]??0)+1;
 }
 const variants=[...groups.values()].filter(g=>g.length>1);
 const queue=entries.filter(e=>e.status==='replay-only'&&e.family&&groups.get(e.family).length===1).map(e=>e.index);
 return {chapters,unresolvedFeatures:tags,unresolvedDiagnostics:diagnostics,variants,reviewQueue:queue};
}
