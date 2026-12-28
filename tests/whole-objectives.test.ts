import {expect,it} from 'vitest';
import objectives from './fixtures/whole-cells.json';
import programs from '../src/universalia/programs.json';
import {verifiedObjectives} from '../scripts/universalia/objectives.mjs';

// Source anchors and dependency order are checked separately against the
// imported chapter by scan.mjs. Reconstruct just the required windows here.
function windowFor(entry:typeof objectives[number]){
 const {index,sha256,dependencies,location}=entry;
 const [source,anchor]=location.split('#');
 const key=[sha256,...dependencies].join(':');
 const program=programs[key as keyof typeof programs];
 const cells=Array(index+1);
 dependencies.forEach((value,i)=>{
  cells[index-dependencies.length+i]={sha256:value,source};
 });
 cells[index]={grade:'translated',method:'program',source,anchor,sha256,program};
 return cells;
}

it('replays every pinned goal and measures errors before rounding the reference',()=>{
 for(const entry of objectives){
  const [record]=verifiedObjectives(windowFor(entry),[entry]);
  expect(record.error).toBeLessThanOrEqual(entry.atol);
  expect(record.components.length).toBe(entry.expected.length);
  if(entry.comparison==='exact')expect(record.error).toBe(0);
  if(entry.index===103){
   expect(Number(entry.expected[0])).toBe(4/3);
   expect(record.error).toBeGreaterThan(7e-17);
  }
 }
});

it('blocks relabeling and changing the interval of an existing root problem',()=>{
 const entry=objectives.find(e=>e.index===1191)!;
 const cells=windowFor(entry);
 const changed=structuredClone(cells[entry.index]);
 changed.anchor='cell-56';
 changed.sha256='a'.repeat(64);
 const ast=JSON.stringify(changed.program.ast);
 expect(ast).toContain('["tuple",-10,0]');
 changed.program.ast=JSON.parse(ast.replace('["tuple",-10,0]','["tuple",0,5]'));
 cells[1192]=changed;
 const variant={...entry,index:1192,sha256:changed.sha256,location:changed.source+'#cell-56',goal:'different branch'};
 expect(()=>verifiedObjectives(cells,[entry,variant])).toThrow('Repeated calculation family');
});

it('rejects a changed program, reference, source or ordered parent chain',()=>{
 const entry=objectives.find(e=>e.dependencies.length>=2)!;
 const cells=windowFor(entry);
 for(const field of ['sha256','dependencySha256','referenceSha256','programSha256']){
  expect(()=>verifiedObjectives(cells,[{...entry,[field]:'0'.repeat(64)}])).toThrow();
 }
 expect(()=>verifiedObjectives(cells,[entry,entry])).toThrow();
 expect(()=>verifiedObjectives(cells,[{...entry,goal:'new label'}])).toThrow();
 expect(()=>verifiedObjectives(cells,[{...entry,expected:['1']}])).toThrow();
 const changed=structuredClone(cells);
 changed[entry.index].program.ast=['toplevel',1];
 expect(()=>verifiedObjectives(changed,[entry])).toThrow();
 cells[entry.index-1].source='another chapter';
 expect(()=>verifiedObjectives(cells,[entry])).toThrow();
});
