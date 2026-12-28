// Runs in the Julia job. Vitest supplies the same module resolution as the site.
import {it,expect} from 'vitest';
import {execFileSync} from 'node:child_process';
import {writeFileSync} from 'node:fs';
import {prepare} from '../src/universalia/study';
import {fields} from '../src/universalia/books';

it('compares each model and its tangent against a 256-bit Julia computation',()=>{
 const text=execFileSync('julia',['--startup-file=no','scripts/universalia/models.jl'],{encoding:'utf8',timeout:150000});
 const rows=new Map<string,number[]>();
 for(const line of text.trim().split(/\r?\n/)){
  const [id,n,...values]=line.split('\t');
  const key=id+'/'+n;
  expect(rows.has(key)).toBe(false);
  expect(values).toHaveLength(5);
  rows.set(key,values.map(Number));
 }
 const results:Record<string,number>={};
 for(const field of fields)for(const lesson of field.lessons){
  const model=prepare(lesson.expression),id=field.id+'/'+lesson.id;
  let worst=0;
  for(let n=2;n<=8;n++){
   const {y,next,slope,secant,error}=model(n);
   const key=id+'/'+n;
   const refs=rows.get(key)!;
   expect(refs,key).toBeDefined();
   [y,next,slope,secant,error].forEach((v,i)=>{
    const delta=Math.abs(v-refs[i])/Math.max(1,Math.abs(refs[i]));
    expect(delta,key+' component '+i).toBeLessThan(1e-12);
    worst=Math.max(worst,delta);
   });
   rows.delete(key);
  }
  results[id]=worst;
 }
 expect(rows.size).toBe(0);
 const report={precisionBits:256,pointsPerModel:7,components:['value','next','derivative','secant','linearization error'],maxScaledError:results};
 if(process.env.MATSH_MODEL_REPORT)writeFileSync(process.env.MATSH_MODEL_REPORT,JSON.stringify(report,null,2)+'\n');
 console.log('Models verified with Julia',Object.keys(results).length,'maximum scaled error',Math.max(...Object.values(results)));
},180000);
