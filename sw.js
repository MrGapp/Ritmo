// Cada publicación lleva la misma versión aquí y en el meta ritmo-version de index.html.
const VERSION='2.5.0'
const root=self.registration.scope
const prefix='ritmo-'+root+'-v'
const bucket=prefix+VERSION
const assets=['index.html','anterior.html','recuperar.html','manifest.webmanifest','192.png','512.png']
const url=name=>new URL(name,root).href

async function installRelease(){
 const responses=await Promise.all(assets.map(async name=>{
  const r=await fetch(url(name),{cache:'no-store'})
  if(!r.ok||r.redirected)throw Error('Descarga incompleta')
  if(name==='anterior.html'&&!(await r.clone().text()).includes('name="ritmo-version" content="2.4.0"'))throw Error('Falta la versión anterior')
  if((name==='index.html'||name==='recuperar.html')&&!(await r.clone().text()).includes('<meta name="ritmo-version" content="'+VERSION+'">'))throw Error('Publicación en curso')
  if(name.endsWith('.png')&&!r.headers.get('content-type')?.startsWith('image/png'))throw Error('Icono no válido')
  if(name.endsWith('.webmanifest'))await r.clone().json()
  return r
 }))
 const cache=await caches.open(bucket)
 await Promise.all(assets.map((name,i)=>cache.put(url(name),responses[i])))
}
self.addEventListener('install',e=>e.waitUntil(installRelease()))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 await self.clients.claim()
 const old=(await caches.keys()).filter(k=>k.startsWith(prefix)&&k!==bucket&&/^\d+(\.\d+)*$/.test(k.slice(prefix.length)))
 await Promise.all(old.map(k=>caches.delete(k)))
})()))
self.addEventListener('message',e=>{
 if(e.data==='VERSION')e.ports[0]?.postMessage(VERSION)
 if(e.data==='APPLY')e.waitUntil(self.skipWaiting())
})
self.addEventListener('fetch',e=>{
 const req=e.request
 if(req.method!=='GET'||!req.url.startsWith(root))return
 const u=new URL(req.url);u.search='';u.hash=''
 const name=u.href===root?'index.html':assets.find(n=>url(n)===u.href)
 if(!name)return
 e.respondWith((async()=>{
  const c=await caches.open(bucket)
  return await c.match(url(name))||fetch(req)
 })())
})
self.addEventListener('notificationclick',event=>{
 event.notification.close()
 event.waitUntil((async()=>{
  const url=self.registration.scope
  const tabs=await self.clients.matchAll({type:'window',includeUncontrolled:true})
  const app=tabs.find(c=>c.url.startsWith(url))
  return app?app.focus():self.clients.openWindow(url)
 })())
})
