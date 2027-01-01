#!/usr/bin/env python3
"""PreTeXt -> Matsh constrained node tree.

Produces the `Content` shape validated by src/library/editions.ts:
  {tree, macros, changes, resources, anchors}

Only text leaves are ever edited by a translation; every anchor, math node,
image reference and code node keeps its identity so that editions.ts can
assert structural alignment between the original and the Chinese edition.
"""
import re, os, json, hashlib, sys
import xml.etree.ElementTree as ET

XI = '{http://www.w3.org/2001/XInclude}'
XID = '{http://www.w3.org/XML/1998/namespace}id'

# ---- TeX normalisation for KaTeX ------------------------------------------
# The books are written for a LaTeX/XSLT pipeline.  A handful of constructs
# there have no KaTeX counterpart; they are rewritten here so that the Chinese
# edition renders exactly the mathematics the original intends, and each rewrite
# is listed in the book's ERRATA.md.

COLOUR = {'red': (255, 0, 0), 'blue': (0, 0, 255), 'orange': (255, 165, 0),
          'green': (0, 128, 0), 'black': (0, 0, 0), 'white': (255, 255, 255),
          'purple': (128, 0, 128), 'brown': (165, 42, 42), 'cyan': (0, 255, 255),
          'magenta': (255, 0, 255), 'gray': (128, 128, 128), 'grey': (128, 128, 128),
          'yellow': (255, 255, 0), 'darkred': (139, 0, 0), 'navyblue': (0, 0, 128),
          'lightgray': (211, 211, 211), 'lightgrey': (211, 211, 211)}


def mixed(spec):
    """xcolor's `orange!40!black` (40 % black in orange) as a KaTeX hex.

    A bare `red!20` is the usual LaTeX shorthand for 20 % red in white."""
    parts = [p.strip() for p in spec.split('!')]
    if len(parts) == 1:
        return None
    base = COLOUR.get(parts[0].lower())
    if base is None:
        return None
    for i in range(1, len(parts), 2):
        if i + 1 < len(parts):
            tone = COLOUR.get(parts[i + 1].lower())
        else:                                   # `red!20` = red on white
            tone, i = (255, 255, 255), i + 1
        if tone is None:
            return None
        try:
            share = float(parts[i]) / 100.0
        except ValueError:
            share = 0.5
        base = tuple(round(a * (1 - share) + b * share) for a, b in zip(base, tone))
    return '#%02x%02x%02x' % base


def colours(tex):
    def swap(m):
        hexed = mixed(m.group(2))
        return m.group(1) + '{' + (hexed or m.group(2)) + '}' if hexed else m.group(0)
    return re.sub(r'(\\(?:text)?color\s*)\{([^{}]*![^{}]*)\}', swap, tex)


ROOT = re.compile(r'(?<!\\)\\root(?![A-Za-z])')
BUILDREL = re.compile(r'(?<!\\)\\buildrel(?![A-Za-z])')
TOKEN = re.compile(r'(\\[A-Za-z]+|[^\s{}\\])')


def argument(text, i):
    """One LaTeX argument at i: a braced group of any depth, or a single token."""
    while i < len(text) and text[i] in ' \t':
        i += 1
    body, j = _group(text, i)
    if body is not None:
        return body, j
    m = TOKEN.match(text, i)
    return (m.group(1), m.end()) if m else (None, i)


def roots(tex):
    r"""\root <n> \of <x> is a plain-TeX idiom; KaTeX wants \sqrt[n]{x}.

    CLP writes \root{n}\of{\bigg|\frac{(-3)^n\sqrt{n+1}}{2n+3}x^n\bigg|}, so the
    operands are scanned rather than matched at a fixed brace depth."""
    out, i = [], 0
    while True:
        m = ROOT.search(tex, i)
        if not m:
            out.append(tex[i:])
            return ''.join(out)
        index, j = argument(tex, m.end())
        k = re.match(r'\s*\\of(?![A-Za-z])', tex[j:])
        value = None
        if index is not None and k:
            value, j = argument(tex, j + k.end())
        if value is None:
            out.append(tex[i:m.end()])
            i = m.end()
            continue
        out.append(tex[i:m.start()] + '\\sqrt[%s]{%s}' % (index.strip('{}'), value))
        i = j


SWITCH = {'rm': '\\mathrm', 'bf': '\\mathbf', 'it': '\\mathit', 'cal': '\\mathcal',
          'tt': '\\mathtt', 'sf': '\\mathsf', 'mit': '\\mathit', 'bfm': '\\mathbf'}


def fontswitch(label):
    r"""A TeX font switch (`\rm`, `\bf`) has no KaTeX meaning; `{\rm proj}` is `\mathrm{proj}`."""
    m = re.match(r'\\(rm|bf|it|cal|tt|sf|mit|bfm)(?![A-Za-z])\s*(.+)$', label, re.S)
    return SWITCH[m.group(1)] + '{' + m.group(2).strip() + '}' if m else label


def buildrels(tex):
    r"""\buildrel A \over B stacks A above B, which KaTeX reads as \genfrac.

    The label is free text (`\buildrel 1,2 \over =`, `\buildrel\rm#1\over=`,
    `\buildrel\triangle\over\sim`), so it runs up to the \over rather than being
    read as one argument."""
    over = re.compile(r'(?<!\\)\\over(?![A-Za-z])')
    out, i = [], 0
    while True:
        m = BUILDREL.search(tex, i)
        if not m:
            out.append(tex[i:])
            return ''.join(out)
        g = over.search(tex, m.end())
        below = None
        if g:
            below, j = argument(tex, g.end())
        if below is None:
            out.append(tex[i:m.end()])
            i = m.end()
            continue
        out.append(tex[i:m.start()] +
                   '\\mathrel{\\genfrac{}{}{0pt}{}{%s}{%s}}'
                   % (fontswitch(tex[m.end():g.start()].strip()), below))
        i = j


def _group(text, i):
    """The balanced {...} body starting at i, and the index just after it."""
    if i >= len(text) or text[i] != '{':
        return None, i
    depth, j = 0, i
    while j < len(text):
        depth += text[j] == '{'
        depth -= text[j] == '}'
        j += 1
        if not depth:
            return text[i + 1:j - 1], j
    return None, i


def squeeze(tex, command='mathchoice'):
    """Reduce `\\command{A}{B}…` to `{A}`.

    KaTeX parses \\mathchoice only outside a macro body, and an HTML reader needs
    a single style, so the display branch is kept; \\html@mathml already carries
    the HTML branch first."""
    pat = re.compile(r'(?<!\\)\\' + command + r'\s*')
    out, i = [], 0
    while True:
        m = pat.search(tex, i)
        if not m:
            out.append(tex[i:])
            return ''.join(out)
        out.append(tex[i:m.start()])
        first, j = _group(tex, m.end())
        if first is None:
            out.append(m.group(0))
            i = m.end()
            continue
        while True:                                  # drop the remaining branches
            g, k = _group(tex, j)
            if g is None or k == j:
                break
            j = k
        out.append('{' + first + '}')
        i = j


