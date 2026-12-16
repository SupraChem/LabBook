// Service worker del Cuaderno científico (v39): funciona sin conexión, se actualiza solo y agrega los complementos.
// Estrategia: documentos = red primero (4 s) y caché de respaldo; scripts e iconos = caché inmediata + actualización en segundo plano;
// librerías de jsDelivr = caché primero. Al subir cambios, aumenta el número de CACHE para forzar la actualización.
const CACHE='cuaderno-v39',
ADD=['sync.js','store.js','features.js','datos.js','glosario.js','biblioteca.js','agenda.js','herramientas.js','notas.js','libreria.js','lector.js','compuestos.js','colour.js','lab2.js','seguridad.js','exportar.js','proyectos.js','quimica.js','constantes.js','rmn.js','vigilancia.js','escritura.js','revision.js','nmrsim.js','nube.js','menu.js','menu2.js','menu3.js','menu4.js'],
LAZY=['lab2_fq.js','lab2_fit.js','lab2_doc.js','lab2_cmp.js','lab2_cat.js','lab2_figcore.js','lab2_fig.js','lab2_fig_x.js'],
CORE=['./','index.html','colour-scale.html','manifest.webmanifest','icon-192.png','icon-512.png','icon-maskable.png'];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(CACHE).then(c=>Promise.all([...CORE,...ADD,...LAZY].map(u=>c.add(new Request(u,{cache:'reload'})).catch(()=>{})))))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==CACHE).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('message',e=>{if(e.data==='skip')self.skipWaiting()});
async function inject(res){const ct=res.headers.get('content-type')||'';if(!ct.includes('text/html'))return res;const t=await res.clone().text();if(!t.includes('id="sb"'))return res;let add='';ADD.forEach(f=>{if(!t.includes('src="'+f+'"'))add+='<script src="'+f+'"></script>'});if(!add)return res;
 const i=t.lastIndexOf('</body>');if(i<0)return res;
 return new Response(t.slice(0,i)+add+t.slice(i),{status:res.status,statusText:res.statusText,headers:res.headers})}
const put=(r,res)=>{if(res&&res.ok){const c=res.clone();caches.open(CACHE).then(ch=>ch.put(r,c))}return res};
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET')return;const u=new URL(r.url);
 if(u.origin!==location.origin&&u.hostname!=='cdn.jsdelivr.net')return;
 const isDoc=r.mode==='navigate'||r.destination==='document';
 if(isDoc){e.respondWith((async()=>{try{const net=fetch(new Request(r.url,{cache:'no-cache',credentials:'same-origin'}));const res=await Promise.race([net,new Promise((_,no)=>setTimeout(()=>no(new Error('timeout')),4000))]);put(r,res);return await inject(res)}
  catch(err){let m=await caches.match(r)||await caches.match('./')||await caches.match('index.html');if(!m)return Response.error();return await inject(m)}})());return}
 if(u.origin!==location.origin){e.respondWith(caches.match(r).then(m=>m||fetch(r).then(res=>put(r,res))));return}
 e.respondWith((async()=>{const m=await caches.match(r),upd=fetch(r,{cache:'no-cache'}).then(res=>put(r,res)).catch(()=>null);if(m){e.waitUntil(upd);return m}const res=await upd;return res||Response.error()})())});
