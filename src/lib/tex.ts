import katex from 'katex';

function escapeHtml(s: string): string {
  return s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c] as string);
}

/** Render a math-aware string: $$display$$ and $inline$ become KaTeX HTML,
 *  the rest is HTML-escaped. Used to typeset bilingual textbook prose. */
export function renderRich(text: string): string {
  if (!text) return '';
  const re = /\$\$([^$]+?)\$\$|\$([^$]+?)\$/g;
  let out = '';
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    out += escapeHtml(text.slice(last, m.index));
    const display = m[1] !== undefined;
    const tex = (display ? m[1] : m[2]) as string;
    try {
      out += katex.renderToString(tex, { displayMode: display, throwOnError: false, output: 'htmlAndMathml' });
    } catch {
      out += escapeHtml('$' + tex + '$');
    }
    last = m.index + m[0].length;
  }
  out += escapeHtml(text.slice(last));
  return out;
}

export function renderTex(tex: string, display = true): string {
  try {
    return katex.renderToString(tex, { displayMode: display, throwOnError: false, output: 'htmlAndMathml' });
  } catch {
    return escapeHtml(tex);
  }
}