BOXED = re.compile(r'(?<!\\)\\(?:text|textrm|textbf|textit|textsf|texttt|textrm|mbox|hbox'
                   r'|fbox|framebox|boxed)\s*(?=\{)')


def comments(tex):
    r"""Remove TeX line comments without eating the percent signs a book prints.

    Outside a text group a bare % runs to the end of its source line, so the newlines
    must still be there when this runs.  Inside \text{} and \fbox{} a bare % is a
    unit (0.01%, 5%) and survives as \%.  Upstream writes both."""
    mark = re.compile(r'(?<!\\)%')
    out, i, n = [], 0, len(tex)
    while i < n:
        m = BOXED.match(tex, i)
        if m:
            body, j = _group(tex, m.end())
            if body is None:
                out.append(tex[i])
                i += 1
                continue
            out.append(tex[i:m.end()] + '{'
                       + re.sub(r'(?<!\\)%', r'\%', body) + '}')
            i = j
            continue
        hit = mark.search(tex, i)
        if hit is None:
            out.append(tex[i:])
            break
        box = BOXED.search(tex, i, hit.start())
        if box:                              # a box starts before this comment
            out.append(tex[i:box.start()])
            i = box.start()
            continue
        out.append(tex[i:hit.start()])
        e = tex.find('\n', hit.start())
        i = n if e < 0 else e                 # the newline ends the comment
    return ''.join(out)


def hoist(tex):
    r"""CLP and Active Calculus write mathematics inside `\text{}` and `\fbox{}`.

    KaTeX reads those groups as prose: a `$…$` pair inside them is typeset, so it may
    stay, but a bare `\log` or a `\gt` must be lifted out of the prose run, and a
    `\fbox{x \gt 0}` must be given its delimiters."""
    textish = re.compile(r'(?<!\\)\\(?:text|textrm|textbf|textit|mbox|hbox)\s*(?=\{)')
    boxish = re.compile(r'(?<!\\)\\(?:fbox|framebox)\s*(?=\{)')
    # Commands KaTeX is happy to meet inside prose; everything else has to leave.
    KEEP = {'text', 'textrm', 'textbf', 'textit', 'textsf', 'texttt', 'textsc',
            'mbox', 'hbox', 'fbox', 'framebox', 'boxed', 'copyright', 'ldots', 'cdots',
            'dots', 'backslash', 'pounds', 'S', 'P', 'mathllap', 'mathrlap', 'llap',
            'rlap', 'substack'}

    def is_math(content):
        r"""Does a `$…$` run inside a text run hold mathematics, or a money amount?

        KaTeX typesets `$…$` inside `\text{}` as mathematics, so the pair may stay;
        a bare number is Active Calculus writing a price."""
        c = content.strip()
        if not c or re.fullmatch(r'[\d,.]+', c):
            return False
        if re.search(r'\\[A-Za-z@]|[_^{}]', c):
            return True
        return not re.search(r'[A-Za-z]{3,}', c)

    def rewrite(pat, handler, source):
        out, i = [], 0
        while True:
            m = pat.search(source, i)
            if not m:
                out.append(source[i:])
                return ''.join(out)
            body, j = _group(source, m.end())
            if body is None:
                out.append(source[i:m.end()])
                i = m.end()
                continue
            out.append(source[i:m.start()])
            out.append(handler(m.group(0), body))
            i = j

    def dollars(body):
        r"""A run of `\$…\$` inside a text run is mathematics only when it actually
        holds mathematics: Active Calculus also writes `\$100` for a sum of money."""
        return re.sub(r'\\\$([^$]*?)\\\$',
                      lambda m: '$' + m.group(1) + '$' if is_math(m.group(1))
                      else m.group(0), body)

    DOLLAR = '\ue000'          # stands for a literal currency sign while splitting

    def gap(text, i):
        while i < len(text) and text[i] in ' \t':
            i += 1
        return i

    FRACISH = ('frac', 'dfrac', 'tfrac', 'cfrac', 'binom', 'dbinom', 'genfrac',
               'cosec', 'pdiff')

    def span(body, i):
        r"""One piece of mathematics at i: a command, its braced arguments, a sub- or
        superscript, and a plain operand (`\log x`, `\sin(2t)`, `\dee{x}`)."""
        m = re.match(r'\\([A-Za-z]+)', body[i:])
        if not m or m.group(1) in KEEP:
            return None
        j = i + len(m.group(0))
        # TeX takes an unbraced argument as one token: CLP writes \dfrac15 for 1/5,
        # and lifting only the `1` out of the prose would leave \dfrac underfed.
        for _ in range(2 if m.group(1) in FRACISH else 0):
            g, k = _group(body, j)
            if g is not None:
                j = k
            elif j < len(body) and body[j] not in ' \t':
                j += 1
            else:
                break
        while True:
            k = gap(body, j)
            g, k = _group(body, k)
            if g is None:
                break
            j = k
        for pat in (r'\s*[_^]\{[^{}]*\}', r'\s*[_^][A-Za-z0-9]',
                    r'\s*\([^()]*\)', r'\s*[A-Za-z0-9]'):
            t = re.match(pat, body[j:])
            if t:
                j += t.end()
                if pat.endswith('[A-Za-z0-9]') or pat.endswith('()'):
                    break
        return (i, j)

    def math_spans(body):
        out, i = [], 0
        while i < len(body):
            if body[i] != '\\':
                i += 1
                continue
            got = span(body, i)
            if got is None:
                i += 1 + (len(re.match(r'\\[A-Za-z]+', body[i:]).group(0)) - 1
                          if re.match(r'\\[A-Za-z]+', body[i:]) else 0)
                continue
            out.append(got)
            i = got[1]
        # A subscript or superscript with no command in front of it (`a_n`, `x^2`) is
        # still mathematics: KaTeX forbids _ and ^ inside \text{}.
        for m in re.finditer(r'[A-Za-z0-9](?:[_^](?:\{[^{}]*\}|\\?[A-Za-z0-9])+)', body):
            if all(m.end() <= a or m.start() >= b for a, b in out):
                out.append((m.start(), m.end()))
        out.sort()
        return out

    def prose(run):
        """One stretch of ordinary words, as KaTeX reads it."""
        run = re.sub(r'\s+', ' ', run).strip()
        return '\\text{%s}' % re.sub(r'(?<!\\)%', r'\%', run) if run else ''

    def runs(body):
        """Split a text run at every piece of mathematics it contains.

        The mathematics is left bare, since the run already sits in KaTeX's
        mathematics mode once it has left `\\text{}`."""
        out, last = [], 0
        for a, b in math_spans(body):
            done = prose(body[last:a])
            if done:
                out.append(done)
            out.append(body[a:b].strip())
            last = b
        done = prose(body[last:])
        if done:
            out.append(done)
        return out

    def from_text(command, body):
        body = dollars(body).replace(r'\$', DOLLAR)
        if '$' not in body:
            if command in ('\\text', '\\mbox', '\\hbox') and math_spans(body):
                return ' '.join(runs(body)).replace(DOLLAR, r'\$')
            return command + '{' + re.sub(r'(?<!\\)%', r'\%',
                                          body.replace(DOLLAR, r'\$')) + '}'
        parts, last = [], 0
        for g in re.finditer(r'\$([^$]*)\$', body):
            pre = re.sub(r'\s+', ' ', body[last:g.start()]).strip()
            if pre:
                parts.append('\\text{%s}' % re.sub(r'(?<!\\)%', r'\%', pre))
            parts.append(g.group(1).strip())
            last = g.end()
        tail = re.sub(r'\s+', ' ', body[last:]).strip()
        if tail:
            parts.append('\\text{%s}' % re.sub(r'(?<!\\)%', r'\%', tail))
        return ' '.join(p for p in parts if p).replace(DOLLAR, r'\$')

    def from_box(command, body):
        body = dollars(body).replace(r'\$', DOLLAR)
        if '$' not in body and math_spans(body):
            command, body = '\\boxed', body.strip()
        return command + '{' + body.replace(DOLLAR, r'\$').replace('%', r'\%') + '}'

    return rewrite(textish, from_text, rewrite(boxish, from_box, tex))


