# trysoup.dev — new site (Soup frontend selection task)

Live: https://resad505.github.io/trysoup-site/

Static, data-driven showcase site built with Vite and vanilla TypeScript (zero runtime dependencies, system font stack, relative `./` asset base). All content is loaded at runtime from `./site.json`.

## Quick start

```bash
npm ci
npm run dev
npm run build
```

`npm run build` type-checks with `tsc --noEmit` and outputs the static bundle to `dist/`.

## Self-check

Install Playwright browsers once before running the verification suite:

```bash
npx playwright install
npm run check
```

`npm run check` builds `dist/`, generates `stress40.json`, scans `dist/` for forbidden hardcoded strings and bundle size limits, and runs Playwright checks across `frontend-kit/site.json`, `frontend-kit/site.stress.json`, and `stress40.json` at `360×800`, `768×1024`, and `1440×900` in Chromium plus Firefox and WebKit smoke passes (DOM visibility, XSS escaping, zero horizontal overflow, image handling, zero console/page/HTTP errors, and zero external requests).

## Packaging

```bash
npm run build && npm run zip
python -m zipfile -l dist.zip
```

Creates `dist.zip` with `index.html` at the archive root and forward-slash (`/`) paths.

## Project structure

- `src/main.ts` — App bootstrap, `site.json` fetch, hash router, and route rendering.
- `src/data.ts` — Strict JSON normalizer, safe URL/image resolvers, status metadata, and project grouping.
- `src/dom.ts` — Safe DOM element builder (`h()` via `textContent`) and SVG icon helper.
- `src/ui.ts` — Shared UI components: status badges, link lists, copy button, images, and skip link.
- `src/styles.css` — Theme custom properties, responsive layout, card grids, and reduced-motion rules.
- `src/views/home.ts` — Home view with hero, status summary, project groups, about, and contact sections.
- `src/views/project.ts` — Project detail view with highlights, install command, features, and facts table.
- `src/extras/filters.ts` — Client-side search input, status chips, and category filter controls.
- `src/extras/theme.ts` — Light/dark theme toggle synced with `localStorage` and `data-theme`.
- `scripts/check.mjs` — Automated build, forbidden-string scan, and multi-browser Playwright gate suite.
- `scripts/make-stress40.mjs` — Generates the 40-project stress dataset (`stress40.json`) from `site.stress.json`.
- `scripts/zip.mjs` — Packages `dist/` into `dist.zip` with normalized `/` paths.

## Results

- **Gate checks (`npm run check`)**: Pass across `site.json`, `site.stress.json`, and the 40-project dataset at `360×800`, `768×1024`, and `1440×900` in Chromium, plus Firefox and WebKit smoke passes.
- **Lighthouse (mobile)**: 100/100 Performance and 100/100 Accessibility on both `/` and `#/projects/soup-cli`.

## Notes

**Target audience.** Designed first for a non-technical visitor trying to understand within ten seconds what the company builds and what is usable today, and second for developers evaluating project details, install commands, licenses, and source links.

**Key decisions.** The home page groups projects by readiness rank (`Ready to use`, `Beta`, `In development`, custom statuses, `Archived`) using plain-language labels, icons, and hints rather than raw developer jargon alone. A hero status summary doubles as quick filter chips without hiding anything by default or persisting filter state. Vanilla TypeScript with zero runtime dependencies keeps the bundle minimal, fast on mobile, and straightforward to audit. All JSON fields pass through a strict normalizer (`normalize()`), `safeUrl()` restricts links to `http:`, `https:`, and `mailto:`, and every data string reaches the DOM exclusively through `textContent` via `h()` (zero HTML string injection). Cross-origin images are never fetched automatically; they render as safe external links on project pages and are omitted from home cards, while broken same-origin figures remove themselves on `error`. Light and dark themes use CSS custom properties with reduced-motion-safe transitions and `:focus-visible` keyboard rings.

**What's next.** Add optional client-side search/filter keyboard shortcuts (`/` to focus search), printable project spec stylesheets, and automated Lighthouse CI thresholds in pull requests.

**AI usage.** AI coding assistants were used to scaffold the TypeScript modules and CSS layout, draft the Playwright matrix and packaging scripts, and review edge-case handling against the stress dataset. All requirements, visual checks, and verification outputs were reviewed and verified locally.
