// Service worker del Cuaderno científico: funciona sin conexión, se actualiza solo y agrega los complementos (sync.js, features.js, datos.js, glosario.js, biblioteca.js, agenda.js herramientas.js, notas.js, libreria.js, lector.js, compuestos.js, colour.js y menu.js).
const CACHE='cuaderno-v20',ADD=['sync.js','features.js','datos.js','glosario.js','biblioteca.js','agenda.js','herramientas.js','notas.js','libreria.js','lector.js','compuestos.js','colour.js','menu.js'];
self.addEventListener('install',e=>{self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==CACHE).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
async function inject(res){const ct=res.headers.get('content-type')||'';if(!ct.includes('text/html'))return res;const t=await res.clone().text();if(!t.includes('id="sb"'))return res;let add='';ADD.forEach(f=>{if(!t.includes('src="'+f+'"'))add+='<script src="'+f+'"></script>'});if(!add)return res;
 const i=t.lastIndexOf('</body>');if(i<0)return res;
 return new Response(t.slice(0,i)+add+t.slice(i),{status:res.status,statusText:res.statusText,headers:res.headers})}
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET')return;const u=new URL(r.url);
 if(u.origin!==location.origin&&u.hostname!=='cdn.jsdelivr.net')return;
 const isDoc=r.mode==='navigate'||r.destination==='document';
 e.respondWith((async()=>{try{const res=await fetch(u.origin===location.origin?new Request(r.url,{cache:'no-cache',credentials:'same-origin'}):r);if(res&&res.ok){const c=res.clone();caches.open(CACHE).then(ch=>ch.put(r,c))}return isDoc?await inject(res):res}
  catch(err){let m=await caches.match(r);if(!m&&isDoc)m=await caches.match('./')||await caches.match('index.html');if(!m)return Response.error();return isDoc?await inject(m):m}})())});
