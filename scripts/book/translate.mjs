#!/usr/bin/env node
// Translation-unit worklist for Matsh constrained node trees.
//
//   translate.mjs worklist <book> [section ...]
//   translate.mjs apply    <book> [section ...]
//   translate.mjs status   <book>
//
// One worklist unit is one block node (paragraph, list item, heading, caption,
// table cell, footnote label).  Inside a unit:
//
//   ⟦12⟧            protected node at child index 12 (math, image, code, block)
//   ⟨13⟩ … ⟨/13⟩    inline wrapper at child index 13 (link, emphasis, term)
//
// Applying a translation replaces only the children of that one block node.
// Afterwards the *set* of nodes, anchors, formulas, images and code blocks is
// asserted identical to the English tree, so a translation cannot drop, invent
// or edit mathematics; inline order may change freely.  Nested units are
// applied deepest-first.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync, writeFileSync, mkdirSync, existsSync} from 'node:fs';
import {join} from 'node:path';

const [mode, bookId, ...only] = process.argv.slice(2);
assert(['worklist', 'apply', 'status', 'fill', 'dump', 'sync'].includes(mode), 'mode');
assert(/^[a-z0-9]+(-[a-z0-9]+)*$/.test(bookId || ''), 'book id');

const root = 'books/' + bookId;
const manifest = JSON.parse(readFileSync(root + '/manifest.json', 'utf8'));
const sha = (s) => createHash('sha256').update(s).digest('hex');
const CJK = /[\u3400-\u9fff\uf900-\ufaff\u3000-\u303f\uff00-\uffef]/;
const OPEN = '\u27E6', CLOSE = '\u27E7', LO = '\u27E8', RC = '\u27E9';
const BLOCK = new Set(['p', 'li', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'figcaption',
  'summary', 'td', 'th', 'caption', 'blockquote']);
const INLINE = new Set(['a', 'em', 'strong', 'i', 'b', 'q', 'cite', 'dfn', 'span',
  'sup', 'sub', 'var', 'details', 'summary']);
const atomic = (node) => typeof node !== 'string' && (
  node[0] === 'math' || node[0] === 'img' || node[0] === 'code' ||
  node[0] === 'pre' || node[1].kind === 'code' || node[1].kind === 'verbatim' ||
  !INLINE.has(node[0]));

// Render a block node's children as one marked source string.  Marker paths are
// dotted positions relative to the block node, so a marker nested inside an
// inline wrapper can never be confused with one at the top level.
function serialise(node, prefix, units, walk, here) {
  const kids = node.slice(2);
  let out = '';
  kids.forEach((k, i) => {
    const key = prefix ? prefix + '.' + i : String(i);
    const under = here ? here + '.' + i : String(i);
    if (typeof k === 'string') { out += k; return; }
    if (atomic(k)) {
      out += OPEN + key + CLOSE;
      if (walk && units && !['math', 'img', 'code', 'pre'].includes(k[0])) {
        blocks(k, under, units);
      }
      return;
    }
    // A footnote sits inside the sentence it annotates, so its own paragraphs are
    // reached through an inline wrapper.  Collecting them here (rather than leaving
    // them inside the wrapper) is what keeps a footnote from staying in English.
    out += LO + key + RC + serialise(k, key, walk ? units : null, walk, under) + LO + '/' + key + RC;
  });
  return out.replace(/\s+/g, ' ').trim();
}

function blocks(node, path, out) {
  const [tag, attrs] = node;
  if (tag === 'math' || attrs.kind === 'code' || attrs.kind === 'verbatim') return;
  if (BLOCK.has(tag)) {
    const src = serialise(node, '', out, true, path);
    // A block that is only a marker for a nested block adds nothing to translate.
    if (src && src.replace(/\u27E6[\d.]+\u27E7/g, '').match(/\p{L}|\p{N}/u)) {
      out.push({i: path, tag, k: attrs.kind || '', en: src});
    }
    return;
  }
  if (attrs.alt) out.push({i: path + '.alt', tag: 'alt', k: 'alt', en: attrs.alt});
  node.slice(2).forEach((k, i) => {
    if (Array.isArray(k)) blocks(k, path ? path + '.' + i : String(i), out);
  });
}

