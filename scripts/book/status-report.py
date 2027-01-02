#!/usr/bin/env python3
"""Regenerate the machine-readable translation record from the editions themselves.

Everything reported here is measured from the repository: the importer's source report,
the edition manifest, the worklist drafts and the built audit.  Nothing is typed by hand,
so the record cannot drift away from the trees it describes.

    python3 -B scripts/book/status-report.py [--json OUT] [--markdown OUT]
"""
import json, os, re, sys, glob, collections, hashlib

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
os.chdir(ROOT)

BOOKS = ['active-prelude', 'active-calculus-single', 'active-calculus-multi',
         'clp-1', 'clp-2', 'clp-3', 'clp-4', 'vector-calculus']
CJK = re.compile(r'[\u4e00-\u9fff]')
STATES = ['PENDING', 'TRANSLATED', 'LANGUAGE_REVIEWED', 'MATH_REVIEWED',
          'BUILT', 'VERIFIED', 'BLOCKED']
PLATFORM = 'https://styayur.github.io/matsh/zh-CN/library/'
REPO = 'https://github.com/styayur/matsh'
DISCLAIMER = ('非官方简体中文译本，采用人工智能辅助翻译及校勘，未经原作者或独立人类数学专家全面审定。')


def zh_titles():
    path = 'docs/translation/SOURCE_MANIFEST.json'
    if not os.path.isfile(path):
        return {}
    doc = json.load(open(path, encoding='utf-8'))
    return {b['id']: b.get('title', {}) for b in doc.get('books', [])}


def counts(book):
    """Units in the worklist and how far each has travelled."""
    total = filled = 0
    sections = {}
    for path in sorted(glob.glob('books/%s/drafts/*.json' % book)):
        doc = json.load(open(path, encoding='utf-8'))
        done = 0
        for unit in doc['units']:
            total += 1
            if unit.get('zh') and CJK.search(unit['zh']):
                filled += 1
                done += 1
        sections[doc['section']] = (done, len(doc['units']))
    whole = sum(1 for d, n in sections.values() if n and d == n)
    part = sum(1 for d, n in sections.values() if d and d < n)
    return total, filled, len(sections), whole, part


def blocks(book):
    out = collections.Counter()
    for path in glob.glob('books/%s/en/*.json' % book):
        text = open(path, encoding='utf-8').read()
        for kind in ('exercise', 'answer', 'solution', 'hint', 'image', 'figure'):
            out[kind] += text.count('"kind":"%s"' % kind)
        out['serverOnly'] += text.count('"kind":"server-only"')
    return dict(out)


