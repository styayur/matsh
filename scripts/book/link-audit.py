#!/usr/bin/env python3
"""Audit every internal reference of an edition against the anchors it publishes.

The edition stores a cross-reference as {"page": ..., "target": ...}; the reader turns
that into a URL fragment.  This checks, without building, that each referenced page is in
the section list and that each referenced anchor is an element the page really prints —
the same rule scripts/book/verify-editions.mjs applies to the built HTML, run against the
source trees so a broken reference is found before a build is paid for.

    python3 -B scripts/book/link-audit.py [book ...]
"""
import json, os, sys, glob, collections

os.chdir(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
BOOKS = sys.argv[1:] or sorted(os.path.basename(d) for d in glob.glob('books/*')
                               if os.path.isfile(os.path.join(d, 'manifest.json')))


def page_ids(path):
    doc = json.load(open(path, encoding='utf-8'))
    ids, stack = set(), list(doc['tree'])
    while stack:
        node = stack.pop()
        if isinstance(node, str):
            continue
        if node[1].get('id'):
            ids.add(node[1]['id'])
        stack.extend(node[2:])
    return ids


def main():
    links = broken = missing = 0
    bad, miss = collections.Counter(), collections.Counter()
    for book in BOOKS:
        manifest = json.load(open('books/%s/manifest.json' % book, encoding='utf-8'))
        # Editions imported from HTML carry no node tree to check.
        chapters = [c for c in manifest['chapters']
                    if c['file'].endswith('.json')
                    and os.path.isfile('books/%s/%s' % (book, c['file']))]
        pages = {c['id']: page_ids('books/%s/%s' % (book, c['file'])) for c in chapters}
        for chapter in chapters:
            doc = json.load(open('books/%s/%s' % (book, chapter['file']), encoding='utf-8'))
            stack = list(doc['tree'])
            while stack:
                node = stack.pop()
                if isinstance(node, str):
                    continue
                attr = node[1]
                if attr.get('page'):
                    links += 1
                    target, dest = attr.get('target'), attr['page']
                    if dest not in pages:
                        missing += 1
                        miss[(book, chapter['id'], dest)] += 1
                    elif target and target not in pages[dest]:
                        broken += 1
                        bad[(book, chapter['id'], dest, target)] += 1
                stack.extend(node[2:])
    result = {'books': len(BOOKS), 'links': links, 'brokenTargets': broken,
              'missingPages': missing}
    print(json.dumps(result, ensure_ascii=False))
    for key, count in list(bad.items())[:20]:
        print('  broken target', key, count)
    for key, count in list(miss.items())[:20]:
        print('  missing page', key, count)
    return 1 if broken or missing else 0


sys.exit(main())
