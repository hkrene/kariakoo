# Ramani Kariakoo (prototype)

Simple mobile-first map web app for navigating Kariakoo market (Dar es Salaam). No login, no accounts.

## Run locally

```bash
python3 -m http.server 8000
# then open http://localhost:8000
```

Do not use `file://` (fetch/service worker/geolocation need HTTP).

## Deploy (static hosting)

Works on Netlify, Vercel, or GitHub Pages (static files, no build step).

### Netlify
1. Push this folder to a Git repo (or drag-drop the folder in Netlify).
2. Build command: *(none)*. Publish directory: `.` (repo root).
3. Deploy. Netlify serves over HTTPS automatically.

### Vercel
1. Import the Git repo in Vercel.
2. Framework preset: **Other**. Build command: *(none)*. Output directory: `.`
3. Deploy (HTTPS automatic).

### GitHub Pages
1. Push to GitHub.
2. Repo Settings → Pages → Deploy from branch (`main`, `/root`).
3. Site will be served over HTTPS.

### HTTPS / GPS / offline
- GPS (`Nipeleke` / locate) and the service worker need HTTPS (localhost is also allowed).
- After first load, the app shell/data can work offline; basemap tiles may be missing if not cached.

## Design tokens / UI notes

- Brand: deep green `#14532d` (primary/actions), accent yellow `#facc15` (selection/highlight).
- Surfaces/text use CSS tokens in `styles.css` (`--surface`, `--surface-raised`, `--ink`, `--muted`, `--line`) with light defaults and dark overrides (`prefers-color-scheme: dark` + manual `[data-theme="dark|light"]`).
- Warning tokens: light `--warn-bg:#fef3c7`, `--warn-text:#78350f`, `--warn-border:#d97706`; dark `--warn-bg:#3b2f0b`, `--warn-text:#fde68a`, `--warn-border:#a16207` (WCAG AA contrast).
- Map/Satellite toggle is config-driven (`CONFIG.satellite` in `data.js`) and remembers choice in localStorage; satellite tiles are not cached by the service worker.
- Basemap POI filtering is configurable via `CONFIG.poi.keep/hide` in `data.js`.

## Data (edit `data.js`)

- `STREETS`: what each street sells. `PLACES`: buildings.
- Open the site with `?edit` at the end, tap `+`, tap a building, copy the generated `PLACES` line.
- Optional place fields: `floor`, `shops` ("10-30"), `note`, `phone`.
- Set `sample:false` only after verifying on the ground.
- `CONFIG.whatsapp`: leave empty unless you intentionally want a public "Report a change" WhatsApp number.

## Ground verification workflow

1. Run `python3 tools/build_unmatched_report.py` to regenerate:
   - `tools/unmatched_streets.txt` (human report)
   - `tools/streets_to_verify.csv` (fill this in)
2. Give `tools/streets_to_verify.csv` to someone on the ground. Fill **"what is sold (plain words)"** and **categories_codes** (use: `shoes, clothes, mtumba, electronics, utensils, fabrics`). Set `verified` to `yes` only when checked.
3. Preview changes: `python3 tools/apply_csv.py`
4. Apply: `python3 tools/apply_csv.py --write` (marks `sample:false` only for rows where `verified` is yes; does not guess commodities).
5. Validate: `python3 tools/check_data.py`

## Market boundary

Current `boundary.geojson` is the **OSM Kariakoo ward outline (relation 5559150, approximate/not official)**, used until a confirmed trading-area outline is provided. Keep `boundary.ward.geojson` as a copy.
To replace: save a confirmed GeoJSON Polygon/MultiPolygon as `boundary.geojson`.
Regenerate streets after boundary change:

```bash
python3 get_streets.py   # downloads named streets into streets.json (needs internet)
```

## If streets do not load

Keep the generated `streets.json` next to `index.html`. The app uses it first and falls back to Overpass only if missing. `streets.full.json` is the larger bbox download; `streets.json` is the ward-bbox-clipped version.

## Routing

Routing is client-side over a walking graph built from local street segments (snapped/joined at crossings, clipped to boundary). If graph routing fails, the app tries the public OSRM foot server and always offers a Google Maps link as backup. Public routing servers have usage limits; for growth, self-host routing or use a properly proxied service (do not embed private API keys in client code).

## Attribution & usage limits

- Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) (ODbL). Keep attribution visible.
- Basemap tiles/style by [OpenFreeMap](https://openfreemap.org/) / OpenMapTiles (check their current terms/limits before heavy traffic).
- Public Overpass/OSRM endpoints are shared community services with rate/availability limits; the app degrades gracefully but you should host/caches street data (`streets.json`) and consider your own routing for production traffic.
- No analytics, no trackers.

## Privacy / safety

- No accounts, no backend.
- Do not commit real personal phone numbers or API keys. `CONFIG.whatsapp` is empty by default.
