/* Hort CY moved to /hort-cy/. This version removes the old offline copy that covered the whole address. */
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  await caches.delete('hort-cy-v1');
  await self.clients.claim();
  const open=await self.clients.matchAll({type:'window'});
  await self.registration.unregister();
  setTimeout(()=>open.forEach(c=>c.navigate(c.url).catch(()=>{})),0);
})()));
