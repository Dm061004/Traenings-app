/* Appens egne filer gemmes, så den kan åbnes uden net. Data går uden om. */
const N='log-20acc73217',F=['./','index.html','synk.js','loeb.js','loeb.css','kort/leaflet.js','kort/leaflet.css','konfiguration.js','manifest.webmanifest','font/outfit.woff2','font/outfit-ext.woff2','ikon-192.png','ikon-512.png','ikon-180.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(N).then(c=>c.addAll(F.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('log-')&&x!==N).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;
 e.respondWith(caches.open(N).then(c=>c.match(e.request,{ignoreSearch:true})).then(r=>r||fetch(e.request)))});
