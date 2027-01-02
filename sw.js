const CACHE='bassup-beginnerband-v10-final-r568';
const FILES=['./avatar.js?v=568','./avatar.js','./room-preview.svg','./space.js?v=568','./space.html','./space.js','./drum-pad.png','./profile-local.js','./profile-local.js?v=568','./','./index.html','./home-cloud.js','./home-cloud.js?v=568','./daily.js','./daily.js?v=568','./score-practice.html','./score-cloud.js','./score-cloud.js?v=568','./score-ui.js','./score-ui.js?v=568','./band-cloud.html','./band-cloud.js','./band-cloud.js?v=568','./cloud.css','./cloud.css?v=568','./rhythm-practice.html','./manifest.webmanifest','./band-icon-v84-192.png','./band-icon-v84-512.png','./band-icon-v84-180.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES.map(path=>new Request(path,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('bassup-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET'||new URL(e.request.url).origin!==self.location.origin)return;
  if(e.request.mode==='navigate'){
    e.respondWith(fetch(e.request,{cache:'no-cache'}).catch(async()=>{
      const c=await caches.open(CACHE),url=new URL(e.request.url);
      // Query parameters must not turn a band/video navigation into the home page offline.
      url.search=''; url.hash='';
      return (await c.match(e.request))||(await c.match(url.href))||(await c.match('./index.html'));
    })); return;
  }
  e.respondWith(fetch(e.request,{cache:'no-cache'}).then(async r=>{if(r.ok){const c=await caches.open(CACHE);await c.put(e.request,r.clone());}return r;}).catch(()=>caches.open(CACHE).then(c=>c.match(e.request)).then(r=>r||Response.error())));
});
