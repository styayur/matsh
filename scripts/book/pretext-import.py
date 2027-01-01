#!/usr/bin/env python3
"""Import a PreTeXt textbook into the Matsh constrained node tree.

  python3 scripts/book/pretext-import.py books/<id>/source.json [--write]

books/<id>/source.json pins the upstream revision and says where the flattened
book is cut into reading sections.  With --write it emits:

  books/<id>/manifest.json      book record consumed by src/library/editions.ts
  books/<id>/en/<key>.json      original node tree, one per reading section
  books/<id>/source-report.json measured totals (words, formulas, anchors)
"""
import json, os, re, sys, hashlib
import xml.etree.ElementTree as ET

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from pretext import Converter, parse, flatten, collect_ids, katexify, XID, DROP
from texrender import Renderer

HERE = os.path.abspath('.')
WORDS = re.compile(r"[A-Za-z][A-Za-z'\-]*")


def key_for(raw):
    return re.sub(r'[^a-z0-9]+', '-', raw.lower()).strip('-') or 'x'


def sid(el):
    return el.get(XID) or el.get('id') or ''


def title_of(el):
    for c in list(el):
        if c.tag == 'title':
            return re.sub(r'\s+', ' ', ''.join(c.itertext())).strip()
    return ''


def unique(base, seen):
    k, i = base, 2
    while k in seen:
        k = '%s-%d' % (base, i)
        i += 1
    seen.add(k)
    return k


PARTS = ('section', 'exercises', 'worksheet', 'answersandhints', 'solutions',
         'appendix')
TOPS = ('chapter', 'frontmatter', 'appendix', 'part', 'section', 'exercises',
        'answersandhints', 'objectives', 'backmatter')


def pages_of(chapter_el, chapter_key, seen):
    """Cut one chapter into reading sections; keep the chapter head separate.

    PreTeXt puts <objectives> and <introduction> on the chapter's own page and
    gives every other part its own, so the split follows that rather than
    inventing a page for a chapter summary."""
    NONPAGE = DROP | {'index', 'colophon'}
    # A generated index, a colophon or a discarded element is no page to publish.
    kids = [c for c in list(chapter_el) if c.tag not in NONPAGE]
    parts = [c for c in kids if c.tag in PARTS]
    if not parts:
        return [(chapter_key, chapter_el)]
    # A division with no prose of its own is one page upstream: an exercise set
    # stays with the heading it belongs to instead of leaving a title behind.
    prose = [c for c in kids if c.tag not in PARTS and c.tag != 'title']
    if prose == [] and not any(c.tag in ('section', 'appendix') for c in parts):
        return [(chapter_key, chapter_el)]
    out = []
    head = [c for c in kids if c.tag not in PARTS]
    if head or (chapter_el.text or '').strip():
        shell = ET.Element(chapter_el.tag)
        if sid(chapter_el):
            shell.set(XID, sid(chapter_el))
        for c in head:
            shell.append(c)
        out.append((chapter_key, shell))
    for c in parts:
        # An unlabelled division still needs a stable key: its heading is the best name.
        base = key_for(sid(c) or (title_of(c) or (chapter_key + '-' + c.tag)))
        out.append((unique(base, seen), c))
    return out


def bare(el):
    """True when a division carries nothing but its own heading.

    Active Calculus opens a chapter with a title and no page of prose.  Publishing
    that as a reading page would add an empty section to the shelf, so the heading
    is dropped from the edition and kept in the chapter map instead."""
    if (el.text or '').strip():
        return False
    for c in list(el):
        if c.tag == 'title':
            continue
        if (c.text or '').strip() or list(c) or (c.tail or '').strip():
            return False
    return True


def clean(tree):
    """Drop nodes that ended up empty; keep text leaves and protected nodes."""
    out = []
    for n in tree:
        if isinstance(n, str):
            out.append(n)
            continue
        if n is None or not isinstance(n, list) or len(n) < 2:
            continue
        raw = n[2:]
        kids = [c for c in raw if c is not None]
        if n[0] != 'math':
            kids = clean(kids)
        n[2:] = kids
        has_text = any(isinstance(c, str) and c.strip() for c in kids)
        # A fill-in blank is an empty element by design: it is the hole the student fills in,
        # so it has to survive the sweep that removes nodes which ended up empty.
        protected = n[0] == 'math' or n[0] == 'fillin' or n[1].get('kind') in (
            'image', 'code', 'verbatim', 'server-only', 'fillin')
        if protected or has_text or kids:
            out.append(n)
    return out


def redirect(tree, page, target):
    """Move a link that pointed at a page the edition does not publish."""
    for n in tree:
        if isinstance(n, str):
            continue
        if n[1].get('page') == page:
            n[1]['page'] = target
            n[1].pop('target', None)
        redirect(n[2:], page, target)


