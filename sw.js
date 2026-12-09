// ENDURA service worker: push reminders only (no offline caching).
// On install it takes over straight away and wipes caches left by the old ENDURA-FREE app,
// then reloads any open tabs so they show the new app.
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  const keys=await caches.keys();await Promise.all(keys.map(k=>caches.delete(k)));
  await self.clients.claim();
  const tabs=await self.clients.matchAll({type:'window'});
  for(const c of tabs){try{const u=new URL(c.url);if(u.searchParams.get('v')!=='2'){u.searchParams.set('v','2');c.navigate(u.href)}}catch(_){}}
})()));
self.addEventListener('fetch',()=>{}); // network only
self.addEventListener('push',e=>{let d={};try{d=e.data.json()}catch(_){}e.waitUntil(self.registration.showNotification(d.title||'ENDURA',{body:d.body||'',icon:'endura-icon-192.png',badge:'endura-icon-192.png',data:{url:d.url||'./'}}))});
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(clients.matchAll({type:'window',includeUncontrolled:true}).then(l=>l.length?l[0].focus():clients.openWindow(e.notification.data.url||'./')))});
