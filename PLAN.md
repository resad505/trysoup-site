# PLAN — The new trysoup.dev (Soup frontend selection task)

Source of truth: `frontend-kit/frontend-brief-en.pdf`. Data: `frontend-kit/site.json`, `frontend-kit/site.stress.json`.
**Deadline: 6 Dec 2026, 21:00 UTC+5.** The `submission` release must exist before then. Do requirements first, extras last.

---

## 0. What decides the score (read before coding)

| Weight | What | What it means for us |
|---|---|---|
| GATE | 8 automatic checks (§4.1 of brief) | One fail = disqualified. Section 6 below turns them into a script. |
| 30 | Clarity | Non-IT reader, 10 s on first screen: knows what the company is. After home page: what each project does, who for, usable today or not. |
| 25 | Design | Looks like a serious product company, at all 3 widths, with hidden/ugly data. |
| 15 | Robustness | No cut-off text without a way to read it, no overlaps, every field on project page, no empty boxes. |
| 15 | Lighthouse mobile | Perf + A11y on home and one project page. Vanilla + small CSS gets ~100. |
| 10 | Code | Readable repo, README, build runs from one command. |
| 5 | Extras | Search/filter, dark theme, reduced-motion, copy button, parent/child links, keyboard focus. |

## 1. Stack (decided — do not change)

- **Vite + vanilla TypeScript, no framework, no UI kit, no runtime dependencies.** Smallest bundle, best Lighthouse, easiest for the jury to read.
- `vite.config.ts`: `base: './'` (relative asset paths — the site is served from a plain static server root, but relative is safest).
- **System font stack** (zero bytes, no licence question). Optional later: one self-hosted OFL woff2 (e.g. Inter) with `font-display: swap`. Never a CDN.
- Build: `npm run build` → `dist/`. Zip: see §8.

## 2. Repo layout

```
index.html                 # shell only, NO company/project words in it
vite.config.ts
package.json               # scripts: dev, build, check, zip
src/main.ts                # boot: fetch ./site.json, normalize, router, render
src/data.ts                # types, normalize(), safeUrl(), resolveImage(), STATUS map
src/dom.ts                 # h(tag, attrs, ...children) — the ONLY way data reaches the DOM
src/views/home.ts
src/views/project.ts
src/ui.ts                  # shared pieces: statusBadge, linkList, paragraphs, copyButton
src/styles.css
public/site.json           # copy of frontend-kit/site.json (copied verbatim to dist, NOT imported)
public/images/             # copy of frontend-kit/images/
public/favicon.svg         # generic, NOT the Soup logo (see rule R4)
scripts/check.mjs          # gate self-check (Playwright)
scripts/make-stress40.mjs  # builds a 40-project stress set from site.stress.json
README.md
.gitignore                 # node_modules, dist, dist.zip, *.pdf
```

## 3. Hard rules (every agent obeys)

