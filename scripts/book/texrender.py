"""Compile the figures a book ships only as TeX source.

CLP, Active Calculus and Corral draw some of their figures with TikZ, pgfplots or
MetaPost inside the document.  PreTeXt turns each <latex-image> into a standalone
LaTeX file, compiles it and converts the result to SVG; the original PDF is built
the same way.  This module does the same job for the edition importer, caching the
SVG next to the other drawn assets so a rebuild only compiles what changed.

Nothing here invents a picture: a figure is rendered from the author's own TeX
source with the author's own preamble, and a source that will not compile is
reported as unrendered rather than replaced.
"""
import hashlib
import os
import re
import shutil
import subprocess
import tempfile

WRAP = r"""\documentclass[11pt]{article}
\usepackage[T1]{fontenc}
%(preamble)s
\usepackage[active,tightpage]{preview}
\PreviewEnvironment{tikzpicture}
\PreviewEnvironment{axis}
\PreviewEnvironment{picture}
\PreviewEnvironment{pspicture}
\pagestyle{empty}
\begin{document}
\thispagestyle{empty}
%(body)s
\end{document}
"""

# A figure that is not a picture environment is typeset as it stands on the page and
# cropped by dvisvgm, because the preview boxes this document class uses swallow some
# constructions outright - the polynom long divisions of CLP, say.
WRAP_PLAIN = re.sub(r'\\usepackage\[active,tightpage\]\{preview\}\n'
                    r'|\\PreviewEnvironment\{[A-Za-z]+\}\n', '', WRAP)

# The environments a figure body may open; a bare maths or text body is wrapped.
ENV = re.compile(r'\\begin\{(tikzpicture|axis|picture|pspicture|matrix|tabular)')

PACKAGES = ['graphicx', 'amsmath', 'amssymb', 'amsfonts', 'mathtools', 'mathabx',
            'mathrsfs', 'xcolor', 'nicefrac', 'cancel', 'enumerate', 'array',
            'polynom']
LIBRARIES = ['arrows', 'arrows.meta', 'calc', 'patterns', 'decorations.pathreplacing',
             'decorations.markings', 'intersections', 'shapes.geometric',
             'shapes.symbols', 'plotmarks', 'backgrounds', 'positioning', 'angles',
             'quotes', '3d', 'fpu', 'hobby', 'shapes.misc']
DEFINE = re.compile(r'\\(newcommand|renewcommand|providecommand|DeclareRobustCommand'
                    r'|DeclareMathOperator|tikzset|definecolor|colorlet|pgfplotsset'
                    r'|usetikzlibrary|newenvironment|renewenvironment|def)(?![A-Za-z])')

# Books written against a newer LaTeX kernel use \lt and \gt, which that kernel defines
# as the < and > relations and which pgf therefore accepts as arrow tips.  On an older
# kernel the same figures would not compile at all, so the two names are given exactly
# the meaning the upstream kernel gives them: the bare relation characters, which in
# maths mode take the same mathchar and the same spacing as \lt and \gt.
COMPAT = (r"\expandafter\ifx\csname lt\endcsname\relax \def\lt{<}\fi" + '\n'
          r"\expandafter\ifx\csname gt\endcsname\relax \def\gt{>}\fi" + '\n')

# Braced arguments a declaration must still yield after its own name, else it is not
# the whole declaration and must not be taken.
NEED = {'newenvironment': 2, 'renewenvironment': 2,
        'definecolor': 2, 'colorlet': 2}


def space(text, i):
    """The index after any whitespace and any TeX line comment at i."""
    while i < len(text):
        if text[i] in ' \t\n':
            i += 1
        elif text[i] == '%':
            k = text.find('\n', i)
            if k < 0:
                return len(text)
            i = k + 1
        else:
            return i
    return i


def braced(text, i):
    """The {...} group at i and the index after it, or (None, i)."""
    i = space(text, i)
    if i >= len(text) or text[i] != '{':
        return None, i
    depth, j = 0, i
    while j < len(text):
        c = text[j]
        if c == '\\':
            j += 2
            continue
        if c == '%':
            k = text.find('\n', j)
            j = len(text) if k < 0 else k
            continue
        depth += c == '{'
        depth -= c == '}'
        j += 1
        if not depth:
            return text[i:j], j
    return None, i


def brace_depths(text):
    """The brace depth in force at each character, ignoring comments and escapes."""
    out, depth, i = [0] * (len(text) + 1), 0, 0
    while i < len(text):
        c = text[i]
        if c == '\\':
            out[i] = depth
            i += 2
            continue
        if c == '%':
            while i < len(text) and text[i] != '\n':
                out[i] = depth
                i += 1
            continue
        if c == '{':
            out[i] = depth
            depth += 1
        elif c == '}':
            depth = max(0, depth - 1)
            out[i] = depth
        else:
            out[i] = depth
        i += 1
    return out