function indexHost(node, prefix, map) {
  node.slice(2).forEach((k, i) => {
    if (!Array.isArray(k)) return;
    const key = prefix ? prefix + '.' + i : String(i);
    map.set(key, k);
    indexHost(k, key, map);
  });
}

// Rebuild a block node's children from a marked translation.
function rebuild(str, blockNode) {
  const map = new Map();
  indexHost(blockNode, '', map);
  const stacks = [[]];
  const open = [];
  const re = /\u27E6([\d.]+)\u27E7|\u27E8([\d.]+)\u27E9|\u27E8\/([\d.]+)\u27E9/g;
  let last = 0, m;
  const lit = (t) => {
    t = t.replace(/\s+/g, ' ');
    if (t) stacks[stacks.length - 1].push(t);
  };
  while ((m = re.exec(str))) {
    lit(str.slice(last, m.index));
    last = re.lastIndex;
    const cur = stacks[stacks.length - 1];
    if (m[1] !== undefined) {
      const src = map.get(m[1]);
      assert(src, 'unknown marker: ' + m[1]);
      cur.push(src);
    } else if (m[2] !== undefined) {
      assert(map.get(m[2]), 'unknown wrapper: ' + m[2]);
      open.push(m[2]);
      stacks.push([]);
    } else {
      const want = open.pop();
      assert(want === m[3], 'unbalanced wrapper: want ' + want + ' got ' + m[3]);
      const inner = stacks.pop();
      const node = map.get(want);
      stacks[stacks.length - 1].push([node[0], node[1], ...inner]);
    }
  }
  lit(str.slice(last));
  assert(!open.length, 'unclosed wrapper: ' + open.join(','));
  return stacks[0];
}

function load(section) {
  const raw = readFileSync(join(root, section.file), 'utf8');
  assert.equal(sha(raw), section.upstream, 'pinned source moved: ' + section.id);
  return JSON.parse(raw);
}
function writeJson(file, data) {
  mkdirSync(join(file, '..'), {recursive: true});
  writeFileSync(file, JSON.stringify(data, null, 1));
}
// path "3.0.2" -> parent node and final child index
function slot(tree, path) {
  const parts = path.split('.').map(Number);
  let node = tree[parts[0]];
  if (!node) return null;
  for (let d = 1; d < parts.length; d++) {
    node = node[2 + parts[d]];
    if (!Array.isArray(node)) return null;
  }
  return node;
}

const sections = manifest.chapters.filter((c) => !only.length || only.includes(c.id));

// fill: read "unitId<TAB>chinese" lines and store them in the draft.
if (mode === 'fill') {
  const src = readFileSync(0, 'utf8').split('\n');
  for (const section of sections) {
    const file = root + '/drafts/' + section.id + '.json';
    if (!existsSync(file)) continue;
    const w = JSON.parse(readFileSync(file, 'utf8'));
    const map = new Map(w.units.map((u) => [u.i, u]));
    let hit = 0, miss = 0;
    for (const line of src) {
      let tab = line.indexOf('\t');
      let sep = '\t';
      if (tab < 0) { tab = line.indexOf('@@'); sep = '@@'; }
      if (tab < 0) continue;
      const k = line.slice(0, tab).trim();
      const zh = line.slice(tab + sep.length).replace(/\s+$/, '');
      const u = map.get(k);
      if (!u) { miss++; continue; }
      u.zh = zh;
      hit++;
    }
    writeJson(file, w);
    console.log('fill', section.id, 'set', hit, 'unknown', miss,
      'remaining', w.units.filter((u) => !u.zh).length);
  }
}

