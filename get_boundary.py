#!/usr/bin/env python3
"""Download the OpenStreetMap outline of Kariakoo into boundary.geojson."""
import json, urllib.parse, urllib.request

q = urllib.parse.urlencode({"q": "Kariakoo, Ilala, Dar es Salaam", "format": "jsonv2",
                            "polygon_geojson": 1, "limit": 10})
req = urllib.request.Request("https://nominatim.openstreetmap.org/search?" + q,
                             headers={"User-Agent": "ramani-kariakoo-prototype"})
for r in json.load(urllib.request.urlopen(req, timeout=30)):
    if r["geojson"]["type"] in ("Polygon", "MultiPolygon"):
        with open("boundary.geojson", "w") as f:
            json.dump({"type": "Feature", "properties": {"name": r["display_name"], "osm": f'{r["osm_type"]}/{r["osm_id"]}'},
                       "geometry": r["geojson"]}, f)
        print("Saved:", r["display_name"])
        print("Check it: https://www.openstreetmap.org/%s/%s" % (r["osm_type"], r["osm_id"]))
        break
else:
    print("No outline found. Draw it at https://geojson.io and save it as boundary.geojson")