def definitions(text):
    r"""The macro and style definitions in a LaTeX file, verbatim and in order.

    A book's figure sources rely on the \tikzset styles and \newcommand axes its own
    header declares.  Loading that header whole would drag in the page layout, so the
    declarations are taken on their own; \def is skipped, since a book redefines its
    own document commands through it.  Only top-level declarations are taken: one
    nested inside another definition's arguments refers to that definition's own
    # parameters, which mean nothing on their own."""
    depth = brace_depths(text)
    out, i = [], 0
    while True:
        m = DEFINE.search(text, i)
        if not m:
            return out
        if m.group(1) == 'def' or depth[m.start()]:
            i = m.end()
            continue
        j = m.end()
        # A book header redefines document commands that this plain article does not
        # have, and two headers of one book declare the same macro twice.  As a figure
        # preamble the same declaration may only add, never clash.
        head = text[m.start():j]
        head = head.replace('\\renewcommand', '\\providecommand')
        head = head.replace('\\newcommand', '\\providecommand')
        head = head.replace('\\DeclareRobustCommand', '\\providecommand')
        head = head.replace('\\definecolor{', '\\providecolor{')
        parts = [head]
        while True:
            j = space(text, j)
            if j < len(text) and text[j] == '[':
                k = text.find(']', j)
                if k < 0:
                    break
                parts.append(text[j:k + 1])
                j = k + 1
                continue
            got, k = braced(text, j)
            if got is None:
                break
            parts.append(got)
            j = k
        # A declaration whose arguments could not be read would leave a dangling macro
        # in the preamble and break every later figure, so an incomplete one is dropped.
        groups = sum(1 for p in parts if p.startswith('{'))
        if groups < NEED.get(m.group(1), 1):
            i = max(j, m.end())
            continue
        if m.group(1) in ('newenvironment', 'renewenvironment'):
            # A book header can declare one environment twice - it is a style file, not a
            # manual - and \newenvironment refuses outright.  Forgetting the name first
            # lets the later declaration win, as it does when the file is read in order.
            name = next((p[1:-1].strip() for p in parts[1:] if p.startswith('{')), '')
            if name:
                parts[0] = ('\\expandafter\\let\\csname %s\\endcsname\\relax\n'
                            '\\expandafter\\let\\csname end%s\\endcsname\\relax\n'
                            % (name, name)) + parts[0]
        out.append(''.join(parts))
        i = max(j, m.end())


def prelude(packages=PACKAGES, libraries=LIBRARIES, extra=''):
    body = ''.join('\\usepackage{%s}\n' % p for p in packages)
    body += '\\usepackage{tikz}\n\\usepackage{pgfplots}\n'
    body += '\\pgfplotsset{compat=newest}\n'
    body += ''.join('\\usetikzlibrary{%s}\n' % lib for lib in libraries)
    return body + COMPAT + extra


class Renderer:
    """Turn one TeX figure source into an SVG file, with a compile cache."""

    def __init__(self, cache='.cache/texfigures', preamble='', paths=(),
                 style_files=(), packages=PACKAGES, libraries=LIBRARIES,
                 timeout=90):
        self.cache = cache
        self.preamble = prelude(packages or PACKAGES, libraries or LIBRARIES, preamble)
        seen = set()
        for f in style_files:
            if os.path.isfile(f):
                with open(f, encoding='utf-8', errors='replace') as fh:
                    for d in definitions(fh.read()):
                        if d not in seen:
                            seen.add(d)
                            self.preamble += d + '\n'
        self.paths = [os.path.abspath(p) for p in paths if p]
        self.timeout = timeout
        os.makedirs(cache, exist_ok=True)

    def key(self, body):
        return hashlib.sha256(
            (self.preamble + '\0' + body).encode('utf-8')).hexdigest()

    def svg(self, body):
        """The cached SVG path for this figure source, or None if it will not build."""
        body = body.strip()
        if not body:
            return None
        hit = os.path.join(self.cache, self.key(body) + '.svg')
        if os.path.exists(hit):
            return hit
        if os.environ.get('SKIP_TEX_FIGURES'):
            return None
        work = tempfile.mkdtemp(prefix='texfig-')
        try:
            out = self.compile(body, work)
            if out:
                shutil.copyfile(out, hit)
            return hit if out else None
        finally:
            shutil.rmtree(work, ignore_errors=True)

    def compile(self, body, work):
        name = 'figure'
        picture = bool(ENV.search(body))
        if picture:
            content = body
        elif any(c in body for c in '{}$&#_%'):
            content = '\\noindent$%s$\\par' % body
        else:
            # A bare filename is a picture the book drew elsewhere and pasted in as TeX.
            content = '\\noindent\\includegraphics[height=180pt]{%s}\\par' % body.split()[0]
        text = (WRAP if picture else WRAP_PLAIN) % {'preamble': self.preamble,
                                                    'body': content}
        tex = os.path.join(work, name + '.tex')
        with open(tex, 'w', encoding='utf-8') as fh:
            fh.write(text)
        env = dict(os.environ)
        env['TEXINPUTS'] = os.pathsep.join(self.paths) + os.pathsep + '.' + os.pathsep
        run = ['latex', '-interaction=nonstopmode', '-halt-on-error',
               '-output-directory=' + work, name + '.tex']
        dvi = os.path.join(work, name + '.dvi')
        svg = os.path.join(work, name + '.svg')
        box = '--bbox=preview' if picture else '--bbox=min'
        try:
            subprocess.run(run, cwd=work, env=env, timeout=self.timeout,
                           stdout=subprocess.DEVNULL, stderr=subprocess.STDOUT)
            if not os.path.exists(dvi):
                shutil.copyfile(os.path.join(work, name + '.log'),
                                os.path.join(self.cache, self.key(body) + '.log'))
                return None
            subprocess.run(['dvisvgm', box, '--scale=1.6',
                            '-o', svg, dvi], cwd=work, env=env,
                           timeout=self.timeout, stdout=subprocess.DEVNULL,
                           stderr=subprocess.STDOUT)
        except (OSError, subprocess.TimeoutExpired):
            return None
        return svg if os.path.exists(svg) and os.path.getsize(svg) > 200 else None
