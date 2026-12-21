// SAMPLE DATA: replace with what you verify on the ground in Kariakoo.
// Set sample:false on each entry once it has been checked.
window.CONFIG = {
  center: [39.27493, -6.81967],            // Kariakoo Market [lon, lat]
  bbox: [-6.828, 39.266, -6.812, 39.283],  // south, west, north, east
  whatsapp: "",                            // your number for "Report a change", e.g. "255712345678"
  // Satellite imagery source (swappable). Check provider terms before public/high-traffic use.
  satellite: {
    tiles: ['https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'],
    tileSize: 256,
    maxzoom: 19,
    attribution: 'Imagery © Esri, Maxar, Earthstar Geographics, and the GIS User Community'
  },
  // Basemap POI filtering (MapLibre/OSM style class names). Kept landmarks show; commerce/food/brand POIs are hidden.
  poi: {
    keep: ['bus','railway','airport','ferry','hospital','clinic','pharmacy','doctors','dentist','school','college','university','kindergarten','library','place_of_worship','mosque','church','cathedral','police','fire_station','post_office','town_hall','government','embassy','bank','atm','hotel','lodging','park','cemetery','toilet','parking','fuel'],
    hide: ['shop','supermarket','convenience','clothes','fashion','shoes','jewelry','beauty','hairdresser','electronics','mobile_phone','computer','furniture','hardware','car','car_repair','bicycle','butcher','bakery','greengrocer','alcohol','florist','optician','books','gift','stationery','department_store','mall','marketplace','restaurant','fast_food','cafe','bar','pub','nightclub','ice_cream','food_court','beer','alcohol_shop','brand','commercial']
  }
};

window.CATEGORIES = {
  shoes:       { color:"#c2410c", icon:"👟", sw:"Viatu",            en:"Shoes",          fr:"Chaussures",      words:["sneakers","sandals","souliers","raba","ndala"] },
  clothes:     { color:"#7c3aed", icon:"👕", sw:"Nguo",             en:"Clothes",        fr:"Vêtements",       words:["shirts","dresses","suits","habits","mavazi"] },
  mtumba:      { color:"#047857", icon:"🧺", sw:"Mitumba",          en:"Used clothes",   fr:"Friperie",        words:["mtumba","second hand","habits usagés"] },
  electronics: { color:"#1d4ed8", icon:"🔌", sw:"Vifaa vya umeme",  en:"Electronics",    fr:"Électronique",    words:["phones","simu","téléphones","tv","radio"] },
  utensils:    { color:"#b45309", icon:"🍲", sw:"Vyombo",           en:"Utensils",       fr:"Ustensiles",      words:["kitchen","sufuria","casseroles","cuisine","household"] },
  fabrics:     { color:"#be185d", icon:"🧵", sw:"Vitambaa",         en:"Fabrics",        fr:"Tissus",          words:["kitenge","khanga","pagne","cloth"] }
};

// names: spellings to match against OpenStreetMap street names (normalised).
// Add aliases you see in streets.json / the unmatched report. Do not guess commodities.
window.STREETS = [
  { names:["congo","kongo"],                 cats:["clothes","shoes","fabrics"], sample:true },
  { names:["aggrey","agrey"],                cats:["shoes","clothes"],           sample:true },
  { names:["sikukuu","sukukuu"],             cats:["electronics"],               sample:true },
  { names:["msimbazi"],                      cats:["electronics","utensils"],    sample:true },
  { names:["narungombe","narung ombe"],     cats:["clothes"],                   sample:true },
  { names:["nyamwezi"],                      cats:["utensils"],                  sample:true },
  { names:["mchikichi","mchikichini"],       cats:["mtumba"],                    sample:true },
  { names:["uhuru"],                         cats:["fabrics"],                   sample:true },
  { names:["lumumba"],                       cats:["clothes","fabrics"],         sample:true },
  { names:["swahili"],                       cats:["clothes"],                   sample:true }
];

// A place is either {lat, lon} or a corner of two streets {corner:["aggrey","congo"]}.
// Optional fields: floor, shops ("10-30"), note ("2nd floor, shops 10 to 30"), phone.
window.PLACES = [
  { name:"Sample Building A", corner:["congo","msimbazi"],    floor:"1", shops:"", note:"", cats:["shoes"],       sample:true },
  { name:"Sample Building B", corner:["sikukuu","mkunguni"],  floor:"2", shops:"", note:"", cats:["electronics"], sample:true },
  { name:"Sample Building C", corner:["nyamwezi","tandamti"], floor:"G", shops:"", note:"", cats:["utensils"],    sample:true }
];