- **R1 — never `innerHTML` / `insertAdjacentHTML` / `outerHTML` with data.** All data goes through `textContent` via `h()`. Grep for `innerHTML` must return nothing (except static SVG icon strings that contain no data, if any).
- **R2 — every `href` from data goes through `safeUrl()`**: `new URL(url, location.href)`, allow only `http:`, `https:`, `mailto:`. Otherwise render the label as plain text (not an `<a>`). External links: `target="_blank" rel="noopener noreferrer"`.
- **R3 — every field passes `normalize()` first.** Missing, `null`, `""`, `[]` (and wrong type) → `undefined`. Views only check `if (x)`. Never print `null`/`undefined`; never render an empty wrapper for an absent field.
- **R4 — no company/project text in code or `index.html`.** No "Soup", "MePlay", "trysoup", project names, the Soup logo, meta description, og tags. `<title>` starts as a neutral word ("Loading…") and is set from `company.name`. Check: `grep -ri "soup\|meplay" dist --exclude=site.json --exclude-dir=images` → empty.
- **R5 — no request leaves 127.0.0.1 on load.** No CDN, no Google Fonts, no analytics. **Data images that resolve to another origin are NOT loaded** — show them as a safe link ("Open image") instead. Same-origin images load normally.
- **R6 — no 404 for build files.** Ship `favicon.svg` and link it (else the browser asks for `/favicon.ico`). Missing *data* images are OK but must be hidden on `error` (remove the `<figure>`, no empty box).
- **R7 — no uncaught errors.** Whole boot in `try/catch`; bad JSON / failed fetch / missing `projects` → friendly interface message, not a blank page.
- **R8 — no horizontal scroll at 360/768/1440.** All data text: `overflow-wrap: anywhere`; every grid/flex child: `min-width: 0`; images `max-width: 100%`; install command `white-space: pre-wrap; overflow-wrap: anywhere`. Safety net only: `html { overflow-x: clip }`.
- **R9 — do not truncate data text** (no line-clamp/ellipsis) unless the full text is one click away on the project page. Simplest: no clamping at all.
- **R10 — filters/search never hide projects by default and are never persisted.** On load, every project is visible (gate check 2). Theme choice may be persisted.

## 4. Data layer (`src/data.ts`)

```ts
type Link = { kind?: string; label: string; url: string };
type Project = {
  id: string; name: string; status: string;
  tagline?; summary?; description?; audience?; status_note?; category?;
  tags?: string[]; license?; install?; links?: Link[];
  highlights?: {value: string; label?: string}[]; features?: {title?: string; text?: string}[];
  image?: string; parent?: string; featured: boolean; updated?: string;
};
```
- `str(v)`: string & `trim()` non-empty → value, else `undefined`.
- Arrays: keep only valid items (link needs label-or-url; highlight needs value; feature needs title or text). Empty after filter → `undefined`. `tags`: dedupe (may repeat).
- Projects: skip entries without a string `id`; `name` falls back to `id`; `status` falls back to `"unknown"`; first of duplicate ids wins.
- `company`: `name` fallback to empty string handled by view; `about` split on `/\n\s*\n/` into paragraphs.
- `children(id)`: projects whose `parent === id`. `parentProject`: found → link; not found or self → show the raw id as plain text ("Part of: no-such-project").
- `resolveImage(path)`: `new URL(path, new URL('./site.json', location.href))`; protocol must be http/https; return `{url, sameOrigin}`.
- `updated`: if `/^\d{4}-\d{2}-\d{2}$/` → `Intl.DateTimeFormat('en', {dateStyle:'medium', timeZone:'UTC'})`; else show raw string.
- Ignore unknown fields and `schema`.

**STATUS map** (interface words, may live in code):

| value | label | hint (one line, for non-IT) | rank |
|---|---|---|---|
| released | Ready to use | Available today | 0 |
| beta | Beta | Usable now, still changing | 1 |
| in_development | In development | Not available yet | 2 |
| *other* | the raw value as given | — (neutral grey) | 3 |
| archived | Archived | No longer maintained | 4 |

Badge = colour **+ text + small icon/dot** (never colour alone). `status_note` shown next to it.

## 5. Views

### Router (`main.ts`)
- `#/projects/<id>` → project view (`decodeURIComponent`). Empty, `#`, `#/` → home. **Any hash not starting with `#/` is ignored** (so skip-link `#main` works). Unknown id → "Project not found" + "All projects" link.
- On `hashchange`: render, `scrollTo(0,0)`, move focus to the view's `<h1>` (`tabindex="-1"`), set `document.title` = `"<project name> — <company name>"` / `company.name`.
- Never use plain `#section` anchors for in-page nav — use buttons + `scrollIntoView`.

### Home — first screen (Clarity = 30 pts, most important)
1. Top bar: company name as text wordmark (from data), theme toggle, "Projects", "Contact".
2. Hero: small label = `company.name`; **`<h1>` = `company.tagline`** (falls back to name); first paragraph of `about` under it; CTA button "See all projects" (scrolls).
3. **Status summary row** in the hero, computed from data: e.g. "2 ready to use · 1 in beta · 1 in development". Answers "what can I use today" in 10 s. Each chip doubles as a status filter (extras).
4. Must look complete when `tagline`/`about` are missing (just the name + projects).

