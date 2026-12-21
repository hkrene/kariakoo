const T={
 sw:{search:"Tafuta viatu, mtaa, jengo…",go:"Nipeleke",gmaps:"Google Maps",report:"Ripoti mabadiliko",sample:"Data ya mfano, haijathibitishwa.",noinfo:"Bado hakuna taarifa za bidhaa.",street:"Mtaa",building:"Jengo",floor:"Ghorofa",shops:"Maduka",none:"Hakuna matokeo",loading:"Inapakia mitaa…",fail:"Imeshindikana kupakia mitaa. Gusa hapa kujaribu tena.",fromMarket:"Uko mbali au eneo lako halipatikani: njia inaanzia Soko la Kariakoo.",walk:"kwa miguu",min:"dak",routing:"Inatafuta njia…",noroute:"Njia haikupatikana. Jaribu Google Maps.",tapAdd:"Gusa ramani mahali pa jengo",copy:"Nakili",copied:"Imenakiliwa",near:"Uko nje ya soko la Kariakoo",mapfail:"Ramani ya nyuma haipatikani, nimetumia ramani mbadala.",nogeom:"Maumbo ya mitaa hayajapakiwa: orodha pekee, bila ramani.",outside:"Hapa ni nje ya soko",leaves:"Sehemu ya njia hii iko nje ya soko.",prov:"Mpaka unaonyeshwa ni wa makadirio (Kata ya Kariakoo, OSM) — si rasmi. Utabadilishwa ukithibitishwa.",offline:"Huna mtandao. Ramani ya msingi inaweza kosa vigae visivyohifadhiwa.",mapMode:"Ramani",satMode:"Setilaiti",layers:"Tabaka",satfail:"Picha za setilaiti hazipatikani. Nimerudi kwenye ramani.",showColors:"Onyesha rangi za aina",share:"Sambaza",explore:"Chunguza Kariakoo",exploreHint:"Tafuta unachohitaji au chagua aina.",popular:"Mitaa inayojulikana",helpVerify:"Saidia kuthibitisha",directions:"Maelekezo",end:"Maliza",fit:"Onyesha soko lote",locating:"Inatafuta eneo…",locUnavailable:"Eneo halipatikani",close:"Funga",approx:"Mpaka wa makadirio",provShort:"Mpaka wa makadirio (si rasmi)"},
 en:{search:"Search shoes, street, building…",go:"Take me there",gmaps:"Google Maps",report:"Report a change",sample:"Sample data, not verified.",noinfo:"No commodity information yet.",street:"Street",building:"Building",floor:"Floor",shops:"Shops",none:"No results",loading:"Loading streets…",fail:"Could not load streets. Tap here to retry.",fromMarket:"You are far away or your location is unavailable: route starts at Kariakoo Market.",walk:"on foot",min:"min",routing:"Finding route…",noroute:"No route found. Try Google Maps.",tapAdd:"Tap the map where the building is",copy:"Copy",copied:"Copied",near:"You are outside Kariakoo market",mapfail:"Main map background unavailable, using a backup map.",nogeom:"Street shapes did not load: list only, no map highlight.",outside:"That is outside the market",leaves:"Part of this route goes outside the market.",prov:"Boundary shown is approximate (OSM Kariakoo ward, not official). It will be replaced with a confirmed trading-area outline.",offline:"You are offline. The basemap may be missing tiles that were not cached.",mapMode:"Map",satMode:"Satellite",layers:"Layers",satfail:"Satellite imagery unavailable. Switched back to map.",showColors:"Show category colours on streets",share:"Share",explore:"Explore Kariakoo",exploreHint:"Search for what you need or pick a category.",popular:"Known streets",helpVerify:"Help us verify",directions:"Directions",end:"End",fit:"Fit market",locating:"Locating…",locUnavailable:"Location unavailable",close:"Close",approx:"Approximate boundary",provShort:"Approximate boundary (not official)"},
 fr:{search:"Chercher chaussures, rue, bâtiment…",go:"M'y emmener",gmaps:"Google Maps",report:"Signaler un changement",sample:"Données d'exemple, non vérifiées.",noinfo:"Pas encore d'informations sur les produits.",street:"Rue",building:"Bâtiment",floor:"Étage",shops:"Boutiques",none:"Aucun résultat",loading:"Chargement des rues…",fail:"Rues non chargées. Touchez ici pour réessayer.",fromMarket:"Vous êtes loin ou votre position est indisponible : l'itinéraire part du marché de Kariakoo.",walk:"à pied",min:"min",routing:"Recherche de l'itinéraire…",noroute:"Aucun itinéraire. Essayez Google Maps.",tapAdd:"Touchez la carte à l'emplacement du bâtiment",copy:"Copier",copied:"Copié",near:"Vous êtes hors du marché de Kariakoo",mapfail:"Fond de carte indisponible, carte de secours utilisée.",nogeom:"Les tracés des rues n'ont pas chargé : liste seulement, sans carte.",outside:"Cet endroit est hors du marché",leaves:"Une partie de l'itinéraire sort du marché.",prov:"La limite affichée est approximative (quartier Kariakoo OSM, non officiel). Elle sera remplacée par un contour confirmé de la zone marchande.",offline:"Vous êtes hors ligne. Le fond de carte peut manquer de tuiles non mises en cache.",mapMode:"Plan",satMode:"Satellite",layers:"Couches",satfail:"Imagerie satellite indisponible. Retour au plan.",showColors:"Afficher les couleurs des catégories sur les rues",share:"Partager",explore:"Explorer Kariakoo",exploreHint:"Cherchez ce qu'il vous faut ou choisissez une catégorie.",popular:"Rues connues",helpVerify:"Aidez-nous à vérifier",directions:"Itinéraire",end:"Terminer",fit:"Voir tout le marché",locating:"Localisation…",locUnavailable:"Position indisponible",close:"Fermer",approx:"Limite approximative",provShort:"Limite approximative (non officiel)"}
};
const $=id=>document.getElementById(id);
const store={get(k){try{return localStorage.getItem(k)}catch{return null}},set(k,v){try{localStorage.setItem(k,v)}catch{}}};
let lang=store.get('lang')||'sw', filter=null, items=[], fuse, current=null, adding=false, pos=null, ready=false, pending=false;
let satOn = store.get('sat')==='1';
let showStreetColors = store.get('streetColors')!=='0';
let hiddenBaseLayers = []; // {id, visibility} hidden while satellite is on
function applyTheme(){
  const t=store.get('theme')||'auto';
  if(t==='light') document.documentElement.setAttribute('data-theme','light');
  else if(t==='dark') document.documentElement.setAttribute('data-theme','dark');
  else document.documentElement.removeAttribute('data-theme');
}
applyTheme();
const tr=k=>T[lang][k];
const norm=s=>s.toLowerCase().normalize('NFD').replace(/[̀-ͯ'’]/g,'');
const el=(tag,text,cls)=>{const e=document.createElement(tag);if(text!=null)e.textContent=text;if(cls)e.className=cls;return e};
const btn=(text,fn,cls)=>{const b=el('button',text,cls);b.onclick=fn;return b};
const empty={type:'FeatureCollection',features:[]};
const status=(msg,fn)=>{const s=$('status');s.hidden=!msg;s.textContent=msg||'';s.onclick=fn||null};

const map=new maplibregl.Map({container:'map',style:'https://tiles.openfreemap.org/styles/liberty',center:CONFIG.center,zoom:15.6,attributionControl:{compact:true}});
new maplibregl.Marker({color:'#14532d'}).setLngLat(CONFIG.center).addTo(map);
const meDot=el('div');meDot.style.cssText='width:18px;height:18px;border-radius:50%;background:#2563eb;border:3px solid #fff;box-shadow:0 0 0 2px #2563eb';
const meMarker=new maplibregl.Marker({element:meDot});

// --- Market boundary (boundary.geojson) ---
let rings=null; // list of polygons, each [outer, ...holes]
const inRing=([x,y],r)=>{let c=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const [a,b]=r[i],[d,e]=r[j];if((b>y)!==(e>y)&&x<(d-a)*(y-b)/(e-b)+a)c=!c}return c};
const inside=p=>!rings||rings.some(([o,...h])=>inRing(p,o)&&!h.some(r=>inRing(p,r)));
const ringBounds=()=>rings.flatMap(r=>r[0]).reduce((b,p)=>b.extend(p),new maplibregl.LngLatBounds(rings[0][0][0],rings[0][0][0]));
// keep only the parts of a street that are inside (points every ~5 m)
function clip(line){
  if(!rings)return [line];
  const out=[];let run=[];
  const push=p=>{if(inside(p))run.push(p);else{if(run.length>1)out.push(run);run=[]}};
  line.forEach((b,i)=>{
    const a=line[i-1];
    if(a){const n=Math.ceil(dist(a,b)/5);for(let k=1;k<n;k++)push([a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n])}
    push(b);
  });
  if(run.length>1)out.push(run);
  return out;
}
async function loadBoundary(){
  try{
    const r=await fetch('boundary.geojson');if(!r.ok)return;
    let g=await r.json();g=g.features?g.features[0].geometry:g.geometry||g;
    rings=g.type==='Polygon'?[g.coordinates]:g.type==='MultiPolygon'?g.coordinates:null;
  }catch{}
}
// The camera cannot leave the market or zoom out past it
function lockView(){
  const m=rings?ringBounds():new maplibregl.LngLatBounds([CONFIG.bbox[1],CONFIG.bbox[0]],[CONFIG.bbox[3],CONFIG.bbox[2]]);
  map.setMaxBounds(null);map.setMinZoom(0);
  // 1) open on the whole market, below the search bar and chips
  map.fitBounds(m,{padding:{top:140,bottom:40,left:24,right:24},animate:false});
  const z=map.getZoom(),c=map.getCenter();
  // 2) allow zooming out a little, never to the whole city
  map.setMinZoom(z-.4);map.jumpTo({center:c,zoom:z-.4});
  const wide=map.getBounds();
  map.jumpTo({center:c,zoom:z});
  // 3) panning limit: the widest allowed view, or the market plus 35% on every side, whichever is larger
  const dx=(m.getEast()-m.getWest())*.35,dy=(m.getNorth()-m.getSouth())*.35;
  map.setMaxBounds(new maplibregl.LngLatBounds(
    [Math.min(wide.getWest(),m.getWest()-dx),Math.min(wide.getSouth(),m.getSouth()-dy)],
    [Math.max(wide.getEast(),m.getEast()+dx),Math.max(wide.getNorth(),m.getNorth()+dy)]));
}
function maskOutside(){
  // Whole screen shows the real map. Outside the market it is lightly faded, the edge is dotted.
  const world=[[-180,-85],[180,-85],[180,85],[-180,85],[-180,-85]];
  const before=map.getLayer('sel')?'sel':undefined;
  map.addSource('mask',{type:'geojson',data:{type:'Feature',geometry:{type:'Polygon',coordinates:[world,...rings.map(r=>r[0])]}}});
  map.addLayer({id:'mask',type:'fill',source:'mask',paint:{'fill-color':satOn?'#000000':'#ffffff','fill-opacity':satOn?0.35:0.38}},before);
  map.addSource('edge',{type:'geojson',data:{type:'Feature',geometry:{type:'MultiLineString',coordinates:rings.flatMap(r=>r)}}});
  map.addLayer({id:'edge-line',type:'line',source:'edge',paint:{'line-color':satOn?'#fef08a':'#14532d','line-width':1.5,'line-opacity':satOn?0.95:0.5}},before);
  map.addLayer({id:'edge-dots',type:'line',source:'edge',layout:{'line-cap':'round'},paint:{'line-color':satOn?'#ffffff':'#14532d','line-width':6,'line-dasharray':[0.01,2.2]}},before);
}

const RASTER={version:8,sources:{osm:{type:'raster',tiles:['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],tileSize:256,maxzoom:19,attribution:'© OpenStreetMap contributors'}},layers:[{id:'osm',type:'raster',source:'osm'}]};
let fellBack=false;
function fallbackStyle(){if(fellBack||ready)return;fellBack=true;status(tr('mapfail'));map.setStyle(RASTER)}
let satErrored=false;
map.on('error',e=>{
  if(!ready&&!map.isStyleLoaded())setTimeout(fallbackStyle,300);
  // satellite tile/source failure -> fall back to map
  const src=(e && (e.sourceId || e.source?.id || ''));
  if(satOn && !satErrored && src==='sat'){
    satErrored=true;
    satOn=false; store.set('sat','0'); applyBasemapMode(); syncLayersUi(); status(tr('satfail'));
    setTimeout(()=>{satErrored=false},1500);
  }
});
setTimeout(()=>{if(!ready)fallbackStyle()},9000);

function firstSymbolId(){
  const layers=map.getStyle()?.layers||[];
  const s=layers.find(l=>l.type==='symbol');
  return s?s.id:undefined;
}

function ensureSatLayer(){
  const sat=(window.CONFIG&&CONFIG.satellite)||{};
  if(!sat.tiles || !sat.tiles.length) return;
  if(!map.getSource('sat')){
    map.addSource('sat',{type:'raster',tiles:sat.tiles,tileSize:sat.tileSize||256,maxzoom:sat.maxzoom||19,attribution:sat.attribution||''});
  }
  if(!map.getLayer('sat')){
    const before=firstSymbolId(); // before labels; if none, appended above base raster
    map.addLayer({id:'sat',type:'raster',source:'sat',layout:{visibility:satOn?'visible':'none'},paint:{'raster-opacity':1}}, before);
  }else{
    try{ map.moveLayer('sat', firstSymbolId()); }catch{} // keep below labels
  }
  map.setLayoutProperty('sat','visibility', satOn?'visible':'none');
}

function isOurLayer(id){
  return ['mask','edge-line','edge-dots','sel','streets-casing','streets','route','places','places-selected','places-labels','selPlace','sat'].includes(id);
}
function setBaseLayerVisibility(){
  const layers = (map.getStyle()?.layers) || [];
  if(satOn){
    // hide/dim non-symbol basemap layers so satellite imagery is crisp; keep labels (symbols)
    layers.forEach(l=>{
      if(isOurLayer(l.id)) return;
      if(l.type === 'symbol') {
        // keep labels but boost readability on imagery
        try{
          map.setLayoutProperty(l.id,'visibility','visible');
          if(l.layout && ('text-field' in (l.layout||{})) || l.type==='symbol'){
            map.setPaintProperty(l.id,'text-halo-color','#111827');
            map.setPaintProperty(l.id,'text-halo-width',1.2);
            map.setPaintProperty(l.id,'text-color','#ffffff');
          }
        }catch{}
        return;
      }
      // hide fill/fill-extrusion/line/background/raster/circle/heatmap/hillshade from basemap
      try{
        const prev = map.getLayoutProperty(l.id,'visibility') ?? 'visible';
        const existing = hiddenBaseLayers.find(x=>x.id===l.id);
        if(!existing) hiddenBaseLayers.push({id:l.id, visibility:prev});
        map.setLayoutProperty(l.id,'visibility','none');
      }catch{}
    });
  } else {
    // restore
    hiddenBaseLayers.forEach(h=>{ try{ if(map.getLayer(h.id)) map.setLayoutProperty(h.id,'visibility', h.visibility||'visible'); }catch{} });
    hiddenBaseLayers = [];
    // restore label paint best-effort by reloading style paint? avoid setStyle; just clear our overrides where possible
    layers.forEach(l=>{
      if(l.type!=='symbol' || isOurLayer(l.id)) return;
      try{ map.setPaintProperty(l.id,'text-halo-color', l.paint?.['text-halo-color'] ?? '#ffffff'); }catch{}
      try{ map.setPaintProperty(l.id,'text-halo-width', l.paint?.['text-halo-width'] ?? 1); }catch{}
      try{ map.setPaintProperty(l.id,'text-color', l.paint?.['text-color'] ?? '#334155'); }catch{}
    });
  }
}
function applyPoiFilter(){
  const cfg=(CONFIG.poi)||{};
  const keep=new Set((cfg.keep||[]).map(s=>String(s).toLowerCase()));
  const hide=new Set((cfg.hide||[]).map(s=>String(s).toLowerCase()));
  const layers=(map.getStyle()?.layers)||[];
  layers.forEach(l=>{
    if(l.type!=='symbol' || isOurLayer(l.id)) return;
    const lp=l.layout && l.layout['icon-image'];
    const tf=l.layout && l.layout['text-field'];
    // Only target POI-like symbol layers (have icon/text and are not road labels)
    const id=(l.id||'').toLowerCase();
    const sourceLayer = String(l['source-layer']||'').toLowerCase();
    const looksPoi = sourceLayer.includes('poi') || sourceLayer.includes('place') || id.includes('poi') || id.includes('shop') || id.includes('amenity');
    if(!looksPoi) return;
    try{
      // hide commercial POIs; keep landmark classes. If class is in keep -> visible, if in hide -> none, else if poi layer and unknown -> hide when clearly commercial? safer: hide icons where class in hide OR (is poi and not in keep and has icon)
      const classExpr = ['downcase', ['coalesce', ['get','class'], ['get','category'], ['get','type'], ['get','subclass'], ['get','kind'], '']];
      const keepExpr = ['in', classExpr, ['literal', Array.from(keep)]];
      const hideExpr = ['in', classExpr, ['literal', Array.from(hide)]];
      // Show only kept landmark POIs (and those with no class but likely landmarks? no - hide unknown POIs to avoid shop clutter)
      const vis = ['case', keepExpr, 'visible', hideExpr, 'none', 'none'];
      // apply to icon/text visibility via opacity to avoid fighting layout; use icon-opacity/text-opacity
      if(lp!==undefined) map.setPaintProperty(l.id,'icon-opacity', ['case', keepExpr, 1, 0]);
      if(tf!==undefined) {
        // keep names for kept landmarks only
        map.setPaintProperty(l.id,'text-opacity', ['case', keepExpr, 1, 0]);
      }
      // also collapse layout visibility for fully-hidden layers where possible
      // (leave layout as-is; opacity handles it)
    }catch{}
  });
}

function applyBasemapMode(){
  if(!ready) return;
  ensureSatLayer();
  // outside-the-market mask: never tint inside; darken outside only when satellite on
  if(map.getLayer('mask')) map.setPaintProperty('mask','fill-color', satOn?'#000000':'#ffffff');
  if(map.getLayer('mask')) map.setPaintProperty('mask','fill-opacity', satOn?0.35:0.38);
  // edge: dotted white with dark halo on satellite for visibility
  if(map.getLayer('edge-line')) map.setPaintProperty('edge-line','line-color', satOn?'#111827':'#14532d');
  if(map.getLayer('edge-line')) map.setPaintProperty('edge-line','line-opacity', satOn?0.9:0.5);
  if(map.getLayer('edge-line')) map.setPaintProperty('edge-line','line-width', satOn?4:1.5);
  if(map.getLayer('edge-dots')) map.setPaintProperty('edge-dots','line-color', satOn?'#ffffff':'#14532d');
  if(map.getLayer('edge-dots')) map.setPaintProperty('edge-dots','line-width', satOn?6:6);
  // Street casing should be thinner than the street line on satellite; keep readable.
  if(map.getLayer('streets-casing')){
    map.setPaintProperty('streets-casing','line-color', satOn?'#ffffff':'#ffffff');
    map.setPaintProperty('streets-casing','line-width', satOn ? ['case',['get','known'], 9, 5] : ['case',['get','known'], 11, 6]);
    map.setPaintProperty('streets-casing','line-opacity', showStreetColors ? 0.95 : 0.0);
  }
  if(map.getLayer('streets')){
    map.setPaintProperty('streets','line-width', ['case',['get','known'], 7, 3]);
    map.setPaintProperty('streets','line-opacity', showStreetColors ? (satOn?1:0.85) : 0.0);
  }
  if(map.getLayer('sel')) map.setPaintProperty('sel','line-opacity', satOn?0.95:0.9);
  setBaseLayerVisibility();
  applyPoiFilter();
}

function setup(){
  hiddenBaseLayers = []; // style may have reloaded
  if(rings && !map.getSource('mask')) maskOutside();
  if(!map.getSource('streets')){
    if(!ready) lockView();
    map.addSource('streets',{type:'geojson',data:empty});
    map.addSource('places',{type:'geojson',data:empty});
    map.addSource('route',{type:'geojson',data:empty});
    map.addSource('sel',{type:'geojson',data:empty});
    map.addSource('selPlace',{type:'geojson',data:empty});
    map.addLayer({id:'sel',type:'line',source:'sel',paint:{'line-color':'#facc15','line-width':16,'line-opacity':0.9},layout:{'line-cap':'round','line-join':'round'}});
    map.addLayer({id:'streets-casing',type:'line',source:'streets',paint:{'line-color':'#ffffff','line-width':['case',['get','known'],11,6],'line-opacity':0.95},layout:{'line-cap':'round','line-join':'round'}});
    map.addLayer({id:'streets',type:'line',source:'streets',paint:{'line-color':['get','color'],'line-width':['case',['get','known'],7,3],'line-opacity':.85},layout:{'line-cap':'round','line-join':'round'}});
    map.addLayer({id:'route',type:'line',source:'route',paint:{'line-color':'#2563eb','line-width':6,'line-dasharray':[1,1.4]}});
    map.addLayer({id:'places',type:'circle',source:'places',paint:{'circle-radius':11,'circle-color':['get','color'],'circle-stroke-width':3,'circle-stroke-color':'#fff'}});
    map.addLayer({id:'places-selected',type:'circle',source:'selPlace',paint:{'circle-radius':18,'circle-color':'rgba(250,204,21,0.25)','circle-stroke-width':3,'circle-stroke-color':'#facc15'}});
    map.addLayer({id:'places-labels',type:'symbol',source:'places',layout:{'text-field':['get','icon'],'text-size':12,'text-allow-overlap':true,'text-ignore-placement':true},paint:{'text-color':'#ffffff'}});
  }
  ready=true; if(!fellBack && $('status').textContent===tr('loading')) status('');
  ensureSatLayer();
  applyBasemapMode();
  if(fuse) draw();
  // restore selection highlight if any
  if(current && map.getSource('sel')){
    map.getSource('sel').setData(current.type==='street'?{type:'Feature',geometry:{type:'MultiLineString',coordinates:current.lines}}:empty);
  }
}
map.on('style.load',setup);
map.on('resize',()=>{if(ready)lockView()});

map.on('click',e=>{
  $('results').hidden=true;$('q').blur();
  if(adding)return addPlace(e.lngLat);
  if(!ready)return;
  const p=e.point, hit=map.queryRenderedFeatures([[p.x-10,p.y-10],[p.x+10,p.y+10]],{layers:['places','streets']});
  const f=hit.find(h=>h.layer.id==='places')||hit[0];
  if(f)select(items.find(i=>i.id===f.properties.id));
});

const OVERPASS=['https://overpass-api.de/api/interpreter','https://overpass.kumi.systems/api/interpreter','https://overpass.private.coffee/api/interpreter'];
async function loadStreets(){
  const cacheKey='osm-v2-'+(rings?ringBounds().toArray().join():'box');
  let data;try{data=JSON.parse(store.get(cacheKey))}catch{}
  if(!data){
    status(tr('loading'));
    // 1) streets.json made by get_streets.py (fast, works without Overpass)
    try{const r=await fetch('streets.json');if(r.ok){data=await r.json()}}catch{}
    // 2) live from Overpass, trying several servers
    if(!data?.length){
      const bb=rings&&ringBounds();
      const [s,w,n,e]=bb?[bb.getSouth(),bb.getWest(),bb.getNorth(),bb.getEast()]:CONFIG.bbox;
      const query=`[out:json][timeout:25];way["highway"]["name"](${s},${w},${n},${e});out geom;`;
      for(const url of OVERPASS){
        try{
          const r=await fetch(url,{method:'POST',body:new URLSearchParams({data:query}),signal:AbortSignal.timeout(20000)});
          if(!r.ok)continue;
          const json=await r.json();
          const d=(json.elements||[]).filter(w=>w.tags?.name&&w.geometry?.length).map(w=>({name:w.tags.name,line:w.geometry.map(g=>[g.lon,g.lat])}));
          if(d.length){data=d;break}
        }catch{}
      }
    }
    if(data?.length)store.set(cacheKey,JSON.stringify(data));
  }
  if(!data?.length){rawWays=[];build([]);status(tr('nogeom'),loadStreets);return}
  rawWays=data; status('');build(data);
}

function titleCaseName(s){
  return String(s||'').replace(/\s+/g,' ').trim().replace(/\b([a-z])/g,(m,c)=>c.toUpperCase());
}
function build(ways){
  const baseKey=n=>norm(n).replace(/\b(street|road|avenue|mtaa|wa|barabara|ya)\b/g,'').replace(/[^a-z0-9& ]/g,' ').replace(/\s+/g,' ').trim();
  const ALIAS={agrey:'aggrey',kongo:'congo',narungombe:'narungombe','narung ombe':'narungombe',mchikichini:'mchikichi',sukukuu:'sikukuu'};
  const canon=n=>{const k=baseKey(n);return ALIAS[k]||k};
  const byKey={};
  ways.forEach(w=>{
    const k=canon(w.name); if(!k) return;
    const e=byKey[k]??={name:w.name,key:k,lines:[],names:new Set()};
    e.names.add(w.name);
    if(w.name[0]===w.name[0].toUpperCase() && (e.name[0]!==e.name[0].toUpperCase() || w.name.length<=e.name.length)) e.name=w.name;
    clip(w.line).forEach(l=>e.lines.push(l));
    byKey[k]=e;
  });
  items=Object.values(byKey).map((e,i)=>{
    const d=STREETS.find(s=>s.names.some(a=>canon(a)===e.key||baseKey(a)===e.key));
    const all=e.lines.flat();
    const extra=[...e.names].flatMap(n=>n.split(/[&\\/]/).map(s=>s.trim()).filter(Boolean));
    const display = (d && d.display) ? d.display : titleCaseName(e.name);
    const aliases = Array.from(new Set([...(d?.names||[]), ...extra, e.name, display].filter(Boolean)));
    return {id:'s'+i,type:'street',name:display,key:e.key,lines:e.lines,all,cats:d?.cats||[],sample:d?.sample,at:all[Math.floor(all.length/2)],aliases};
  });
  PLACES.forEach((p,i)=>{
    let at=p.lat!=null?[p.lon,p.lat]:null;
    if(!at&&p.corner){
      const [a,b]=p.corner.map(k=>{const ck=canon(k);return items.filter(x=>x.type==='street'&&(x.key===ck||baseKey(x.key)===ck)).flatMap(x=>x.all)});
      let best=Infinity;
      a.forEach(x=>b.forEach(y=>{const d=dist(x,y);if(d<best&&d<60){best=d;at=x}}));
    }
    if(at&&inside(at))items.push({id:'p'+i,type:'place',name:p.name,cats:p.cats,floor:p.floor,shops:p.shops,note:p.note,sample:p.sample,at});
  });
  if(!ways.length){ // no street shapes: keep search and filters useful with names only
    STREETS.forEach((d,i)=>{const k=canon(d.names[0]);items.push({id:'n'+i,type:'street',name:d.names[0].replace(/^./,c=>c.toUpperCase()),key:k,lines:[],all:[],cats:d.cats,sample:d.sample,at:CONFIG.center,noGeom:true,aliases:d.names})});
  }
  items.forEach(i=>{const catw=i.cats.flatMap(c=>{const x=CATEGORIES[c];return [x.sw,x.en,x.fr,...x.words]});i.words=[...catw,...(i.aliases||[])];});
  fuse=new Fuse(items,{keys:['name','words','aliases'],threshold:.3,ignoreLocation:true,getFn:(o,path)=>{const v=o[path[0]];return Array.isArray(v)?v.map(norm):norm(v||'')}});
  graph=null;
  if(ready)draw();
}

const color=i=>i.cats.length?CATEGORIES[filter&&i.cats.includes(filter)?filter:i.cats[0]].color:'#94a3b8';
function draw(){
  if(!ready)return;
  const show=items.filter(i=>!filter||i.cats.includes(filter));
  const fc=f=>({type:'FeatureCollection',features:f});
  map.getSource('streets').setData(fc(show.filter(i=>i.type==='street'&&i.lines.length).map(i=>({type:'Feature',properties:{id:i.id,color:color(i),known:i.cats.length>0},geometry:{type:'MultiLineString',coordinates:i.lines}}))));
  map.getSource('places').setData(fc(show.filter(i=>i.type==='place').map(i=>{
    const c=i.cats[0]?CATEGORIES[i.cats[0]]:null;
    return {type:'Feature',properties:{id:i.id,color:color(i),icon:(c&&c.icon)||'•',name:i.name,selected: current&&current.id===i.id},geometry:{type:'Point',coordinates:i.at}};
  })));
}

const catNames=i=>i.cats.map(c=>CATEGORIES[c][lang]).join(', ');
function search(){
  const q=norm($('q').value.trim()), box=$('results');
  if(!fuse){if(q||filter)status(tr('loading'));setSearchOpen(false);return}
  if(!q&&!filter){box.hidden=true;$('q').setAttribute('aria-expanded','false');setSearchOpen(false);box.replaceChildren();return}
  let list=q?fuse.search(q).map(r=>r.item):items;
  if(filter)list=list.filter(i=>i.cats.includes(filter));
  const out=list.slice(0,q?10:8);
  box.hidden=false;$('q').setAttribute('aria-expanded','true'); setSearchOpen(true);
  box.replaceChildren();
  if(!out.length){box.append(el('div',tr('none'),'empty'));return}
  out.forEach(i=>{
    const b=el('button'); b.type='button'; b.setAttribute('role','option');
    b.setAttribute('aria-selected', current && current.id===i.id ? 'true':'false');
    const c=i.cats[0]?CATEGORIES[i.cats[0]]:null;
    const icon=el('span',(c? (c.icon || (c[lang]||'')[0] || '•'):'•'),'r-icon'); icon.style.background=c?c.color:'#5d6b62';
    const body=el('div',null,'r-body');
    const label=tr(i.type==='street'?'street':'building');
    const desc=(i.cats.length?i.cats.map(k=>CATEGORIES[k][lang]).join(', '):tr('noinfo'));
    body.append(el('div',i.name,'r-name'),el('small', label+' · '+desc));
    b.append(icon,body);
    b.onclick=()=>{ setSearchOpen(false); select(i); };
    box.append(b);
  });
}

function setSheetSnap(snap){
  const sheet=$('sheet'); if(!sheet) return;
  sheet.dataset.snap=snap;
  sheet.hidden = snap==='hidden';
  // keep map tools accessible; hide only when fully covered by sheet on small screens
  const cover = innerWidth<760 && (snap==='half' || snap==='full');
  $('tools').hidden = cover;
  document.body.classList.toggle('sheet-open', snap!=='hidden');
}
function open(...nodes){
  $('body').replaceChildren(...nodes);
  setSheetSnap('half');
  status('');
}
function close(){try{ if((location.hash||'').startsWith('#s=')) history.replaceState(null,'',location.pathname+location.search);}catch{}
  current=null;
  if(ready){map.getSource('sel').setData(empty);map.getSource('route').setData(empty); if(map.getSource('selPlace')) map.getSource('selPlace').setData(empty);}
  showHome();
}
function showHome(){
  if(current) return;
  const box=el('div');
  box.append(el('h2',tr('explore'),'keep-peek'), el('p',tr('exploreHint'),'meta keep-peek'));
  const pop=items.filter(i=>i.type==='street'&&i.cats.length).slice(0,6);
  if(pop.length){
    box.append(el('div',tr('popular'),'meta'));
    const list=el('div',null,'home-list');
    pop.forEach(i=>{ const b=btn(i.name,()=>select(i),'home-item'); list.append(b); });
    box.append(list);
  }
  $('body').replaceChildren(box);
  setSheetSnap('peek');
}
function maybeShowTip(){
  if(store.get('tipDone')==='1') return;
  const tip=el('div',null,'tip-card');
  tip.append(el('strong', tr('explore')), el('p', tr('exploreHint')));
  const row=el('div',null,'row');
  row.append(btn('OK', ()=>{ store.set('tipDone','1'); tip.remove(); }, 'primary'));
  tip.append(row);
  $('top').append(tip);
}

function select(i, pushHash=true){ setSearchOpen(false);
  if(!i)return;
  current=i;$('results').hidden=true;$('q').blur();
  if(pushHash){ try{ location.hash = '#s='+encodeURIComponent(i.id); }catch{} }
  map.getSource('route').setData(empty);
  map.getSource('sel').setData(i.type==='street'?{type:'Feature',geometry:{type:'MultiLineString',coordinates:i.lines}}:empty);
  if(map.getSource('selPlace')) map.getSource('selPlace').setData(i.type==='place'?{type:'FeatureCollection',features:[{type:'Feature',geometry:{type:'Point',coordinates:i.at},properties:{id:i.id}}]}:empty);
  const tags=el('div',null,'row');
  i.cats.forEach(c=>{const s=el('span',CATEGORIES[c][lang],'tag');s.style.borderColor=CATEGORIES[c].color;tags.append(s)});
  const actions=el('div',null,'row');
  if(!i.noGeom)actions.append(btn(tr('go'),()=>route(i),'primary'));
  actions.append(btn(tr('share'), async ()=>{ const url=location.origin+location.pathname+'#s='+encodeURIComponent(i.id); try{ await navigator.clipboard.writeText(url); status(tr('copied')); setTimeout(()=>status(''),1200);}catch{ prompt(tr('share'), url); } }));
  actions.append(btn(tr('report'),()=>report(i)));
  const meta=[tr(i.type==='street'?'street':'building')];
  if(i.floor) meta.push(`${tr('floor')} ${i.floor}`);
  if(i.shops) meta.push(`${tr('shops')} ${i.shops}`);
  const nodes=[el('h2',i.name),el('small',meta.join(' · ')),i.cats.length?tags:el('p',tr('noinfo'))];
  if(i.note) nodes.push(el('p',i.note));
  if(i.noGeom)nodes.push(el('p',tr('nogeom'),'warn'));
  if(i.sample)nodes.push(el('p',tr('sample'),'warn'));
  open(...nodes,actions);
  if(!i.noGeom)map.easeTo({center:i.at,zoom:16.8,offset:[0,innerWidth<760?-60:0]});
}

function dist(a,b){const r=Math.PI/180,x=(b[0]-a[0])*r*Math.cos((a[1]+b[1])*r/2),y=(b[1]-a[1])*r;return Math.hypot(x,y)*6371000}
function locate(){return new Promise(res=>{
  if(!navigator.geolocation)return res(null);
  navigator.geolocation.getCurrentPosition(p=>{pos=[p.coords.longitude,p.coords.latitude];meMarker.setLngLat(pos).addTo(map);res(pos)},()=>res(null),{enableHighAccuracy:true,timeout:8000,maximumAge:15000});
})}

// --- walking graph built from original street segments (client-side, stays inside boundary) ---
let graph=null, rawWays=[];
function buildGraph(){
  const nodes=[], adj=[];
  const key=p=>p[1].toFixed(5)+','+p[0].toFixed(5); // ~1m grid
  const idx=new Map();
  const buckets=new Map();
  const bkey=p=>`${Math.round(p[1]*10000)},${Math.round(p[0]*10000)}`; // ~11m bucket
  const near=p=>{ const lat=Math.round(p[1]*10000), lon=Math.round(p[0]*10000);
    let best=-1,bd=2.0; // snap within ~2m
    for(let dy=-1;dy<=1;dy++) for(let dx=-1;dx<=1;dx++){ const list=buckets.get(`${lat+dy},${lon+dx}`); if(!list) continue;
      for(const i of list){const d=dist(p,nodes[i]); if(d<bd){bd=d;best=i}} }
    return best; };
  const addNode=p=>{ const k=key(p); let i=idx.get(k);
    if(i==null){ i=near(p); if(i<0){ i=nodes.length; nodes.push(p); adj.push([]); const bk=bkey(p); if(!buckets.has(bk)) buckets.set(bk,[]); buckets.get(bk).push(i); } idx.set(k,i); }
    return i; };
  const addEdge=(a,b)=>{ if(a===b) return; if(!inside(nodes[a])||!inside(nodes[b])) return; const d=dist(nodes[a],nodes[b]); if(!d) return;
    if(!adj[a].some(e=>e.to===b)) adj[a].push({to:b,d}); if(!adj[b].some(e=>e.to===a)) adj[b].push({to:a,d}); };

  // collect original segments (unclipped)
  const segs=[];
  rawWays.forEach(w=>{ const line=w.line||[]; for(let i=1;i<line.length;i++) segs.push([line[i-1], line[i]]); });
  // add intersection/junction nodes where segments cross (within boundary)
  function segIsect(a,b,c,d){
    const x1=a[0],y1=a[1],x2=b[0],y2=b[1],x3=c[0],y3=c[1],x4=d[0],y4=d[1];
    const den=(x1-x2)*(y3-y4)-(y1-y2)*(x3-x4); if(Math.abs(den)<1e-12) return null;
    const t=((x1-x3)*(y3-y4)-(y1-y3)*(x3-x4))/den; const u=((x1-x3)*(y1-y2)-(y1-y3)*(x1-x2))/den;
    if(t>0.001&&t<0.999&&u>0.001&&u<0.999) return [x1+t*(x2-x1), y1+t*(y2-y1)];
    return null;
  }
  const splits=segs.map(()=>[]);
  for(let i=0;i<segs.length;i++){
    for(let j=i+1;j<segs.length;j++){
      const p=segIsect(segs[i][0],segs[i][1],segs[j][0],segs[j][1]);
      if(p && inside(p)){ splits[i].push(p); splits[j].push(p); }
    }
  }
  function along(a,b,p){ return (p[0]-a[0])*(b[0]-a[0]) + (p[1]-a[1])*(b[1]-a[1]); }
  segs.forEach((s,i)=>{
    const pts=[s[0], ...splits[i].sort((p,q)=>along(s[0],s[1],p)-along(s[0],s[1],q)), s[1]];
    let prev=null;
    pts.forEach(p=>{
      if(!inside(p)){ prev=null; return; } // drop parts outside boundary
      const id=addNode(p); if(prev!=null) addEdge(prev,id); prev=id;
    });
  });
  graph={nodes,adj};
}
function nearestPointOnGraph(pt){
  if(!graph) return {point:pt,node:-1,dist:Infinity};
  // nearest node
  let bestNode=-1,bd=Infinity;
  graph.nodes.forEach((n,i)=>{const d=dist(pt,n); if(d<bd){bd=d;bestNode=i}});
  // nearest point on any edge
  let bestPt=bestNode>=0?graph.nodes[bestNode]:pt, bd2=bd;
  const seen=new Set();
  graph.adj.forEach((edges,a)=>{
    edges.forEach(e=>{const b=e.to; const k=a<b?a+':'+b:b+':'+a; if(seen.has(k)) return; seen.add(k);
      const A=graph.nodes[a], B=graph.nodes[b];
      const dx=B[0]-A[0], dy=B[1]-A[1], l2=dx*dx+dy*dy;
      let t=l2?((pt[0]-A[0])*dx+(pt[1]-A[1])*dy)/l2:0; t=Math.max(0,Math.min(1,t));
      const p=[A[0]+t*dx, A[1]+t*dy]; const d=dist(pt,p);
      if(d<bd2){bd2=d; bestPt=p; bestNode=(t<0.5?a:b);} // snap to closer endpoint node
    });
  });
  return {point:bestPt,node:bestNode,dist:bd2};
}
function routeGraph(from,to){
  if(!graph || !graph.nodes.length) return null;
  const sN=nearestPointOnGraph(from), tN=nearestPointOnGraph(to);
  const s=sN.node, t=tN.node;
  if(s<0||t<0||!isFinite(sN.dist)||!isFinite(tN.dist)) return null;
  const n=graph.nodes.length, g=new Array(n).fill(Infinity), f=new Array(n).fill(Infinity), prevA=new Array(n).fill(-1), used=new Array(n).fill(false);
  g[s]=0; f[s]=dist(graph.nodes[s],graph.nodes[t]);
  for(let step=0;step<n;step++){
    let u=-1,best=Infinity;
    for(let i=0;i<n;i++) if(!used[i]&&f[i]<best){best=f[i];u=i}
    if(u===-1||u===t) break;
    used[u]=true;
    for(const e of graph.adj[u]){
      const ng=g[u]+e.d;
      if(ng<g[e.to]){prevA[e.to]=u; g[e.to]=ng; f[e.to]=ng+dist(graph.nodes[e.to],graph.nodes[t]);}
    }
  }
  if(!isFinite(g[t])) return null;
  const path=[]; for(let cur=t; cur!==-1; cur=prevA[cur]) path.push(graph.nodes[cur]);
  path.reverse();
  const coords=[from,sN.point,...path,tN.point,to].filter((p,i,a)=>i===0||dist(p,a[i-1])>0.5);
  let d=0; for(let i=1;i<coords.length;i++) d+=dist(coords[i-1],coords[i]);
  return {coords,duration:d/1.3, distance:d}; // ~1.3 m/s walking
}

async function route(i){
  if(pending)return;pending=true;
  status(tr('routing'));
  const here=await locate();
  const near=here&&(rings?inside(here):dist(here,CONFIG.center)<3000);
  const from=near?here:CONFIG.center;
  // nearest point of a street, or the building itself
  const to=i.type==='street'?i.all.reduce((a,b)=>dist(from,b)<dist(from,a)?b:a):i.at;
  const gmaps=`https://www.google.com/maps/dir/?api=1&destination=${to[1]},${to[0]}&travelmode=walking`;
  const link=()=>{const a=el('a',tr('gmaps'));a.href=gmaps;a.target='_blank';a.rel='noopener';return a};
  try{
    if(!graph) buildGraph();
    let rt=routeGraph(from,to);
    // fallback to OSRM if graph routing fails (e.g. disconnected)
    if(!rt){
      const r=await fetch(`https://routing.openstreetmap.de/routed-foot/route/v1/foot/${from.join()};${to.join()}?overview=full&geometries=geojson`,{signal:AbortSignal.timeout(12000)});
      const j=await r.json(); const o=j.routes&&j.routes[0];
      if(o) rt={coords:o.geometry.coordinates,duration:o.duration,distance:o.distance,osrm:true,geom:o.geometry};
    }
    if(!rt){
      const row=el('div',null,'row'); row.append(link());
      return open(el('h2',i.name),el('p',tr('noroute')),row);
    }
    if(current!==i)return;
    const geometry=rt.geom||{type:'LineString',coordinates:rt.coords};
    map.getSource('route').setData({type:'Feature',geometry});
    const c=geometry.coordinates,b=c.reduce((b,p)=>b.extend(p),new maplibregl.LngLatBounds(c[0],c[0]));
    const wide=innerWidth>=760;
    const nodes=[el('h2',i.name),el('p',`${Math.round(rt.distance)} m · ${Math.max(1,Math.round(rt.duration/60))} ${tr('min')} ${tr('walk')}`)];
    if(!c.every(inside))nodes.push(el('p',tr('leaves'),'warn'));
    if(!near)nodes.push(el('p',tr('fromMarket'),'warn'));
    if(!rt.osrm){} // local graph
    const row=el('div',null,'row');row.append(link(),btn('←',()=>select(i)));
    open(...nodes,row);
    map.fitBounds(b,{padding:wide?{top:80,bottom:80,left:440,right:60}:{top:140,bottom:$('sheet').offsetHeight+30,left:40,right:40},maxZoom:17.5});
  }catch{
    if(current===i){const row=el('div',null,'row'); row.append(link()); open(el('h2',i.name),el('p',tr('noroute')),row)}
  }finally{pending=false;status('')}
}

function report(i){
  const msg=`Kariakoo: ${i.name} (${i.at[1].toFixed(6)}, ${i.at[0].toFixed(6)}) - `;
  window.open(`https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(msg)}`,'_blank','noopener');
}

// Field collection: tap the map and copy a ready-made entry for data.js
function addPlace({lng,lat}){
  if(!inside([lng,lat]))return status(tr('outside'));
  setAdding(false);
  const code=`{ name:"", lat:${lat.toFixed(6)}, lon:${lng.toFixed(6)}, floor:"", shops:"", note:"", cats:[""], sample:false },`;
  const b=btn(tr('copy'),async()=>{try{await navigator.clipboard.writeText(code);b.textContent=tr('copied')}catch{}},'primary');
  const row=el('div',null,'row');row.append(b);
  open(el('h2',tr('building')),el('pre',code),row);
}
function setAdding(v){adding=v;$('add').setAttribute('aria-pressed',v);status(v?tr('tapAdd'):'')}

function ui(){
  document.documentElement.lang=lang;
  $('q').placeholder=tr('search');$('q').setAttribute('aria-label',tr('search'));
  $('lang').textContent=lang.toUpperCase();$('lang').title='Language';$('offline').textContent=tr('offline');
  const bp=$('boundaryPillText'); if(bp) bp.textContent=tr('provShort');
  const bc=$('boundaryCardText'); if(bc) bc.textContent=tr('prov');
  const bclose=$('boundaryClose'); if(bclose){ bclose.setAttribute('aria-label',tr('close')); bclose.title=tr('close'); }
  $('add').setAttribute('aria-label',tr('tapAdd')); $('add').title=tr('tapAdd');
  $('me').setAttribute('aria-label',tr('locating').replace('…','') || 'My location'); $('me').title=tr('locUnavailable').includes('unavailable') ? 'My location' : $('me').title;
  // better explicit labels
  $('me').setAttribute('aria-label', lang==='sw'?'Eneo langu': lang==='fr'?'Ma position':'My location');
  $('me').title=$('me').getAttribute('aria-label');
  $('close').setAttribute('aria-label',tr('close')); $('fit').setAttribute('aria-label',tr('fit')); $('fit').title=tr('fit');
  $('layersBtn').setAttribute('aria-label',tr('layers')); $('layersBtn').title=tr('layers');
  syncLayersUi();
  $('chips').replaceChildren(...Object.entries(CATEGORIES).map(([k,c])=>{
    const count = items.filter(i=>i.cats.includes(k)).length;
    const b=btn('',()=>{filter=filter===k?null:k;close();ui();if(fuse)draw();search()},'chip');
    const icon=el('span',c.icon||'', 'chip-icon'); icon.setAttribute('aria-hidden','true');
    const label=el('span', `${c[lang]}`);
    const n=el('span', count?String(count):'', 'chip-count');
    b.append(icon,label,n);
    const check=el('span','✓','chip-check'); check.setAttribute('aria-hidden','true'); b.append(check);
    b.setAttribute('aria-pressed',filter===k);
    b.title = c[lang];
    if(filter===k){ b.style.background=c.color; b.style.borderColor=c.color; b.style.color='#fff'; }
    else { b.style.background=''; b.style.borderColor=''; b.style.color=''; }
    return b;
  }));
}
function setSearchOpen(open){
  document.body.classList.toggle('search-open', !!open);
  if(!open){ $('results').hidden=true; $('q').setAttribute('aria-expanded','false'); }
}
$('q').oninput=()=>{ search(); };
$('q').onfocus=()=>{ close(); search(); };
$('q').onkeydown=e=>{
  if(e.key==='Escape'){ $('q').value=''; setSearchOpen(false); $('q').blur(); return; }
  if(e.key==='ArrowDown'){ const first=document.querySelector('#results button'); if(first){ e.preventDefault(); first.focus(); } }
};
document.addEventListener('keydown',e=>{
  if(e.key==='Escape' && !$('sheet').hidden){ close(); $('q').focus(); }
});
$('results').addEventListener('keydown',e=>{
  const btns=[...document.querySelectorAll('#results button')];
  const i=btns.indexOf(document.activeElement);
  if(e.key==='ArrowDown' && i>=0){ e.preventDefault(); (btns[i+1]||btns[0]).focus(); }
  if(e.key==='ArrowUp' && i>=0){ e.preventDefault(); (btns[i-1]||$('q')).focus(); }
  if(e.key==='Escape'){ setSearchOpen(false); $('q').focus(); }
});
function setLang(next){ lang=next; store.set('lang',lang); ui(); if(current) select(current,false); search(); closeLangMenu(); }
function openLangMenu(){ const m=$('langMenu'); if(!m) return; m.hidden=false; $('lang').setAttribute('aria-expanded','true'); }
function closeLangMenu(){ const m=$('langMenu'); if(!m) return; m.hidden=true; $('lang').setAttribute('aria-expanded','false'); }
$('lang').onclick=(e)=>{ e.stopPropagation(); const m=$('langMenu'); if(!m) return; m.hidden?openLangMenu():closeLangMenu(); };
$('langMenu').addEventListener('click',(e)=>{ const b=e.target.closest('[data-lang]'); if(b) setLang(b.dataset.lang); });
document.addEventListener('click',(e)=>{ const m=$('langMenu'); const b=$('lang'); if(m && !m.hidden && !m.contains(e.target) && e.target!==b) closeLangMenu(); });
$('close').onclick=()=>{close();$('q').focus();};
(function sheetDrag(){
  const sheet=$('sheet'); const handle=$('sheetHandle');
  let startY=0,startH=0,dragging=false;
  const heights={peek:132, half:Math.round(window.innerHeight*0.52), full:Math.round(window.innerHeight*0.86)};
  function currentSnap(){ return sheet.dataset.snap || 'hidden'; }
  function setH(px){
    sheet.style.transition='none';
    sheet.style.maxHeight='88dvh';
    sheet.style.transform=`translateY(${Math.max(0, window.innerHeight - px)}px)`;
    sheet.hidden=false; sheet.style.visibility='visible';
  }
  function nearest(px){
    const entries=Object.entries(heights).map(([k,v])=>[k,Math.abs(v-px)]);
    entries.sort((a,b)=>a[1]-b[1]); return entries[0][0];
  }
  function onDown(e){
    if(e.target.closest('button,a,input,select,textarea,label')) return;
    if(!handle.contains(e.target) && !e.target.closest('#sheet .keep-peek')) {
      // allow drag from handle only for now
      if(!handle.contains(e.target)) return;
    }
    dragging=true; startY=e.clientY; const rect=sheet.getBoundingClientRect(); startH=window.innerHeight-rect.top;
    sheet.setPointerCapture?.(e.pointerId);
  }
  function onMove(e){ if(!dragging) return; const dy=startY-e.clientY; setH(Math.max(100, Math.min(window.innerHeight*0.9, startH+dy))); }
  function onUp(e){
    if(!dragging) return; dragging=false;
    const rect=sheet.getBoundingClientRect(); const h=window.innerHeight-rect.top;
    sheet.style.transition=''; sheet.style.transform=''; sheet.style.maxHeight='';
    if(h < 90){ close(); return; }
    setSheetSnap(nearest(h));
  }
  handle.addEventListener('pointerdown', onDown);
  handle.addEventListener('pointermove', onMove);
  handle.addEventListener('pointerup', onUp);
  handle.addEventListener('pointercancel', onUp);
  handle.addEventListener('click', (e)=>{ if(dragging) return; const s=currentSnap(); setSheetSnap(s==='peek'?'half':s==='half'?'full':'peek'); });
  handle.addEventListener('keydown', (e)=>{ if(e.key==='Enter'||e.key===' '){ e.preventDefault(); const s=currentSnap(); setSheetSnap(s==='peek'?'half':s==='half'?'full':'peek'); } });
})();
$('hc').onclick=()=>{const on=document.body.classList.toggle('high-contrast');$('hc').setAttribute('aria-pressed',on);};
function syncLayersUi(){
  const mapBtn=$('modeMap'), satBtn=$('modeSat');
  if(mapBtn){ mapBtn.textContent=tr('mapMode'); mapBtn.setAttribute('aria-pressed', satOn?'false':'true'); }
  if(satBtn){ satBtn.textContent=tr('satMode'); satBtn.setAttribute('aria-pressed', satOn?'true':'false'); }
  const lb=$('layersBtn'); if(lb){ lb.setAttribute('aria-pressed', $('layersCard')&&!$('layersCard').hidden?'true':'false'); lb.title=tr('layers'); lb.setAttribute('aria-label',tr('layers')); }
  const title=$('layersTitle'); if(title) title.textContent=tr('layers');
  const note=$('layersNote'); if(note) note.textContent = satOn ? ((CONFIG.satellite&&CONFIG.satellite.attribution)||'') : '';
  const sc=$('streetColors'); if(sc) sc.checked = !!showStreetColors;
  const scl=$('streetColorsLabel'); if(scl) scl.textContent = tr('showColors');
  const theme=(store.get('theme')||'auto');
  [['themeAuto','auto'],['themeLight','light'],['themeDark','dark']].forEach(([id,val])=>{ const b=$(id); if(b) b.setAttribute('aria-pressed', theme===val?'true':'false'); });
}
function setSat(on){
  satOn=!!on; store.set('sat', satOn?'1':'0'); applyBasemapMode(); syncLayersUi();
}
$('layersBtn').onclick=(e)=>{ e.stopPropagation(); const c=$('layersCard'); c.hidden=!c.hidden; syncLayersUi(); };
$('modeMap').onclick=()=>{ setSat(false); };
$('modeSat').onclick=()=>{ setSat(true); };
$('streetColors').onchange=(e)=>{ showStreetColors=!!e.target.checked; store.set('streetColors', showStreetColors?'1':'0'); applyBasemapMode(); if(fuse) draw(); };
$('themeAuto').onclick=()=>{ store.set('theme','auto'); applyTheme(); syncLayersUi(); };
$('themeLight').onclick=()=>{ store.set('theme','light'); applyTheme(); syncLayersUi(); };
$('themeDark').onclick=()=>{ store.set('theme','dark'); applyTheme(); syncLayersUi(); };
document.addEventListener('click',(e)=>{ const c=$('layersCard'); const b=$('layersBtn'); if(c && !c.hidden && !c.contains(e.target) && e.target!==b) { c.hidden=true; syncLayersUi(); } });
document.addEventListener('keydown',(e)=>{ if(e.key==='Escape'){ const c=$('layersCard'); if(c && !c.hidden){ c.hidden=true; syncLayersUi(); } } });
$('add').onclick=()=>{close();setAdding(!adding)};
$('me').onclick=async()=>{status(tr('locating')); const p=await locate(); if(p&&(rings?inside(p):dist(p,CONFIG.center)<3000)){status(''); map.easeTo({center:p,zoom:17});} else status(p?tr('near'):tr('locUnavailable'),()=>status('')); };
$('fit').onclick=()=>{ if(map) lockView(); };
ui();
function openFromHash(){
  const m=(location.hash||'').match(/[#&?]s=([^&]+)/);
  if(!m||!items.length) return false;
  const id=decodeURIComponent(m[1]);
  const it=items.find(x=>x.id===id);
  if(it){ select(it,false); return true; }
  return false;
}
window.addEventListener('hashchange', ()=>{ if(items.length) openFromHash(); });

$('boundaryPill').onclick=()=>{ const c=$('boundaryCard'); const open=c.hidden; c.hidden=!open; $('boundaryPill').setAttribute('aria-expanded', String(open)); };
$('boundaryClose').onclick=()=>{ $('boundaryCard').hidden=true; $('boundaryPill').setAttribute('aria-expanded','false'); $('boundaryPill').focus(); };

(async()=>{await loadBoundary();$('boundaryPill').hidden=false;if(ready){if(rings&&!map.getSource('mask'))maskOutside();lockView()}await loadStreets(); if(!openFromHash()) showHome(); maybeShowTip();})();
$('add').hidden=!new URLSearchParams(location.search).has('edit'); // field-collection mode: add ?edit to the address
if('serviceWorker'in navigator&&location.protocol.startsWith('http'))navigator.serviceWorker.register('sw.js');
