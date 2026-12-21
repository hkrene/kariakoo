// Network first, cached copy when offline
const C='kariakoo-v10';
const HOSTS=[location.host,'unpkg.com','tiles.openfreemap.org'];
self.addEventListener('install',e=>{self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k!==C).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET') return;
  const url=new URL(e.request.url);
  // Never cache satellite imagery tiles (size/terms); let browser handle them.
  if(url.hostname.includes('arcgisonline.com')) return;
  if(!HOSTS.includes(url.host)) return;
  e.respondWith(fetch(e.request).then(r=>{
    if(r.ok){const copy=r.clone();caches.open(C).then(c=>c.put(e.request,copy))}
    return r;
  }).catch(()=>caches.match(e.request)));
});
