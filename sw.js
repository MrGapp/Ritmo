const prefix='ritmo-'+self.registration.scope,cache=prefix+'-v1'
self.addEventListener('install',e=>e.waitUntil(caches.open(cache).then(c=>c.addAll(['./','./index.html','./manifest.webmanifest','./192.png','./512.png'])).then(()=>self.skipWaiting())))
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()))
self.addEventListener('fetch',e=>{
 const r=e.request
 if(r.method!=='GET'||!r.url.startsWith(self.registration.scope))return
 const path=r.mode==='navigate'?new URL('./',self.registration.scope).href:r.url
 e.respondWith((async()=>{
  const c=await caches.open(cache)
  try{
   const res=await fetch(r,{cache:'no-cache'})
   if(res.ok){await c.put(path,res.clone()).catch(()=>{});return res}
   return await c.match(path)||res
  }catch{return await c.match(path)||Response.error()}
 })())
})
