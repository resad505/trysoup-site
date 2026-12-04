# Frontend: The New trysoup.dev — kit

- `site.json` — the real content of the site: the company and every Soup project. Put it next to your `index.html`.
- `site.stress.json` — awkward data in the same format (fictional company "Acme Labs"): long and unbroken text,
  missing and `null` fields, an unknown status, a broken image, HTML that must show as text, non-Latin scripts.
  Rename it to `site.json` in your build to test. The hidden sets used for judging are like it, with other content.
- `images/` — images referenced by `site.json` (paths are relative to `site.json`).

The full rules are in the brief (`frontend-brief-en.pdf`). A quick local check of the judging setup:

    cd dist && python3 -m http.server 8000      # plain static server, no rewrites
    open http://127.0.0.1:8000/ and http://127.0.0.1:8000/#/projects/soup-cli
