# Matsh · VisualCalculus

[简体中文](README.zh.md) · [Open the library](https://styayur.github.io/matsh/en/library/) · [Read Improper Integrals](https://styayur.github.io/matsh/en/read/integrals-improper-integrals/#math-1) · [Latest release](https://github.com/styayur/matsh/releases/latest)

The library includes bilingual *Calculus with Julia* and the English editions of *Random* and *Introduction to Modern Statistics* (2e). Each chapter lists its languages. Switching the interface language keeps your place in the chapter and shows the original text where a translation is missing. See [edition imports, licensing and incremental translation](docs/releases/universalia/editions.md).

[Read Complex Analysis: A Visual and Interactive Introduction](https://styayur.github.io/matsh/complex-analysis/) in its unofficial Simplified Chinese translation (CC BY-NC-SA 4.0). The [library](https://styayur.github.io/matsh/en/library/#volume-complex-analysis) lists all 42 pages. Search titles, Chinese text and TeX in Matsh, or [download the offline edition](books/complex-analysis/).

[Read Linear Algebra (2nd edition)](https://styayur.github.io/matsh/linear-algebra/) by André Hensbergen and Nikolaas Verhulst in its unofficial Simplified Chinese translation (CC BY 4.0; selected figures/examples CC BY-SA 3.0/4.0). The [library](https://styayur.github.io/matsh/zh-CN/library/#volume-linear-algebra) lists all 55 pages. Search titles, Chinese text and TeX in Matsh, or [download the offline edition](books/linear-algebra/). Grasple and openla embeds require network access. Not endorsed by the authors or TU Delft.

**Universalia · 2026.12.0** · Explore 126 bilingual models across six subjects, a numerical workbench and a selection from *Notes on Diffy Qs*. Search for free symbols or operator sequences using Ctrl/Cmd + K. Explicitly save a chapter for offline reading. The browser runs restricted expressions. Source-key comparison, isolated functions and plot reconstructions have separate labels.

Lectio opens on white paper. Open **Aa** to select warm paper or dark mode, change the type size, spacing and column width, or focus on the chapter. In bilingual chapters, follow the small language links beside matching section titles.

[Explore secants and tangents](https://styayur.github.io/matsh/en/read/derivatives-derivatives/#explore) · [Edit a browser expression](https://styayur.github.io/matsh/en/read/basics-calculator/#cell-3)

Mathesis adds 25 guided explorations in the reader. Choose a dotted formula or expand an eligible code cell. Matsh evaluates a restricted expression locally. Julia source, independent references and reconstructed graphs are identified separately.

[Explore](https://styayur.github.io/matsh/en/) · [Function lab](https://styayur.github.io/matsh/en/lab/) · [Guided study](https://styayur.github.io/matsh/en/learn/)

[Read Calculus with Julia](https://styayur.github.io/matsh/en/chapters/) · [Library](https://styayur.github.io/matsh/en/library/) · [Practice](https://styayur.github.io/matsh/en/practice/)

Read all 73 formal entries of Calculus with Julia 0.27 in English and Simplified Chinese. Navigate between explanations, experiments, engineering applications and worked problems. The six experimental studies are original lessons. External readings have their own terms. Search with Ctrl or Cmd + K. No sign-up is needed. Practice records stay on the device. The study profile has separate export and clear controls.

[Release scope](docs/releases/lectio/README.md) · [Chapter evidence](docs/chapter-coverage.json) · [Source review](docs/research/textbooks.md)

[Algorithms](lab/catalog.json) · [Measurements and reproduction](docs/releases/synthesis/README.md) · [Optional links and export](docs/research/integrations.md)

## Status
See the [integration report](docs/releases/universalia/README.md), [CalVer policy](docs/releases/universalia/versioning.md) and [release checks](docs/releases/gates.md). Application code is MIT. The [Lebl selection and its annotations](books/diffyqs/README.md) are CC BY-SA 4.0. See [LICENSE](LICENSE)
and [NOTICE](NOTICE) for upstream attribution and third-party notices.

The [bilingual textbook](https://styayur.github.io/matsh/en/chapters/) includes all 73 active entries, with full-text and TeX search, local bookmarks, progress and print support. See [scope and reproduction](docs/releases/corpus/README.md).

## Stack
Astro 7 (static, islands) · TypeScript (strict) · KaTeX (build-time, self-hosted
fonts) · three.js (3D, lazy-loaded & code-split) · a hand-rolled SVG plotting
engine · Vitest · Playwright · GitHub Actions + GitHub Pages.
Matsh application pages use no frontend framework, backend, database, accounts,
paid APIs or runtime CDN. The Linear Algebra book pages bundle local MathJax and
load optional tippy tooltips and external Grasple/openla embeds over the network.
Complex Analysis retains the original optional GeoGebra and YouTube embeds,
which require network access.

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
  styles/        global.css (paper, warm and dark reading themes)
public/julia/    reproducible Julia reference environment
scripts/         gen_chapters.mjs · gen_coverage.mjs · validate_content.mjs · gen_refs.jl · assert_refs_match.mjs
tests/           math.test.ts · content.test.ts · audit.test.ts · coverage.test.ts · refs.test.ts · expr.test.ts · teaching.test.ts · e2e/ (Playwright)
docs/            build, math-verification, i18n, content-model, limitations
```

## Develop
Use Node.js 24 and npm from the project root.

```sh
npm ci
npm run dev            # http://localhost:4321/matsh/
```
`/matsh/` base is required — the whole site is built for the GitHub Pages
project sub-path.

The first dev or production build downloads the pinned interactive book packages
from GitHub Releases — the 36.1 MB [Linear Algebra package](books/linear-algebra/)
and the 96.8 MB [Complex Analysis package](books/complex-analysis/). Subsequent
builds verify the SHA-256 and reuse the cached archives under `.cache/`.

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
A push to `main` starts [CI](.github/workflows/ci.yml). After verification, CI calls the [deployment workflow](.github/workflows/deploy.yml), which checks that the tested revision is still at the tip of `main` and publishes the tested build under `/matsh/`.

See the [security policy](SECURITY.md) for private reporting instructions.
