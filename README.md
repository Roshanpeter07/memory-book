# Memory Book

A static, dependency-free collection of interactive memory books. Hosts as-is on GitHub Pages with hash-based routing (`#/` for the home page, `#/<id>` for each journey).

## Structure
- `index.html` — page shell + top navigation bar
- `css/styles.css` — all styling (tokens at the top)
- `js/app.js` — hash router, home page, and journey dispatcher
- `js/registry.js` — pluggable journey-type registry
- `js/dom.js` — shared DOM, SVG, date, and media helpers
- `js/renderers/` — one renderer per journey pattern:
  - `timeline-map.js` (`type: "timeline-map"`) — cover, crew cards, sticky India map + scroll-driven chapters, finale
  - `trip.js` (`type: "trip"`) — cover + chapter/day-by-day timeline without a map
  - `gallery.js` (`type: "gallery"`) — photo-first polaroid grid
- `data/journeys.json` — manifest of all journeys shown on the home page
- `data/mba.json` — content for the **MBA Panrom** journey
- `assets/photos/` — photos and videos

## Preview locally
`python3 -m http.server` in this folder, then open http://localhost:8000
(Opening `index.html` directly from disk will not work, because the page fetches JSON and ES modules.)

## Add a new journey
1. Create a JSON file in `data/` (e.g. `data/goa-2026.json`).
2. Add an entry to `journeys` in `data/journeys.json` with `id`, `type` (`timeline-map`, `trip`, or `gallery`), `title`, `tagline`, `dateRange`, `badge`, optional `coverPhoto` / `accent`, and `dataFile`.
3. To support a brand-new journey layout, create a renderer in `js/renderers/<your-type>.js`, call `registerJourney('<your-type>', renderFn)`, and import it in `js/app.js`.
