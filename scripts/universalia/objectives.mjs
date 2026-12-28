import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {pathToFileURL} from 'node:url';
import {executeProgram} from '../../src/universalia/program.ts';
const fixture='tests/fixtures/whole-cells.json';
const read=name=>JSON.parse(readFileSync(name,'utf8'));
export function verifiedObjectives(cells,entries=read(fixture)){
 const goals=new Set(),sources=new Set(),report=[];
 for(const {index,goal,expected,atol,sha256,location,dependencies} of entries){
  const cell=cells[index];
  assert(goal.trim()&&!goals.has(goal)&&!sources.has(sha256),'Repeated objective or source');
  assert.equal(cell.sha256,sha256);
  assert.equal(location,cell.source+'#'+cell.anchor);
  assert.equal(cell.grade,'translated');
  assert.equal(cell.method,'program');
  assert.deepEqual(cell.program.dependencies??(cell.program.previous?[cell.program.previous]:[]),dependencies);
  const actual=[executeProgram(cell.program.ast)].flat();
  assert(actual.length>0&&actual.length===expected.length&&atol>0&&atol<=1e-6);
  const error=Math.max(...actual.map((x,i)=>{
   assert(Number.isFinite(x)&&Number.isFinite(Number(expected[i])));
   return Math.abs(x-Number(expected[i]));
  }));
  assert(error<=atol,location+' error '+error);
  goals.add(goal);sources.add(sha256);
  report.push({index,location,goal,sha256,error,atol});
 }
 return report;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const lines=execFileSync('julia',['--startup=no','scripts/universalia/objectives.jl'],{encoding:'utf8',timeout:90000}).trim().split(/\r?\n/);
 const regenerate=process.argv.includes('--write');
 const cells=regenerate?read('dist/cells.json').cells:null;
 const records=regenerate?[]:read(fixture);
 if(!regenerate)assert.equal(lines.length,records.length);
 for(const [i,line] of lines.entries()){
  const [id,goal,values,tol]=line.split('\t'),index=Number(id);
  const reference={index,goal,expected:values.split(','),atol:Number(tol)};
  if(regenerate){
   const {sha256,source,anchor,program}=cells[index];
   records.push({...reference,sha256,location:source+'#'+anchor,dependencies:program.dependencies??(program.previous?[program.previous]:[])});
  }else{
   const {index,goal,expected,atol}=records[i];
   assert.deepEqual(reference,{index,goal,expected,atol});
  }
 }
 if(regenerate){
  verifiedObjectives(cells,records);
  writeFileSync(fixture,JSON.stringify(records,null,2)+'\n');
 }
 console.log('Whole-cell objectives with independent checks',records.length);
}
