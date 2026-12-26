# VisualCalculus

**A visualization-first interactive calculus textbook.**
Live language: [https://styayur.github.io/matsh](https://styayur.github.io/matsh)

VisualCalculus (`matsh`) is derived from the open textbook
*Calculus with Julia* by John Verzani and its completed Simplified-Chinese
translation. It is **not** a mirror or a template: every visualizable concept
leads with a real, interactive graphic — draggable points, parameter sliders,
animated constructions — that computes genuine mathematics in the browser, and
then unfolds into formulas, definitions, a concise explanation, the rigorous
derivation, the original Julia code, exercises and citations.

## What makes it different
- **Interactive first, proof on demand.** Each concept is an experiment you can
  operate, backed by a tested numerical core (`src/math/calculus.ts`), then
  expandable to the textbook's derivation and prose.
- **Three reading modes from one source.** 中文 · English · bilingual, aligned at
  the *semantic block* level — not two iframes or side-by-side pages. The
  language switch preserves the chapter, reading position and every experiment
  parameter.
- **A unified, reusable visualization system.** 2D curves, multiple-function
  comparison, draggable points, secant→tangent, vectors/arrows, integral-region
  fill, live result panels, play/pause/reset animation, and 3D surfaces with
  orbit controls. All models are real math — curves break across discontinuities
  and asymptotes; there are no decorative curves.
- **Math you can check.** Derivatives match analytic values, integrals converge
  at the expected rate, Newton's method reproduces the book's own root, Taylor
  coefficients equal 1/k!, and every experiment lists the numeric `checks` it
  satisfies and shows exact-vs-approximate results with absolute and relative
  error. A machine-readable math-audit matrix (`docs/math-audit.json`) covers all
  37 experiments, and a pure-Base Julia reference environment (`public/julia/`)
  regenerates the same ground-truth values independently in CI (GitHub Actions
  cross-validation gate) so the browser math can never silently drift from Julia.

## Status
Source version **0.5.0 — Abstraction**. [Release checks](docs/releases/gates.md) cover the static entry page, language links, dependency review and verified Pages deployment. Licensed MIT. see [LICENSE](LICENSE)
and [NOTICE](NOTICE) for upstream attribution and third-party notices.

Honesty about the book: this site is an interactive **chapter map** with original
visualization-driven explanations, not a full re-typesetting of the source text.
The 78 chapters are mapped with their real provenance, and unverified upstream
figures are intentionally **not** published (see `docs/chapter-coverage.json`).

## Stack
Astro 7 (static, islands) · TypeScript (strict) · KaTeX (build-time, self-hosted
fonts) · three.js (3D, lazy-loaded & code-split) · a hand-rolled SVG plotting
engine · Vitest · Playwright · GitHub Actions + GitHub Pages.
No frontend framework, no backend, no database, no accounts, no paid APIs, no
runtime CDN — the static build *is* the product.

## Repository layout
```
src/
  data/exp/      experiments, one file per topic cluster (auto-aggregated by glob)
  data/chapters.ts  generated full-book chapter map (EN + zh-CN)
  math/          tested numerical core (framework-free)
  visualizations/   SVG 2D engine, parametric/polar/sequence/field, 3D surface, mount
  i18n/          language model + UI strings
  lib/           shared types + KaTeX rich renderer
  components/    Rich, CodeBlock, Experiment (the canonical 8-part layout)
  layouts/       Base (nav, TOC, search, info, language, persistence)
  pages/         [lang]/home, experiments, chapters; search-index endpoint; 404
  styles/        global.css (Pearlite-inspired light design tokens)
public/julia/    reproducible Julia reference environment
scripts/         gen_chapters.mjs · gen_coverage.mjs · validate_content.mjs · gen_refs.jl · assert_refs_match.mjs
tests/           math.test.ts · content.test.ts · audit.test.ts · coverage.test.ts · refs.test.ts · expr.test.ts · teaching.test.ts · e2e/ (Playwright)
docs/            build, math-verification, i18n, content-model, limitations
```

## Develop
```sh
npm install
npm run dev            # http://localhost:4321/matsh/
```
`/matsh/` base is required — the whole site is built for the GitHub Pages
project sub-path.

## Verify
```sh
npm run check            # TypeScript + Astro template type-check
npm run validate:content # registry + chapter-map + citation integrity report
npm run test             # Vitest: numerical core + content integrity
npm run build            # static production build
npm run test:e2e         # Playwright (Chromium/Firefox/WebKit + mobile) against the build
```
Regenerate the chapter map after upstream syncs: `node scripts/gen_chapters.mjs`
(requires the local Quarto tree; see `docs/`).

## Deployment
Pushing `main` runs `.github/workflows/ci.yml` (gates) and
`.github/workflows/deploy.yml` (verify → build → publish to GitHub Pages at the
`/matsh` sub-path).
