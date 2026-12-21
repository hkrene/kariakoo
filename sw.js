// Network first, cached copy when offline
const C='kariakoo-v7';
const HOSTS=[location.host,'unpkg.com','tiles.openfreemap.org'];
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET'||!HOSTS.includes(new URL(e.request.url).host))return;
  e.respondWith(fetch(e.request).then(r=>{
    if(r.ok){const copy=r.clone();caches.open(C).then(c=>c.put(e.request,copy))}
    return r;
  }).catch(()=>caches.match(e.request)));
});
