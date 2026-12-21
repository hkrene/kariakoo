/**
 * E2E smoke tests (stubbed network for determinism) + optional live smoke.
 * Run: node tests/e2e.js
 * Live: node tests/e2e.js --live
 */
import { chromium } from '/home/newton/.npm/_npx/e41f203b7505f1fb/node_modules/playwright/index.mjs';
import { spawn } from 'node:child_process';
import { setTimeout as delay } from 'node:timers/promises';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const PORT = 8000;
const BASE = `http://localhost:${PORT}/`;
const LIVE = process.argv.includes('--live');

function startServer() {
  const py = '/usr/bin/python3';
  const p = spawn(py, ['-m', 'http.server', String(PORT)], { cwd: ROOT, stdio: 'ignore' });
  p.on('error', ()=>{});
  return p;
}

async function waitForServer() {
  for (let i=0;i<30;i++) { try { const r=await fetch(BASE); if(r.ok) return; } catch {} await delay(200); }
  throw new Error('server not ready');
}

const results=[];
function ok(name, cond, detail='') { results.push({name, pass:!!cond, detail}); console.log(`${cond?'PASS':'FAIL'} ${name}${detail?` — ${detail}`:''}`); }

async function stubNetwork(context) {
  // stub network APIs for determinism; allow local files and CDN libs/tiles
  await context.route('**/*', async route => {
    const url = route.request().url();
    if (url.includes('routing.openstreetmap.de')) {
      const body = {routes:[{distance:250,duration:200,geometry:{type:'LineString',coordinates:[[39.2732,-6.8189],[39.2740,-6.8195],[39.2760,-6.8187]]}}]};
      return route.fulfill({status:200, contentType:'application/json', body:JSON.stringify(body)});
    }
    if (url.includes('overpass')) {
      return route.fulfill({status:504, contentType:'text/plain', body:'timeout'});
    }
    return route.continue();
  });
}

