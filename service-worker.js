const CACHE='mundial-2026-porra-v6';
const MUST_CACHE=['./','./index.html','./manifest.webmanifest'];
const TRY_CACHE=['./icon-trophy.svg','./icon-192.png','./icon-512.png'];

self.addEventListener('install', e=>{
  e.waitUntil(
    caches.open(CACHE).then(async c=>{
      await c.addAll(MUST_CACHE);
      for(const url of TRY_CACHE){
        try{ await c.add(url); }catch(err){ console.warn('Cache skip:',url); }
      }
    })
  );
  self.skipWaiting();
});

self.addEventListener('activate', e=>{
  e.waitUntil(
    caches.keys().then(keys=>
      Promise.all(keys.filter(k=>k!==CACHE).map(k=>caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', e=>{
  e.respondWith(
    caches.match(e.request).then(r=>
      r || fetch(e.request).then(resp=>{
        const copy=resp.clone();
        caches.open(CACHE).then(c=>c.put(e.request,copy));
        return resp;
      }).catch(()=>caches.match('./index.html'))
    )
  );
});