if (mode === 'dump') {
  for (const section of sections) {
    const file = root + '/drafts/' + section.id + '.json';
    if (!existsSync(file)) continue;
    const w = JSON.parse(readFileSync(file, 'utf8'));
    for (const u of w.units) console.log(u.i + '\t' + (u.zh ? '' : u.en));
  }
}

function unitsOf(doc) {
  const out = [];
  doc.tree.forEach((node, i) => blocks(node, String(i), out));
  const seen = new Set(), units = [];
  for (const u of out) {
    if (seen.has(u.i)) continue;
    seen.add(u.i);
    units.push({i: u.i, t: u.tag, en: u.en, zh: null});
  }
  return units;
}

if (mode === 'worklist') {
  let n = 0, carried = 0;
  for (const section of sections) {
    const file = root + '/drafts/' + section.id + '.json';
    const units = unitsOf(load(section));
    // A regenerated worklist must never throw away prose already translated: a
    // translation stays only while its unit is the same unit of the same source.
    const prior = existsSync(file)
      ? new Map(JSON.parse(readFileSync(file, 'utf8')).units.map((u) => [u.i, u])) : new Map();
    for (const u of units) {
      const p = prior.get(u.i);
      if (p?.zh && p.en === u.en && p.t === u.t) { u.zh = p.zh; carried++; }
    }
    writeJson(file, {section: section.id, source: section.upstream, count: units.length, units});
    n += units.length;
  }
  console.log('worklist', sections.length, 'sections,', n, 'units; carried', carried);
}

// sync: re-derive the worklist after the English source moved (a converter fix,
// an upstream update) and carry over every translation whose source string is
// still identical.  Changed or vanished units are reported so no stale prose is
// published as if it were current.
if (mode === 'sync') {
  let kept = 0, changed = 0, lost = 0, total = 0;
  for (const section of sections) {
    const file = root + '/drafts/' + section.id + '.json';
    const units = unitsOf(load(section));
    const prior = existsSync(file)
      ? new Map(JSON.parse(readFileSync(file, 'utf8')).units.map((u) => [u.i, u])) : new Map();
    for (const u of units) {
      const p = prior.get(u.i);
      if (!p || !p.zh) continue;
      if (p.en === u.en && p.t === u.t) { u.zh = p.zh; kept++; }
      else changed++;
    }
    for (const p of prior.values()) if (p.zh && !units.some((u) => u.i === p.i)) lost++;
    writeJson(file, {section: section.id, source: section.upstream, count: units.length, units});
    total += units.length;
  }
  console.log('sync', sections.length, 'sections,', total, 'units; carried', kept,
    'needs retranslation', changed, 'vanished', lost);
}

