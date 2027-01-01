# Content model

One `Experiment` object is the single source of truth for a topic in all three
languages. There is no per-topic template and no duplicated business logic per
language — a page, a search row, a TOC chip and the interactive viz are all
derived from the same record.

## The record (`src/lib/types.ts`)
```ts
interface Experiment {
  id: string;              // stable kebab slug → URL + localStorage key
  chapterId: string;       // must exist in the generated CHAPTER_INDEX
  part: 'P0'|'P1'|'P2';    // curriculum tier
  title: Loc;              // Loc contains both en and zh
  summary: Loc;
  concept: Loc;
  formula?: string;        // KaTeX, language-neutral
  derivation?: Loc;        // rigorous derivation (the original reasoning)
  julia?: string;          // faithful original-computation snippet
  exercise?: { prompt: Loc; answer?: Loc };
  source: SourceRef;       // file is relative to the upstream quarto/ tree
  viz: VizSpec;            // discriminated union by kind
  readout?: (params: Record<string, number>, lang: Lang) => ReadoutRow[];
  checks?: Loc[];          // notes shown alongside the readout
}
```
`VizSpec` is a union over `function2d | parametric | polar | surface3d |
vectorField | sequence`. The browser evaluates the functions in each
visualization. The content tests check that the required functions are present.
Add numerical tests for new calculations.

## Aggregation (`src/data/exp/*.ts`)
Each file exports an array of experiments. `src/data/experiments.ts` pulls
them all with `import.meta.glob('./exp/*.ts', { eager: true })`, sorts by
filename, concatenates, and **throws on a duplicate id**. Add a file in this directory
to register a new group of experiments.

## Experiment page (`src/components/Experiment.astro`)
The component skips optional fields when they are absent.

1. meta + title + lead (summary)
2. featured interactive viz (`<div data-exp="…">` mounted at runtime)
3. formula (KaTeX)
4. concept (concise explanation)
5. derivation (expandable `<details>` — the rigorous/original text)
6. Julia code (copy + download, marked “original computation”, not a browser result)
7. exercise (+ hidden answer)
8. `checks` callout + source citation (chapter + upstream file)

## The chapter map (`src/data/chapters.ts`)
The map has 78 chapter entries in 10 parts. Parts outside the current
Quarto build have `scope: 'outside'`. Use the checked-in map to add an
experiment.

To refresh the map, first check that `SRC` in `scripts/gen_chapters.mjs`
points to the directory containing both `upstream/quarto` and `zh`.
The generator reads the first H1 or front matter title and can fall back
to identifiers if it cannot read a heading. Running
`node scripts/gen_chapters.mjs` overwrites `src/data/chapters.ts`.
Review the title changes in both languages before committing.

## Adding an experiment (checklist)
1. Pick a `chapterId` from `CHAPTER_INDEX` and copy its file path into `source.file`.
2. Author the record. Use functions from `src/math/calculus.ts` in the readout.
3. Run `npm run validate:content`. This checks IDs, chapter references and the
   `.qmd` suffix. Check the `upstream present` line in the output. The script
   checks source files on disk only when it finds the English upstream tree.
4. Run `npm test`. The content tests check the tier, required bilingual fields
   and visualization functions for each experiment.