def tags(tex):
    r"""KaTeX numbers a display equation with \tag only once, and only in text mode.

    A worked solution labels several of its rows, and CLP labels them with
    mathematics such as $(E_1)$ or $\dagger$.  Each label therefore becomes an
    inline parenthesised group, which keeps every label visible and readable.
    The dollars of \tag{$*$} have already become \$ by the time this runs."""
    def one(m):
        body = re.sub(r'\\?\$', '', m.group(1)).strip()
        if not body:
            return ''
        body = body.replace(r'\(', '(').replace(r'\)', ')')
        if re.fullmatch(r'\(.*\)', body):            # the author wrote the brackets
            return '\\qquad\\text{%s}' % body if '\\' not in body else \
                   '\\qquad\\text{(}' + body[1:-1] + '\\text{)}'
        keep = '\\text{%s}' % body if re.fullmatch(r'[\sA-Za-z0-9,.\-:;!?]+', body) else body
        return '\\qquad\\text{(}' + keep + '\\text{)}'
    return re.sub(r'(?<!\\)\\tag\s*\{([^{}]*)\}', one, tex)


def katexify(tex):
    """LaTeX constructs the books use that KaTeX cannot read at all."""
    tex = re.sub(r'(?<!\\)\\amp(?![A-Za-z])\s*', '&', tex)
    # TeX's own inline-math delimiters appear inside \tag{} and \text{} in CLP.
    tex = tex.replace(r'\(', '(').replace(r'\)', ')')
    tex = buildrels(roots(tex))
    tex = squeeze(squeeze(tex, 'html@mathml'), 'mathchoice')
    return colours(hoist(tex))


def balance(tex):
    """Repair unbalanced \\left / \\right, which the originals occasionally contain.

    A delimiter command is only recognised when it is a complete token: writing
    `(?![A-Za-z])` after `left|right` keeps `\\rightarrow` from being read as
    `\\right` followed by the delimiter `a`."""
    closer = {'(': ')', '[': ']', '{': '}', '|': '|', '.': '.',
              '\\langle': '\\rangle', '\\lvert': '\\rvert', '\\lVert': '\\rVert',
              '\\lfloor': '\\rfloor', '\\lceil': '\\rceil', '\\lgroup': '\\rgroup',
              '\\lmoustache': '\\rmoustache', '\\{': '\\}', '\\}': '\\{',
              '\\|': '\\|', '\\.': '\\.', '\\del': '\\del'}
    pat = re.compile(r'(?<!\\)\\(left|right)(?![A-Za-z])\s*(\\[A-Za-z]+|\\.|\S)')
    out, stack, i, extra = [], [], 0, False
    while True:
        m = pat.search(tex, i)
        if not m:
            out.append(tex[i:])
            break
        out.append(tex[i:m.start()])
        if m.group(1) == 'left':
            stack.append(m.group(2))
            out.append(m.group(0))
        elif stack:
            stack.pop()
            out.append(m.group(0))
        else:                              # a \right whose \left was never written
            extra = True
        i = m.end()
    if stack:                              # a \left whose \right the source dropped
        out.append(''.join('\\right' + closer.get(d, '.') for d in reversed(stack)))
    return ''.join(out)


def normalise(tex):
    """KaTeX-compatible form of one PreTeXt math element."""
    # Active Calculus writes currency inside mathematics: a plain $ is a dollar sign
    # to KaTeX, while the \$ of \hbox{…\$…\$…} is a real delimiter that hoist() reads.
    tex = tex.strip()
    tex = re.sub(r'(?<!\\)\$', r'\\$', tex)
    tex = katexify(tex)
    tex = tags(tex)
    tex = tex.strip()
    # A source line that ended with a bare backslash leaves an open control space.
    # Cutting one such tail can uncover another, so the sweep repeats.
    while True:
        tex = tex.rstrip()
        run = re.search(r'\\+$', tex)
        if not run or len(run.group(0)) % 2 == 0:
            break
        tex = tex[:run.start()]
    return balance(tex).strip()

TEXT_PARENTS = {'m', 'md', 'me', 'texmath'}
DROP = {'idx', 'imageinfo', 'recommendations', 'editor', 'version', 'project',
        'publisher', 'isbn', 'webwork', 'annotation', 'inlinemedia', 'slate',
        'precon', 'usages', 'prerequisites', 'notation', 'learning-objectives',
        'comment', 'todo', 'hiddennotes', 'metadata', 'dc', 'cross-references'}
# An empty <webwork/> in running text names the exercise system rather than embedding a
# problem: Active Calculus writes "answers to all non-<webwork/> exercises".
NOMEN = {'webwork': 'WeBWorK'}
# PreTeXt writes punctuation as empty elements.  They carry no child and no text, so the
# generic container branch returns None and the punctuation silently vanishes from the
# reader page - Active Calculus loses "is too large <mdash/> the local linearization
# overshoots", CLP loses "Section<nbsp/><xref .../>".  Emit the character as running text
# so it lands inside the translation unit instead of becoming a marker slot.
TYPO = {'mdash': '—', 'ndash': '–', 'ellipsis': '…', 'nbsp': ' ',
        'lq': '“', 'rq': '”', 'shortrule': '—'}
