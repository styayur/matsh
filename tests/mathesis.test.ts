import {expect,it} from 'vitest';
import {readFileSync} from 'node:fs';
import {compile} from '@/math/expr';
import {compute,multiply,type Query} from '@/mathesis/compute';
import {extract,formula} from '@/mathesis/document';
import {model} from '@/mathesis/models';
import {flow} from '@/mathesis/flow';
import {topics} from '@/mathesis/topics';
import {validateState} from '@/mathesis/storage';
import pages from '../books/julia/index.json';
import replay from '@/mathesis/replay.json';
import reference from './fixtures/mathesis.json';
import {EXPERIMENTS} from '@/data/experiments';
import {cases} from '@/cognition/cases';
import {lessons} from '@/math/chapters';
import {studies} from '@/library/studies';
const request=(src:string,op:Query['op']='value',x=1,a=0,b=2)=>compute({src,op,x,a,b});

it('retains registered entries and checks every model, transferred answer and chart at all settings against Julia',()=>{
 expect([EXPERIMENTS.length,lessons.length,cases.length,studies.length]).toEqual([37,7,7,6]);
 expect(new Set(topics.map(t=>t.slug)).size).toBe(25);
 expect(reference.length).toBe(6*topics.length);
 const seen=new Set<string>();
 let max=0;
 for(const [key,n,v,ans] of reference as [number,number,number,number|number[]][]){
  seen.add(key+'-'+n);
  const {value,answer,picture}=model(key,n);
  const compare=(x:number,y:number)=>{
   max=Math.max(max,Math.abs(x-y));expect(Math.abs(x-y),topics[key].slug+' '+n).toBeLessThan(1e-11);
  };
  compare(value,v);
  if(Array.isArray(ans)){
   const f=compile(String(answer)).fn;
   [-2,-.5,0,1,3].forEach((z,i)=>compare(f(z),ans[i]));
  }else compare(Number(answer),ans);
  const points=Object.values(picture).flat(3).filter(x=>typeof x==='number');
  expect(points.length>0&&points.every(Number.isFinite)).toBe(true);
 }
 expect(seen.size).toBe(reference.length);
 console.log('Independent transfer and derivation max absolute delta',max);
});

it('checks source coverage, bilingual anchors, browser computations and Julia curve samples',()=>{
 let total=0,verified=0,samples=0,max=0;
 for(const p of pages){
  const ids:string[][]=[];
  for(const l of ['en','zh'] as const){
   const html=readFileSync('books/julia/'+l+'/'+p.slug+'.html','utf8').replaceAll('\r\n','\n');
   const entries=extract(html,p.slug);
   const cells=entries.filter(u=>u.code);
   ids.push(cells.map(c=>c.id));
   expect(cells.length).toBe(p[l].cells);
   expect(entries.filter(u=>u.formula).length).toBe(p[l].formulas);
   if(p.kind!=='setup')total+=cells.length;
   for(const unit of cells){
    const c=unit.code!;
    if(!c.expression)continue;
    verified++;
    const fn=compile(c.expression).fn;
    const ref=c.outputs[0].value as number;
    const compare=(x:number,y:number|null)=>{
     const value=fn(x);
     samples++;
     if(y===null){expect(Number.isFinite(value)).toBe(false);return}
     max=Math.max(max,Math.abs(value-y));
     expect(Math.abs(value-y),p.slug+unit.id).toBeLessThanOrEqual(1e-12*Math.max(1,Math.abs(y)));
    };
    if(c.domain){
     const [a,b]=c.domain;
     const r=request(c.expression,'plot',0,a,b);
     expect(r.status,c.expression).toBe('ok');
     const row=replay.curves[ref].slice(2);
     expect(row).toHaveLength(65);
     row.forEach((y,i)=>compare(a+(b-a)*i/64,y));
     if(c.expression.includes('/x'))for(const line of r.paths!)expect(line[0][0]*line.at(-1)![0]).toBeGreaterThan(0);
    }else{
     expect(request(c.expression).status).toBe('ok');
     compare(0,ref);
    }
   }
  }
  expect(ids[1]).toEqual(ids[0]);
 }
 expect(total).toBe(6012);expect(verified).toBe(124);
 console.log('Reference samples across both editions',samples,'max absolute delta',max);
},60000);

it('preserves domains, checks boundaries and rejects unsafe or unresolved inputs',()=>{
 for(const bad of ['fetch("x")','1/0','0^0','sqrt(-1)','x=42','4'.repeat(257),'exp(800)','globalThis.localStorage'])expect(request(bad).status).toBe('invalid');
 expect(request('x^2','derivative').value).toContain('2');
 expect(request('x/x','simplify').conditions).toContain('x ≠ 0');
 expect(request('1/x','primitive').conditions).toContain('x ≠ 0');
 expect(request('sin(x)','primitive').value).toBe('-cos(x) + C');
 expect(request('1/(x-1)','integral').status).toBe('unsupported');
 expect(request('x^2','integral').value).toContain('2.666');
 expect(request('x^2-2','root').value).toContain('1.414');
 expect(request('x^2+1','root').status).toBe('invalid');
 expect(request('x^2','sum').value).toContain('5');
 expect(request('x','sum',0,0,4096).status).toBe('invalid');
 expect(request('x/x','limit',0).table?.every(([,y])=>y===1)).toBe(true);
 expect(formula('\\frac{d}{dx}x^2').level).toBe('display');
 expect(formula('x^{2}+1').expression).toBe('x^2+1');
 expect(multiply([[1,2],[3,4]],[[1],[2]])).toEqual([[5],[11]]);
 expect(()=>multiply([[1,2]],[[1]])).toThrow();
 expect(()=>validateState({'step:a:en:explore':'200'})).toThrow();
 expect(()=>validateState(JSON.parse('{"__proto__":"z"}'))).toThrow();
});
it('invalidates only descendants, atomically rejects invalid input and detects cycles',()=>{
 let calls=0;
 const f=flow({x:1,y:2},{b:{deps:['a'],derive:a=>a+1},a:{deps:['x'],derive:x=>{calls++;return x*x}}});
 f.set({y:5});expect(calls).toBe(1);
 f.set({x:3});expect(f.get('b')).toBe(10);
 expect(()=>f.set({x:NaN})).toThrow();expect(f.get('b')).toBe(10);
 f.reset();expect(f.get('b')).toBe(2);
 expect(()=>flow<number>({},{a:{deps:['b'],derive:()=>1},b:{deps:['a'],derive:()=>2}})).toThrow();
});