PREF = ('svg', 'png', 'jpg', 'jpeg')

# PreTeXt books abbreviate mathematics with LaTeX macros (\ds, \dee, \vr,
# \diff, …) that are expanded by the LaTeX/XSL pipeline but not by KaTeX.  The
# definitions live in the upstream sources, so they are read from there instead
# of being re-typed: the node tree carries them in `macros`, which
# src/library/render-edition.ts passes straight to KaTeX.
DEFN = re.compile(r'\\(?:renewcommand|providecommand|newcommand|DeclareMathOperator)'
                  r'\s*\{?\s*(\\[A-Za-z@]+)\s*\}?\s*\*?\s*(\[[^]]*\])?\s*(\[[^]]*\])?\s*\{')
DEFMACRO = re.compile(r'\\def\s*(\\[A-Za-z@]+)\s*((?:#\d\s*)*)\{')
LATEX_ONLY = re.compile(r'\\(?:hbox|vbox|rlap|llap|oalign|tabskip|cr|par|global|advance'
                        r'|if\b|else\b|fi\b|marginpar|medskip|noindent|leavevmode'
                        r'|mathpalette|newcount|newdimen|edef|xdef|immediate|write'
                        r'|hfill|displaylines|intertext)\b')


def group(text, start):
    """Balanced {...} body beginning at the opening brace."""
    depth, i = 0, start
    while i < len(text):
        if text[i] == '{' and text[i - 1] != '\\':
            depth += 1
        elif text[i] == '}' and text[i - 1] != '\\':
            depth -= 1
            if not depth:
                return text[start + 1:i], i + 1
        i += 1
    return None, start


def macros_from(spec, here):
    out = {}
    for rel in spec.get('macroFiles', []):
        path = os.path.join(here, rel)
        if not os.path.isfile(path):
            print('%s: missing macro file %s' % (spec['id'], rel))
            continue
        text = open(path, encoding='utf-8', errors='replace').read()
        # A commented-out old definition must not shadow the live one.
        text = re.sub(r'(?<!\\)%.*', '', text, flags=re.M)
        for m in DEFN.finditer(text):
            body, _ = group(text, m.end() - 1)
            if body is None or m.group(3):        # an optional argument: KaTeX cannot
                continue
            name = m.group(1)
            if name in out and 'renew' not in m.group(0):
                continue
            # \hfil is a TeX line-filler with no KaTeX meaning; \mathchoice cannot
            # be parsed inside a KaTeX macro at all, so keep the display branch.
            body = re.sub(r'#(\d)', r'#\1', body).replace('\\hfil', '').replace('\\relax', '')
            out[name] = re.sub(r'\s+', ' ', katexify(body)).strip()
        for m in DEFMACRO.finditer(text):
            body, _ = group(text, m.end() - 1)
            if body is None or '#' in (m.group(2) or ''):
                continue
            out.setdefault(m.group(1), re.sub(r'\s+', ' ', katexify(body)).strip())
    dropped = [k for k, v in out.items() if LATEX_ONLY.search(v)]
    for k in dropped:
        del out[k]
    for k, v in spec.get('macros', {}).items():
        out[k if k.startswith('\\') else '\\' + k] = v
    for k in list(out):
        out[k] = out[k].strip()
    return out, len(dropped)


def image_index(spec, here):
    out = {}
    for d in spec.get('assetDirs', []):
        base = os.path.join(here, d)
        if not os.path.isdir(base):
            continue
        for dirpath, _dn, fns in os.walk(base):
            for fn in fns:
                stem, ext = os.path.splitext(fn)
                ext = ext.lower().lstrip('.')
                if ext not in PREF:
                    continue
                cur = out.get(stem)
                if cur is None or PREF.index(ext) < PREF.index(
                        os.path.splitext(cur)[1].lower().lstrip('.')):
                    out[stem] = os.path.join(dirpath, fn)
    return out


PREAMBLE_XML = re.compile(r'<latex-image-preamble>(.*?)</latex-image-preamble>', re.S)
XML_COMMENT = re.compile(r'<!--.*?-->', re.S)


def preamble_text(path):
    """The TeX a book declares for its own <latex-image> figures.

    PreTeXt keeps it in a <latex-image-preamble> element, either in a file of its own
    or inside the book information; the comments around it are XML markup, not TeX, and
    the entities inside it are the XML ones, so > and & reach LaTeX as characters."""
    with open(path, encoding='utf-8', errors='replace') as fh:
        raw = fh.read()
    m = PREAMBLE_XML.search(raw)
    if not m:
        raw = raw
    else:
        raw = XML_COMMENT.sub('', m.group(1))
    for ent, ch in (('&#x9;', '\t'), ('&#9;', '\t'), ('&lt;', '<'), ('&gt;', '>'),
                    ('&quot;', '"'), ('&apos;', "'"), ('&amp;', '&')):
        raw = raw.replace(ent, ch)
    return raw


