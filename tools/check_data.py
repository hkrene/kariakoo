#!/usr/bin/env python3
"""Validate Kariakoo map data files.

Checks:
- data.js parses (STRUCT node/JS extraction) and has expected shapes
- categories referenced by STREETS/PLACES exist
- PLACES have name, cats, and either lat/lon or corner
- PLACES with lat/lon are inside boundary.geojson (if present)
- duplicate place names
- street name keys that look duplicated in STREETS
- reports count of sample:true entries

Exits non-zero on errors. Warnings are printed but do not fail unless --strict.
"""
import json, math, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
STRICT = '--strict' in sys.argv

def read(p):
    return open(os.path.join(ROOT,p), encoding='utf-8').read()

def extract_js_array(name, text):
    # extract `window.NAME = [ ... ];` or object
    m = re.search(rf'window\.{re.escape(name)}\s*=\s*(\{{|\[)', text)
    if not m: return None
    start = m.start(1)
    depth = 0; in_str=False; quote=''; esc=False
    for i in range(start, len(text)):
        ch=text[i]
        if in_str:
            if esc: esc=False
            elif ch=='\\': esc=True
            elif ch==quote: in_str=False
        else:
            if ch in ('"',"'"):
                in_str=True; quote=ch
            elif ch in '{[': depth+=1
            elif ch in '}]':
                depth-=1
                if depth==0:
                    chunk=text[start:i+1]
                    # convert JS-ish to JSON-ish: quote keys, remove trailing commas, single->double quotes (best-effort)
                    return chunk
    return None

def js_to_json(chunk):
    # remove JS comments
    chunk=re.sub(r'//.*','',chunk)
    # quote unquoted keys
    chunk=re.sub(r'([\{,]\s*)([A-Za-z_][A-Za-z0-9_]*)(\s*:)', r'\1"\2"\3', chunk)
    # single quotes to double (naive but ok for our data)
    def sq(m):
        inner=m.group(1).replace('"','\\"')
        return '"'+inner+'"'
    chunk=re.sub(r"'([^'\\]*(?:\\.[^'\\]*)*)'", sq, chunk)
    # trailing commas
    chunk=re.sub(r',(\s*[}\]])', r'\1', chunk)
    return json.loads(chunk)

def load_boundary():
    p=os.path.join(ROOT,'boundary.geojson')
    if not os.path.exists(p): return None
    g=json.load(open(p))
    geom=g.get('geometry', g)
    if geom.get('type')=='Polygon': return geom['coordinates']
    if geom.get('type')=='MultiPolygon': return [poly for mp in geom['coordinates'] for poly in mp]
    return None

def in_ring(p,r):
    x,y=p; c=False; j=len(r)-1
    for i in range(len(r)):
        a,b=r[i]; d,e=r[j]
        if ((b>y)!=(e>y)) and (x < (d-a)*(y-b)/(e-b)+a): c=not c
        j=i
    return c

def inside(pt, rings):
    if not rings: return True
    return any(in_ring(pt, rings[0]) and not any(in_ring(pt,h) for h in rings[1:]) for rings in [rings] ) if False else any(in_ring(pt, r0) and not any(in_ring(pt,h) for h in rest) for r0,*rest in [rings[0:1]+[]])

# simpler: rings list where first is outer for Polygon; handle our structure
def inside_any(pt, rings):
    # rings is list of rings for Polygon, or list-of-polygons flattened; easier handle directly
    pass

def point_inside(pt, geom_rings):
    # geom_rings: list of polygons, each polygon is [outer, ...holes]
    for poly in geom_rings:
        outer=poly[0]; holes=poly[1:]
        if in_ring(pt, outer) and not any(in_ring(pt,h) for h in holes):
            return True
    return False

errors=[]; warnings=[]
text=read('data.js')
cats = js_to_json(extract_js_array('CATEGORIES', text))
streets = js_to_json(extract_js_array('STREETS', text))
places = js_to_json(extract_js_array('PLACES', text))
config = js_to_json(extract_js_array('CONFIG', text)) if extract_js_array('CONFIG', text) else {}

allowed=set(cats.keys())
# categories
for i,s in enumerate(streets):
    for c in s.get('cats',[]):
        if c not in allowed: errors.append(f'STREETS[{i}] ({s.get("names")}) unknown category: {c}')
    if not s.get('names'): errors.append(f'STREETS[{i}] missing names')
# street name dupes (normalised)
def nkey(n): return re.sub(r"\b(street|road|avenue|mtaa|wa|barabara|ya)\b",'', re.sub(r"[^a-z0-9 ]",'', n.lower())).strip()
seen={}
for s in streets:
    for n in s.get('names',[]):
        k=nkey(n)
        if k in seen: warnings.append(f'STREETS duplicate name key "{k}" ({seen[k]} vs {n})')
        else: seen[k]=n

# places
place_names={}
for i,p in enumerate(places):
    if not p.get('name'): errors.append(f'PLACES[{i}] missing name')
    for c in p.get('cats',[]):
        if c not in allowed: errors.append(f'PLACES[{i}] ({p.get("name")}) unknown category: {c}')
    has_ll = p.get('lat') is not None and p.get('lon') is not None
    has_corner = isinstance(p.get('corner'), list) and len(p['corner'])==2
    if not has_ll and not has_corner:
        errors.append(f'PLACES[{i}] ({p.get("name")}) needs lat/lon or corner')
    nm=(p.get('name') or '').strip().lower()
    if nm:
        if nm in place_names: warnings.append(f'PLACES duplicate name "{p.get("name")}" (#{place_names[nm]} and #{i})')
        else: place_names[nm]=i

# boundary containment
geom=None
bp=os.path.join(ROOT,'boundary.geojson')
if os.path.exists(bp):
    g=json.load(open(bp))
    geom=g.get('geometry', g)
    if geom.get('type')=='Polygon': polys=[geom['coordinates']]
    elif geom.get('type')=='MultiPolygon': polys=geom['coordinates']
    else: polys=[]
    for i,p in enumerate(places):
        if p.get('lat') is not None and p.get('lon') is not None:
            pt=[p['lon'],p['lat']]
            if polys and not point_inside(pt, polys):
                warnings.append(f'PLACES[{i}] ({p.get("name")}) is outside boundary.geojson')

sample_streets=sum(1 for s in streets if s.get('sample'))
sample_places=sum(1 for p in places if p.get('sample'))
known_streets=sum(1 for s in streets if s.get('cats'))

print(f'Categories: {len(cats)}')
print(f'Streets entries: {len(streets)} ({known_streets} with categories, {sample_streets} sample:true)')
print(f'Places: {len(places)} ({sample_places} sample:true)')
print(f'Boundary: {"present" if os.path.exists(bp) else "missing"}')
print(f'Errors: {len(errors)}')
for e in errors: print('ERROR:', e)
print(f'Warnings: {len(warnings)}')
for w in warnings: print('WARN:', w)

if errors or (STRICT and warnings):
    sys.exit(1)
