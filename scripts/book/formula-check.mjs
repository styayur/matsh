#!/usr/bin/env node
// KaTeX gate for the constrained node trees.
//
//   node --experimental-strip-types scripts/book/formula-check.mjs [book ...]
//
// Every math node of every imported chapter is typeset with the production
// renderer (src/library/render-edition.ts:typeset), which is the only place
// KaTeX is configured.  A formula that throws here would either break the site
// build or silently print its own error message inside the edition, so this is
// the gate behind the acceptance metric "unresolved formula structure errors: 0".
import {readFileSync, writeFileSync, existsSync, readdirSync} from 'node:fs';
import {join} from 'node:path';
import {typeset} from '../../src/library/render-edition.ts';

const only = process.argv.slice(2);
const books = readdirSync('books').filter((d) => /^[a-z0-9]+(-[a-z0-9]+)*$/.test(d) &&
  existsSync('books/' + d + '/manifest.json') && (!only.length || only.includes(d)));
const report = {};
const unknown = new Map(), examples = [];
const macro = (message) => {
  const m = /Undefined control sequence: (\\?[A-Za-z]+)/.exec(message);
  return m ? m[1] : null;
};
for (const book of books) {
  const manifest = JSON.parse(readFileSync(join('books', book, 'manifest.json'), 'utf8'));
  const rows = [], seen = new Set();
  let total = 0;
  for (const language of ['en', 'zh']) {
    for (const section of manifest.chapters) {
      const file = join('books', book, language, section.id + '.json');
      if (!existsSync(file)) continue;
      const doc = JSON.parse(readFileSync(file, 'utf8'));
      (function walk(t) {
        if (typeof t === 'string') return;
        if (t[0] === 'math') {
          total++;
          const key = language + '|' + (t[1].tex || '') + '|' + !!t[1].display;
          if (seen.has(key)) return;
          seen.add(key);
          try {
            typeset(t[1].tex || '', !!t[1].display, doc.macros || {});
          } catch (e) {
            const message = String(e && e.message || e).replace(/\s+/g, ' ');
            const name = macro(message);
            if (name) {
              const key = book + ' ' + name;
              unknown.set(key, (unknown.get(key) || 0) + 1);
              if (unknown.get(key) <= 3) examples.push([key, (t[1].tex || '').slice(0, 160),
                message.slice(0, 160)]);
            }
            rows.push({language, section: section.id, id: t[1].id, tex: (t[1].tex || '').slice(0, 300),
              error: message.slice(0, 200)});
          }
        }
        t.slice(2).forEach(walk);
      })(['', {}, ...doc.tree]);
    }
  }
  report[book] = {mathNodes: total, distinctChecked: seen.size, failures: rows.length, sample: rows.slice(0, 40)};
  console.log('%s nodes=%d checked=%d failures=%d', book, total, seen.size, rows.length);
}
writeFileSync('.cache/formula-check.json', JSON.stringify({
  generated: new Date().toISOString(),
  unknownMacros: [...unknown].sort((a, b) => b[1] - a[1]),
  examples,
  report,
}, null, 1));
const top = [...unknown].sort((a, b) => b[1] - a[1]).slice(0, 30);
if (top.length) console.log('undefined control sequences (distinct formulas):\n  ' +
  top.map(([k, n]) => k + ' ×' + n).join('\n  '));
const bad = Object.entries(report).filter(([, r]) => r.failures);
console.log(bad.length ? 'FORMULA ERRORS in: ' + bad.map(([b, r]) => b + '=' + r.failures).join(' ')
  : 'all formulas typeset cleanly');