def headings_only(tree):
    """True when a converted page carries nothing but headings.

    Active Calculus' project and preview pages hold only WeBWorK problems, which need
    the publisher's server: after the dynamic content is dropped, what would print is
    the page's own title and nothing else.  Such a page is left out of the edition and
    recorded, and its references are moved to the page that follows it."""
    for n in tree:
        if isinstance(n, str):
            if n.strip():
                return False
            continue
        tag, attr = n[0], n[1]
        # A heading, an 'Exercise' label or the notice that a statement is online-only is
        # not something a reader can read, so none of them keep a page in the edition.
        if attr.get('kind') in ('heading', 'label', 'server-only', 'caption'):
            continue
        if tag in ('math', 'img'):
            return False
        if tag in ('h1', 'h2', 'h3', 'h4', 'h5', 'h6'):
            continue
        if headings_only(n[2:]):
            continue
        return False
    return True


def tex_renderer(spec, here):
    """A compiler for figures the book gives as TeX source rather than as files."""
    cfg = spec.get('texFigures')
    if not cfg:
        return None
    pre = cfg.get('preamble', '')
    if cfg.get('preambleFile'):
        pre += preamble_text(os.path.join(here, cfg['preambleFile'])) + '\n'
    return Renderer(cache=os.path.join(here, cfg.get('cache', '.cache/texfigures')),
                    preamble=pre,
                    paths=[os.path.join(here, p) for p in cfg.get('paths', [])],
                    style_files=[os.path.join(here, p)
                                 for p in cfg.get('styleFiles', [])],
                    packages=cfg.get('packages'),
                    libraries=cfg.get('libraries'),
                    timeout=cfg.get('timeout', 120))


def measure(tree):
    words = formulas = nodes = 0
    stack = list(tree)
    while stack:
        n = stack.pop()
        if isinstance(n, str):
            words += len(WORDS.findall(n))
            continue
        nodes += 1
        if n[0] == 'math':
            formulas += 1
        stack.extend(n[2:])
    return words, formulas, nodes


