const C="peilbalk-v2";
self.addEventListener("install",e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(["./","index.html","manifest.webmanifest","icon-192.png","icon-512.png"])));self.skipWaiting()});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C&&x!=="pb-share").map(x=>caches.delete(x)))));self.clients.claim()});
self.addEventListener("fetch",e=>{const u=new URL(e.request.url);
 if(e.request.method==="POST"&&u.pathname.endsWith("/share")){e.respondWith((async()=>{try{const f=await e.request.formData(),file=f.get("audio");if(file&&file.size){const c=await caches.open("pb-share");await c.put("shared-file",new Response(file,{headers:{"x-name":encodeURIComponent(file.name||"Gedeeld bestand"),"content-type":file.type||"audio/mpeg"}}))}}catch(x){}return Response.redirect("./?shared=1",303)})());return}
 if(e.request.method!=="GET")return;e.respondWith(fetch(e.request).then(r=>{const cp=r.clone();caches.open(C).then(c=>c.put(e.request,cp)).catch(()=>{});return r}).catch(()=>caches.match(e.request)))});