# Elements whose *content* is verbatim and must never be translated.
OPAQUE = {'pre', 'code', 'verb', 'c', 'sage', 'asy', 'asymptote', 'mathml'}
FORMAT = {'em': 'em', 'strong': 'strong', 'ti': 'i', 'q': 'q', 'term': 'dfn',
          'define': 'dfn', 'ptx': 'span', 'unknown': 'span', 'abbr': 'span',
          'namelist': 'span', 'name': 'span', 'index': 'span', 'soc': 'span',
          'url': 'a', 'kb': 'kbd' if False else 'span', 'kwd': 'span'}
HEADING_DEPTH = {'chapter': 1, 'section': 1, 'subsection': 2, 'subsubsection': 3,
                 'frontmatter': 1, 'part': 1, 'appendix': 1}
BLOCK = {'p', 'li', 'statement', 'task', 'proof', 'remark', 'observation',
         'observation', 'conclusion', 'introduction', 'summary', 'solution',
         'answer', 'hint', 'heading', 'caption', 'title', 'blockquote',
         'paragraphs', 'shortanswer', 'longanswer', 'description'}
CALLOUT = {'definition': 'Definition', 'theorem': 'Theorem', 'example': 'Example',
           'exercise': 'Exercise', 'activity': 'Activity', 'exploration': 'Exploration',
           'remark': 'Remark', 'warning': 'Warning', 'observation': 'Observation',
           'lemma': 'Lemma', 'corollary': 'Corollary', 'proposition': 'Proposition',
           'claim': 'Claim', 'problem': 'Problem', 'fact': 'Fact',
           'principle': 'Principle', 'formula': 'Formula', 'property': 'Property',
           'rule': 'Rule', 'algorithm': 'Algorithm', 'question': 'Question',
           'note': 'Note', 'examplex': 'Example', 'setup': 'Setup',
           'preview': 'Preview', 'summary': 'Summary', 'conclusion': 'Conclusion',
           'proof': 'Proof', 'statement': 'Statement', 'task': 'Task',
           'objective': 'Objective'}


def h16(*parts):
    return hashlib.sha256('\x00'.join(parts).encode()).hexdigest()[:16]


# Exercise sets are numbered: an item whose statement is only on the exercise server still
# has to occupy its place in the list.
KEEP_EMPTY = ('exercise', 'problem', 'question', 'activity', 'exploration')


def norm(s):
    return re.sub(r'\s+', ' ', s.replace('\xa0', ' ')).strip()


