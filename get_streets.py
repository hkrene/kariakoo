#!/usr/bin/env python3
"""Download Kariakoo's named streets once and save them as streets.json.
The app then loads this file instead of asking Overpass every time.
Usage: python3 get_streets.py            (uses boundary.geojson if present)
"""
import json, os, urllib.parse, urllib.request

BBOX = (-6.828, 39.266, -6.812, 39.283)  # south, west, north, east (same as data.js)
if os.path.exists("boundary.geojson"):
    g = json.load(open("boundary.geojson"))
    g = g["geometry"] if "geometry" in g else g
    pts = [p for poly in ([g["coordinates"]] if g["type"] == "Polygon" else g["coordinates"]) for p in poly[0]]
    BBOX = (min(p[1] for p in pts), min(p[0] for p in pts), max(p[1] for p in pts), max(p[0] for p in pts))

query = '[out:json][timeout:60];way["highway"]["name"](%s,%s,%s,%s);out geom;' % BBOX
for url in ["https://overpass-api.de/api/interpreter", "https://overpass.kumi.systems/api/interpreter",
            "https://overpass.private.coffee/api/interpreter"]:
    try:
        req = urllib.request.Request(url, urllib.parse.urlencode({"data": query}).encode(),
                                     {"User-Agent": "ramani-kariakoo-prototype"})
        els = json.load(urllib.request.urlopen(req, timeout=90))["elements"]
        data = [{"name": e["tags"]["name"], "line": [[p["lon"], p["lat"]] for p in e["geometry"]]} for e in els]
        if data:
            json.dump(data, open("streets.json", "w"), separators=(",", ":"))
            print("Saved %d street pieces. Names:" % len(data))
            print(", ".join(sorted({d["name"] for d in data})))
            break
    except Exception as ex:
        print("Failed", url, ex)
else:
    print("No server answered. Try again later or from another network.")
