#!/usr/bin/env python3
"""Generate an unmatched-streets report and a CSV template for ground verification.

Outputs:
- tools/unmatched_streets.txt  (human-readable report)
- tools/streets_to_verify.csv  (street_name,categories,verified) for field work

A street is "matched" if it has a commodity entry in data.js. Unmatched streets
are listed with empty categories so a human can fill them in. Do NOT guess.
"""
import csv, json, os, re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

def read(p): return open(os.path.join(ROOT,p), encoding='utf-8').read()

def extract_js_array(name, text):
    m = re.search(rf'window\.{re.escape(name)}\s*=\s*(\{{|\[)', text)
    if not m: return None
    start = m.start(1)
    depth=0; in_str=False; quote=''; esc=False
    for i in range(start, len(text)):
        ch=text[i]
        if in_str:
            if esc: esc=False
            elif ch=='\\': esc=True
            elif ch==quote: in_str=False
        else:
            if ch in ('"',"'"): in_str=True; quote=ch
            elif ch in '{[': depth+=1
            elif ch in '}]':
                depth-=1
                if depth==0: return text[start:i+1]
    return None

def js_to_json(chunk):
    chunk=re.sub(r'//.*','',chunk)
    chunk=re.sub(r'([\{,]\s*)([A-Za-z_][A-Za-z0-9_]*)(\s*:)', r'\1"\2"\3', chunk)
    def sq(m): return '"'+m.group(1).replace('"','\\"')+'"'
    chunk=re.sub(r"'([^'\\]*(?:\\.[^'\\]*)*)'", sq, chunk)
    chunk=re.sub(r',(\s*[}\]])', r'\1', chunk)
    return json.loads(chunk)

text=read('data.js')
streets = js_to_json(extract_js_array('STREETS', text))
ways=json.load(open(os.path.join(ROOT,'streets.json')))

def norm(s): return re.sub(r"[̀-ͯ'’]",'', s.lower())
def base_key(n): return re.sub(r"\b(street|road|avenue|mtaa|wa|barabara|ya)\b",'', norm(n)).replace('&',' ').replace('/',' ').replace('-',' ').strip()
ALIAS={ 'agrey':'aggrey','kongo':'congo','narung ombe':'narungombe','mchikichini':'mchikichi','sukukuu':'sikukuu'}
def canon(n):
    k=re.sub(r'\s+',' ', base_key(n)).strip()
    return ALIAS.get(k,k)

# build map of canonical -> display name + aliases
by={}
for w in ways:
    k=canon(w['name'])
    if not k: continue
    e=by.setdefault(k, {'name':w['name'],'names':set()})
    e['names'].add(w['name'])
    # prefer nicely cased
    if w['name'][0].isupper() and (not e['name'][0].isupper() or len(w['name'])<=len(e['name'])):
        e['name']=w['name']

# known keys from data.js
known={}
for s in streets:
    for n in s.get('names',[]):
        known[canon(n)] = s

matched=[]; unmatched=[]
for k,e in sorted(by.items(), key=lambda kv: kv[1]['name'].lower()):
    entry=known.get(k)
    row={'street_name': e['name'], 'aliases': '; '.join(sorted(e['names'])), 'categories':'|'.join(entry.get('cats',[])) if entry else '', 'verified': 'yes' if entry and not entry.get('sample') else ('sample' if entry else 'no')}
    (matched if entry else unmatched).append(row)

os.makedirs(os.path.join(ROOT,'tools'), exist_ok=True)
# CSV for all streets (so a human can fill any)
csv_path=os.path.join(ROOT,'tools','streets_to_verify.csv')
with open(csv_path,'w',newline='',encoding='utf-8') as f:
    w=csv.DictWriter(f, fieldnames=['street_name','categories','verified','notes'])
    w.writeheader()
    for row in matched+unmatched:
        w.writerow({'street_name':row['street_name'],'categories':row['categories'],'verified':row['verified'],'notes':''})

report_path=os.path.join(ROOT,'tools','unmatched_streets.txt')
with open(report_path,'w',encoding='utf-8') as f:
    f.write('Kariakoo street name match report\n')
    f.write('Source: streets.json (OSM, bbox-clipped to ward boundary)\n')
    f.write(f'Total unique streets (after merge): {len(by)}\n')
    f.write(f'Matched to data.js entries: {len(matched)}\n')
    f.write(f'Unmatched (no commodity data): {len(unmatched)}\n\n')
    f.write('MATCHED (sample data, needs ground verification):\n')
    for r in matched:
        f.write(f"- {r['street_name']}  [{r['categories'] or 'none'}]  ({r['verified']})\n")
    f.write('\nUNMATCHED (commodities left empty on purpose):\n')
    for r in unmatched:
        f.write(f"- {r['street_name']}\n")
    f.write('\nNOTES:\n')
    f.write('- Merged as same street: Aggrey/Agrey, Congo/Kongo/Congo street, Mchikichi/Mchikichini, Swahili Road/Street, Nyamwezi Road/Street.\n')
    f.write('- "Kipata & Sukukuu Street" and "Kipata & Swahili Street" are kept as their own entries (combined names in OSM); searching "Sukukuu" or "Swahili" also matches them via aliases.\n')
    f.write('- Commodities are NOT guessed. Fill tools/streets_to_verify.csv on the ground, then update data.js.\n')

print(f'Wrote {csv_path}')
print(f'Wrote {report_path}')
print(f'Total unique: {len(by)}  matched: {len(matched)}  unmatched: {len(unmatched)}')
