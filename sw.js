// Handplanung – Service Worker (Version 20, Build 18388c452b)
const CACHE='handplanung-18388c452b';
const CORE=["./", "index.html", "manifest.webmanifest", "lib/pdf.min.mjs", "lib/pdf.worker.min.mjs", "lib/pdf-lib.min.js", "icons/icon-192.png", "icons/icon-512.png", "icons/maskable-512.png", "icons/favicon-32.png"];
const FONTS=["https://cdn.jsdelivr.net/npm/@fontsource/barlow@5/400.css", "https://cdn.jsdelivr.net/npm/@fontsource/barlow@5/500.css", "https://cdn.jsdelivr.net/npm/@fontsource/barlow@5/600.css"];
self.addEventListener('install',ev=>{
  ev.waitUntil((async()=>{
    const c=await caches.open(CACHE);
    await c.addAll(CORE);
    await Promise.all(FONTS.map(u=>c.add(new Request(u,{mode:'cors'})).catch(()=>{})));   // Schrift ist optional
    self.skipWaiting();
  })());
});
self.addEventListener('activate',ev=>{
  ev.waitUntil((async()=>{
    for(const k of await caches.keys()) if(k.startsWith('handplanung-')&&k!==CACHE) await caches.delete(k);
    await self.clients.claim();
  })());
});
const STATIC=/\/lib\/|\/icons\//;
self.addEventListener('fetch',ev=>{
  const req=ev.request; if(req.method!=='GET') return;
  const url=new URL(req.url), same=url.origin===location.origin;
  if(!same&&!/^https:\/\/cdn\.jsdelivr\.net\//.test(req.url)) return;
  if(!same||STATIC.test(url.pathname)){                       // Bibliotheken, Symbole, Schrift: aus dem Zwischenspeicher, sonst laden und merken
    ev.respondWith((async()=>{
      const c=await caches.open(CACHE), hit=await c.match(req,{ignoreSearch:true}); if(hit) return hit;
      const res=await fetch(req); if(res.ok||res.type==='opaque') c.put(req,res.clone()); return res;
    })());
    return;
  }
  ev.respondWith((async()=>{                                   // App selbst: online immer die neueste Fassung, offline die gespeicherte
    const c=await caches.open(CACHE);
    try{
      const res=await fetch(req,{cache:'no-cache'});
      if(res.ok) c.put(req.mode==='navigate'?'index.html':req,res.clone());
      return res;
    }catch(e){
      return (await c.match(req,{ignoreSearch:true}))||(req.mode==='navigate'?await c.match('index.html'):undefined)||Response.error();
    }
  })());
});