def main():
    spec_path = sys.argv[1]
    write = '--write' in sys.argv
    spec = json.load(open(spec_path, encoding='utf-8'))
    book = spec['id']
    src = os.path.join(HERE, spec['sourceDir'])
    root = parse(os.path.join(src, spec['main']))
    flatten(root, src)
    if root.tag in ('pretext', 'doc'):
        inner = root.find('book') if root.find('book') is not None else root
        for c in list(inner):
            root.append(c)
    skip = set(spec.get('skip', []))

    pages, seen = [], set()
    groups, folded = [], {}
    for el in [c for c in list(root) if c.tag in TOPS]:
        base = key_for(sid(el) or (el.tag + '-' + str(len(pages))))
        if base in skip:
            continue
        ck = unique(base, seen)
        is_chapter = el.tag in ('chapter', 'frontmatter', 'appendix', 'part',
                                'backmatter')
        groups.append({'key': ck, 'tag': el.tag, 'title': title_of(el),
                       'chapter': is_chapter})
        if is_chapter:
            cut = pages_of(el, ck, seen)
            head = next((p for p in cut if p[0] == ck), None)
            if head and bare(head[1]):
                cut.remove(head)
                if sid(el):
                    folded[sid(el)] = cut[0][0] if cut else None
            pages.extend(cut)
        else:
            pages.append((ck, el))

    index = {}
    for k, el in pages:
        collect_ids(el, k, index)
        # The reading page IS its own section, so a reference to the section that opens
        # the page has no anchor to point at: it lands on the page.  Leaving the anchor
        # in place would ask the reader for an element the page never prints.
        own = sid(el)
        if own:
            index[own] = {'page': k}
    # A dropped chapter heading still has to answer the references made to it.
    for ref, page in folded.items():
        if page:
            index[ref] = {'page': page}

    images = image_index(spec, HERE)
    print('%s: %d drawable assets indexed' % (book, len(images)))
    macros, dropped = macros_from(spec, HERE)
    print('%s: %d math macros loaded from upstream, %d LaTeX-only definitions skipped'
          % (book, len(macros), dropped))
    resources = {}
    figures = tex_renderer(spec, HERE)
    if figures:
        print('%s: compiling TeX-source figures with the book preamble' % book)
    chapters, notes, repairs, records = [], [], [], []
    tw = tm = ta = 0
    for k, el in pages:
        conv = Converter(book, k, resources)
        conv.root_dir = src
        conv.index = index
        conv.page = k
        conv.images = images
        conv.out_dir = spec.get('outDir', 'public/texts')
        conv.image_license = spec['license']
        conv.tex_fix = [(p, r) for p, r in spec.get('texFix', [])]
        conv.tex_render = figures
        tree = []
        for i, c in enumerate(list(el)):
            node = conv.node(c, {'depth': 1}, i)
            if node is not None:
                tree.append(node)
        tree = clean(tree)
        title = title_of(el) or ' '.join(
            re.sub(r'\s+', ' ', ''.join(t.itertext())).strip()
            for t in el.findall('title')[:1]) or k
        if not tree:
            notes.append(['empty-page', k])
            notes.extend(conv.notes)
            continue
        if headings_only(tree):
            # Active Calculus' project pages hold only WeBWorK problems, which need the
            # publisher's server.  A section that would print nothing but its own
            # heading is recorded here and left out of the edition.
            notes.append(['heading-only-page', k])
            notes.extend(conv.notes)
            continue
        words, formulas, nodes = measure(tree)
        anchors = len(conv.ids)
        tw += words
        tm += formulas
        ta += anchors
        records.append({'id': k, 'title': title, 'anchors': anchors,
                        'words': words, 'formulas': formulas,
                        'doc': {'tree': tree, 'macros': macros,
                                'changes': conv.changes,
                                'resources': sorted(resources)}})
        notes.extend(conv.notes)
        repairs.extend(conv.changes)

    # A reference may point at a page the edition leaves out; it is moved to the
    # page that follows it, so no internal link goes nowhere.
    kept = [r['id'] for r in records]
    order = [k for k, _ in pages]
    for i, k in enumerate(order):
        if k in kept:
            continue
        target = next((x for x in order[i + 1:] if x in kept), None) or \
            next((x for x in reversed(order[:i]) if x in kept), None)
        if not target:
            continue
        for ent in index.values():
            if ent.get('page') == k:
                ent['page'] = target
                ent.pop('anchor', None)
        for r in records:
            redirect(r['doc']['tree'], k, target)

    for r in records:
        raw = json.dumps(r['doc'], ensure_ascii=False, separators=(',', ':'))
        digest = hashlib.sha256(raw.encode()).hexdigest()
        chapters.append({'id': r['id'], 'file': 'en/%s.json' % r['id'],
                         'upstream': digest, 'title': r['title'], 'digest': digest,
                         'anchors': r['anchors'], 'words': r['words'],
                         'formulas': r['formulas']})
        if write:
            os.makedirs('books/%s/en' % book, exist_ok=True)
            open('books/%s/en/%s.json' % (book, r['id']), 'w',
                 encoding='utf-8').write(raw)

    manifest = {'schema': 2, 'id': book, 'course': spec.get('course', 'calculus'),
                'name': spec['name'], 'version': spec['version'],
                'author': spec['author'], 'license': spec['license'],
                'terms': spec['terms'], 'notice': spec['notice'],
                'url': spec['url'], 'revision': spec['revision'],
                'original': 'en', 'chapters': chapters, 'resources': resources}
    kinds = {}
    for a, b in notes:
        kinds[a] = kinds.get(a, 0) + 1
    print('%s: sections=%d words=%d formulas=%d anchors=%d resources=%d notes=%s' %
          (book, len(chapters), tw, tm, ta, len(resources),
           json.dumps(kinds, sort_keys=True)))
    if not write:
        return
    os.makedirs('books/%s' % book, exist_ok=True)
    json.dump(manifest, open('books/%s/manifest.json' % book, 'w', encoding='utf-8'),
              ensure_ascii=False, indent=1)
    json.dump({'id': book, 'upstream': spec['url'], 'revision': spec['revision'],
               'sections': len(chapters), 'englishWords': tw, 'formulas': tm,
               'anchors': ta, 'images': len(resources), 'macros': len(macros),
               'sourceCorrections': len(repairs),
               # conversionNotes is a sorted sample capped for readability; the counts
               # are what the progress record must report, otherwise a residual class
               # with hundreds of occurrences looks like a single note.
               'conversionNoteCounts': dict(sorted(kinds.items())),
               'conversionNotes': sorted(set('%s %s' % (a, b) for a, b in notes))[:40],
               'groupTitles': groups,
               'foldedHeadings': dict(sorted(folded.items()))},
              open('books/%s/source-report.json' % book, 'w', encoding='utf-8'),
              ensure_ascii=False, indent=1)


if __name__ == '__main__':
    main()
