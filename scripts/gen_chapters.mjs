// Read chapter titles from the English and Chinese Quarto sources.
// Before running `node scripts/gen_chapters.mjs`, check both trees under SRC.
// The script overwrites src/data/chapters.ts and can fall back to identifiers
// when it cannot read a heading. Review the title changes before committing.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const here = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(here, '..');
const SRC = 'D:/user/Documents/Calculus with Julia';
const EN = path.join(SRC, 'upstream/quarto');
const ZH = path.join(SRC, 'zh');

/** Extract the first markdown H1, stripping quarto {attrs} and the leading "# ". */
function title(file, baseDir) {
  const p = path.join(baseDir, file);
  if (!existsSync(p)) return null;
  const txt = readFileSync(p, 'utf8');
  // skip front matter
  const body = txt.replace(/^---[\s\S]*?---/, '');
  for (const line of body.split(/\r?\n/)) {
    const m = line.match(/^#\s+(.+?)\s*$/);
    if (m) return m[1].replace(/\{[^}]*\}/g, '').trim();
    // yaml title fallback
  }
  const fm = txt.match(/^title:\s*(.+)$/m);
  return fm ? fm[1].trim().replace(/^["']|["']$/g, '') : null;
}

// Active build tree mirrors zh/_quarto.yml; vector-calculus parts are part of
// the original book but commented out of the current build — mapped as "outside".
const parts = [
  { id: 'basics', partFile: 'basics.qmd', scope: 'active', chapters: ['basics/calculator.qmd','basics/variables.qmd','basics/numbers_types.qmd','basics/logical_expressions.qmd','basics/vectors.qmd','basics/ranges.qmd'] },
  { id: 'precalc', partFile: 'precalc.qmd', scope: 'active', chapters: ['precalc/functions.qmd','precalc/plotting.qmd','precalc/transformations.qmd','precalc/inversefunctions.qmd','precalc/polynomial.qmd','precalc/polynomial_roots.qmd','precalc/polynomials_package.qmd','precalc/rational_functions.qmd','precalc/exp_log_functions.qmd','precalc/trig_functions.qmd','precalc/julia_overview.qmd'] },
  { id: 'limits', partFile: 'limits.qmd', scope: 'active', chapters: ['limits/limits.qmd','limits/limits_extensions.qmd','limits/continuity.qmd','limits/intermediate_value_theorem.qmd','limits/sequences_series.qmd'] },
  { id: 'derivatives', partFile: 'derivatives.qmd', scope: 'active', chapters: ['derivatives/derivatives.qmd','derivatives/numeric_derivatives.qmd','derivatives/symbolic_derivatives.qmd','derivatives/mean_value_theorem.qmd','derivatives/optimization.qmd','derivatives/first_second_derivatives.qmd','derivatives/curve_sketching.qmd','derivatives/linearization.qmd','derivatives/newtons_method.qmd','derivatives/more_zeros.qmd','derivatives/lhospitals_rule.qmd','derivatives/implicit_differentiation.qmd','derivatives/related_rates.qmd','derivatives/taylor_series_polynomials.qmd'] },
  { id: 'integrals', partFile: 'integrals.qmd', scope: 'active', chapters: ['integrals/area.qmd','integrals/ftc.qmd','integrals/numeric_integrals.qmd','integrals/substitution.qmd','integrals/integration_by_parts.qmd','integrals/partial_fractions.qmd','integrals/area_between_curves.qmd','integrals/improper_integrals.qmd','integrals/mean_value_theorem.qmd','integrals/center_of_mass.qmd','integrals/arc_length.qmd','integrals/volumes_slice.qmd','integrals/surface_area.qmd','integrals/orthogonal_polynomials.qmd','integrals/twelve-qs.qmd'] },
  { id: 'ODEs', partFile: 'ODEs.qmd', scope: 'active', chapters: ['ODEs/odes.qmd','ODEs/euler.qmd','ODEs/solve.qmd','ODEs/differential_equations.qmd'] },
  { id: 'alternatives', partFile: 'alternatives.qmd', scope: 'active', chapters: ['alternatives/symbolics.qmd','alternatives/SciML.qmd','alternatives/plotly_plotting.qmd','alternatives/makie_plotting.qmd'] },
  { id: 'differentiable_vector_calculus', partFile: 'differentiable_vector_calculus.qmd', scope: 'outside', chapters: ['differentiable_vector_calculus/polar_coordinates.qmd','differentiable_vector_calculus/vectors.qmd','differentiable_vector_calculus/vector_valued_functions.qmd','differentiable_vector_calculus/scalar_functions.qmd','differentiable_vector_calculus/scalar_functions_applications.qmd','differentiable_vector_calculus/vector_fields.qmd','differentiable_vector_calculus/matrix_calculus_notes.qmd','differentiable_vector_calculus/plots_plotting.qmd'] },
  { id: 'integral_vector_calculus', partFile: 'integral_vector_calculus.qmd', scope: 'outside', chapters: ['integral_vector_calculus/double_triple_integrals.qmd','integral_vector_calculus/line_integrals.qmd','integral_vector_calculus/div_grad_curl.qmd','integral_vector_calculus/stokes_theorem.qmd','integral_vector_calculus/review.qmd'] },
  { id: 'appendix', partFile: null, scope: 'active', partTitleEn: 'Appendix', partTitleZh: '附录', chapters: ['misc/getting_started_with_julia.qmd','misc/julia_interfaces.qmd','misc/calculus_with_julia.qmd','misc/unicode.qmd','misc/quick_notes.qmd','references.qmd'] },
];

function slug(file) {
  return path.basename(file).replace(/\.qmd$/, '').replace(/[^a-z0-9]+/gi, '-').toLowerCase();
}

const out = parts.map((p) => {
  let pEn, pZh;
  if (p.partFile) {
    pEn = title(p.partFile, EN);
    pZh = title(p.partFile, ZH);
  }
  if (p.partTitleEn) pEn = p.partTitleEn;
  if (p.partTitleZh) pZh = p.partTitleZh;
  const chapters = p.chapters.map((c) => ({
    id: p.id + '/' + slug(c),
    file: c,
    order: 0,
    title: { en: title(c, EN) || slug(c), zh: title(c, ZH) || slug(c) },
  }));
  chapters.forEach((c, i) => (c.order = i + 1));
  return {
    id: p.id,
    scope: p.scope,
    title: { en: pEn || p.id, zh: pZh || p.id },
    chapters,
  };
});

const total = out.reduce((n, p) => n + p.chapters.length, 0);
const ts = `// AUTO-GENERATED by scripts/gen_chapters.mjs — do not edit by hand.
// Maps the full original "Calculus with Julia" chapter tree (English + zh-CN).

export interface ChapterEntry {
  id: string;
  file: string;
  order: number;
  title: { en: string; zh: string };
}

export interface PartEntry {
  id: string;
  scope: 'active' | 'outside';
  title: { en: string; zh: string };
  chapters: ChapterEntry[];
}

export const PARTS: PartEntry[] = ${JSON.stringify(out, null, 2)} as unknown as PartEntry[];

export const CHAPTER_INDEX: Record<string, ChapterEntry & { partId: string; partTitle: { en: string; zh: string } }> = {};
for (const p of PARTS) {
  for (const c of p.chapters) {
    CHAPTER_INDEX[c.id] = { ...c, partId: p.id, partTitle: p.title };
  }
}

export const CHAPTER_COUNT = ${total};
export const PART_COUNT = ${out.length};
`;

const dest = path.join(ROOT, 'src/data/chapters.ts');
writeFileSync(dest, ts, 'utf8');
console.log('wrote', dest, 'chapters:', total, 'parts:', out.length);
