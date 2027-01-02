#!/usr/bin/env python3
"""Turn an id-keyed translation table into a `translate.mjs fill` stream.

    python3 -B scripts/book/fill-from-table.py <book> <section> TABLE.json > FILL.tsv
    node scripts/book/translate.mjs fill <book> <section> < FILL.tsv

Two things are enforced here rather than trusted:

* every unit of the section must be covered - a gap is reported by id, so a batch can
  never be quietly partial;
* the ⟦ ⟧ ⟨ ⟩ markers must match the source unit by count, because the renderer pairs
  them positionally and a stray marker corrupts the reference, not just the sentence.

Units absent from the table are filled only when their English text is byte-identical to
a translated unit *in the same section*.  Reuse across sections is deliberately refused:
the same sentence carries different referents in different chapters.
"""
import json
import re
import sys

if len(sys.argv) != 5:
    sys.stderr.write(__doc__)
    sys.exit(2)

book, section, table_path, out_path = sys.argv[1:5]
table = json.load(open(table_path, encoding='utf-8'))


def marks(text):
    return [len(re.findall(r'⟦', text)), len(re.findall(r'⟧', text)),
            len(re.findall(r'⟨', text)), len(re.findall(r'⟩', text))]


draft = json.load(open('books/%s/drafts/%s.json' % (book, section), encoding='utf-8'))
by_source = {}
for unit in draft['units']:
    if unit['i'] in table:
        by_source.setdefault(unit['en'], table[unit['i']])

rows, missing, mismatched = [], [], []
for unit in draft['units']:
    zh = table.get(unit['i']) or by_source.get(unit['en'])
    if not zh:
        missing.append(unit['i'])
        continue
    if marks(zh) != marks(unit['en']):
        mismatched.append((unit['i'], marks(unit['en']), marks(zh)))
        continue
    rows.append((unit['i'], zh))

for i, src, zh in mismatched:
    sys.stderr.write('marker mismatch %s source=%s translated=%s\n' % (i, src, zh))
if missing:
    sys.stderr.write('untranslated %d: %s\n' % (len(missing), ' '.join(missing)))
if missing or mismatched:
    sys.exit(1)

unused = [i for i in table if i not in {u['i'] for u in draft['units']}]
if unused:
    sys.stderr.write('table keys not in this section: %s\n' % ' '.join(sorted(unused)))
    sys.exit(1)

with open(out_path, 'w', encoding='utf-8') as out:
    for i, zh in rows:
        out.write('%s\t%s\n' % (i, zh))
print('fill %s %s: %d of %d units' % (book, section, len(rows), len(draft['units'])))