### Home — projects
- **Grouped by status** in rank order, one `<h2>` per group with the hint ("Ready to use — available today"). Inside a group: `featured` first, then name (`localeCompare`). Empty groups not rendered.
- Card (whole card is one link to `#/projects/<id>`; inner content is text, no nested links):
  - name (h3) + status badge + status_note
  - tagline (bold-ish)
  - summary (the main text — never clamped)
  - "For: " + audience
  - meta row: category · "Part of <parent name>" if parent exists
  - "Featured" marker / larger card span for `featured`
  - footer: "Details →"
- Grid: `repeat(auto-fill, minmax(min(100%, 320px), 1fr))`. Looks fine with 1 project and with 40.
- Optional: same-origin image as a small square icon on the card; external image → nothing on the card.
- Search input + status/category chips above the grid (extras, R10).

### Home — bottom
- "About" section: all `about` paragraphs (`white-space: pre-line` for single `\n`).
- Contact: `mailto:` link (via `safeUrl`), company links with kind icons. Footer with company name.

### Project page — every present field, nothing empty
Order: back link "All projects" → name `<h1>` → status badge + status_note + "Featured" → tagline → image (same-origin `<img>` with `alt=""`/name, `onerror` removes the figure; external → link) → **summary** (lead) → audience ("Who it's for") → highlights (big numbers grid) → install (`<pre><code>` + Copy button with `aria-live` "Copied", fallback: select text) → description (paragraphs) → features (grid of title + text) → links (icon per known kind: site, docs, github, download, paper, video, community, social; others = plain link; unsafe = plain text) → facts list (`<dl>`): category, tags (chips), license, updated, parent → "Part of" (link or raw id) → "Includes" (children links).

### Text everywhere
- `dir="auto"` on every element that holds data text (RTL / Arabic in stress data).
- Fluid type with `clamp()`, max line length ~70ch for long text.

## 6. Self-check script (`scripts/check.mjs`) — the gate, automated

