# MBA Panrom — memory book

A static, dependency-free, infinite-scroll timeline: sticky India map + dated chapters. Hosts as-is on GitHub Pages.

## Structure
- `index.html` — page skeleton
- `css/styles.css` — all styling (tokens at the top)
- `js/app.js` — renders `data/data.json`, drives the map from scroll position
- `data/data.json` — **all content**: members, places, chapters, events
- `assets/photos/` — put your photos and videos here

## Deploy on GitHub Pages
1. Create a repo (e.g. `mba-pantom`) and upload everything in this folder.
2. Repo → Settings → Pages → Source: *Deploy from a branch* → `main` / root.
3. Open `https://<your-username>.github.io/mba-pantom/`.

## Preview locally
`python3 -m http.server` in this folder, then open http://localhost:8000
(Opening `index.html` by double-click will not work, because the page fetches `data/data.json`.)

## Add photos or videos to an event
Copy the file into `assets/photos/`, then fill that event's `media` in `data.json`:

    "media": [
      { "type": "image", "src": "assets/photos/cat-day.jpg", "caption": "Post-exam chai" },
      { "type": "video", "src": "assets/photos/fengal.mp4", "poster": "assets/photos/fengal.jpg", "caption": "Chennai in the dark" }
    ]

Tips: resize photos to ~1600px wide, keep videos short (under ~20 MB) for fast loading on phones.

## Add or fix an event
Add an object to `events` (order does not matter, the page sorts by `date`):
`id`, `date` (YYYY-MM-DD), optional `precision` (`day` | `month` | `year`) or `label` (e.g. `["Spring","2025"]`),
`chapter`, `title`, `text`, optional `quote`, `tags`, `media`, and `moves` (e.g. `{"rishi": "anand"}`) to move a pin on the map.
New cities go in `places` with `lat`/`lon`.
Events with a `verify` field have approximate dates; fix them and delete the field.
