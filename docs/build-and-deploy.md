# Build, preview and deploy

## Base path
The site is a **GitHub Pages project site** served under `/matsh`. This is set in
three places and they must agree:
- `astro.config.mjs` → `site: 'https://styayur.github.io/matsh/'`, `base: '/matsh/'`
- `src/i18n/index.ts` → `base()` returns `'/matsh/'`
- `src/layouts/Base.astro` → canonical/og URLs and the language-detect script

Every asset, link and the search index are emitted relative to this base, so the
same `dist/` works on `github.io` and under any sub-path.

## Commands
```sh
npm run dev       # astro dev — hot reload, http://localhost:4321/matsh/
npm run build     # static build → dist/
npm run preview   # serve dist/ exactly as Pages will (respects /matsh base)
```

## CI (pull requests and pushes to main)
`.github/workflows/ci.yml` runs, in order:
`npm ci` → `npm run check` → `npm run validate:content` → `npm run test` →
`npm run build` → install Chromium → Playwright (desktop + mobile Chromium).
A red gate blocks the pipeline.

## Deploy to Pages
`.github/workflows/deploy.yml` runs on `main`: it re-verifies
(check / validate / test), builds, uploads `dist/`, and publishes via
`actions/deploy-pages`. Pages source must be set to **GitHub Actions**.

## Notes
- All dependencies are bundled by Astro/Vite at build time. Nothing loads a
  third-party CDN at run time; KaTeX fonts and CSS are self-hosted.
- `three.js` is `await import`-ed only inside the 3D mount, so it is code-split
  into its own chunk and shipped solely for experiments that request a surface.
- Regenerate the chapter map with `node scripts/gen_chapters.mjs` (needs the
  local Quarto tree — see `content-model.md`). CI does not run it; it reads the
  committed `src/data/chapters.ts`.
