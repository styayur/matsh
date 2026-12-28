// Run after translate.mjs --inventory and MATSH_ASSESSMENT_LEDGER=1 vitest.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {family} from './inventory.mjs';
import {releaseGates} from './gates.mjs';
const dir=process.argv[2]??'.cache';
const read=path=>JSON.parse(readFileSync(path,'utf8'));
const {sha}=read('dist/revision.json');
const save=(name,value)=>writeFileSync(join(dir,name+'.json'),JSON.stringify({sha,...value},null,2)+'\n');
const {cells,objectives}=read('dist/cells.json');
const {entries,variants}=read(join(dir,'julia-inventory.json'));
const {verified,checkpoints}=read('dist/assessment-audit.json');
const {models,structured}=read('.cache/assessment-ledger.json');
assert.equal(entries.length,3006);
assert.equal(new Set(entries.map(e=>e.source+'#'+e.anchor)).size,3006);
const groups=new Map(variants.flatMap(v=>v.map(i=>[i,v])));
const goals=new Map(objectives.map(o=>[o.index,o]));
const byOperation={},byComparison={},byChapterGroup={},queue=[],matrix=[];
function count(map,k){map[k]=(map[k]??0)+1}
for(const [index,e] of entries.entries()){
 const c=cells[index];
 assert.equal(index,e.index);
 for(const key of ['source','anchor','sha256','grade','method'])assert.equal(e[key],c[key]);
 const key=c.program?family(c.program.ast):undefined;
 assert.equal(e.family,key);
 const goal=goals.get(index);
 assert.deepEqual(e.objective,goal);
 const location=e.source+'#'+e.anchor;
 const other=groups.get(index)?.filter(i=>i!==index)??[];
 if(!goal){
  const first=e.trace.detail||e.programDiagnostic||e.method;
  const syntax=e.trace.heads.filter(x=>['parameters','kw','macrocall','using','import','global','function','struct','quote','try','do'].includes(x));
  const dependencies=e.trace.priorMentions;
  const blockers=[...new Set([...syntax,...e.features])];
  const cluster=e.status==='replay-only'?(other.length?'similarity':'independent-reference'):
   e.status==='answer-key'?'source-key':first==='disabled'?'disabled':
   blockers.find(k=>['external','import','graphics','symbolic','question','macro','roots','integration','keywords'].includes(k))??e.status;
  queue.push({index,location,status:e.status,sha256:e.sha256,cluster,first,secondaryCandidates:blockers,
   dependencies,syntax,operations:e.trace.calls,similar:other,unresolvedName:first.match(/(?:missing|unbound) (\S+)/)?.[1],
   estimatedComplexity:['external','import','graphics','symbolic','macro'].includes(cluster)?'high':
    ['source-key','disabled'].includes(cluster)?'out-of-scope':'review'});
  continue;
 }
 const ast=JSON.stringify(c.program.ast);
 const op=[['coordinates',/"(points|curve|parametric)"/],['roots',/"find_zeros?"/],['quadrature',/"quadgk"/],
  ['derivative',/"slope"/],['polynomial',/"(Polynomial|fromroots|variable)"/],['callable',/"probe"/],
  ['array',/"(vect|hcat|vcat|comprehension|map|filter|range)"/],['trigonometry',/"(sin|cos|tan|atan|sind|cosd)"/],
  ['exponential-log',/"(exp|log|log10)"/]].find(([,r])=>r.test(ast))?.[0]??'arithmetic-and-logic';
 const chapterGroup=e.source.split('/')[0];
 count(byOperation,op);count(byComparison,goal.comparison);count(byChapterGroup,chapterGroup);
 matrix.push({...goal,family:key,chapterGroup,operation:op,similar:other});
}
assert.equal(new Set(matrix.map(m=>m.family)).size,objectives.length);
const exerciseIDs=[...models,...structured].map(e=>e.id).concat(checkpoints.map(e=>e.route));
assert.deepEqual(exerciseIDs.sort(),[...verified].sort());
assert.equal(new Set(exerciseIDs).size,exerciseIDs.length);
save('objective-matrix',{review:'automated, no human expert sign-off',byChapterGroup,byOperation,byComparison,matrix});
save('remaining',{scope:'Overlapping syntax and dependencies are leads, not proven causes or guaranteed unlocks.',
 variants,clusters:Object.fromEntries([...new Set(queue.map(q=>q.cluster))].map(k=>[k,queue.filter(q=>q.cluster===k).map(q=>q.index)])),queue});
save('exercise-matrix',{models,structured,checkpoints});
releaseGates();
console.log({sha,objectives:matrix.length,exercises:exerciseIDs.length,byComparison,byOperation});
