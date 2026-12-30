// Only the notebook shell is cached. No Drive requests or Google sign-in pages.
const root = self.registration.scope
const home = new URL('index.html',root).href
const namePrefix = 'january-shell:'+root+'|'
const cacheName = namePrefix+'2.0.0'
self.addEventListener('install', event => event.waitUntil((async()=>{
 const response=await fetch(home,{cache:'reload'})
 if(!response.ok||!response.headers.get('content-type')?.includes('text/html'))throw Error('Notebook unavailable')
 await (await caches.open(cacheName)).put(home,response)
 await self.skipWaiting()
})()))
self.addEventListener('activate', event=>event.waitUntil((async()=>{
 for (const key of await caches.keys()) if(key.startsWith(namePrefix)&&key!==cacheName)await caches.delete(key)
 await self.clients.claim()
})()))
self.addEventListener('fetch',event=>{
 const request=event.request, url=new URL(request.url)
 if(request.method!=='GET'||request.mode!=='navigate'||![root,home].includes(url.origin+url.pathname))return
 event.respondWith((async()=>{
 const store=await caches.open(cacheName)
 const saved=await store.match(home)
 if(saved)return saved
 const response=await fetch(home)
 if(response.ok)await store.put(home,response.clone())
 return response
 })())
})
