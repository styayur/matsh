import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {it,expect} from 'vitest';

const base='benchmarks/msb-v1/';
const text=(file:string)=>readFileSync(file,'utf8').replaceAll('\r\n','\n');
const hash=(file:string)=>createHash('sha256').update(text(file)).digest('hex');
const load=(file:string)=>JSON.parse(text(base+file));
const rows=(file:string)=>text(base+file).trimEnd().split('\n').map(line=>JSON.parse(line));
const manifest=load('manifest.json');
const frozen=rows('frozen.jsonl');
const challenge=load('challenge.json');
const report=load('results.json');
const initial=load('results-initial.json');

it('keeps the complete first measurement and the same reference split for external regressions',()=>{
 expect(hash(base+'results-initial.json')).toBe('41a1dee5957457c19f159278e4a3826f13877da42c8bbd9b963f1c3f0182ca66');
 expect(initial.reference).toBe(report.reference);
 expect(initial.fingerprints['scripts/universalia/msb.mjs']).toBe(report.fingerprints['scripts/universalia/msb.mjs']);
 expect(initial.results.map((r:{anchor:string})=>r.anchor)).toEqual(report.results.map((r:{anchor:string})=>r.anchor));
});

it('locks MSB references independently of the measured implementation',()=>{
 for(const [file,expected] of Object.entries(manifest.files))expect(hash(base+file),file).toBe(expected);
 expect(hash('scripts/universalia/msb_reference.py')).toBe(manifest.generator);
 expect(hash(base+'manifest.json')).toBe(report.reference);
 expect(frozen.length).toBeGreaterThanOrEqual(1200);
 expect(frozen.length).toBe(manifest.frozen);
 const reserved=new Set(load('development-families.json'));
 expect(frozen.some(r=>reserved.has(r.family))).toBe(false);
 expect(new Set(frozen.map(r=>r.family)).size).toBe(frozen.length);
 expect(rows('development.jsonl').every(r=>reserved.has(r.family))).toBe(true);
});
it('keeps all failures, abstentions and certainty denominators in the public report',()=>{
 for(const [file,expected] of Object.entries(report.fingerprints))expect(hash(file),file).toBe(expected);
 expect(report.split).toBe('frozen');
 const all=[...frozen,...challenge];
 expect(report.results.map((r:{anchor:string})=>r.anchor)).toEqual(all.map(r=>r.anchor));
 expect(new Set(all.map(r=>r.subject))).toEqual(new Set(['calculus','probability','numerical','linear','complex','ode']));
 const scores=report.metrics.all;
 expect(scores.semanticAccuracy.denominator).toBe(all.length);
 expect(scores.ambiguityRecall.denominator).toBe(all.filter(r=>r.risks.length).length);
 expect(scores.falseCertainty.denominator).toBe(report.results.filter((r:{determined:boolean})=>r.determined).length);
 const misses=report.results.filter((r:{semantic:boolean})=>!r.semantic);
 expect(scores.semanticAccuracy.numerator).toBe(all.length-misses.length);
 expect(misses.some((r:{determined:boolean})=>r.determined)).toBe(false);
});