class Converter:
    def __init__(self, book_id, root, resources_out):
        self.book = book_id
        self.root = root
        self.resources = resources_out
        self.ids = set()
        self.changes = []     # published source corrections: [before, after]
        self.notes = []       # QA observations, kept out of the reader
        self.numbering = []
        self.tex_fix = []

    def anchor(self, kind, source_id, order, raw):
        if source_id:
            a = 's-' + source_id
        else:
            a = '%s-%s' % (kind, h16(self.root, kind, str(order), raw))
        n, i = a, 2
        while n in self.ids:
            n = '%s-%d' % (a, i)
            i += 1
        self.ids.add(n)
        return n

    # ---- math -------------------------------------------------------------
    def tex(self, el):
        buf = []

        def phrase(text):
            """Prose inside a formula, as KaTeX reads it."""
            text = re.sub(r'\s+', ' ', text).strip()
            if not text:
                return ''
            return '\\text{' + text.replace('{', '(').replace('}', ')') + '}'

        def intertext(node):
            """<intertext> is prose between two rows of an alignment.  KaTeX has
            no \\intertext, so it becomes its own centred row, with any nested
            <m> kept as mathematics rather than smothered inside \\text{}."""
            parts, cur = [], []

            def flush():
                done = phrase(''.join(cur))
                if done:
                    parts.append(done)
                del cur[:]

            if node.text:
                cur.append(node.text)
            for c in list(node):
                if c.tag in ('m', 'md', 'me', 'mrow', 'tex2xo'):
                    flush()
                    parts.append(self.tex(c))
                elif c.tag == 'intertext':
                    intertext(c)
                else:
                    if c.text:
                        cur.append(c.text)
                if c.tail:
                    cur.append(c.tail)
            flush()
            if parts:
                buf.append(' \\\\ ' + ' '.join(parts) + ' \\\\ ')

        def walk(node, top=True):
            t = node.tag
            if t == 'intertext':
                intertext(node)
                return
            if t in ('xref', 't', 'text'):
                done = phrase(node.text or '')
                if done:
                    buf.append(done + ' ')
                return
            if t == 'fillin':
                # A blank the reader is meant to write in, placed inside a formula
                # (Active Calculus asks for f'(x) or a table entry this way).  It has
                # no text of its own, so without a rendering here the exercise loses
                # its answer slot entirely.  KaTeX cannot size a gap in "ch", so the
                # character count becomes that many "ex", the closest metric width.
                chars = re.sub(r'\D', '', node.get('characters') or '') or '10'
                self.notes.append(['fillin-math-blank', chars])
                buf.append('\\underline{\\hspace{%sex}}' % chars)
                return
            if node.text:
                buf.append(node.text)
            kids = list(node)
            # CLP splits an alignment into one <mrow> per row and never writes the
            # separator: the row break is structural, so it is restored here.  A
            # plain inline formula may still use <mrow> as an ordinary grouping, so
            # only an element that looks like an alignment has its rows separated.
            n = sum(c.tag == 'mrow' for c in kids)
            raw = ''.join(''.join(c.itertext()) for c in kids)
            rows = n > 1 and ('&' in raw or '\\begin{' in raw)
            seen = 0
            for c in kids:
                if rows and c.tag == 'mrow':
                    if seen:
                        buf.append(' \\\\ ')
                    seen += 1
                walk(c, False)
                if c.tail:
                    buf.append(c.tail)
        walk(el)
        # A % starts a TeX comment that runs to the end of its source line; folding
        # the newlines first would let it swallow the rest of the formula.
        tex = comments(''.join(buf))
        tex = re.sub(r'\s+', ' ', tex).strip()
        raw = tex
        tex = normalise(tex)
        for pattern, fixed in self.tex_fix:          # disclosed upstream typo repairs
            tex = re.sub(pattern, fixed, tex)
        tex = balance(tex)
        if tex != raw:
            self.changes.append([raw[:180], tex[:180]])
        # An intertext row at either edge would leave an empty line in the block.
        tex = re.sub(r'^(?:\\\\\s*)+', '', tex)
        tex = re.sub(r'(?:\s*\\\\)+$', '', tex)
        tex = re.sub(r'(\\\\\s*)+', r'\1', tex)
        # CLP wraps aligned material in <mrow>; KaTeX needs an environment.
        if re.search(r'(?<!\\)&', tex) or '\\\\' in tex:
            if '\\end{align' not in tex and '\\end{gather' not in tex:
                tex = '\\begin{aligned}' + tex + '\\end{aligned}'
        return tex.strip()

    def mathnode(self, el, display, order):
        tex = self.tex(el)
        if not tex:
            return None
        # CLP keeps empty spacing rows (\ \) where LaTeX had a line break; they carry
        # no mathematics, so they would only print an error in the edition.
        if re.fullmatch(r'[\\\s]*', tex):
            self.notes.append(['dropped-empty-formula', ''])
            return None
        aid = el.get(XID) or el.get('id')
        return ['math', {'id': self.anchor('math', aid, order, tex),
                         'kind': 'formula', 'tex': tex, 'display': display}]

    # ---- inline -----------------------------------------------------------
    def inline(self, el, ctx):
        out = []
        if el.text is not None:
            out.append(el.text)
        for i, c in enumerate(list(el)):
            if c.tag in TYPO and not len(c):
                out.append(TYPO[c.tag])
                if c.tail is not None:
                    out.append(c.tail)
                continue
            node = self.node(c, ctx, i)
            if node is not None:
                out.append(node)
                if isinstance(node, list) and (node[1].get('kind') in
                                               ('formula', 'image', 'code', 'verbatim')
                                               or node[0] == 'math'):
                    out.append(' ')
            if c.tail is not None:
                out.append(c.tail)
        return out

    # ---- resources --------------------------------------------------------
    def stage(self, name):
        src = self.images.get(name)
        if not src or not os.path.isfile(src):
            return None
        data = open(src, 'rb').read()
        d = hashlib.sha256(data).hexdigest()
        ext = os.path.splitext(src)[1].lower().lstrip('.')
        key = d + '.' + ext
        self.resources.setdefault(key, {'name': key, 'sha256': d,
                                       'license': self.image_license,
                                       'origin': os.path.basename(src)})
        out = os.path.join(self.out_dir, key)
        os.makedirs(self.out_dir, exist_ok=True)
        if not os.path.exists(out):
            open(out, 'wb').write(data)
        return key

    # ---- dispatch ---------------------------------------------------------
    def node(self, el, ctx, order):
        t = el.tag.replace(XI, 'xi:')
        if t in NOMEN and not (el.get('source') or el.get('href')):
            return ['span', {}, NOMEN[t]]
        if t in DROP:
            return None
        if t == 'm':
            return self.mathnode(el, False, order)
        if t in ('md', 'me'):
            return self.mathnode(el, True, order)
        if t in ('pre', 'code', 'verb', 'c'):
            body = ''.join(el.itertext())
            return ['code' if t != 'pre' else 'pre',
                    {'id': self.anchor('code', None, order, body),
                     'kind': 'code' if t != 'pre' else 'verbatim'}, body]
        if t == 'title':
            return self.title(el, ctx, order)
        if t == 'fillin':
            # Active Calculus leaves a blank inside a sentence the student completes, e.g.
            # "means that the instantaneous rate of change of <fillin/> when …".  The element
            # carries no text, so the generic fallback would silently erase the blank and turn
            # the exercise statement into nonsense; keep it as an atomic placeholder instead.
            chars = re.sub(r'\D', '', el.get('characters') or '') or '20'
            chars = str(min(200, max(1, int(chars))))
            self.notes.append(['fillin-blank', chars])
            return ['fillin', {'kind': 'fillin', 'characters': chars}]
        if t == 'image':
            return self.image(el, ctx, order)
        if t == 'figure':
            return self.figure(el, ctx, order)
        if t == 'xref':
            return self.xref(el, ctx, order)
        if t == 'ref':
            return self.xref(el, ctx, order, own=True)
        if t == 'fn':
            # An xml:id on a footnote is a target for <xref>, so the fold has to carry it.
            det = ['details', {'id': self.anchor('fn', el.get(XID), order, 'footnote'),
                               'kind': 'footnote'}]
            det.append(['summary', {}, 'Footnote'])
            body = self.flow(el, ctx, order, 'fn')
            det.append(['div', {'kind': 'fnote'}] + body)
            return det
        if t in FORMAT:
            tag = FORMAT[t]
            a = {}
            if t == 'url':
                a['href'] = (el.get('href') or '').strip()
                if re.match(r'^(?:https?|mailto):', a['href']):
                    pass
                elif re.match(r'^[\w.-]+\.[A-Za-z]{2,}(?:[/?#]|$)', a['href']):
                    # A few upstream sources write the host without a scheme.
                    a['href'] = 'https://' + a['href']
                else:
                    return None
            kids = self.inline(el, ctx)
            return [tag, a] + kids if kids else None
        if t in ('p', 'blockquote', 'paragraphs'):
            return self.paragraph(el, ctx, order, t)
        if t in ('ul', 'ol'):
            kids = []
            for i, c in enumerate(list(el)):
                if c.tag != 'li':
                    continue
                body = self.inline(c, ctx)
                kids.append(['li', {}] + self.rewrap(body, ctx))
            a = {'start': el.get('start')} if el.get('start') else {}
            if t == 'ol':
                a['type'] = '1'
            return [t, a] + kids
        if t in ('tabular', 'table'):
            return self.table(el, ctx, order)
        if t in ('sidebyside', 'rowcard', 'colcard'):
            kids = []
            for i, c in enumerate(list(el)):
                n = self.node(c, ctx, i)
                if n:
                    kids.append(n)
            return ['div', {'kind': 'layout'}] + kids if kids else None
        if t in ('cell', 'row'):
            return None
        if t in CALLOUT or t in ('statement', 'task', 'solution', 'answer',
                                 'hint', 'conclusion', 'introduction',
                                 'worksheet', 'assemble', 'exercises',
                                 'solutions', 'answersandhints'):
            return self.block(el, ctx, order, t)
        if t in ('xi:include',):
            return None
        if t in ('chapter', 'section', 'subsection', 'subsubsection', 'part',
                 'appendix', 'frontmatter', 'introduction'):
            return self.sect(el, ctx, order, t)
        if t in ('remark', 'observation', 'observation', 'proof', 'objectives'):
            return self.block(el, ctx, order, t)
        if t == 'latex-image':
            return self.texfigure((el.text or '').strip(), el, order)
        if t in ('video', 'interactive', 'asymptote', 'sageplot',
                 'static', 'dynamic', 'program', 'java', 'javascript'):
            return self.embed(el, ctx, order, t)
        # generic container: recurse and splice, keeping text where it stands
        INLINE_TAGS = ('m', 'md', 'me', 'mrow', 'tex2xo', 't', 'text', 'xref', 'term',
                       'idx', 'indexref', 'acronym', 'gterm', 'name', 'personname',
                       'organization', 'location', 'datename', 'citation', 'ticket',
                       'version', 'termforix', 'hyperlink', 'url', 'a', 'em', 'ti',
                       'alert', 'error', 'warn', 'subscript', 'superscript', 'v', 'svar',
                       'n', 'integers', 'rationals', 'reals', 'complexes', 'word', 'markup')
        lead = re.sub(r'\s+', ' ', (el.text or '').replace('\xa0', ' ')).strip()
        tails = ''.join(re.sub(r'\s+', ' ', (c.tail or '').replace('\xa0', ' ')).strip()
                        for c in list(el))
        prose = bool(lead or tails)
        # Whatever the element is called upstream, an xml:id on it is a place a
        # cross-reference can point at, so the container has to carry that anchor.
        sid = el.get(XID)
        attr = {'kind': 'x-' + t}
        if sid:
            attr['id'] = self.anchor('grp', sid, order, t)
        if prose and all(c.tag in INLINE_TAGS for c in list(el)):
            # Prose with formulas inline: one paragraph keeps the order, and a paragraph
            # is what makes the text a translation unit.  Bare text under a div never
            # becomes one, so a ProTEUS match/card statement would stay in English.
            body = self.rewrap(self.inline(el, ctx), ctx)
            return ['div', attr, ['p', {'kind': 'paragraph'}] + body] if body else None
        kids = []
        if lead:
            kids.append(['p', {'kind': 'paragraph'}, lead])
        for i, c in enumerate(list(el)):
            n = self.node(c, ctx, i)
            if n:
                kids.append(n)
            tail = re.sub(r'\s+', ' ', (c.tail or '').replace('\xa0', ' ')).strip()
            if tail:
                kids.append(['p', {'kind': 'paragraph'}, tail])
        return ['div', attr] + kids if kids else None

    def rewrap(self, parts, ctx):
        """Whitespace-normalise text leaves; keep node order untouched."""
        out = []
        for p in parts:
            if isinstance(p, str):
                s = re.sub(r'\s+', ' ', p.replace('\xa0', ' '))
                if out or s.strip():
                    out.append(s)
            else:
                out.append(p)
        while out and isinstance(out[-1], str) and not out[-1].strip():
            out.pop()
        return out

    def flow(self, el, ctx, order, name):
        out = []
        direct = []
        blocks = []
        for i, c in enumerate(list(el)):
            if c.tag in BLOCK or c.tag in CALLOUT or c.tag in ('ul', 'ol', 'figure',
                                                               'p', 'blockquote', 'tabular',
                                                               'sidebyside', 'md', 'me'):
                n = self.node(c, ctx, order + i)
                if n:
                    blocks.append(n)
                if c.tail and c.tail.strip():
                    blocks.append(['p', {'kind': 'paragraph',
                                         'id': self.anchor('p', None, order + i, c.tail)},
                                   norm(c.tail)])
            else:
                direct.append(c)
        if direct or (el.text and el.text.strip()):
            head = []
            if el.text and el.text.strip():
                head.append(' ' if not blocks else norm(el.text))
            body = self.inline_only(el, ctx)
            if body:
                head = self.para_nodes(body, ctx, order, name)
                if head:
                    blocks.insert(0, head)
        return [b for b in blocks if b is not None]

    def inline_only(self, el, ctx):
        out = []
        if el.text:
            out.append(el.text)
        for i, c in enumerate(list(el)):
            if c.tag in NOMEN and not (c.get('source') or c.get('href')):
                out.append(['span', {}, NOMEN[c.tag]])
                if c.tail:
                    out.append(c.tail)
                continue
            if c.tag in DROP:
                if c.tail:
                    out.append(c.tail)
                continue
            if c.tag in TYPO and not len(c):
                out.append(TYPO[c.tag])
                if c.tail:
                    out.append(c.tail)
                continue
            if c.tag in BLOCK or c.tag in CALLOUT:
                if c.tail:
                    out.append(c.tail)
                continue
            n = self.node(c, ctx, i)
            if n:
                out.append(n)
            if c.tail:
                out.append(c.tail)
        return out

    def para_nodes(self, parts, ctx, order, name, sid=None):
        kids = self.rewrap(parts, ctx)
        has = any((not isinstance(k, str)) or k.strip() for k in kids)
        if not has:
            return None
        return ['p', {'kind': 'paragraph',
                      'id': self.anchor('p', sid, order, name + json.dumps(
                          [k if isinstance(k, str) else k[0] for k in kids],
                          ensure_ascii=False)[:120])}] + kids

    def para(self, el, ctx, order, t):
        return self.para_nodes(self.inline_only(el, ctx), ctx, order, t, el.get(XID))

    def paragraph(self, el, ctx, order, t):
        """Upstream sometimes nests a whole block inside a running paragraph: CLP puts
        <fact> and <theorem> boxes inside <p>, Active Calculus an <example>.  A paragraph
        node cannot hold them and inline_only() would silently drop the box, so the run is
        split into sibling blocks around each nested element instead."""
        kids = list(el)
        # HTML forbids these inside <p>, so an upstream paragraph wrapping one is split.
        deep = set(BLOCK) | set(CALLOUT) | {'ul', 'ol', 'figure', 'sidebyside',
                                            'tabular', 'table'}
        if not any(c.tag in deep for c in kids):
            return self.para(el, ctx, order, t)
        out, cur = [], []
        sid = el.get(XID)

        def flush(first=False):
            if not cur:
                return
            n = self.para_nodes(list(cur), ctx, order, t, sid if first else None)
            if n:
                out.append(n)
            del cur[:]

        if el.text:
            cur.append(el.text)
        for i, c in enumerate(kids):
            if c.tag in DROP:
                if c.tail:
                    cur.append(c.tail)
                continue
            if c.tag in TYPO and not len(c):
                cur.append(TYPO[c.tag])
                if c.tail:
                    cur.append(c.tail)
                continue
            if c.tag in BLOCK or c.tag in CALLOUT:
                flush(not out)
                n = self.node(c, ctx, order + i)
                if n:
                    out.append(n)
            else:
                n = self.node(c, ctx, order + i)
                if n:
                    cur.append(n)
            if c.tail:
                cur.append(c.tail)
        flush(not out)
        if not out:
            return None
        if len(out) == 1:
            return out[0]
        a = {'kind': 'flow'}
        if sid:
            a['id'] = self.anchor('grp', sid, order, t)
        return ['div', a] + out

    def title(self, el, ctx, order):
        d = ctx.get('depth', 1)
        lvl = min(1 + d, 6)
        body = self.inline_only(el, ctx)
        kids = self.rewrap(body, ctx)
        txt = ''.join(k if isinstance(k, str) else '' for k in kids).strip()
        if not txt and not any(not isinstance(k, str) for k in kids):
            return None
        return ['h%d' % lvl, {'kind': 'heading',
                              'id': self.anchor('heading', el.get(XID),
                                                order, 'title' + str(kids))}] + kids

    def image(self, el, ctx, order):
        raw = (el.get('source') or '').strip()
        tex = ''
        if not raw:
            for c in list(el):
                if c.tag == 'latex-image':
                    tex = (c.text or '').strip()
                    break
                if c.tag in ('image', 'static', 'weblink'):
                    raw = (c.text or '').strip()
                    if raw:
                        break
        if tex:
            return self.texfigure(tex, el, order)
        if not raw:
            return None
        path = self.find_image(raw)
        alt = norm(' '.join(d.text or '' for d in el.iter() if d.tag == 'description'))
        if not alt:
            cap = el.get('alttext') or ''
            alt = norm(cap)
        a = {'id': self.anchor('image', el.get(XID), order, raw), 'kind': 'image'}
        if alt:
            a['alt'] = alt[:1500]
        if path:
            a['src'] = path
        else:
            self.notes.append(['image-missing', raw])
            return None
        return ['img', a]

    def texfigure(self, source, el, order):
        """Draw a figure the book gives as TeX source instead of as a file.

        The TeX is the author's, compiled with the author's own preamble; a source
        that will not build is reported as unrendered, never substituted."""
        alt = norm(' '.join(d.text or '' for d in el.iter() if d.tag == 'description'))
        a = {'id': self.anchor('image', el.get(XID), order, source), 'kind': 'image'}
        if alt:
            a['alt'] = alt[:1500]
        render = getattr(self, 'tex_render', None)
        file = render.svg(source) if render else None
        if not file:
            self.notes.append(['image-unrendered',
                               ' '.join(source.split())[:90]])
            return None
        a['src'] = self.stage_tex(file)
        return ['img', a]

    def stage_tex(self, file):
        data = open(file, 'rb').read()
        d = hashlib.sha256(data).hexdigest()
        key = d + '.svg'
        self.resources.setdefault(key, {'name': key, 'sha256': d,
                                        'license': self.image_license,
                                        'origin': 'compiled from the source TeX'})
        out = os.path.join(self.out_dir, key)
        os.makedirs(self.out_dir, exist_ok=True)
        if not os.path.exists(out):
            open(out, 'wb').write(data)
        return key

    def find_image(self, raw):
        if re.match(r'^https?://', raw):
            self.notes.append(['image-external', raw])
            return None
        base = os.path.splitext(os.path.basename(raw))[0]
        if base not in getattr(self, 'images', {}):
            self.notes.append(['image-missing', raw])
            return None
        return self.stage(base)

    def figure(self, el, ctx, order):
        kids = ['figure', {'kind': 'figure',
                           'id': self.anchor('figure', el.get(XID),
                                             order, 'figure')}]
        for i, c in enumerate(list(el)):
            if c.tag == 'caption':
                n = self.para(c, ctx, order + i, 'caption')
                if n:
                    n[0] = 'figcaption'
                    n[1].pop('kind', None)
                    kids.append(n)
            elif c.tag in ('sidebyside', 'image', 'tabular', 'latex-image',
                           'md', 'me', 'p', 'ul', 'ol', 'table', 'assembly'):
                n = self.node(c, ctx, order + i)
                if n:
                    kids.extend(n if n[0] == 'div' and n[1].get('kind') == 'layout'
                                and False else [n])
            elif c.tag == 'description':
                n = self.para(c, ctx, order + i, 'description')
                if n:
                    n[0] = 'figcaption'
                    n[1]['kind'] = 'description'
                    kids.append(n)
        return kids if len(kids) > 2 else None

    def xref(self, el, ctx, order, own=False):
        key = el.get('ref') or el.get('url') or own and el.get('name') or ''
        body = self.inline_only(el, ctx)
        kids = self.rewrap(body, ctx) or [' ', ]
        a = {}
        page, target = self.lookup(key)
        if page:
            a['page'] = page
        if target:
            a['target'] = target
        if not page and not target:
            self.notes.append(['unresolved-xref', key])
            return ['span', {}] + kids
        return ['a', a] + kids

    def lookup(self, key):
        ent = self.index.get(key) if hasattr(self, 'index') else None
        if not ent:
            return (None, None)
        return (ent['page'], ent.get('anchor') if ent['page'] != self.page else None)

    def table(self, el, ctx, order):
        rows = []
        head = el.get('firstrowh') == 'yes' or el.get('header')
        # PreTeXt writes rows either as direct children or wrapped in <tabular>.
        src = el.findall('row')
        if not src:
            for tab in el.findall('tabular'):
                src += tab.findall('row')
        for ri, r in enumerate(src):
            cells = []
            for ci, c in enumerate(r.findall('cell')):
                parts = self.inline_only(c, ctx)
                kids = self.rewrap(parts, ctx)
                if not kids:
                    kids = ['']
                tag = 'th' if (ri == 0 and head) else 'td'
                a = {}
                if c.get('colspan'):
                    a['colspan'] = c.get('colspan')
                if c.get('rowspan'):
                    a['rowspan'] = c.get('rowspan')
                cells.append([tag, a] + kids)
            if cells:
                rows.append(['tr', {}] + cells)
        if not rows:
            return None
        mid = el.get('middle')
        body = rows[1:] if (head and rows) else rows
        a = {}
        if el.get(XID):
            # Active Calculus points its activity cross-references at a table's xml:id.
            a['id'] = self.anchor('table', el.get(XID), order, 'table')
        out = ['table', a]
        cap = el.find('title')
        if cap is None:
            cap = el.find('caption')
        if cap is not None:
            n = self.para_nodes(self.inline_only(cap, ctx), ctx, order, 'caption')
            if n:
                n[0] = 'caption'
                n[1]['kind'] = 'caption'
                out.append(n)
        if head and rows:
            out.append(['thead', {}, rows[0]])
        out.append(['tbody', {}] + body)
        return out

    def embed(self, el, ctx, order, t):
        url = ''
        for key in ('source', 'href', 'url'):
            if el.get(key):
                url = el.get(key).strip()
                break
        if not url:
            for c in list(el):
                if (c.text or '').strip().startswith('http'):
                    url = c.text.strip()
                    break
        if not url.startswith('https://'):
            self.notes.append(['dropped-' + t, url or el.tag])
            return None
        label = norm(''.join(el.itertext()))[:120] or t
        self.notes.append(['external-' + t, url])
        return ['p', {'kind': 'embed',
                      'id': self.anchor('embed', None, order, url)}] + \
            ['Interactive content from the original text: ',
             ['a', {'href': url}, label or url]]

    def sect(self, el, ctx, order, t):
        depth = {'chapter': 0, 'part': 0, 'frontmatter': 0, 'appendix': 0,
                 'section': 1, 'subsection': 2, 'subsubsection': 3,
                 'introduction': 1}.get(t, ctx.get('depth', 1))
        a = {}
        sid = el.get(XID)
        if sid:
            a['id'] = self.anchor('section', sid, order, t)
        kids = ['section', a]
        saved = ctx.get('depth')
        ctx['depth'] = depth
        n = 0
        if el.text and el.text.strip():
            pass
        for i, c in enumerate(list(el)):
            node = self.node(c, ctx, order + n)
            if node:
                kids.append(node)
                n += 1
        ctx['depth'] = saved
        return kids if len(kids) > 1 else None

    def has_content(self, nodes):
        """True when a block carries something a reader can actually work with.

        A heading or a 'Exercise' label is not content: Active Calculus keeps the text of
        its WeBWorK and Doenet exercises on the exercise server, so those blocks arrive
        empty and would otherwise print as a bare title."""
        for n in nodes:
            if isinstance(n, str):
                if n.strip():
                    return True
                continue
            if n[0] in ('math', 'img', 'pre', 'code', 'table', 'ul', 'ol', 'details',
                        'figure', 'blockquote'):
                return True
            if n[0] == 'p' and n[1].get('kind') not in ('label', 'heading',
                                                        'server-only'):
                return True
            if self.has_content(n[2:]):
                return True
        return False

    def block(self, el, ctx, order, t):
        sid = el.get(XID)
        kind = t
        if t in ('assemble', 'exercises', 'solutions', 'answersandhints',
                 'worksheet', 'objectives', 'introduction', 'conclusion'):
            kids = ['div', {'kind': kind}]
            if sid:
                kids[1]['id'] = self.anchor('grp', sid, order, t)
            for i, c in enumerate(list(el)):
                n = self.node(c, ctx, order + i)
                if n:
                    kids.append(n)
            return kids if len(kids) > 1 else None
        head = CALLOUT.get(t)
        body = self.flow(el, ctx, order, t)
        titled = any(n[1].get('kind') == 'heading' for n in body)
        if not body:
            if t not in KEEP_EMPTY and el.find('title') is None:
                # Nothing upstream to show at all: the statement lives on the exercise
                # server.  Answers and hints are left out quietly, but a missing exercise
                # would break the numbering of the section, so it keeps its place.
                self.notes.append(['server-only-' + t, sid or el.get('label') or ''])
                return None
            body = []
        if not self.has_content(body):
            self.notes.append(['statementless-' + t, sid or el.get('label') or ''])
            # The reader localises this line: it is apparatus of the edition, not prose
            # carried over from the source, so it is not a translation unit.
            body = body + [['p', {'kind': 'server-only',
                                  'id': self.anchor('p', None, order,
                                                    'statementless' + t)}]]
        if t in ('solution', 'answer', 'hint'):
            det = ['details', {'kind': kind,
                               'id': self.anchor(kind, sid, order, t)}]
            det.append(['summary', {}, {'solution': 'Solution', 'answer': 'Answer',
                                        'hint': 'Hint'}[t]])
            det.extend(body)
            return det
        a = {'kind': kind, 'id': self.anchor(kind, sid, order, t)}
        out = ['div', a]
        if head:
            num = el.get('xmlns:px') or ''
            out.append(['p', {'kind': 'label'}, head])
        out.extend(body)
        return out