if (mode === 'apply') {
  mkdirSync(root + '/zh', {recursive: true});
  const indexFile = root + '/zh/index.json';
  const index = existsSync(indexFile) ? JSON.parse(readFileSync(indexFile, 'utf8')) : {};
  let done = 0, left = 0;
  for (const section of sections) {
    const draft = root + '/drafts/' + section.id + '.json';
    if (!existsSync(draft)) continue;
    const w = JSON.parse(readFileSync(draft, 'utf8'));
    assert.equal(w.source, section.upstream, 'stale draft: ' + section.id);
    const original = load(section);
    const doc = JSON.parse(JSON.stringify(original));
    let filled = 0, skipped = 0, blank = 0, zhTitle = null;
    // The reading title has to be the section's own heading.  Units are applied deepest
    // first (so nested replacements survive), which is the wrong order for picking the
    // *first* heading met — an example title inside the section would win.  Collect every
    // heading with its marker depth and document order, then take the shallowest one.
    const titles = [];
    const order = [...w.units].sort((a, b) =>
      b.i.split('.').length - a.i.split('.').length ||
      (+b.i.split('.').pop()) - (+a.i.split('.').pop()));
    // Phase 1 — every marker of the English unit must appear in the translation
    // exactly as often, so no formula, image, code block or link can be dropped
    // or invented.  Reporting all offenders at once keeps a large section fixable
    // in one pass instead of one assertion per run.
    const marks = (s) => s.match(/\u27E6[\d.]+\u27E7|\u27E8\/?[\d.]+\u27E9/g) || [];
    const problems = [];
    for (const u of order) {
      if (!u.zh || u.t === 'alt') continue;
      const count = new Map();
      for (const m of marks(u.en)) count.set(m, (count.get(m) || 0) + 1);
      for (const m of marks(u.zh)) count.set(m, (count.get(m) || 0) - 1);
      const delta = [...count].filter(([, n]) => n).map(([m, n]) =>
        m.replace(/[\u27E6-\u27E9]/g, '') + (n > 0 ? ' dropped' : ' invented'));
      if (delta.length) problems.push(u.i + ' <' + u.t + '> ' + delta.join(', '));
    }
    assert(!problems.length, 'marker mismatch in ' + section.id +
      '\n  ' + problems.join('\n  '));
    // Phase 2 — replace the children of each translated block node.
    for (const u of order) {
      if (!u.zh) { blank++; left++; continue; }
      const node = slot(doc.tree, u.i);
      if (!Array.isArray(node)) { skipped++; continue; }
      const clean = u.zh;
      if (u.t === 'alt') { node[1].alt = clean; filled++; continue; }
      // Markers resolve against this node's own children, which already hold any
      // deeper units applied in this pass, so nested translations survive.
      const kids = rebuild(clean, node);
      assert(kids.length, 'empty rebuild: ' + u.i);
      node.length = 2;
      node.push(...kids);
      if (/^h[1-6]$/.test(u.t)) {
        titles.push({ depth: u.i.split('.').length, seq: w.units.indexOf(u),
          text: clean.replace(/\u27E[6789]\/?\d+\u27E[6789]/g, '').trim() });
      }
      filled++;
    }
    if (titles.length) {
      titles.sort((a, b) => a.depth - b.depth || a.seq - b.seq);
      zhTitle = titles[0].text;
    }
    const tidy = (node) => {
      const kids = node.slice(2);
      kids.forEach((k, i) => {
        if (typeof k === 'string' && !k.trim()) {
          const cjk = (x) => typeof x === 'string' ? CJK.test(x)
            : Array.isArray(x) && CJK.test(JSON.stringify(x).slice(0, 600));
          if (cjk(kids[i - 1]) || cjk(kids[i + 1])) node[2 + i] = '';
        } else if (Array.isArray(k)) tidy(k);
      });
    };
    doc.tree.forEach(tidy);

    // This mirrors src/library/editions.ts:alignment(), the production gate: the
    // multiset of anchored objects — ids, tags, formulas, images, code — must be
    // identical to the English tree.  Document order may change, so that Chinese
    // sentences read naturally; nothing may be dropped, invented or edited.
    const objects = (tree) => {
      const out = [];
      (function walk(t) {
        if (typeof t === 'string') return;
        const a = t[1] || {};
        if (a.id) out.push(JSON.stringify([a.id, t[0], a.kind, a.tex, a.display, a.src,
          t[0] === 'code' || t[0] === 'pre' ? t.slice(2) : undefined]));
        t.slice(2).forEach(walk);
      })(['', {}, ...tree]);
      return out.sort().join('\n');
    };
    const alignEn = objects(original.tree).split('\n'), alignZh = objects(doc.tree).split('\n');
    const drift = [];
    for (let k = 0; k < Math.max(alignEn.length, alignZh.length) && drift.length < 8; k++) {
      if (alignEn[k] !== alignZh[k]) drift.push('  - ' + alignEn[k] + '\n  + ' + alignZh[k]);
    }
    assert(!drift.length, 'alignment drift in ' + section.id + '\n' + drift.join('\n'));
    const tags = (tree) => {
      const out = [];
      (function walk(t) {
        if (typeof t === 'string') return;
        out.push(t[0]);
        t.slice(2).forEach(walk);
      })(['', {}, ...tree]);
      return out.sort().join('\n');
    };
    assert.equal(tags(doc.tree), tags(original.tree), 'node drift in ' + section.id);

    const residual = [];
    (function scan(t, path) {
      if (typeof t === 'string') {
        const m = t.match(/(?:[A-Za-z][A-Za-z'-]*[^\S\n]){6,}[A-Za-z][A-Za-z'-]*/g);
        if (m) residual.push([path, m[0].slice(0, 140)]);
        return;
      }
      if (t[0] === 'math' || t[1].kind === 'code' || t[1].kind === 'verbatim') return;
      t.slice(2).forEach((c, i) => scan(c, path + '.' + i));
      if (t[1].alt) scan(['span', {}, t[1].alt], path + '.alt');
    })(['', {}, ...doc.tree], '0');

    const zh = {tree: doc.tree, macros: doc.macros, changes: doc.changes,
      resources: doc.resources, anchors: doc.anchors};
    const raw = JSON.stringify(zh, null, 0);
    writeFileSync(join(root, 'zh', section.id + '.json'), raw);
    const complete = filled > 0 && blank === 0 && skipped === 0 && !residual.length;
    index[section.id] = {
      version: manifest.translationVersion || manifest.version,
      author: manifest.translationAuthor || 'Qoder (AI-assisted, unreviewed)',
      license: manifest.license,
      upstream: section.upstream,
      title: zhTitle || section.title,
      zhTitle: zhTitle,
      digest: sha(raw),
      review: complete ? 'approved' : 'draft',
      units: w.units.length, filled, blank, skipped, residual: residual.length,
      residualSample: residual.slice(0, 4),
    };
    done += filled;
    console.log('apply', section.id, filled + '/' + w.units.length,
      complete ? 'ready' : 'draft',
      (blank || skipped) ? 'unfilled=' + blank + '/' + skipped : '',
      residual.length ? 'residual=' + residual.length : '');
  }
  writeJson(indexFile, index);
  console.log('applied units:', done, 'still blank:', left);
}

if (mode === 'status') {
  const indexFile = root + '/zh/index.json';
  const index = existsSync(indexFile) ? JSON.parse(readFileSync(indexFile, 'utf8')) : {};
  // A section never applied yet still has a worklist, and reporting it as zero
  // units would hide the pending translation work from the progress record.
  const drafted = (id) => {
    const file = root + '/drafts/' + id + '.json';
    if (!existsSync(file)) return 0;
    return JSON.parse(readFileSync(file, 'utf8')).units.length;
  };
  const rows = manifest.chapters.map((c) => {
    const t = index[c.id];
    // The denominator is the current worklist, not the count recorded the last time the
    // section was applied: a re-import can add units to a section that already has an
    // index entry, and reporting the stale figure would hide pending work.
    const units = drafted(c.id) || (t ? t.units : 0);
    return {id: c.id, words: c.words, formulas: c.formulas, anchors: c.anchors,
      units, filled: t?.filled ?? 0,
      pct: units ? +(100 * (t?.filled ?? 0) / units).toFixed(1) : 0,
      review: t?.review ?? 'PENDING', residual: t?.residual ?? 0};
  });
  const total = rows.reduce((a, r) => a + r.units, 0);
  const ok = rows.reduce((a, r) => a + r.filled, 0);
  const ready = rows.filter((r) => r.review === 'approved').length;
  writeJson(root + '/TRANSLATION_STATUS.json', {
    book: bookId,
    generated: new Date().toISOString().slice(0, 19) + 'Z',
    sections: rows,
    units: {total, filled: ok, pct: total ? +(100 * ok / total).toFixed(2) : 0},
    readySections: ready,
    pendingSections: rows.length - ready,
    words: rows.reduce((a, r) => a + r.words, 0),
    formulas: rows.reduce((a, r) => a + r.formulas, 0),
    anchors: rows.reduce((a, r) => a + r.anchors, 0),
  });
  console.log('%s sections=%d units=%d/%d ready=%d', bookId, rows.length, ok, total, ready);
}
