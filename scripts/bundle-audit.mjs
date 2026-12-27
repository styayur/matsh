import { readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import {versions} from './universalia/version.mjs';

const read = file => readFileSync(file,'utf8');
const {packages} = JSON.parse(read('package-lock.json'));
const licenses = new Set(['MIT','Apache-2.0','BSD-2-Clause','BSD-3-Clause','ISC','BlueOak-1.0.0','CC0-1.0','MPL-2.0','0BSD']);
const counts = {};
for (const [name, p] of Object.entries(packages)) {
  if (!name) continue;
  // Only the native Sharp toolchain is allowed to link LGPL components. No native code ships.
  assert(p.license?.split(' AND ').every(x => licenses.has(x) || (x === 'LGPL-3.0-or-later' && name.includes('@img/sharp'))), 'Review license for ' + name + ' ' + p.license);
  assert(p.resolved?.startsWith('https://registry.npmjs.org/') && p.integrity?.startsWith('sha512-'), 'Unpinned package ' + name);
  counts[p.license] = (counts[p.license] || 0) + 1;
}
const home = read('dist/index.html');
assert(!/http-equiv=["']?refresh/i.test(home) && home.includes('可视化微积分'));
const assets = readdirSync('dist/_astro');
const js = assets.filter(f => f.endsWith('.js') && home.includes('/_astro/'+f));
assert(js.length);
// Count transitive static imports too. Avoid dynamic chunks (e.g. Three).
for (const name of js) {
  for (const match of read('dist/_astro/'+name).matchAll(/(?:from\s*|import\s*)["']\.\/([^"']+\.js)["']/g)) {
    if (!js.includes(match[1])) js.push(match[1]);
  }
}
const bytes = js.reduce((n,f) => n + gzipSync(readFileSync('dist/_astro/'+f)).length, 0);
const report = {
  ...versions(),
  sha: process.env.GITHUB_SHA || process.env.VC_SHA || execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),
  licenses: counts, homeScriptGzip: bytes, homeHTML: statSync('dist/index.html').size
};
assert(bytes < 100 * 1024, 'Home script transfer budget exceeded');
assert.equal(report.packageVersion,packages[''].version);
assert.equal(report.packageVersion,JSON.parse(read('package.json')).version);
writeFileSync('dist/revision.json', JSON.stringify(report, null, 2));
const texts = ['LICENSE','NOTICE','node_modules/astro/LICENSE','node_modules/katex/LICENSE','node_modules/three/LICENSE'];
writeFileSync('dist/licenses.txt', texts.map(f => f + '\n' + read(f)).join('\n\n'));
console.log(report);
