#!/usr/bin/env python3
"""Apply tools/streets_to_verify.csv to data.js STREETS entries.

Rules:
- Never guesses commodities.
- Only sets sample:false for rows where verified == yes (case-insensitive).
- Rows not verified yes keep sample:true (or existing sample value if already present).
- Updates/creates STREETS entries by matching street_name (canonicalized).
- Writes categories only from categories_codes column (pipe/comma/space separated),
  using known category keys from data.js. Plain-words column is for humans.

Usage:
  python3 tools/apply_csv.py          # dry-run summary
  python3 tools/apply_csv.py --write  # update data.js
"""
import csv, json, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CSV = os.path.join(ROOT, 'tools', 'streets_to_verify.csv')
DATA = os.path.join(ROOT, 'data.js')
WRITE = '--write' in sys.argv

def read(p): return open(p, encoding='utf-8').read()

def extract_js_array(name, text):
    m = re.search(rf'window\.{re.escape(name)}\s*=\s*(\{{|\[)', text)
    if not m: return None, None, None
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
                if depth==0: return start, i+1, text[start:i+1]
    return None,None,None

def js_to_json(chunk):
    chunk=re.sub(r'//.*','',chunk)
    chunk=re.sub(r'([\{,]\s*)([A-Za-z_][A-Za-z0-9_]*)(\s*:)', r'\1"\2"\3', chunk)
    def sq(m): return '"'+m.group(1).replace('"','\\"')+'"'
    chunk=re.sub(r"'([^'\\]*(?:\\.[^'\\]*)*)'", sq, chunk)
    chunk=re.sub(r',(\s*[}\]])', r'\1', chunk)
    return json.loads(chunk)

def norm(s): return re.sub(r"[̀-ͯ'’]",'', s.lower())
def base_key(n): return re.sub(r"\b(street|road|avenue|mtaa|wa|barabara|ya)\b",'', norm(n)).replace('&',' ').replace('/',' ').replace('-',' ').strip()
ALIAS={'agrey':'aggrey','kongo':'congo','narung ombe':'narungombe','mchikichini':'mchikichi','sukukuu':'sikukuu'}
def canon(n):
    k=re.sub(r'\s+',' ', base_key(n)).strip(); return ALIAS.get(k,k)

def parse_cats(s):
    parts=re.split(r'[|,;\s]+', (s or '').strip())
    return [p.strip().lower() for p in parts if p.strip()]

text=read(DATA)
cs,ce,cats_chunk = extract_js_array('CATEGORIES', text)
ss,se,streets_chunk = extract_js_array('STREETS', text)
cats = js_to_json(cats_chunk)
streets = js_to_json(streets_chunk)
allowed=set(cats.keys())

rows=list(csv.DictReader(open(CSV, encoding='utf-8')))
by={}
for i,s in enumerate(streets):
    for n in s.get('names',[]):
        by.setdefault(canon(n), i)

changes=[]; skipped=[]; errors=[]
for row in rows:
    name=(row.get('street_name') or '').strip()
    if not name: continue
    k=canon(name)
    verified=str(row.get('verified','')).strip().lower() == 'yes'
    codes=parse_cats(row.get('categories_codes') or row.get('categories') or '')
    unknown=[c for c in codes if c not in allowed]
    if unknown:
        errors.append(f'{name}: unknown category codes {unknown} (allowed: {sorted(allowed)})')
        continue
    if k in by:
        idx=by[k]
        s=streets[idx]
        old_cats=list(s.get('cats',[])); old_sample=s.get('sample', True)
        # Only update categories when the CSV provides them; never erase known data with empty.
        new_cats = codes if codes else old_cats
        new_sample = False if verified else (old_sample if old_sample is not None else True)
        if new_cats!=old_cats or new_sample!=old_sample:
            s['cats']=new_cats; s['sample']=new_sample
            # ensure the CSV street name is present as alias if different
            names=s.get('names',[])
            if not any(canon(n)==k for n in names): names.append(base_key(name))
            s['names']=names
            changes.append({'name':name,'old_cats':old_cats,'new_cats':new_cats,'old_sample':old_sample,'new_sample':new_sample})
        else:
            skipped.append(name)
    else:
        # create new entry only if there is something to add (categories or verified)
        if codes or verified:
            entry={'names':[base_key(name)], 'cats':codes, 'sample': (not verified)}
            streets.append(entry)
            by[k]=len(streets)-1
            changes.append({'name':name,'old_cats':None,'new_cats':codes,'old_sample':None,'new_sample':(not verified),'created':True})
        else:
            skipped.append(name)

print(f'Rows: {len(rows)}')
print(f'Changes: {len(changes)}')
print(f'Skipped (no change / no data): {len(skipped)}')
print(f'Errors: {len(errors)}')
for c in changes[:20]:
    flag=' CREATE' if c.get('created') else ''
    print(f" -{flag} {c['name']}: cats {c['old_cats']} -> {c['new_cats']}, sample {c['old_sample']} -> {c['new_sample']}")
if len(changes)>20: print(f' ... and {len(changes)-20} more')
for e in errors: print('ERROR:', e)

if errors:
    sys.exit(2)

if WRITE and changes:
    # render streets as JS
    lines=[]
    for s in streets:
        names=json.dumps(s.get('names',[]), ensure_ascii=False)
        catsj=json.dumps(s.get('cats',[]), ensure_ascii=False)
        sample='true' if s.get('sample') else 'false'
        lines.append(f'  {{ names:{names}, cats:{catsj}, sample:{sample} }}')
    new_block = 'window.STREETS = [\n' + ',\n'.join(lines) + '\n];'
    # replace
    text2 = text[:ss] + new_block + text[se:]
    open(DATA,'w',encoding='utf-8').write(text2)
    print(f'Wrote {DATA}')
elif WRITE:
    print('No changes to write.')
else:
    print('Dry run (use --write to apply).')
