/* Cuaderno científico · store.js — almacenamiento propio de las figuras y paletas: IndexedDB local + nube (Supabase).
   Usa la misma sesión que sync.js (localStorage «cc_sync») y la misma tabla «items» (kind = «store»). No toca sync.js. */
(function(){'use strict';
if(window.ccStore)return;
try{if(window.parent&&window.parent!==window&&window.parent.ccStore){window.ccStore=window.parent.ccStore;return}}catch(e){}
const DBN='cc_store',KIND='store',CFG='cc_sync',CUR='cc_store_cursor',TS='cc_store_ts:',EPOCH='1970-01-01T00:00:00+00:00';
const mem=new Map(),subs=new Set(),binds=new Map();let db=null,cursor=localStorage.getItem(CUR)||EPOCH,running=false,again=false,timer=0,status='off',msg='',last=Number(localStorage.getItem('cc_store_last')||0),isReady=false;
const idb=()=>new Promise((ok,no)=>{if(!window.indexedDB)return ok(null);const r=indexedDB.open(DBN,1);r.onupgradeneeded=()=>r.result.createObjectStore('kv',{keyPath:'k'});r.onsuccess=()=>ok(r.result);r.onerror=()=>ok(null)});
const idbPut=rec=>new Promise(ok=>{if(!db)return ok();try{const t=db.transaction('kv','readwrite');t.objectStore('kv').put(rec);t.oncomplete=()=>ok();t.onerror=()=>ok()}catch(e){ok()}});
const idbAll=()=>new Promise(ok=>{if(!db)return ok([]);try{const q=db.transaction('kv').objectStore('kv').getAll();q.onsuccess=()=>ok(q.result||[]);q.onerror=()=>ok([])}catch(e){ok([])}});
const cfg=()=>{try{return JSON.parse(localStorage.getItem(CFG)||'{}')}catch(e){return{}}};
const auth=()=>{const c=cfg();return c.url&&c.key&&c.session&&c.session.access_token?c:null};
const emit=(keys,remote)=>subs.forEach(f=>{try{f(keys,remote)}catch(e){console.warn(e)}});
async function req(c,path,o={}){const r=await fetch(c.url.replace(/\/+$/,'')+path,{method:o.method||'GET',headers:Object.assign({apikey:c.key,Authorization:'Bearer '+c.session.access_token},o.body&&!(o.body instanceof Blob)?{'Content-Type':'application/json'}:{},o.headers||{}),body:o.body===undefined?undefined:(o.body instanceof Blob?o.body:JSON.stringify(o.body))});
 if(!r.ok){let t='';try{const j=await r.json();t=j.msg||j.message||j.error||JSON.stringify(j)}catch(e){t=r.statusText}const er=new Error(t||('HTTP '+r.status));er.status=r.status;throw er}if(o.raw)return r;const tx=await r.text();return tx?JSON.parse(tx):null}
async function push(c){const dirty=[...mem.values()].filter(r=>r.dirty);let n=0;for(let i=0;i<dirty.length;){const batch=[];let sz=0;while(i<dirty.length&&batch.length<50){const r=dirty[i],row={kind:KIND,id:r.k,updated:r.updated,deleted:!!r.deleted,data:r.deleted?null:{v:r.v}},l=JSON.stringify(row).length;if(batch.length&&sz+l>800000)break;batch.push({rec:r,upd:r.updated,row});sz+=l;i++}
  await req(c,'/rest/v1/rpc/push_items',{method:'POST',body:{rows:batch.map(b=>b.row)}});for(const b of batch){const cur=mem.get(b.rec.k);if(cur&&cur.updated===b.upd){cur.dirty=false;if(cur.deleted)mem.delete(cur.k);await idbPut(Object.assign({},cur))}n++}}return n}
async function pull(c){const changed=[];for(let loops=0;loops<200;loops++){const rows=await req(c,`/rest/v1/items?select=id,updated,deleted,data,synced_at&kind=eq.${KIND}&synced_at=gt.${encodeURIComponent(cursor)}&order=synced_at.asc&limit=200`);if(!rows||!rows.length)break;
  for(const r of rows){const l=mem.get(r.id);if(l&&(l.updated>=r.updated))continue;if(r.deleted){mem.set(r.id,{k:r.id,v:null,updated:r.updated,deleted:true,dirty:false});await idbPut(mem.get(r.id));mem.delete(r.id)}else{const rec={k:r.id,v:r.data&&r.data.v,updated:r.updated,dirty:false};mem.set(r.id,rec);await idbPut(rec)}changed.push(r.id)}
  cursor=rows[rows.length-1].synced_at;localStorage.setItem(CUR,cursor);if(rows.length<200)break}return changed}
async function run(){if(!isReady)return;if(running){again=true;return}const c=auth();if(!c){status='off';return}if(c.session.expires_at&&c.session.expires_at<Date.now()+5000){status='wait';schedule(20000);return}if(!navigator.onLine){status='offline';return}
 running=true;status='syncing';try{const ch=await pull(c);await push(c);last=Date.now();localStorage.setItem('cc_store_last',String(last));status='ok';msg='';if(ch.length){applyBinds(ch);emit(ch,true)}}catch(e){console.warn('store sync',e);status=e.status==401||/jwt|token/i.test(e.message)?'auth':'error';msg=e.message;if(/relation|schema cache|push_items/i.test(msg))msg='Falta ejecutar el script SQL de sync.js en Supabase'}
 running=false;if(again){again=false;schedule(500)}}
function schedule(ms){clearTimeout(timer);timer=setTimeout(run,ms==null?2500:ms)}
function applyBinds(keys){binds.forEach((b,ls)=>{if(keys.includes(b.key)){const r=mem.get(b.key);if(r&&!r.deleted){try{localStorage.setItem(ls,JSON.stringify(r.v));localStorage.setItem(TS+ls,String(r.updated))}catch(e){}}}})}
const api={
 get ready(){return rdy},
 get(key,def){const r=mem.get(key);return r&&!r.deleted&&r.v!==undefined?r.v:def},
 meta(key){const r=mem.get(key);return r?{updated:r.updated,dirty:!!r.dirty}:null},
 keys(prefix){return[...mem.values()].filter(r=>!r.deleted&&(!prefix||r.k.startsWith(prefix))).map(r=>r.k)},
 set(key,val){const rec={k:key,v:val,updated:Date.now(),dirty:true};const prev=mem.get(key);if(prev&&prev.updated>=rec.updated)rec.updated=prev.updated+1;mem.set(key,rec);idbPut(Object.assign({},rec));schedule();emit([key],false);return rec.updated},
 del(key){const prev=mem.get(key);const rec={k:key,v:null,deleted:true,updated:Math.max(Date.now(),(prev&&prev.updated||0)+1),dirty:true};mem.set(key,rec);idbPut(Object.assign({},rec));schedule()},
 on(f){subs.add(f);return()=>subs.delete(f)},
 /* caché síncrona en localStorage + nube: save() escribe en ambos; bind() reconcilia al arrancar */
 save(ls,key,obj){let ts=Date.now();try{localStorage.setItem(ls,typeof obj=='string'?obj:JSON.stringify(obj))}catch(e){}const u=api.set(key,typeof obj=='string'?JSON.parse(obj):obj);try{localStorage.setItem(TS+ls,String(u))}catch(e){}},
 bind(ls,key,cb){binds.set(ls,{key,cb});if(isReady)reconcile(ls)},
 async syncNow(){clearTimeout(timer);await run();return api.info()},
 info(){const c=cfg();return{status:auth()?status:'off',message:msg,last,pending:[...mem.values()].filter(r=>r.dirty).length,keys:mem.size,logged:!!auth(),email:c.email||''}},
 async putBlob(name,blob){const c=auth();if(!c)throw new Error('Sin sesión de sincronización');await req(c,`/storage/v1/object/files/${c.session.user_id}/store/${name}`,{method:'POST',body:blob,headers:{'Content-Type':blob.type||'application/octet-stream','x-upsert':'true'}});return name},
 async getBlob(name){const c=auth();if(!c)throw new Error('Sin sesión de sincronización');const r=await req(c,`/storage/v1/object/authenticated/files/${c.session.user_id}/store/${name}`,{raw:true});return r.blob()}
};
function reconcile(ls){const b=binds.get(ls);if(!b)return;const r=mem.get(b.key),raw=localStorage.getItem(ls),lts=Number(localStorage.getItem(TS+ls)||0);
 if(r&&!r.deleted&&r.v!==undefined&&(r.updated>lts||raw==null)){try{localStorage.setItem(ls,JSON.stringify(r.v));localStorage.setItem(TS+ls,String(r.updated))}catch(e){}if(raw!=null&&b.cb)b.cb(r.v)}
 else if(raw!=null&&(!r||r.deleted)){try{api.set(b.key,JSON.parse(raw));localStorage.setItem(TS+ls,String(mem.get(b.key).updated))}catch(e){}}}
const rdy=(async()=>{db=await idb();(await idbAll()).forEach(r=>{if(!r.deleted||r.dirty)mem.set(r.k,r)});isReady=true;binds.forEach((b,ls)=>reconcile(ls));try{if(navigator.storage&&navigator.storage.persist)navigator.storage.persist()}catch(e){}schedule(1500);return api})();
document.addEventListener('visibilitychange',()=>{if(document.visibilityState=='visible')schedule(800)});window.addEventListener('online',()=>schedule(500));setInterval(()=>schedule(0),60000);
window.addEventListener('storage',e=>{if(e.key===CFG)schedule(1000)});
window.ccStore=api;
})();
