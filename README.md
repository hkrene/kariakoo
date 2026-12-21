# Ramani Kariakoo (prototype)

## Run it
    python3 -m http.server 8000      then open http://localhost:8000
To put it online, upload the folder to Netlify, Vercel or GitHub Pages.
GPS and offline mode need HTTPS (localhost also works).

## Add real data (data.js)
- STREETS: what each street sells. PLACES: buildings.
- Open the site with `?edit` at the end, tap ＋, tap a building, copy the line into PLACES.
- Set `sample:false` once verified.
- Set CONFIG.whatsapp to receive "Report a change" messages.

## Before a public launch
The free street, tile and routing servers are shared community services with usage limits.
Save the street data as a file and pick a routing plan (e.g. openrouteservice) if traffic grows.
Keep the OpenStreetMap credit visible.

## Market boundary
The download does not include a boundary. To add one:
1. Run `python3 get_boundary.py` in this folder (needs internet).
2. Open the printed link and confirm it is the area you mean.
3. Reload the app. It now stays inside that outline.
OpenStreetMap is community-mapped, not an official source. To verify it, compare with
ward boundaries from Ilala Municipal Council or Tanzania's National Bureau of Statistics.
The ward and the trading area may differ; to use your own outline, draw it at geojson.io
and save it as boundary.geojson. Walking routes come from a public server and can
leave the outline; the app warns when they do.

## If streets do not load
Run `python3 get_streets.py` once (needs internet) and keep the `streets.json` it creates next to
`index.html`. The app uses that file first, so it no longer depends on the Overpass servers.
# kariakoo
