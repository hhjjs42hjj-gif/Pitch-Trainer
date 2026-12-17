/* Pitch Trainer offline app shell. Bump this version with shell changes. */
'use strict';
const APP_CACHE='pitch-trainer-app-v2';
const root=new URL(self.registration.scope);
const index=new URL('index.html',root).href;
const manifest=new URL('manifest.webmanifest',root).href;
self.addEventListener('install',event=>{
 event.waitUntil((async()=>{
  const cache=await caches.open(APP_CACHE);
  await cache.addAll([index,manifest].map(url=>new Request(url,{cache:'reload'})));
  await self.skipWaiting();
 })());
});
self.addEventListener('activate',event=>{
 event.waitUntil((async()=>{
  const names=await caches.keys();
  await Promise.all(names.filter(n=>n.startsWith('pitch-trainer-app-')&&n!==APP_CACHE).map(n=>caches.delete(n)));
  await self.clients.claim();
 })());
});
self.addEventListener('fetch',event=>{
 const req=event.request,url=new URL(req.url);
 if(req.method!=='GET'||url.origin!==root.origin)return;
 // Only intercept this project's home page; query-string version links work offline.
 if(req.mode==='navigate'&&(url.pathname===root.pathname||url.pathname===new URL(index).pathname)){
  event.respondWith((async()=>{
   const cache=await caches.open(APP_CACHE);
   try{
    const res=await fetch(req);
    if(res.ok&&/text\/html/i.test(res.headers.get('content-type')||'')){
     try{await cache.put(index,res.clone())}catch(e){}
     return res;
    }
    return (await cache.match(index))||res;
   }catch(e){
    return (await cache.match(index))||new Response('Pitch Trainer is not cached yet. Connect to the internet and reload.',{status:503,headers:{'Content-Type':'text/plain;charset=utf-8'}});
   }
  })());
 }else if(url.href===manifest){
  event.respondWith((async()=>{const cache=await caches.open(APP_CACHE);const cached=await cache.match(manifest);if(cached)return cached;const res=await fetch(req);if(res.ok){try{await cache.put(manifest,res.clone())}catch(e){}}return res})());
 }
});
