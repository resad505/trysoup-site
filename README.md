# Project Showcase Static Site

Static, data-driven showcase site built with Vite and vanilla TypeScript (zero runtime dependencies, system font stack, relative `./` asset base). All content is loaded at runtime from `./site.json`.

## Build

```bash
npm ci && npm run build
```

This type-checks with `tsc --noEmit` and outputs the static bundle to `dist/`.

## Self-Check

Install Playwright browsers once before running the automated verification suite:

```bash
npx playwright install
npm run check
```

`npm run check` builds `dist/`, generates a 40-project stress dataset (`stress40.json`), scans `dist/` for forbidden hardcoded strings, and runs Playwright checks across three datasets (`site.json`, `site.stress.json`, `stress40.json`) and three viewports (`360×800`, `768×1024`, `1440×900`) in Chromium plus Firefox and WebKit smoke passes.

## Packaging

Create `dist.zip` with `index.html` at the archive root and forward-slash (`/`) paths:

```bash
npm run build && npm run zip
```

Verify the archive contents and test serving the unzipped directory on `127.0.0.1`:

```bash
python -m zipfile -l dist.zip
```

## Notes

**Target audience.** Designed first for a non-technical visitor trying to understand within ten seconds what the company builds and what is usable today, and second for developers evaluating project details, install commands, licenses, and source links.

**Key decisions.** The home page groups projects by readiness rank (`Ready to use`, `Beta`, `In development`, custom statuses, `Archived`) using plain-language labels, icons, and hints rather than raw developer jargon alone. A hero status summary doubles as quick filter chips without hiding anything by default or persisting filter state. Vanilla TypeScript with zero runtime dependencies keeps the bundle minimal, fast on mobile, and straightforward to audit. All JSON fields pass through a strict normalizer (`normalize()`), `safeUrl()` restricts links to `http:`, `https:`, and `mailto:`, and every data string reaches the DOM exclusively through `textContent` via `h()` (zero HTML string injection). Cross-origin images are never fetched automatically; they render as safe external links on project pages and are omitted from home cards, while broken same-origin figures remove themselves on `error`. Light and dark themes use CSS custom properties with reduced-motion-safe transitions and `:focus-visible` keyboard rings.

**What's next.** Add optional client-side search/filter keyboard shortcuts (`/` to focus search), printable project spec stylesheets, and automated Lighthouse CI thresholds in pull requests.

**AI usage.** AI coding assistants were used to scaffold the TypeScript modules and CSS layout, draft the Playwright matrix and packaging scripts, and review edge-case handling against the stress dataset. All requirements, visual checks, and verification outputs were reviewed and verified locally.