Use `playwright` (devDependency) + a tiny static server (`node:http`, no rewrites, same as the jury's). For each dataset in [`frontend-kit/site.json`, `frontend-kit/site.stress.json`, `stress40.json`]: copy `dist/` to a temp dir, replace `site.json`, serve on 127.0.0.1, then at 360×800, 768×1024, 1440×900:

1. Home shows `company.name` and **every** project `name` (text visible in DOM).
2. For every project: `/#/projects/<id>` shows its name and summary (if summary present).
3. No `pageerror`, no console errors, no failed responses (status ≥ 400) for build files.
4. No request to a host other than `127.0.0.1`.
5. `document.title !== 'XSS'`, no `<b>`/`<script>`/`<img src=x>` element created from data, the `javascript:` link label is not an `<a href="javascript:...">`.
6. `document.documentElement.scrollWidth <= innerWidth` on home and every project page.
7. Body text does not contain the words `null` or `undefined` (as words), no element with data class that is empty.
8. For the stress sets: page text contains none of `Soup`, `MePlay`, `trysoup`.
9. Size: `dist` ≤ 15 MB; sum of home-page transferred bytes excluding data images ≤ 1500 KB.

`scripts/make-stress40.mjs`: take `site.stress.json`, clone projects with new ids until there are 40 (keep the broken ones), write `stress40.json`.

`npm run check` = build + run all of the above, exit 1 on any failure. Also run Lighthouse (mobile) once manually in Chrome DevTools on home + one project page; target ≥ 95 both.

## 7. Extras (only after §6 is green)

1. Search (name, tagline, summary, tags, category) + status chips; shows "No projects match" + "Clear" button; result count in `aria-live`.
2. Dark theme: CSS variables, follows `prefers-color-scheme`, toggle button (`aria-pressed`) saved in `localStorage`; tiny inline script in `<head>` sets the theme before paint (no flash).
3. Motion: short fade/lift on cards; everything inside `@media (prefers-reduced-motion: no-preference)`.
4. Copy button for install; parent ↔ children links (already in §5).
5. Keyboard: skip link, visible `:focus-visible` ring in both themes, logical tab order, all controls are real `<button>`/`<a>`.

## 8. Build, zip, release

- `npm run build` → `dist/` must contain `index.html`, `site.json`, `images/`, `assets/`, `favicon.svg`.
- Zip **contents** of `dist` (no parent folder), forward-slash paths. Do not use Windows PowerShell 5.1 `Compress-Archive` (may write `images\x.svg` paths). Use, from Git Bash:
  `cd dist && python -m zipfile -c ../dist.zip * && cd .. && python -m zipfile -l dist.zip`
  → listing must show `index.html` at top level and `images/soup-wall-mark.svg` with `/`.
- Test the zip like the jury: unzip into an empty temp folder, `python -m http.server 8000 --bind 127.0.0.1` there, open `/` and `/#/projects/soup-cli`.
- Public GitHub repo + release named **`submission`** with asset `dist.zip`: `gh release create submission dist.zip --title submission`. **The owner (human) pushes and publishes, not an agent.**

## 9. README (≤ 300 words of notes)

- One-command build: `npm ci && npm run build`; `npm run check` for the self-test; how to zip.
- Live copy link (optional: GitHub Pages works because routes use `#`).
- Notes: who it is designed for (a non-technical visitor first, then developers), main decisions (status-grouped home, plain-language status words, vanilla TS for speed, data-to-DOM only via `textContent`, cross-origin images not auto-loaded), what's next, what AI tools were used for.

---

## 10. Agent split

Phase 1 must finish before Phase 2. Phase 2 agents touch **different files**.

### Phase 1 — Agent A "Core" (one agent)
> Read `PLAN.md` and `frontend-kit/frontend-brief-en.pdf`. Build sections 1–5 of PLAN.md: Vite + vanilla TS scaffold, `public/` data copy, `src/data.ts`, `src/dom.ts`, router, home and project views, and a clean base `src/styles.css` (responsive, light theme, status colours with AA contrast). Obey rules R1–R10. Done = `npm run build` works, `dist/` served by `python -m http.server` shows both datasets (`site.json` and `site.stress.json` renamed) correctly at 360/768/1440 with no console errors. Do not add dependencies other than vite and typescript.

### Phase 2 — run in parallel
**Agent B "QA"** — files: `scripts/*`, `package.json` scripts/devDependencies only.
> Read `PLAN.md` §6. Write `scripts/make-stress40.mjs` and `scripts/check.mjs` and the `npm run check` script. Run it. Do not fix app code; report every failure with dataset, width, URL and what failed.

**Agent C "Design"** — files: `src/styles.css` (+ class names in views only if needed).
> Read `PLAN.md` §0, §5. Polish the visual design so it looks like a serious product company: type scale, spacing rhythm, card hierarchy, status badges, hero, project page layout, highlights, features grid. Check 360/768/1440 with `site.json`, `site.stress.json` and a 40-project set. Keep R8/R9. Lighthouse mobile A11y ≥ 95 (contrast!).

**Agent D "Extras"** — files: `src/extras/*.ts` + minimal hooks in `main.ts`/`home.ts`.
> Read `PLAN.md` §7 and R10. Add search + status chips, dark theme with toggle, reduced-motion-safe motion, copy button, keyboard/focus polish. Never hide projects by default; never persist filters.

### Phase 3 — Agent A again (or the owner)
> Fix every failure from Agent B's report, re-run `npm run check` until green, run Lighthouse mobile on home + `/#/projects/soup-cli`, write README per §9, build and zip per §8, verify the zip in a clean folder. Stop before pushing — the owner publishes the repo and the `submission` release.
