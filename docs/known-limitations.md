# Known limitations & scope decisions

Stated honestly so nothing here is mistaken for "done" beyond what it is.

## Universalia

The browser executes bounded mathematical operations. It cannot load Julia packages, render a Plots backend, or reproduce arbitrary notebooks. Curve tables sample coordinates. A sampled interval can hide a singularity. A grid and sign search can miss tangencies or tightly clustered roots. An embedded quadrature estimate is heuristic. Function checks cover the displayed arguments, with no assertion about the full domain. A matching lesson key alone provides no independent mathematical verification. The automated review has no human expert sign-off.

## Deliberately excluded upstream material
- The 84 independent image paths have individual source links. Selected generated Julia figures and text results are static snapshots. Interactive external scripts are excluded.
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

The 73 official Quarto entries are included in both languages. The old map also retains 13 vector calculus entries outside the upstream build. Only 32 of its 78 destinations have an experiment. See [Corpus](releases/corpus/README.md) for exclusions and counting rules.
