// assert_refs_match.mjs — CI guard for the Julia cross-validation fixture.
//
// Regenerating julia_refs.json from Julia is inherently noisy in non-numeric
// fields (generated_at timestamp, sometimes julia_version formatting). This
// script ignores _meta and asserts every reference key is present and its
// numeric value matches the committed fixture within its own stated atol.
// A missing key, a kind change, or a value drift beyond atol exits non-zero,
// which blocks the workflow (gate G04). It never "fixes" or rewrites anything.

import { readFileSync } from 'node:fs';

const [,, committedPath, regeneratedPath] = process.argv;
if (!committedPath || !regeneratedPath) {
  console.error('usage: node scripts/assert_refs_match.mjs <committed.json> <regenerated.json>');
  process.exit(2);
}

const load = (p) => JSON.parse(readFileSync(p, 'utf8'));
const committed = load(committedPath);
const regenerated = load(regeneratedPath);

const keys = Object.keys(committed).filter((k) => k !== '_meta');
let failures = 0;

const near = (a, b, atol) => Math.abs(a - b) <= atol + 1e-300;

for (const key of keys) {
  const c = committed[key];
  const r = regenerated[key];
  if (!r) {
    console.error(`MISSING reference after regeneration: ${key}`);
    failures++;
    continue;
  }
  if (c.kind !== r.kind) {
    console.error(`KIND changed for ${key}: ${c.kind} -> ${r.kind}`);
    failures++;
    continue;
  }
  if (c.atol !== r.atol) {
    console.error('Unreviewed tolerance change for ' + key);
    failures++;
    continue;
  }
  const atol = c.atol;
  if (Array.isArray(c.value)) {
    if (!Array.isArray(r.value) || c.value.length !== r.value.length) {
      console.error(`ARRAY SHAPE changed for ${key}`);
      failures++;
      continue;
    }
    for (let i = 0; i < c.value.length; i++) {
      if (!near(c.value[i], r.value[i], atol)) {
        console.error(`VALUE drift ${key}[${i}]: ${c.value[i]} vs ${r.value[i]} (atol ${atol})`);
        failures++;
      }
    }
  } else if (typeof c.value === 'number') {
    if (typeof r.value !== 'number' || !near(c.value, r.value, atol)) {
      console.error(`VALUE drift ${key}: ${c.value} vs ${r.value} (atol ${atol})`);
      failures++;
    }
  } else if (c.value !== r.value) {
    console.error(`STRING value changed for ${key}: ${c.value} vs ${r.value}`);
    failures++;
  }
}

// Also fail if regeneration introduced keys not in the committed fixture —
// silent additions would let a new (unreviewed) reference slip past.
for (const key of Object.keys(regenerated)) {
  if (key === '_meta') continue;
  if (!(key in committed)) {
    console.error(`UNEXPECTED new reference: ${key}`);
    failures++;
  }
}

if (failures) {
  console.error(`\nJulia cross-validation drift: ${failures} problem(s). ` +
    `Re-derive with 'julia scripts/gen_refs.jl' and commit intentionally.`);
  process.exit(1);
}
console.log(`Julia references verified: ${keys.length} values match the committed fixture.`);
