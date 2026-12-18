# Memory Book — Architecture & Design Guide

> **For future developers & AI agents:** Read this file before modifying or adding journeys. It defines the project conventions so every new memory book fits cleanly without bloating shared files.

## Core Principles
1. **Keep docs in sync**: Whenever new architectural decisions, journey types, or design conventions are introduced, update `ARCHITECTURE.md` (and `README.md` if user-facing) in the same change so future sessions and AI agents always have accurate context.
2. **Static & dependency-free**: Vanilla HTML, CSS, and ES Modules (`<script type="module">`). No build step, no bundler, hosts directly on GitHub Pages.
2. **Hash-based routing**:
   - `#/` (or empty hash) renders the **Home Page** from `data/journeys.json`.
   - `#/<id>` renders a **Journey Page** by looking up `<id>` in `data/journeys.json`.
   - Navigating back to `#/` or switching journeys must cleanly tear down any scroll listeners, `IntersectionObserver`s, `requestAnimationFrame` loops, and per-journey `<link>` tags via the cleanup function returned by each renderer.
3. **Self-contained journey folders (`journeys/<id>/`)**:
   - Every journey has its own folder under `journeys/<id>/` containing its `data.json`, its `photos/` directory, and (only if needed) its own custom `view.js` and/or `styles.css`.
4. **Shared patterns vs. custom layouts**:
   - If a journey fits an existing pattern, **reuse** a shared renderer in `js/renderers/` (`timeline-map`, `trip`, `gallery`). Do not duplicate renderer code.
   - If a journey has a **100% unique layout**, put a `view.js` (and optional `styles.css`) inside `journeys/<id>/` and point to it in `data/journeys.json` via `viewFile` / `styleFile`.

---

## Directory Layout

```text
memory-book/
├── index.html                  # App shell: progress bar, floating topbar, #app container
├── ARCHITECTURE.md             # This design guide
├── README.md                   # Quickstart & local preview instructions
├── css/
│   └── styles.css              # Shared design tokens, home page, and shared renderer styles
├── data/
│   └── journeys.json           # Master manifest of all journeys shown on the home page
├── js/
│   ├── app.js                  # Hash router, home page renderer, journey loader & cleanup
│   ├── dom.js                  # Shared helpers: el(), svg(), dateParts(), mediaItem(), wireReveal(), renderFooter()
│   ├── registry.js             # Renderer registry: registerJourney(type, fn), getRenderer(type)
│   └── renderers/              # Reusable journey pattern renderers
│       ├── timeline-map.js     # type: "timeline-map" (cover, crew, sticky India map + timeline, finale)
│       ├── trip.js             # type: "trip" (cover + chapter/day timeline, no map)
│       └── gallery.js          # type: "gallery" (cover + photo-first polaroid grid)
└── journeys/                   # One self-contained folder per journey
    └── mba/
        ├── data.json           # Content for MBA Panrom
        └── photos/             # Media files for MBA Panrom
```

---

## Manifest Schema (`data/journeys.json`)

```json
{
  "site": {
    "kicker": "Our collection",
    "title": "Memory Book",
    "tagline": "Trips, milestones, and chapters worth keeping."
  },
  "journeys": [
    {
      "id": "mba",
      "type": "timeline-map",
      "title": "MBA Panrom",
      "tagline": "Five friends. One CAT dream. Every chapter since.",
      "dateRange": "2017 – 2026",
      "badge": "Timeline & Map",
      "accent": "#9f1239",
      "coverPhoto": "journeys/mba/photos/Ros&Nav.JPG",
      "dataFile": "journeys/mba/data.json"
    }
  ]
}
```

Optional fields on a journey entry:
- `viewFile`: e.g. `"journeys/custom-trip/view.js"` — dynamically imported ES module whose `default` export is `render(container, data, entry)`.
- `styleFile`: e.g. `"journeys/custom-trip/styles.css"` — dynamically attached `<link>` while the journey is active and removed on navigation away.

---

## Renderer Contract

Every renderer (both shared renderers in `js/renderers/` and custom `journeys/<id>/view.js` modules) must follow this signature:

```js
export default function render(container, data, entry) {
  // 1. Build DOM inside `container` using helpers from `../../js/dom.js` (or `../dom.js`).
  // 2. Always set text via `textContent` (the `el()` helper's `text` prop), never `innerHTML` with JSON data.
  // 3. Return a cleanup function that disconnects observers, timers, and RAF loops.
  return () => {
    // cleanup
  };
}
```

---

## How to Add a New Journey

### Case A: Using an existing pattern (`timeline-map`, `trip`, or `gallery`)
1. Create `journeys/<id>/data.json` and `journeys/<id>/photos/`.
2. Reference media inside `data.json` as `"journeys/<id>/photos/<filename>"`.
3. Add an entry to `data/journeys.json` with `"id": "<id>"`, `"type": "<pattern>"`, and `"dataFile": "journeys/<id>/data.json"`.

### Case B: Designing a brand-new custom layout for one journey
1. Create `journeys/<id>/data.json`, `journeys/<id>/photos/`, and `journeys/<id>/view.js` (plus optional `journeys/<id>/styles.css`).
2. Export `default function render(container, data, entry)` in `view.js` returning a cleanup function.
3. Add the entry to `data/journeys.json` with `"viewFile": "journeys/<id>/view.js"` (and optional `"styleFile"`).
4. If the new layout turns out to be reusable for future journeys, promote it into `js/renderers/<new-type>.js`, call `registerJourney('<new-type>', renderFn)`, and import it in `js/app.js`.
