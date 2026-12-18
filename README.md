# Memory Book

A static, dependency-free collection of interactive memory books. Hosts as-is on GitHub Pages with hash-based routing (`#/` for the home page, `#/<id>` for each journey).

See [ARCHITECTURE.md](ARCHITECTURE.md) for the full design guide, renderer contract, and conventions for adding new journeys or custom layouts.

## Quick Structure
- `index.html` — page shell + top navigation bar
- `css/styles.css` — shared styling and tokens
- `js/app.js` — hash router, home page, and journey dispatcher
- `js/renderers/` — reusable journey patterns (`timeline-map`, `trip`, `gallery`)
- `data/journeys.json` — manifest of all journeys shown on the home page
- `journeys/<id>/` — self-contained folder per journey (`data.json`, `photos/`, optional `view.js` & `styles.css`)

## Preview locally
`python3 -m http.server` in this folder, then open http://localhost:8000
(Opening `index.html` directly from disk will not work, because the page fetches JSON and ES modules.)
