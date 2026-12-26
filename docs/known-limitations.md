# Known limitations & scope decisions

Stated honestly so nothing here is mistaken for "done" beyond what it is.

## Deliberately excluded upstream material
- **Raster figures / embeds.** The original Quarto build ships ~84 plot images and
  some external embeds whose per-image provenance was not individually verified.
  Rather than redistribute unverified binaries, every visualizable concept is
  **recomputed live** from the real mathematical model. This also removes any
  runtime CDN/iframe dependency. The trade-off: a figure that existed only as a
  static image in the book (with no simple analytic model) is represented by an
  equivalent computed graphic or is not reproduced.
- **Site analytics & Google metadata** from the original `_quarto.yml` are not
  carried over.

## Translation status
- The Simplified-Chinese text reuses the existing **unofficial** translation of
  *Calculus with Julia* and the newly authored bilingual concept/derivation prose
  for the experiments. It is not an officially endorsed translation; attribution
  to the original author (John Verzani) and the translation maintainer (styayur)
  is retained on the site (info panel) and in `NOTICE`.

## Computation is browser-side
- Julia snippets are **illustrative** and marked as the original computation; they
  are never executed in the browser, and the site never pretends to run Julia
  online. Live results come from `src/math/calculus.ts`. `public/julia/` exists
  for offline, reproducible cross-checks only.
- The numerical core is for interactive magnitudes (hundreds–thousands of samples,
  moderate iteration counts), not arbitrary-precision or symbolic evaluation.
  `derivative` uses finite differences (accurate to ~1e-9–1e-7 depending on
  order/step); higher derivatives are validated in the tests rather than assumed.

## 3D rendering
- `surface3d` needs WebGL and a user gesture to orbit. It is lazy-loaded per
  experiment; on devices without WebGL the surface area degrades to its static
  description/sliders rather than blocking the page.

## Chapter coverage
- All 78 chapters of the original map are listed (with zh titles) and cross-linked
  where an experiment exists, but **not every chapter yet has a dedicated
  interactive experiment** — the ≥24 (target 30+) P0/P1/P2 set is the Genesis
  scope. Remaining chapters stay as citations until expanded.
- Vector-calculus parts the current Quarto build comments out are shown in the
  chapter map marked `original · outside current build`.

## Browser test matrix
- Real Playwright **interaction** tests (not screenshots) run against the
  production build served under the `/matsh` sub-path: 52 assertions across
  **Chromium desktop, Firefox desktop, WebKit desktop, and mobile Chromium** —
  routing, three-language switching, full-book chapter map, search overlay,
  keyboard a11y, no horizontal overflow at 390px, slider→live-readout, parameter
  persistence across reload, lazy 3D surface mount, Julia copy + `.jl` download,
  and KaTeX rendering. All 52 pass locally (2026-12).
- CI runs Chromium (desktop + mobile) headless for speed; Firefox/WebKit run
  locally where their browsers are provisioned. Clipboard *read-back* is asserted
  only on Chromium (the async clipboard API is not exposed the same way in
  headless Firefox/WebKit); the copy wiring and `.jl` download are verified on all
  engines. Any engine not provisioned in a given run is reported NOT_VERIFIED,
  never claimed.
