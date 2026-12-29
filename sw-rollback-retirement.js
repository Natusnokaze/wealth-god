// Publish this file as sw.js at the SAME wealth-god path when deliberately rolling back to an older release without the V1.3 SW.
// The version scope is /wealth-god/ only; no personal data affected.
self.addEventListener('install',event=>event.waitUntil(self.skipWaiting()))
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const name of await caches.keys())if(name.startsWith('wealth-god-v13-'))await caches.delete(name)
 await self.clients.claim();await self.registration.unregister()
})()))
// No fetch interception. Browsers can load the rollback from network.
