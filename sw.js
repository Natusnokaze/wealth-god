/* Only this path is controlled. No localStorage / IndexedDB access and no cache deletion outside our prefix. */
const RELEASE='23fea3553273bb5a',PREFIX='wealth-god-v13-',CORE=PREFIX+RELEASE,OLD_PREFIX='wealth-god-v13-'
const scope=new URL(self.registration.scope)
const absolute=p=>new URL(p,scope).href
const index=scope.href
const staticAssets=['assets/mature-v13.webp','assets/mature-lite-v13.webp','assets/leaves-v13.webp','icons/sun-180.png','icons/sun-32.png','icons/sun-192.png','icons/sun-512.png','site.webmanifest']
const lazyAssets=staticAssets.filter(p=>p!=='assets/mature-lite-v13.webp')
async function installCore() {
 const cache=await caches.open(CORE)
 const matches=async r=>r.ok&&(await r.clone().text()).includes('<meta name="wealth-release" content="'+RELEASE+'">')
 let response=await fetch(index)
 if(!(await matches(response)))response=await fetch(index+'?release='+RELEASE,{cache:'no-store'})
 if(!(await matches(response)))throw new Error('Version mismatch')
 await cache.put(index,response)
 // The single verified index carries complete core UI, images, crane and business logic.
 await self.skipWaiting()
}
self.addEventListener('install',e=>e.waitUntil(installCore()))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 // Keep prior release cached for an old already-open tab. Never touch other projects.
 const ours=(await caches.keys()).filter(k=>k.startsWith(PREFIX)&&k!==CORE)
 for(const k of ours.slice(0,Math.max(0,ours.length-1)))await caches.delete(k)
 await self.clients.claim()
})()))
function isOwn(url){return url.origin===scope.origin&&url.pathname.startsWith(scope.pathname)}
async function localAsset(req,path){
 const cache=await caches.open(CORE),key=absolute(path)
 const saved=await cache.match(key);if(saved)return saved
 // Prefer current cache, then fetch; a previous cache remains a safe fallback for unchanged art.
 try{const response=await fetch(req);if(response.ok){await cache.put(key,response.clone());return response}throw Error('failed')}
 catch{const all=await caches.keys();for(const c of all.filter(k=>k.startsWith(PREFIX)&&k!==CORE)){const old=await (await caches.open(c)).match(key);if(old)return old}return Response.error()}
}
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET')return
 const u=new URL(e.request.url);if(!isOwn(u))return
 const path=u.pathname.slice(scope.pathname.length)
 if(e.request.mode==='navigate'&&(path===''||path==='index.html')){
  e.respondWith((async()=>{const cached=await(await caches.open(CORE)).match(index);return cached||fetch(e.request)})());return
 }
 if(staticAssets.includes(path))e.respondWith(localAsset(e.request,path))
})
// Warm nonessential assets after first render, not as a prerequisite for opening the tool.
self.addEventListener('message',e=>{
 if(e.data!=='warm-assets')return
 e.waitUntil((async()=>{const cache=await caches.open(CORE)
 for(const path of lazyAssets){try{const url=absolute(path);if(!(await cache.match(url))){const r=await fetch(url);if(r.ok)await cache.put(url,r)}}catch{break}}
 })())
})