async function runStubbed(browser) {
  const context = await browser.newContext({viewport:{width:360,height:740}});
  await stubNetwork(context);
  const page = await context.newPage();
  const pageErrors=[]; page.on('pageerror', e=>pageErrors.push(String(e)));
  await page.goto(BASE, {waitUntil:'domcontentloaded', timeout:15000});
  await page.waitForTimeout(1500);

  // app should still boot with local streets.json/boundary and no map style
  const state = await page.evaluate(() => ({
    hasFuse: !!fuse, items: items.length, streets: items.filter(i=>i.type==='street').length,
    places: items.filter(i=>i.type==='place').length, rings: (typeof rings!=='undefined' && !!rings),
    status: document.getElementById('status').textContent, statusHidden: document.getElementById('status').hidden,
    q: !!document.getElementById('q'), unverifiedHidden: document.getElementById('unverified').hidden,
  }));
  ok('boots without external services', state.hasFuse && state.items > 10, `items=${state.items} streets=${state.streets} places=${state.places}`);
  ok('boundary loaded (approx banner shown)', state.rings === true && state.unverifiedHidden === false);
  ok('search/filter usable without map style', state.hasFuse && state.streets > 0);

  // search in sw/en/fr
  await page.fill('#q','viatu'); await page.waitForTimeout(200);
  let names = await page.evaluate(()=>Array.from(document.querySelectorAll('#results button')).map(b=>b.firstChild.textContent));
  ok('search sw (viatu) returns results', names.length >= 2, names.slice(0,3).join('|'));
  await page.fill('#q','shoes'); await page.waitForTimeout(200);
  names = await page.evaluate(()=>Array.from(document.querySelectorAll('#results button')).map(b=>b.firstChild.textContent));
  ok('search en (shoes) returns results', names.length >= 2, names.slice(0,3).join('|'));
  await page.fill('#q','chaussure'); await page.waitForTimeout(200);
  names = await page.evaluate(()=>Array.from(document.querySelectorAll('#results button')).map(b=>b.firstChild.textContent));
  ok('search fr (chaussure) returns results', names.length >= 2, names.slice(0,3).join('|'));

  // category filter
  await page.fill('#q',''); await page.click('#chips .chip:nth-child(1)'); await page.waitForTimeout(200);
  const filterState = await page.evaluate(()=>({filter, pressed: document.querySelector('#chips .chip:nth-child(1)')?.getAttribute('aria-pressed')}));
  ok('category filter toggles', filterState.filter === 'shoes' && filterState.pressed === 'true', JSON.stringify(filterState));
  await page.click('#chips .chip:nth-child(1)'); await page.waitForTimeout(100);

  // select street/building
  await page.fill('#q','Congo'); await page.waitForTimeout(200);
  await page.click('#results button:first-child'); await page.waitForTimeout(200);
  const sheet = await page.evaluate(()=>({hidden:document.getElementById('sheet').hidden, text:document.getElementById('body').innerText}));
  ok('selecting street opens detail sheet', !sheet.hidden && /Congo|Kongo/i.test(sheet.text), sheet.text.slice(0,40));
  ok('detail sheet shows sample warning', /sample|mfano|exemple/i.test(sheet.text));

  await page.fill('#q','Sample Building A'); await page.waitForTimeout(200);
  await page.click('#results button:first-child'); await page.waitForTimeout(200);
  const sheetB = await page.evaluate(()=>document.getElementById('body').innerText);
  ok('selecting building shows details', /Sample Building A/.test(sheetB) && /Ghorofa|Floor|Étage/.test(sheetB), sheetB.slice(0,50));

  // route drawing (graph) - click go
  await page.click('button.primary'); await page.waitForTimeout(400);
  const routeState = await page.evaluate(()=>({route: map.getSource('route')?.serialize()?.data, sheet: document.getElementById('body').innerText}));
  const hasRoute = routeState.route && (routeState.route.features?.length || routeState.route.geometry || routeState.route.type==='Feature');
  ok('route drawn (graph/local or fallback)', hasRoute || /km|m ·|dak|min/.test(routeState.sheet), routeState.sheet.slice(0,60));

  // language menu
  await page.click('#lang'); await page.waitForTimeout(200);
  await page.click('[data-lang="en"]'); await page.waitForTimeout(200);
  const langState = await page.evaluate(()=>({lang, placeholder:document.getElementById('q').placeholder, menuHidden:document.getElementById('langMenu').hidden}));
  ok('language menu works', langState.lang === 'en' && /Search/i.test(langState.placeholder) && langState.menuHidden===true, JSON.stringify(langState));

  // ?edit inside/outside
  await page.goto(BASE + '?edit', {waitUntil:'domcontentloaded', timeout:15000}); await page.waitForTimeout(1500);
  const editVisible = await page.$eval('#add', el=>!el.hidden);
  ok('edit button visible with ?edit', editVisible);
  await page.click('#add'); await page.waitForTimeout(100);
  const box = await page.$('#map').then(e=>e.boundingBox());
  await page.mouse.click(box.x+10, box.y+120); await page.waitForTimeout(300);
  const outside = await page.$eval('#status', el=>({hidden:el.hidden,text:el.textContent}));
  ok('edit tap outside boundary rejected', !outside.hidden && /nje|outside|hors/i.test(outside.text), outside.text);
  // inside (add mode may still be on; ensure it's on)
  const pressed = await page.$eval('#add', el=>el.getAttribute('aria-pressed'));
  if (pressed !== 'true') await page.click('#add');
  await page.waitForTimeout(100);
  await page.mouse.click(box.x+box.width/2, box.y+box.height/2); await page.waitForTimeout(400);
  const insideSheet = await page.$eval('#sheet', el=>({hidden:el.hidden,text:el.textContent}));
  ok('edit tap inside boundary creates place line', !insideSheet.hidden && /lat:/.test(insideSheet.text));

  // no horizontal overflow
  const overflow = await page.evaluate(()=>({sw:document.body.scrollWidth,cw:document.body.clientWidth,ok:document.body.scrollWidth <= document.body.clientWidth+1}));
  ok('no horizontal overflow at 360x740', overflow.ok, JSON.stringify(overflow));

  // boundary/lock sanity
  const bounds = await page.evaluate(()=>{const b=map.getMaxBounds(); return b?{w:b.getWest(),e:b.getEast(),s:b.getSouth(),n:b.getNorth()}:null;});
  ok('map max bounds set (locked near market)', !!bounds && bounds.e-bounds.w < 0.1, JSON.stringify(bounds));

  // satellite toggle (stubbed tiles, no network needed for local app)
  await page.goto(BASE, {waitUntil:'domcontentloaded', timeout:15000}); await page.waitForTimeout(1500);
  const satBefore = await page.evaluate(()=>({satOn, has:!!map.getLayer('sat'), vis: map.getLayer('sat')?map.getLayoutProperty('sat','visibility'):null, street:!!map.getLayer('streets')}));
  ok('satellite layer exists (off by default)', satBefore.has && satBefore.satOn===false && satBefore.vis==='none', JSON.stringify(satBefore));
  await page.click('#layersBtn'); await page.waitForTimeout(100);
  await page.click('#modeSat'); await page.waitForTimeout(200);
  const satOnState = await page.evaluate(()=>({satOn, vis:map.getLayoutProperty('sat','visibility'), pressed:document.getElementById('modeSat').getAttribute('aria-pressed'), mask:map.getPaintProperty('mask','fill-color')}));
  ok('toggle satellite on', satOnState.satOn===true && satOnState.vis==='visible' && satOnState.pressed==='true', JSON.stringify(satOnState));
  // select street + filter + route then toggle back/forth
  await page.fill('#q','Congo'); await page.waitForTimeout(200);
  await page.click('#results button:first-child'); await page.waitForTimeout(200);
  await page.click('button.primary'); await page.waitForTimeout(400);
  const beforeToggle = await page.evaluate(()=>({sheetHidden:document.getElementById('sheet').hidden, hasRoute:!!map.getSource('route')?._data?.geometry, hasSel:!!map.getSource('sel')?._data?.geometry, streets:!!map.getLayer('streets'), places:!!map.getLayer('places')}));
  await page.evaluate(()=>document.getElementById('modeMap').click()); await page.waitForTimeout(200); // off
  await page.evaluate(()=>document.getElementById('modeSat').click()); await page.waitForTimeout(200); // on
  const satPersist = await page.evaluate(()=>({satOn, sheetHidden:document.getElementById('sheet').hidden, hasRoute:!!map.getSource('route')?._data?.geometry, hasSel:!!map.getSource('sel')?._data?.geometry, streets:!!map.getLayer('streets'), places:!!map.getLayer('places')}));
  ok('toggle keeps sheet/route/selection/layers', satPersist.satOn===true && satPersist.sheetHidden===beforeToggle.sheetHidden && !!satPersist.hasRoute===!!beforeToggle.hasRoute && satPersist.streets && satPersist.places && !!satPersist.hasSel===!!beforeToggle.hasSel, JSON.stringify({satOn:satPersist.satOn,sheetHidden:satPersist.sheetHidden,hasRoute:!!satPersist.hasRoute,hasSel:!!satPersist.hasSel}));
  // switch back off
  await page.evaluate(()=>document.getElementById('modeMap').click()); await page.waitForTimeout(200);
  const satOff = await page.evaluate(()=>({satOn, vis:map.getLayoutProperty('sat','visibility'), mask:map.getPaintProperty('mask','fill-color')}));
  ok('toggle satellite off restores mode', satOff.satOn===false && satOff.vis==='none', JSON.stringify(satOff));

  // share hash opens place
  await page.goto(BASE + '#s=p0', {waitUntil:'domcontentloaded', timeout:15000}); await page.waitForTimeout(1500);
  const hashOpen = await page.evaluate(()=>({hash:location.hash, sheetHidden:document.getElementById('sheet').hidden, title:document.querySelector('#body h2')?.textContent||''}));
  ok('hash #s=... opens place', !hashOpen.sheetHidden && /Sample Building A/.test(hashOpen.title), JSON.stringify(hashOpen));

  ok('no page errors', pageErrors.filter(e=>!/maplibre|GL Driver|Failed to load resource/.test(e)).length===0, pageErrors.filter(e=>!/maplibre|GL Driver|Failed to load resource/.test(e))[0]||'');
  await context.close();

  // 1280 and 740x360 overflow
  for (const vp of [{width:1280,height:800,name:'1280x800'},{width:740,height:360,name:'740x360'}]) {
    const ctx = await browser.newContext({viewport:vp});
    await stubNetwork(ctx);
    const p = await ctx.newPage();
    await p.goto(BASE, {waitUntil:'domcontentloaded', timeout:15000}); await p.waitForTimeout(1200);
    const ov = await p.evaluate(()=>({sw:document.body.scrollWidth,cw:document.body.clientWidth}));
    ok(`no horizontal overflow at ${vp.name}`, ov.sw <= ov.cw+1, JSON.stringify(ov));
    await ctx.close();
  }
}

async function runLive(browser) {
  const context = await browser.newContext({viewport:{width:360,height:740}});
  const page = await context.newPage();
  const errs=[]; page.on('pageerror', e=>errs.push(String(e)));
  await page.goto(BASE, {waitUntil:'load', timeout:30000});
  await page.waitForTimeout(12000);
  const state = await page.evaluate(()=>({ready, hasFuse:!!fuse, items:items.length, streets:items.filter(i=>i.type==='street').length, places:items.filter(i=>i.type==='place').length, rings:!!rings, canvas:!!document.querySelector('#map canvas')}));
  ok('live: app loads with real services', state.ready && state.hasFuse && state.streets>0, JSON.stringify(state));
  ok('live: no page errors', errs.length===0, errs[0]||'');
  await context.close();
}

// assumes server already running on BASE
await waitForServer();
const browser = await chromium.launch({executablePath:'/usr/bin/google-chrome-stable', headless:true});
await runStubbed(browser);
if (LIVE) await runLive(browser); else console.log('SKIP live smoke (run with --live)');
await browser.close();
const pass = results.filter(r=>r.pass).length;
const fail = results.filter(r=>!r.pass).length;
console.log(`\nTOTAL ${pass} passed, ${fail} failed`);
process.exit(fail?1:0);
