// Built as sw.js. Only public, versioned camera assets may enter the Cache API.
const prefix = "justframe:" + self.registration.scope + ":"
const cacheName = prefix + "82686be008c3b21b"
const assets = new Set([
  "vendor/facefinder.bin", "vendor/pose.task", "vendor/vision_bundle.mjs",
  "vendor/vision_wasm_internal.js", "vendor/vision_wasm_internal.wasm",
  "vendor/vision_wasm_nosimd_internal.js", "vendor/vision_wasm_nosimd_internal.wasm"
])
const root = self.registration.scope
const page = new URL("index.html", root).href
self.addEventListener("install", e => {
  e.waitUntil((async()=>{
    const cache = await caches.open(cacheName)
    await cache.add(new Request(page,{cache:"reload"}))
    // Warm the small detector; large models are fetched only when a camera or image is used.
    await cache.add(root+"vendor/facefinder.bin").catch(()=>{})
  })())
})
self.addEventListener("activate", e => {
  e.waitUntil((async()=>{
    for(const key of await caches.keys()){
      if(key.startsWith(prefix)&&key!==cacheName)await caches.delete(key)
    }
    await self.clients.claim()
  })())
})
self.addEventListener("fetch", e => {
  const req=e.request
  if(req.method!=="GET"||!req.url.startsWith(root)||req.headers.has("range"))return
  const path=new URL(req.url).pathname.slice(new URL(root).pathname.length)
  const entry=req.mode==="navigate"&&(path===""||path==="index.html")
  if(!entry&&!assets.has(path))return
  e.respondWith((async()=>{
    let cache
    try{
      cache=await caches.open(cacheName)
      const hit=await cache.match(entry?page:root+path)
      if(hit)return hit
    }catch{}
    const response=await fetch(req)
    if(cache&&!entry&&response.status===200&&!response.redirected){
      const copy=response.clone()
      e.waitUntil(cache.put(root+path,copy).catch(()=>{}))
    }
    return response
  })())
})
