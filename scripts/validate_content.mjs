// validate_content.mjs — standalone integrity + provenance report for the
// experiment registry. No bundler/alias needed (regex over source), so it runs
// anywhere. Structural failures exit non-zero. Upstream file-existence checks
// are skipped gracefully when the local Quarto tree is absent (e.g. CI).
//
// Run: node scripts/validate_content.mjs
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(here, '..');
const EXP_DIR = path.join(ROOT, 'src/data/exp');
const UPSTREAM_EN = 'D:/user/Documents/Calculus with Julia/upstream/quarto';
const hasUpstream = existsSync(UPSTREAM_EN);

const rx = (k) => new RegExp(`\\b${k}:\\s*['"]([^'"]+)['"]`, 'g');

// Valid chapter ids contain "/" (part ids do not). chapters.ts is JSON.stringify
// output, so its keys are quoted:  "id": "value"
const chapters = readFileSync(path.join(ROOT, 'src/data/chapters.ts'), 'utf8');
const validChapterIds = new Set(
  [...chapters.matchAll(/"id":\s*"([^"]+)"/g)].map((m) => m[1]).filter((s) => s.includes('/')),
);

const files = readdirSync(EXP_DIR).filter((f) => f.endsWith('.ts')).sort();
const ids = [];
const problems = [];
const coveredChapters = new Set();
let n = 0;

for (const f of files) {
  const text = readFileSync(path.join(EXP_DIR, f), 'utf8');
  const idM = [...text.matchAll(rx('id'))];
  const chM = [...text.matchAll(rx('chapterId'))];
  const srcM = [...text.matchAll(rx('file'))];
  if (idM.length !== chM.length || idM.length !== srcM.length) {
    problems.push(`${f}: field-count mismatch (id=${idM.length} chapterId=${chM.length} source.file=${srcM.length})`);
    continue;
  }
  for (let i = 0; i < idM.length; i++) {
    n++;
    const id = idM[i][1];
    const chapterId = chM[i][1];
    const srcFile = srcM[i][1];
    ids.push(id);
    if (!validChapterIds.has(chapterId)) problems.push(`${id}: unknown chapterId '${chapterId}'`);
    else coveredChapters.add(chapterId);
    if (!srcFile.endsWith('.qmd')) problems.push(`${id}: source.file not .qmd → '${srcFile}'`);
    if (hasUpstream && !existsSync(path.join(UPSTREAM_EN, srcFile)))
      problems.push(`${id}: source file missing on disk → ${srcFile}`);
    if (!srcFile.endsWith('.qmd')) problems.push(`${id}: source.file not .qmd → '${srcFile}'`);
    if (hasUpstream && !existsSync(path.join(UPSTREAM_EN, srcFile)))
      problems.push(`${id}: source file missing on disk → ${srcFile}`);
    const partRe = new RegExp(`id:\\s*['"]${id}['"][\\s\\S]{0,400}?part:\\s*['"]P[0-2]['"]`);
    if (!partRe.test(text)) problems.push(`${id}: missing/invalid part`);
  }
}

// duplicate ids
const seen = new Set();
for (const id of ids) { if (seen.has(id)) problems.push(`duplicate id '${id}'`); seen.add(id); }

const activeChapters = [...validChapterIds];
console.log(`\nVisualCalculus content validation`);
console.log(`  experiment files : ${files.length}`);
console.log(`  experiments      : ${n}  (requirement ≥ 24) ${n >= 24 ? 'OK' : 'FAIL'}`);
console.log(`  valid chapter ids: ${validChapterIds.size} (${activeChapters.length} in book map)`);
console.log(`  chapters covered : ${coveredChapters.size}`);
console.log(`  upstream present : ${hasUpstream ? 'yes (disk citations checked)' : 'no (skipped — CI)'}`);

if (problems.length) {
  console.log(`\n  ${problems.length} PROBLEM(S):`);
  for (const p of problems) console.log('   - ' + p);
}
if (n < 24) { console.log(`\nFAIL: only ${n} experiments (< 24).`); process.exit(1); }
if (problems.length) { console.log('\nFAIL: structural problems above.'); process.exit(1); }
console.log('\nOK: registry is consistent.\n');