def parse(path):
    txt = open(path, encoding='utf-8', errors='replace').read()
    txt = re.sub(r'<!--.*?-->', '', txt, flags=re.S)
    txt = re.sub(r'<!ENTITY\s+\S+[^>]*>', '', txt)
    txt = re.sub(r'<(\w[\w:-]*)([^>]*?)\bxml:id\s*=\s*"([^"]*)"',
                 lambda m: '<%s%s xml:id="%s"' % (m.group(1), m.group(2), m.group(3)),
                 txt)
    return ET.fromstring(txt)


def collect_ids(root, page, out, skip=()):
    def walk(el, anchor=None):
        sid = el.get(XID) or el.get('id')
        cur = anchor
        if sid and sid not in skip:
            # The edition gives every element carrying an xml:id the anchor s-<id>, so a
            # cross-reference has to name that anchor rather than the bare source id.
            out.setdefault(sid, {'page': page, 'anchor': 's-' + sid})
            cur = sid
        for c in list(el):
            walk(c, cur)
    walk(root)


DIRS = {}

def flatten(node, base_dir, depth=0):
    """Substitute xi:include in place; remember each fragment's directory."""
    DIRS[id(node)] = base_dir
    out = []
    for child in list(node):
        node.remove(child)
        if child.tag == XI + 'include':
            href = child.get('href') or ''
            frag = os.path.normpath(os.path.join(base_dir, href))
            if not os.path.isfile(frag) or depth > 6:
                node.append(child)
                continue
            try:
                sub = parse(frag)
            except Exception as exc:
                sys.stderr.write('include %s: %s\n' % (frag, exc))
                continue
            flatten(sub, os.path.dirname(frag), depth + 1)
            if sub.tag in ('pretext', 'doc', 'book', 'article'):
                parts = list(sub)
            else:
                parts = [sub]
            for g in parts:
                DIRS[id(g)] = os.path.dirname(frag)
                node.append(g)
        else:
            node.append(child)
            flatten(child, base_dir, depth + 1)
    return node


SPLIT = ('chapter', 'section', 'frontmatter', 'appendix', 'part', 'exercise',
         'exercises', 'answersandhints', 'solutions', 'objectives')


def units(root):
    """Top-level splitting points: one Matsh section per chapter/section."""
    res = []
    for el in list(root):
        if el.tag in ('chapter', 'frontmatter', 'appendix', 'part'):
            res.append(el)
        elif el.tag == 'section':
            res.append(el)
    if res:
        return res
    return [el for el in list(root) if el.tag in ('section', 'chapter')]


def convert_book(spec, src_dir, index):
    root = parse(os.path.join(src_dir, spec['main']))
    flatten(root, src_dir)
    # global xml:id -> page map
    for el in units(root):
        key = el.get(XID) or el.get('id')
        if key:
            collect_ids(el, key, index)
    return root


def chapter_pages(root):
    pages = []
    for el in list(root):
        if el.tag in ('chapter', 'frontmatter', 'appendix', 'part', 'section'):
            key = el.get(XID) or el.get('id')
            if key:
                pages.append((key, el))
    return pages
