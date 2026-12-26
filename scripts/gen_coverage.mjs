// gen_coverage.mjs — machine-readable textbook coverage audit (gate G05).
//
// Reads the 78 mapped chapters from src/data/chapters.ts and, for each one,
// inspects the ACTUAL local Quarto sources (English upstream + Simplified-Chinese
// translation) to record an honest coverage status + traceable provenance. It
// never asserts a body is "published" that the site does not actually render.
//
// The site today is a faithful CHAPTER MAP + curated interactive experiments:
// every experiment's prose/derivations and the chapter map are published, but the
// full book body text is NOT imported (Quarto executes code cells and figures we
// deliberately exclude). This tool makes that distinction legible and testable.
//
// Run: node scripts/gen_coverage.mjs [output.json]
//      default output: docs/chapter-coverage.json
import { readFileSync, writeFileSync, existsSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(here, '..');
const SRC = 'D:/user/Documents/Calculus with Julia';
const EN = path.join(SRC, 'upstream/quarto');
const ZH = path.join(SRC, 'zh');
const hasEn = existsSync(EN);
const hasZh = existsSync(ZH);

// --- parse chapters.ts (PARTS is JSON-ish; regex over the generated output) ---
const chaptersSrc = readFileSync(path.join(ROOT, 'src/data/chapters.ts'), 'utf8');
// split into part objects by their "scope": marker
const chapters = [];
const partRe = /"scope":\s*"(active|outside)"[\s\S]*?"chapters":\s*\[([\s\S]*?)\n\s{4}\]/g;
let pm;
while ((pm = partRe.exec(chaptersSrc))) {
  const scope = pm[1];
  const body = pm[2];
  const entryRe = /"id":\s*"([^"]+)",\s*"file":\s*"([^"]+)",\s*"order":\s*(\d+)/g;
  let em;
  while ((em = entryRe.exec(body))) {
    chapters.push({ id: em[1], file: em[2], order: Number(em[3]), scope });
  }
}

// --- experiment coverage (which chapters have a live interactive) ---
const expDir = path.join(ROOT, 'src/data/exp');
const coveredChapters = new Set();
for (const f of (existsSync(expDir) ? readdirSync(expDir).sort() : [])) {
  if (!f.endsWith('.ts')) continue;
  const t = readFileSync(path.join(expDir, f), 'utf8');
  for (const m of t.matchAll(/chapterId:\s*'([^']+)'/g)) coveredChapters.add(m[1]);
}

/** strip front matter + count lines + detect real CJK prose (not just headings) */
function inspect(absPath) {
  let data;
  try {
    data = readFileSync(absPath);
  } catch (error) {
    if (['ENOENT','EISDIR','ENOTDIR'].includes(error.code)) return null;
    throw error;
  }
  const txt = data.toString('utf8');
  const lines = txt.split(/\r?\n/).length;
  const body = txt.replace(/^---[\s\S]*?---/, '');
  const cjkRuns = (body.match(/[一-鿿]{2,}/g) || []).length;
  const juliaCells = (body.match(/```\{julia\}/g) || []).length;
  const figures = (body.match(/#fig-/g) || []).length;
  return { lines, cjkRuns, juliaCells, figures, bytes: data.byteLength };
}

function statusFor(ch, en, zh) {
  // honest ladder — reflects what the SITE publishes, not what exists upstream
  if (!en && !zh) return 'mapped-no-source';
  const zhTranslated = zh && zh.cjkRuns >= 20; // substantial Chinese prose present
  const base = zhTranslated ? 'source-zh-en-present' : 'source-en-only';
  return ch.scope === 'active' ? base : base + '(original-outside-build)';
}

const rows = chapters.map((ch) => {
  const en = hasEn ? inspect(path.join(EN, ch.file)) : null;
  const zh = hasZh ? inspect(path.join(ZH, ch.file)) : null;
  return {
    id: ch.id,
    file: ch.file,
    order: ch.order,
    scope: ch.scope,
    hasExperiment: coveredChapters.has(ch.id),
    source: {
      en: en ? { exists: true, lines: en.lines, juliaCells: en.juliaCells, figures: en.figures, bytes: en.bytes } : { exists: hasEn ? false : 'upstream-not-checked' },
      zh: zh ? { exists: true, lines: zh.lines, cjkRuns: zh.cjkRuns, juliaCells: zh.juliaCells, figures: zh.figures, bytes: zh.bytes } : { exists: hasZh ? false : 'upstream-not-checked' },
    },
    bodyPublished: false, // the site renders a chapter MAP, not the full body — do not overstate
    coverageStatus: statusFor(ch, en, zh),
    provenance: {
      upstream: 'Calculus with Julia (MIT, John Verzani), baseline 9916ae48',
      translation: 'Simplified-Chinese community translation (MIT), non-official',
      license: 'MIT — attribution retained per NOTICE',
      figuresExcluded: true, // unverified generated images/assets are intentionally not shipped
    },
  };
});

const summarize = (key) => rows.reduce((acc, r) => ((acc[r[key]] = (acc[r[key]] || 0) + 1), acc), {});
const count = (pred) => rows.filter(pred).length;

const doc = {
  _meta: {
    artifact: 'Textbook chapter coverage audit — VisualCalculus v0.2.0 Veracity (gate G05)',
    generated: new Date().toISOString(),
    totalChapters: rows.length,
    activeChapters: count((r) => r.scope === 'active'),
    outsideChapters: count((r) => r.scope === 'outside'),
    withExperiment: count((r) => r.hasExperiment),
    zhTranslated: count((r) => r.source.zh.exists === true && r.source.zh.cjkRuns >= 20),
    enPresent: count((r) => r.source.en.exists === true),
    bodyPublished: count((r) => r.bodyPublished),
    siteModel: 'chapter map + curated interactive experiments; full Quarto body (code-executed prose/figures) intentionally NOT imported — figures excluded as unverified assets',
    upstreamChecked: hasEn && hasZh,
    legend: {
      'source-zh-en-present': 'English upstream and a substantial Chinese translation both exist on disk',
      'source-en-only': 'English upstream present; Chinese translation thin/absent at the prose level',
      'mapped-no-source': 'listed in the map but source file not found at the configured path',
      '(original-outside-build)': 'belongs to the original book but is commented out of the current Quarto build',
    },
  },
  chapters: rows,
};

const out = process.argv[2] ? path.resolve(process.argv[2]) : path.join(ROOT, 'docs/chapter-coverage.json');
writeFileSync(out, JSON.stringify(doc, null, 2) + '\n');

console.log(`Chapter coverage audit → ${out}`);
console.log(`  total chapters     : ${doc._meta.totalChapters}`);
console.log(`  active / outside   : ${doc._meta.activeChapters} / ${doc._meta.outsideChapters}`);
console.log(`  with experiment    : ${doc._meta.withExperiment}`);
console.log(`  zh translated (≥20 CJK runs) : ${doc._meta.zhTranslated}`);
console.log(`  en present         : ${doc._meta.enPresent}`);
console.log(`  body published     : ${doc._meta.bodyPublished}`);
console.log(`  upstream checked   : ${doc._meta.upstreamChecked}`);
console.log(`  status histogram   : ${JSON.stringify(summarize('coverageStatus'))}`);
