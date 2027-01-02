// January Notes 2.7.7. Only static public app files are cached.
// Never intercept Google authorization, Drive, or notebook data.
const base = self.registration.scope
const home = new URL("index.html",base).href
const own = "january-shell:"+base+"|"
const cacheId = own+"2.7.7"
const assets = ["icon-192.png","icon-512.png","manifest.webmanifest"].map(p=>new URL(p,base).href)
const valid = r=>r && r.ok && !r.redirected && r.headers.get("content-type")?.includes("text/html")
self.addEventListener("install",e=>e.waitUntil((async()=>{
 const fresh=await fetch(home,{cache:"reload"})
 if(!valid(fresh))throw Error("Unable to load January Notes")
 const storage=await caches.open(cacheId)
 await storage.put(home,fresh)
 await Promise.all(assets.map(async address=>{
  try{const item=await fetch(address,{cache:"reload"});if(item.ok)await storage.put(address,item)}catch{}
 }))
 await self.skipWaiting()
})()))
self.addEventListener("activate",e=>e.waitUntil((async()=>{
 for(const name of await caches.keys())if(name.startsWith(own)&&name!==cacheId)await caches.delete(name)
 await self.clients.claim()
})()))
self.addEventListener("fetch",e=>{
 const r=e.request,u=new URL(r.url),url=u.origin+u.pathname
 if(r.method!=="GET")return
 if(assets.includes(url)){
  e.respondWith(caches.open(cacheId).then(async storage=>(await storage.match(url))||fetch(r)))
  return
 }
 if(r.mode!=="navigate"||![base,home].includes(url))return
 e.respondWith((async()=>{
  const storage=await caches.open(cacheId),saved=await storage.match(home)
  const controller=new AbortController()
  const wait=saved?setTimeout(()=>controller.abort(),3800):null
  try{
   const fresh=await fetch(home,{cache:"no-cache",signal:controller.signal})
   if(!valid(fresh))return saved||fresh
   try{await storage.put(home,fresh.clone())}catch{}
   return fresh
  }catch(err){
   if(saved)return saved
   throw err
  }finally{clearTimeout(wait)}
 })())
})