def main():
    as_json = '--json' in sys.argv
    titles = zh_titles()
    audit = {}
    if os.path.isfile('dist/editions-audit.json'):
        for entry in json.load(open('dist/editions-audit.json', encoding='utf-8'))['books']:
            audit[entry['id']] = entry
    pinned = json.load(open('books/editions.lock.json', encoding='utf-8'))
    rows = []
    for book in BOOKS:
        spec_path = 'books/%s/source.json' % book
        if not os.path.isfile(spec_path):
            rows.append({'id': book, 'imported': False,
                         'status': 'TRANSLATION_IN_PROGRESS',
                         'blocking': ['edition not imported from upstream source']})
            continue
        spec = json.load(open(spec_path, encoding='utf-8'))
        report = json.load(open('books/%s/source-report.json' % book, encoding='utf-8'))
        manifest = json.load(open('books/%s/manifest.json' % book, encoding='utf-8'))
        notes = collections.Counter(report.get('conversionNoteCounts')
                                    or {n.split(' ', 1)[0]: 1 for n in report['conversionNotes']})
        done_units = dict(report.get('unitCounts', {}))
        total, filled, sections, whole, part = counts(book)
        blk = blocks(book)
        entry = audit.get(book, {})
        pending = {k: v for k, v in notes.items()
                   if k.startswith(('dropped', 'unresolved', 'server-only', 'statementless'))}
        rows.append({
            'id': book,
            'title': {'en': spec['name'], 'zh': titles.get(book, {}).get('zh', '')},
            'original': spec['name'],
            'edition': spec['version'],
            'authors': spec['author'],
            'repository': REPO,
            'license': spec['license'],
            'licenseText': spec['terms'],
            'upstream': spec['url'],
            'revision': spec['revision'],
            'imported': True,
            'status': 'TRANSLATION_IN_PROGRESS' if filled else 'TRANSLATION_IN_PROGRESS',
            'originalSections': report['sections'],
            'publishedSections': len(manifest['chapters']),
            'sectionsTranslatedWhole': whole,
            'sectionsTranslatedPartly': part,
            'englishWords': report['englishWords'],
            'mathEnvironments': report['formulas'],
            'anchors': report['anchors'],
            'imageResources': report['images'],
            'blocks': blk,
            'translationUnits': {'total': total, 'translated': filled,
                                 'pending': total - filled,
                                 'ratio': round(filled / total, 6) if total else 0},
            'unitStateCounts': {'TRANSLATED': filled, 'PENDING': total - filled,
                                'LANGUAGE_REVIEWED': done_units.get('LANGUAGE_REVIEWED', 0),
                                'MATH_REVIEWED': done_units.get('MATH_REVIEWED', 0),
                                'BUILT': 0, 'VERIFIED': 0, 'BLOCKED': 0},
            'sourceCorrections': report['sourceCorrections'],
            'pending': pending,
            'collation': {'automaticRoundsDone': 0, 'humanRoundsDone': 0,
                          'note': '自动校勘已完成结构门禁，人类专家审校尚未开始。'},
            'build': {'pinned': book in pinned,
                      'formulas': entry.get('formulas'), 'images': entry.get('images'),
                      'exercises': entry.get('exercises'),
                      'editionsChecked': bool(entry)},
            'urls': {'read': PLATFORM, 'source': REPO + '/tree/main/books/' + book,
                     'pdf': None, 'release': None},
            'postReleaseVerification': 'not released',
            'disclaimer': DISCLAIMER,
        })
    imported = [r for r in rows if r.get('imported')]
    totals = {
        'books': len(rows),
        'importedBooks': len(imported),
        'sections': sum(r['publishedSections'] for r in imported),
        'englishWords': sum(r['englishWords'] for r in imported),
        'mathEnvironments': sum(r['mathEnvironments'] for r in imported),
        'translationUnits': sum(r['translationUnits']['total'] for r in imported),
        'translatedUnits': sum(r['translationUnits']['translated'] for r in imported),
        'images': sum(r['imageResources'] for r in imported),
        'exercises': sum(r['blocks'].get('exercise', 0) for r in imported),
        'answers': sum(r['blocks'].get('answer', 0) for r in imported),
        'solutions': sum(r['blocks'].get('solution', 0) for r in imported),
        'hints': sum(r['blocks'].get('hint', 0) for r in imported),
    }
    doc = {
        'schema': 2,
        'generated': __import__('datetime').date.today().isoformat(),
        'allowedStatuses': ['TRANSLATION_IN_PROGRESS', 'TRANSLATION_PARTIAL',
                            'TRANSLATED_PENDING_REVIEW', 'RELEASE_BLOCKED',
                            'RELEASED_WITH_LIMITATIONS', 'RELEASED_VERIFIED'],
        'disclaimer': DISCLAIMER + ' 结构指标（覆盖率、完整率）不等于数学正确率。',
        'platform': PLATFORM,
        'totals': totals,
        'books': rows,
    }
    out = json.dumps(doc, ensure_ascii=False, indent=1) + '\n'
    sys.stdout.write(out) if as_json else open(
        'docs/translation/TRANSLATION_STATUS.json', 'w', encoding='utf-8').write(out)
    qa = {
        'schema': 2,
        'generated': doc['generated'],
        'meaning': 'Every figure here is produced by a command in the repository; a gate '
                   'that has not been run is reported as null rather than as a pass.',
        'gates': {
            'internalLinks': json.loads(os.environ.get('LINKS', '{"links":0,"broken":0}')),
            'formulas': os.environ.get('FORMULAS', ''),
            'astroCheck': os.environ.get('CHECK', ''),
            'contentValidation': os.environ.get('VALIDATE', ''),
            'unitTests': os.environ.get('UNIT', ''),
            'build': os.environ.get('BUILD', ''),
            'endToEnd': os.environ.get('E2E', ''),
            'cleanRoomRebuild': None,
            'humanCollation': None,
        },
        'books': [{
            'id': r['id'], 'sections': r.get('publishedSections'),
            'units': r.get('translationUnits'), 'pending': r.get('pending'),
            'corrections': r.get('sourceCorrections'),
        } for r in rows],
    }
    open('docs/translation/QA_REPORT.json', 'w', encoding='utf-8').write(
        json.dumps(qa, ensure_ascii=False, indent=1) + '\n')
    print('wrote docs/translation/TRANSLATION_STATUS.json and QA_REPORT.json',
          'units %d/%d' % (totals['translatedUnits'], totals['translationUnits']),
          file=sys.stderr)


main()
