const CACHE='tandem-shell-__VERSION__'
const ASSETS=__ASSETS__
const paths=new Set(ASSETS)
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(ASSETS)).then(()=>self.skipWaiting())))
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith('tandem-shell-')&&key!==CACHE).map(key=>caches.delete(key)))).then(()=>self.clients.claim())))
self.addEventListener('fetch',event=>{
 const url=new URL(event.request.url)
 if(event.request.method!=='GET'||url.origin!==self.location.origin||url.pathname.startsWith('/api/'))return
 if(!paths.has(url.pathname))return
 event.respondWith((async()=>{
 const cache=await caches.open(CACHE)
 // The WASM file is immutable within this versioned cache and is relatively large.
 if(url.pathname==='/trace-engine.wasm'){const cached=await cache.match(url.pathname);if(cached)return cached}
 try{
 const response=await fetch(event.request)
 if(response.ok)await cache.put(url.pathname,response.clone())
 return response
 }catch(error){const cached=await cache.match(url.pathname);if(cached)return cached;throw error}
 })())
})
