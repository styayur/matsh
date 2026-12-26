# VisualCalculus

[Explore](https://styayur.github.io/matsh/en/) · [Function lab](https://styayur.github.io/matsh/en/lab/) · [Guided study](https://styayur.github.io/matsh/en/learn/)

Move a point and compare nearby samples, derivatives, error estimates and symbolic steps. Three reading modes cover a map of 78 chapters from John Verzani’s Calculus with Julia and its Chinese translation, 37 classic experiments, 8 original lessons, 16 questions and 6 applied models. Learning suggestions are optional. Records stay in the browser and can be viewed, exported and cleared.

[Algorithms](lab/catalog.json) · [Measurements and reproduction](docs/releases/synthesis/README.md) · [Optional links and export](docs/research/integrations.md)

## Status
Source version **0.6.0 — Synthesis**. [Release checks](docs/releases/gates.md) cover the static entry page, language links, dependency review and verified Pages deployment. Licensed MIT. see [LICENSE](LICENSE)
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
