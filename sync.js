/* Cuaderno científico · complemento de sincronización con Supabase.
   Se carga solo (el service worker lo agrega a la página). No requiere editar index.html. */
(function(){'use strict';
if(window.__ccSync)return;window.__ccSync=1;
const STAMP=new Set(['pages','refs','files']),LS='cc_sync',EPOCH='1970-01-01T00:00:00+00:00',SQL=`-- ===== Cuaderno científico · configuración de Supabase =====
-- Pega TODO este script en Supabase → SQL Editor → New query → Run.
-- Es seguro ejecutarlo más de una vez.

-- 1) Tabla única donde se guardan páginas, referencias, carpetas, plantillas y metadatos de archivos
create table if not exists public.items (
  user_id   uuid   not null default auth.uid() references auth.users(id) on delete cascade,
  kind      text   not null,
  id        text   not null,
  updated   bigint not null,
  deleted   boolean not null default false,
  data      jsonb,
  synced_at timestamptz not null default now(),
  primary key (user_id, kind, id)
);
create index if not exists items_user_synced_idx on public.items (user_id, synced_at);

-- 2) Marca de tiempo del servidor (sincroniza sin depender del reloj de cada dispositivo)
create or replace function public.set_synced_at() returns trigger
language plpgsql as $$
begin
  new.synced_at := now();
  return new;
end $$;
drop trigger if exists items_set_synced_at on public.items;
create trigger items_set_synced_at before insert or update on public.items
  for each row execute function public.set_synced_at();

-- 3) Seguridad: cada usuario solo ve y modifica sus propios datos
alter table public.items enable row level security;
drop policy if exists "items_select_own" on public.items;
drop policy if exists "items_insert_own" on public.items;
drop policy if exists "items_update_own" on public.items;
drop policy if exists "items_delete_own" on public.items;
create policy "items_select_own" on public.items for select to authenticated using (auth.uid() = user_id);
create policy "items_insert_own" on public.items for insert to authenticated with check (auth.uid() = user_id);
create policy "items_update_own" on public.items for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "items_delete_own" on public.items for delete to authenticated using (auth.uid() = user_id);

-- 4) Subida: solo reemplaza un registro si el nuevo es más reciente (gana la edición más nueva)
create or replace function public.push_items(rows jsonb) returns integer
language plpgsql security invoker as $$
declare n integer;
begin
  insert into public.items (user_id, kind, id, updated, deleted, data)
  select auth.uid(), e.v->>'kind', e.v->>'id', (e.v->>'updated')::bigint,
         coalesce((e.v->>'deleted')::boolean, false), e.v->'data'
  from jsonb_array_elements(rows) as e(v)
  on conflict (user_id, kind, id) do update
    set updated = excluded.updated, deleted = excluded.deleted, data = excluded.data
    where public.items.updated <= excluded.updated;
  get diagnostics n = row_count;
  return n;
end $$;
grant execute on function public.push_items(jsonb) to authenticated;

-- 5) Almacenamiento privado para fotos, PDF y otros archivos (una carpeta por usuario)
insert into storage.buckets (id, name, public) values ('files', 'files', false)
on conflict (id) do nothing;
drop policy if exists "files_select_own" on storage.objects;
drop policy if exists "files_insert_own" on storage.objects;
drop policy if exists "files_update_own" on storage.objects;
drop policy if exists "files_delete_own" on storage.objects;
create policy "files_select_own" on storage.objects for select to authenticated
  using (bucket_id = 'files' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "files_insert_own" on storage.objects for insert to authenticated
  with check (bucket_id = 'files' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "files_update_own" on storage.objects for update to authenticated
  using (bucket_id = 'files' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "files_delete_own" on storage.objects for delete to authenticated
  using (bucket_id = 'files' and (storage.foldername(name))[1] = auth.uid()::text);
`;
let cfg={url:'',key:'',email:'',session:null};try{cfg=Object.assign(cfg,JSON.parse(localStorage.getItem(LS)||'{}'))}catch(e){}
let st={seen:{},cursor:EPOCH,last:0,user:null,nsig:{},tsig:{},dsig:{},mapsig:{},termsig:{},evsig:{},tasksig:{},papersig:{},collsig:{},cmpdsig:{}},running=false,again=false,status='off',msg='',ready=false;const dl=new Map();
const origPut=DB.put,origGet=DB.get,nz=k=>k==null?undefined:k;
const saveCfg=()=>localStorage.setItem(LS,JSON.stringify(cfg)),saveSt=()=>origPut('kv',st,'sync');
const configured=()=>!!(cfg.url&&cfg.key),loggedIn=()=>!!(cfg.session&&cfg.session.access_token),base=()=>cfg.url.replace(/\/+$/,'');
DB.put=(s,v,k,opt)=>{if(!opt&&STAMP.has(s)&&v&&typeof v=='object')v.updated=Date.now();const p=origPut(s,v,nz(k));if(!opt&&(STAMP.has(s)||s=='kv'))p.then(()=>kick());return p};
DB.get=async(s,k)=>{const v=await origGet(s,k);if(s==='files'&&v&&v.remote&&!v.blob)await ensureBlob(v);return v};
async function ensureBlob(v){let p=dl.get(v.id);if(!p){p=(async()=>{const b=await download(v.id),rec=(await origGet('files',v.id))||v;rec.blob=b;rec.remote=false;await origPut('files',rec);return b})().finally(()=>dl.delete(v.id));dl.set(v.id,p)}try{v.blob=await p;v.remote=false}catch(e){toast('No se pudo descargar «'+v.name+'»: '+e.message,4500)}}
async function req(path,o={}){const{method='GET',body,headers={},token,raw}=o,hd={apikey:cfg.key,Authorization:'Bearer '+(token||cfg.key),...headers},isBlob=typeof Blob!='undefined'&&body instanceof Blob;if(body!==undefined&&!isBlob&&!hd['Content-Type'])hd['Content-Type']='application/json';
 const r=await fetch(base()+path,{method,headers:hd,body:body===undefined?undefined:(isBlob?body:JSON.stringify(body))});
 if(!r.ok){let t='';try{const j=await r.json();t=j.msg||j.message||j.error_description||j.error||JSON.stringify(j)}catch(e){t=r.statusText}const er=new Error(t||('HTTP '+r.status));er.status=r.status;throw er}
 if(raw)return r;const tx=await r.text();return tx?JSON.parse(tx):null}
function setSession(j){cfg.session={access_token:j.access_token,refresh_token:j.refresh_token,expires_at:Date.now()+(j.expires_in||3600)*1000,user_id:(j.user&&j.user.id)||(cfg.session&&cfg.session.user_id)};saveCfg();if(st.user&&st.user!==cfg.session.user_id){st.seen={};st.cursor=EPOCH}st.user=cfg.session.user_id;saveSt()}
async function signIn(email,pw){const j=await req('/auth/v1/token?grant_type=password',{method:'POST',body:{email,password:pw}});cfg.email=email;setSession(j);kick()}
async function signUp(email,pw){const j=await req('/auth/v1/signup',{method:'POST',body:{email,password:pw}});cfg.email=email;saveCfg();if(j&&j.access_token){setSession(j);kick();return true}return false}
function signOut(){cfg.session=null;saveCfg();status='off';paint()}
async function token(){if(!loggedIn())throw Object.assign(new Error('Sin sesión'),{status:401});const s=cfg.session;if(s.expires_at-60000<Date.now()){const j=await req('/auth/v1/token?grant_type=refresh_token',{method:'POST',body:{refresh_token:s.refresh_token}});setSession(j)}return cfg.session.access_token}
let massAsked=null;async function massOk(gone){const key=gone.length+':'+gone.slice(0,3).join();if(massAsked&&massAsked.key==key&&Date.now()-massAsked.t<120000)return massAsked.ok;const kinds={};gone.forEach(k=>{const t=k.split(':')[0];kinds[t]=(kinds[t]||0)+1});const txt=Object.entries(kinds).map(([k,n])=>n+' '+k).join(', ');const ok=confirm('Este dispositivo ya no tiene '+gone.length+' elementos que estaban sincronizados ('+txt+').\n\n¿Los borraste a propósito?\nAceptar = borrarlos también en la nube y en tus otros dispositivos.\nCancelar = no borrar nada en la nube (puedes restaurarlos con «Re-sincronizar todo»).');massAsked={key,ok,t:Date.now()};return ok}
async function collect(){const out=[],seen=st.seen,live=new Set(),files=await DB.all('files');let mut=false;
 S.pages.forEach(p=>{const k='page:'+p.id;live.add(k);if(!p.updated)p.updated=p.created||Date.now();if(seen[k]!==p.updated)out.push({kind:'page',id:p.id,updated:p.updated,data:p})});
 S.refs.forEach(r=>{const k='ref:'+r.id;live.add(k);if(!r.updated)r.updated=r.added||Date.now();if(seen[k]!==r.updated)out.push({kind:'ref',id:r.id,updated:r.updated,data:r})});
 S.meta.nodes.forEach(n=>{const k='node:'+n.id;live.add(k);const sig=JSON.stringify({...n,open:0,updated:0});if(st.nsig[n.id]!==undefined&&st.nsig[n.id]!==sig){n.updated=Date.now();mut=true}else if(!n.updated){n.updated=n.created||1;mut=true}st.nsig[n.id]=sig;if(seen[k]!==n.updated){const d={...n};delete d.open;out.push({kind:'node',id:n.id,updated:n.updated,data:d})}});
 (S.meta.tpls||[]).forEach(t=>{const k='tpl:'+t.id;live.add(k);const sig=JSON.stringify({...t,updated:0});if(st.tsig[t.id]!==undefined&&st.tsig[t.id]!==sig){t.updated=Date.now();mut=true}else if(!t.updated){t.updated=Date.now();mut=true}st.tsig[t.id]=sig;if(seen[k]!==t.updated)out.push({kind:'tpl',id:t.id,updated:t.updated,data:t})});
 (S.meta.dsets||[]).forEach(t=>{const k='ds:'+t.id;live.add(k);const sig=JSON.stringify({...t,updated:0});if(st.dsig[t.id]!==undefined&&st.dsig[t.id]!==sig){t.updated=Date.now();mut=true}else if(!t.updated){t.updated=Date.now();mut=true}st.dsig[t.id]=sig;if(seen[k]!==t.updated)out.push({kind:'ds',id:t.id,updated:t.updated,data:t})});
 (S.meta.cmpds||[]).forEach(t=>{const k='cmpd:'+t.id;live.add(k);const sig=JSON.stringify({...t,updated:0});if(st.cmpdsig[t.id]!==undefined&&st.cmpdsig[t.id]!==sig){t.updated=Date.now();mut=true}else if(!t.updated){t.updated=Date.now();mut=true}st.cmpdsig[t.id]=sig;if(seen[k]!==t.updated)out.push({kind:'cmpd',id:t.id,updated:t.updated,data:t})});
 (S.meta.papers||[]).forEach(t=>{const k='paper:'+t.id;live.add(k);const sig=JSON.stringify({...t,updated:0});if(st.papersig[t.id]!==undefined&&st.papersig[t.id]!==sig){t.updated=Date.now();mut=true}else if(!t.updated){t.updated=Date.now();mut=true}st.papersig[t.id]=sig;if(seen[k]!==t.updated)out.push({kind:'paper',id:t.id,updated:t.updated,data:t})});
 (S.meta.colls||[]).forEach(t=>{const k='coll:'+t.id;live.add(k);const sig=JSON.stringify({...t,updated:0});if(st.collsig[t.id]!==undefined&&st.collsig[t.id]!==sig){t.updated=Date.now();mut=true}else if(!t.updated){t.updated=Date.now();mut=true}st.collsig[t.id]=sig;if(seen[k]!==t.updated)out.push({kind:'coll',id:t.id,updated:t.updated,data:t})});
 (S.meta.events||[]).forEach(t=>{const k='ev:'+t.id;live.add(k);const sig=JSON.stringify({...t,updated:0});if(st.evsig[t.id]!==undefined&&st.evsig[t.id]!==sig){t.updated=Date.now();mut=true}else if(!t.updated){t.updated=Date.now();mut=true}st.evsig[t.id]=sig;if(seen[k]!==t.updated)out.push({kind:'ev',id:t.id,updated:t.updated,data:t})});
 (S.meta.tasks||[]).forEach(t=>{const k='task:'+t.id;live.add(k);const sig=JSON.stringify({...t,updated:0});if(st.tasksig[t.id]!==undefined&&st.tasksig[t.id]!==sig){t.updated=Date.now();mut=true}else if(!t.updated){t.updated=Date.now();mut=true}st.tasksig[t.id]=sig;if(seen[k]!==t.updated)out.push({kind:'task',id:t.id,updated:t.updated,data:t})});
 (S.meta.maps||[]).forEach(t=>{const k='map:'+t.id;live.add(k);const sig=JSON.stringify({...t,updated:0});if(st.mapsig[t.id]!==undefined&&st.mapsig[t.id]!==sig){t.updated=Date.now();mut=true}else if(!t.updated){t.updated=Date.now();mut=true}st.mapsig[t.id]=sig;if(seen[k]!==t.updated)out.push({kind:'map',id:t.id,updated:t.updated,data:t})});
 (S.meta.terms||[]).forEach(t=>{const k='term:'+t.id;live.add(k);const sig=JSON.stringify({...t,updated:0});if(st.termsig[t.id]!==undefined&&st.termsig[t.id]!==sig){t.updated=Date.now();mut=true}else if(!t.updated){t.updated=Date.now();mut=true}st.termsig[t.id]=sig;if(seen[k]!==t.updated)out.push({kind:'term',id:t.id,updated:t.updated,data:t})});
 files.forEach(f=>{const k='file:'+f.id,u=f.updated||f.added;live.add(k);if(seen[k]!==u){const d={...f};delete d.blob;delete d.remote;delete d.stored;out.push({kind:'file',id:f.id,updated:u,data:d,_f:f})}});
 const gone=Object.keys(seen).filter(k=>!live.has(k));
 if(gone.length>10&&gone.length>Object.keys(seen).length*.5&&!(await massOk(gone))){throw new Error('Faltan muchos elementos locales ('+gone.length+'): no se borrará nada en la nube. Usa «Re-sincronizar todo» para restaurarlos.')}
 gone.forEach(k=>{const i=k.indexOf(':');out.push({kind:k.slice(0,i),id:k.slice(i+1),updated:Date.now(),deleted:true,data:null})});
 if(mut)origPut('kv',S.meta,'meta');return out}
async function push(tk){const items=await collect();if(!items.length)return 0;const me=cfg.session.user_id;
 for(const it of items){if(it.kind=='file'&&!it.deleted&&it._f&&it._f.blob&&!it._f.stored){await req(`/storage/v1/object/files/${me}/${it.id}`,{method:'POST',body:it._f.blob,headers:{'Content-Type':it._f.type||'application/octet-stream','x-upsert':'true'},token:tk});it._f.stored=true;await origPut('files',it._f)}
  if(it.kind=='file'&&it.deleted)req(`/storage/v1/object/files/${me}/${it.id}`,{method:'DELETE',token:tk}).catch(()=>{})}
 const rows=items.map(({kind,id,updated,deleted,data})=>({kind,id,updated,deleted:!!deleted,data}));let i=0;
 while(i<rows.length){const batch=[];let sz=0;while(i<rows.length&&batch.length<100){const l=JSON.stringify(rows[i]).length;if(batch.length&&sz+l>900000)break;batch.push(rows[i]);sz+=l;i++}
  await req('/rest/v1/rpc/push_items',{method:'POST',body:{rows:batch},token:tk});batch.forEach(r=>{const k=r.kind+':'+r.id;if(r.deleted)delete st.seen[k];else st.seen[k]=r.updated})}
 return rows.length}
const newer=(l,u)=>l&&(l.updated||l.added||0)>=u;
async function apply(r){const key=r.kind+':'+r.id,R={remote:true},seen=st.seen;
 if(r.deleted){let had=false;if(r.kind=='page'){had=S.pages.delete(r.id);await DB.del('pages',r.id)}else if(r.kind=='ref'){had=S.refs.delete(r.id);await DB.del('refs',r.id)}
  else if(r.kind=='node'){const n=S.meta.nodes.length;S.meta.nodes=S.meta.nodes.filter(x=>x.id!=r.id);had=n!=S.meta.nodes.length;if(had)await DB.put('kv',S.meta,'meta',R)}
  else if(r.kind=='tpl'){const n=(S.meta.tpls||[]).length;S.meta.tpls=(S.meta.tpls||[]).filter(x=>x.id!=r.id);had=n!=S.meta.tpls.length;if(had)await DB.put('kv',S.meta,'meta',R)}
  else if(r.kind=='ds'){const n=(S.meta.dsets||[]).length;S.meta.dsets=(S.meta.dsets||[]).filter(x=>x.id!=r.id);had=n!=S.meta.dsets.length;if(had)await DB.put('kv',S.meta,'meta',R)}
  else if(r.kind=='cmpd'){const n=(S.meta.cmpds||[]).length;S.meta.cmpds=(S.meta.cmpds||[]).filter(x=>x.id!=r.id);had=n!=S.meta.cmpds.length;if(had)await DB.put('kv',S.meta,'meta',R)}
  else if(r.kind=='paper'){const n=(S.meta.papers||[]).length;S.meta.papers=(S.meta.papers||[]).filter(x=>x.id!=r.id);had=n!=S.meta.papers.length;if(had)await DB.put('kv',S.meta,'meta',R)}
  else if(r.kind=='coll'){const n=(S.meta.colls||[]).length;S.meta.colls=(S.meta.colls||[]).filter(x=>x.id!=r.id);had=n!=S.meta.colls.length;if(had)await DB.put('kv',S.meta,'meta',R)}
  else if(r.kind=='ev'){const n=(S.meta.events||[]).length;S.meta.events=(S.meta.events||[]).filter(x=>x.id!=r.id);had=n!=S.meta.events.length;if(had)await DB.put('kv',S.meta,'meta',R)}
  else if(r.kind=='task'){const n=(S.meta.tasks||[]).length;S.meta.tasks=(S.meta.tasks||[]).filter(x=>x.id!=r.id);had=n!=S.meta.tasks.length;if(had)await DB.put('kv',S.meta,'meta',R)}
  else if(r.kind=='map'){const n=(S.meta.maps||[]).length;S.meta.maps=(S.meta.maps||[]).filter(x=>x.id!=r.id);had=n!=S.meta.maps.length;if(had)await DB.put('kv',S.meta,'meta',R)}
  else if(r.kind=='term'){const n=(S.meta.terms||[]).length;S.meta.terms=(S.meta.terms||[]).filter(x=>x.id!=r.id);had=n!=S.meta.terms.length;if(had)await DB.put('kv',S.meta,'meta',R)}
  else if(r.kind=='file'){const f=await origGet('files',r.id);if(f){await DB.del('files',r.id);S.urls&&S.urls.delete(r.id);had=true}}delete seen[key];return had}
 const d=r.data;if(!d)return false;
 const exists=r.kind=='page'?S.pages.has(r.id):r.kind=='ref'?S.refs.has(r.id):r.kind=='node'?S.meta.nodes.some(x=>x.id==r.id):r.kind=='tpl'?(S.meta.tpls||[]).some(t=>t.id==r.id):r.kind=='ds'?(S.meta.dsets||[]).some(t=>t.id==r.id):r.kind=='map'?(S.meta.maps||[]).some(t=>t.id==r.id):r.kind=='term'?(S.meta.terms||[]).some(t=>t.id==r.id):r.kind=='ev'?(S.meta.events||[]).some(t=>t.id==r.id):r.kind=='task'?(S.meta.tasks||[]).some(t=>t.id==r.id):r.kind=='paper'?(S.meta.papers||[]).some(t=>t.id==r.id):r.kind=='coll'?(S.meta.colls||[]).some(t=>t.id==r.id):r.kind=='cmpd'?(S.meta.cmpds||[]).some(t=>t.id==r.id):!!(await origGet('files',r.id));
 if(!exists&&seen[key]!==undefined&&r.updated<=seen[key])return false;
 if(r.kind=='page'){const l=S.pages.get(r.id);if(newer(l,r.updated)){if(l.updated===r.updated)seen[key]=r.updated;return false}if(l&&seen[key]!==l.updated&&typeof snapshot=='function')await snapshot(l,'antes de sincronizar');d.updated=r.updated;S.pages.set(r.id,d);await DB.put('pages',d,null,R);seen[key]=r.updated;if(S.meta.cur.page==r.id)S.__remoteCur=true;return true}
 if(r.kind=='ref'){const l=S.refs.get(r.id);if(newer(l,r.updated)){if(l.updated===r.updated)seen[key]=r.updated;return false}d.updated=r.updated;S.refs.set(r.id,d);await DB.put('refs',d,null,R);seen[key]=r.updated;return true}
 if(r.kind=='node'){const l=S.meta.nodes.find(x=>x.id==r.id);if(newer(l,r.updated)){if(l.updated===r.updated)seen[key]=r.updated;return false}d.updated=r.updated;let m;if(l){const open=l.open;Object.assign(l,d);l.open=open;m=l}else{m={...d,open:true};S.meta.nodes.push(m)}st.nsig[r.id]=JSON.stringify({...m,open:0,updated:0});seen[key]=r.updated;await DB.put('kv',S.meta,'meta',R);return true}
 if(r.kind=='tpl'){S.meta.tpls=S.meta.tpls||[];const l=S.meta.tpls.find(t=>t.id==r.id);if(newer(l,r.updated)){if(l.updated===r.updated)seen[key]=r.updated;return false}d.updated=r.updated;let m=d;if(l){Object.assign(l,d);m=l}else S.meta.tpls.push(d);st.tsig[r.id]=JSON.stringify({...m,updated:0});seen[key]=r.updated;await DB.put('kv',S.meta,'meta',R);return true}
 if(r.kind=='ds'){S.meta.dsets=S.meta.dsets||[];const l=S.meta.dsets.find(t=>t.id==r.id);if(newer(l,r.updated)){if(l.updated===r.updated)seen[key]=r.updated;return false}d.updated=r.updated;let m=d;if(l){Object.assign(l,d);m=l}else S.meta.dsets.push(d);st.dsig[r.id]=JSON.stringify({...m,updated:0});seen[key]=r.updated;await DB.put('kv',S.meta,'meta',R);return true}
 if(r.kind=='cmpd'){S.meta.cmpds=S.meta.cmpds||[];const l=S.meta.cmpds.find(t=>t.id==r.id);if(newer(l,r.updated)){if(l.updated===r.updated)seen[key]=r.updated;return false}d.updated=r.updated;let m=d;if(l){Object.assign(l,d);m=l}else S.meta.cmpds.push(d);st.cmpdsig[r.id]=JSON.stringify({...m,updated:0});seen[key]=r.updated;await DB.put('kv',S.meta,'meta',R);return true}
 if(r.kind=='paper'){S.meta.papers=S.meta.papers||[];const l=S.meta.papers.find(t=>t.id==r.id);if(newer(l,r.updated)){if(l.updated===r.updated)seen[key]=r.updated;return false}d.updated=r.updated;let m=d;if(l){Object.assign(l,d);m=l}else S.meta.papers.push(d);st.papersig[r.id]=JSON.stringify({...m,updated:0});seen[key]=r.updated;await DB.put('kv',S.meta,'meta',R);return true}
 if(r.kind=='coll'){S.meta.colls=S.meta.colls||[];const l=S.meta.colls.find(t=>t.id==r.id);if(newer(l,r.updated)){if(l.updated===r.updated)seen[key]=r.updated;return false}d.updated=r.updated;let m=d;if(l){Object.assign(l,d);m=l}else S.meta.colls.push(d);st.collsig[r.id]=JSON.stringify({...m,updated:0});seen[key]=r.updated;await DB.put('kv',S.meta,'meta',R);return true}
 if(r.kind=='ev'){S.meta.events=S.meta.events||[];const l=S.meta.events.find(t=>t.id==r.id);if(newer(l,r.updated)){if(l.updated===r.updated)seen[key]=r.updated;return false}d.updated=r.updated;let m=d;if(l){Object.assign(l,d);m=l}else S.meta.events.push(d);st.evsig[r.id]=JSON.stringify({...m,updated:0});seen[key]=r.updated;await DB.put('kv',S.meta,'meta',R);return true}
 if(r.kind=='task'){S.meta.tasks=S.meta.tasks||[];const l=S.meta.tasks.find(t=>t.id==r.id);if(newer(l,r.updated)){if(l.updated===r.updated)seen[key]=r.updated;return false}d.updated=r.updated;let m=d;if(l){Object.assign(l,d);m=l}else S.meta.tasks.push(d);st.tasksig[r.id]=JSON.stringify({...m,updated:0});seen[key]=r.updated;await DB.put('kv',S.meta,'meta',R);return true}
 if(r.kind=='map'){S.meta.maps=S.meta.maps||[];const l=S.meta.maps.find(t=>t.id==r.id);if(newer(l,r.updated)){if(l.updated===r.updated)seen[key]=r.updated;return false}d.updated=r.updated;let m=d;if(l){Object.assign(l,d);m=l}else S.meta.maps.push(d);st.mapsig[r.id]=JSON.stringify({...m,updated:0});seen[key]=r.updated;await DB.put('kv',S.meta,'meta',R);return true}
 if(r.kind=='term'){S.meta.terms=S.meta.terms||[];const l=S.meta.terms.find(t=>t.id==r.id);if(newer(l,r.updated)){if(l.updated===r.updated)seen[key]=r.updated;return false}d.updated=r.updated;let m=d;if(l){Object.assign(l,d);m=l}else S.meta.terms.push(d);st.termsig[r.id]=JSON.stringify({...m,updated:0});seen[key]=r.updated;await DB.put('kv',S.meta,'meta',R);return true}
 if(r.kind=='file'){const l=await origGet('files',r.id);if(newer(l,r.updated)){if((l.updated||l.added)===r.updated)seen[key]=r.updated;return false}const rec=Object.assign({},l||{},d,{updated:r.updated});if(!l){rec.blob=null;rec.remote=true;rec.stored=true}else rec.stored=l.stored;await DB.put('files',rec,null,R);seen[key]=r.updated;return true}
 return false}
async function pull(tk){let changed=false,loops=0;while(loops++<400){const rows=await req(`/rest/v1/items?select=*&synced_at=gte.${encodeURIComponent(st.cursor)}&order=synced_at.asc&limit=500`,{token:tk});if(!rows||!rows.length)break;
 for(const r of rows){if(await apply(r))changed=true}const last=rows[rows.length-1].synced_at,adv=last!==st.cursor;st.cursor=last;if(rows.length<500||!adv)break}return changed}
function refresh(){const a=document.activeElement,typing=a&&a.closest&&a.closest('#blocks,.ptitle');
 if(document.querySelector('.modalb')||(S.view=='page'&&S.__remoteCur&&typing)){if(S.__remoteCur&&typing)toast('Esta página se actualizó en otro dispositivo. Cambia de página y vuelve para verla.',5000);else setTimeout(refresh,3000);return}S.__remoteCur=false;if(!curPage())S.meta.cur.page=null;renderAll()}
async function run(){if(!ready||!configured()||!loggedIn()){paint();return}if(running){again=true;return}if(!navigator.onLine){status='offline';paint();return}running=true;status='syncing';paint();let changed=false;
 try{const tk=await token();changed=await pull(tk);await push(tk);st.last=Date.now();await saveSt();status='ok';msg=''}catch(e){console.error('sync',e);status=e.status==401||(e.status==400&&/refresh|token|session/i.test(e.message))?'auth':(navigator.onLine?'error':'offline');msg=e.message;if(/relation|schema cache|push_items|Could not find/i.test(msg))msg='Falta ejecutar el script SQL en Supabase ('+msg+')'}
 running=false;paint();if(changed){S.fcount=(await DB.all('files')).length;refresh()}if(again){again=false;kick()}}
const kick=(()=>{let t;return()=>{clearTimeout(t);t=setTimeout(run,3500)}})();
function paint(){const el=document.getElementById('stor'),bt=document.getElementById('bSync');const on=loggedIn()||status=='auth',T={off:['#8e8e93',configured()?'Sin sesión':'Sync desactivada'],syncing:['#007aff','Sincronizando…'],ok:['#34c759','Sincronizado '+(st.last?new Date(st.last).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'}):'')],offline:['#ff9500','Sin conexión · pendiente'],error:['#ff3b30','Error de sync'],auth:['#ff3b30','Inicia sesión']}[on?status:'off']||['#8e8e93','—'];
 if(el){el.style.cursor='pointer';el.title=msg||'Abrir sincronización';el.innerHTML=`<span class="dot" style="display:inline-block;background:${T[0]};margin-right:6px"></span>${T[1]}`;el.onclick=syncDialog}if(bt){bt.style.color=on&&status!='ok'?T[0]:'';bt.title='Sincronización: '+T[1]}}
async function download(id){const tk=await token(),r=await req(`/storage/v1/object/authenticated/files/${cfg.session.user_id}/${id}`,{token:tk,raw:true});return await r.blob()}
async function syncDialog(){const c=cfg,body=h('div'),url=h('input',{type:'text',value:c.url,placeholder:'https://xxxxxxxx.supabase.co'}),key=h('input',{type:'text',value:c.key,placeholder:'Clave pública (anon / publishable)'}),em=h('input',{type:'text',value:c.email||'',placeholder:'correo@ejemplo.com'}),pw=h('input',{type:'password',placeholder:'Contraseña (mín. 6 caracteres)'});
 const close=()=>document.querySelectorAll('.modalb').forEach(x=>x.remove()),save=()=>{c.url=url.value.trim().replace(/\/+$/,'');c.key=key.value.trim();saveCfg();if(!/^https:\/\/.+\..+/.test(c.url)||!c.key){toast('Escribe la URL (https://…supabase.co) y la clave pública');return false}return true};
 const sqlBtn=h('button',{class:'btn sm',onclick:()=>modal('Script SQL para Supabase',h('div',{},h('div',{style:'font-size:.85rem;color:var(--muted);margin-bottom:6px'},'Pégalo en Supabase → SQL Editor → New query → Run (solo una vez).'),h('textarea',{rows:14,style:'width:100%;font-family:ui-monospace,monospace;font-size:.75rem',readonly:true,onclick:e=>e.target.select()},SQL),h('div',{class:'tools'},h('button',{class:'btn sm primary',onclick:()=>{navigator.clipboard.writeText(SQL);toast('Script copiado')}},'Copiar script'))),{ok:'Cerrar',cancel:null,wide:true})},'Ver script SQL');
 if(loggedIn()){const n=(await collect().catch(()=>[])).length;body.append(h('div',{style:'line-height:1.7'},h('div',{},'Cuenta: ',h('b',{},c.email||'—')),h('div',{},'Proyecto: ',h('code',{},c.url)),h('div',{},'Última sincronización: ',h('b',{},st.last?new Date(st.last).toLocaleString():'aún no')),h('div',{},'Cambios pendientes de subir: ',h('b',{},n)),msg?h('div',{style:'color:var(--bad)'},'⚠ '+msg):''),
  h('div',{class:'tools',style:'margin-top:10px'},h('button',{class:'btn primary',onclick:async()=>{close();toast('Sincronizando…');await run()}},'Sincronizar ahora'),h('button',{class:'btn',onclick:()=>{if(confirm('Se volverán a comparar todos los datos con la nube. ¿Continuar?')){st.seen={};st.cursor=EPOCH;saveSt();close();run()}}},'Re-sincronizar todo'),h('button',{class:'btn danger',onclick:()=>{if(confirm('¿Cerrar sesión? Tus datos locales se conservan en este dispositivo.')){signOut();close();toast('Sesión cerrada')}}},'Cerrar sesión')),
  h('div',{style:'font-size:.8rem;color:var(--muted);margin-top:8px'},'Los cambios se envían solos pocos segundos después de editar, al volver a la pestaña y cada minuto. Si dos dispositivos editan lo mismo, gana la edición más reciente (la otra queda en «Versiones anteriores» de la página).'),h('div',{class:'tools'},sqlBtn))}
 else{body.append(h('div',{style:'font-size:.86rem;color:var(--muted);margin-bottom:8px'},'1) Crea un proyecto gratis en supabase.com. 2) Ejecuta el script SQL (botón de abajo). 3) Copia la URL y la clave pública desde Project Settings → API. 4) Crea tu cuenta aquí o inicia sesión.'),
  h('div',{class:'row'},h('label',{},'URL del proyecto'),url),h('div',{class:'row'},h('label',{},'Clave pública'),key),h('div',{class:'row'},h('label',{},'Correo'),em),h('div',{class:'row'},h('label',{},'Contraseña'),pw),
  h('div',{class:'tools'},h('button',{class:'btn primary',onclick:async()=>{if(!save())return;try{await signIn(em.value.trim(),pw.value);close();toast('Sesión iniciada · sincronizando…');paint()}catch(e){toast('⚠ '+e.message,5000)}}},'Iniciar sesión'),
   h('button',{class:'btn',onclick:async()=>{if(!save())return;try{const ok=await signUp(em.value.trim(),pw.value);close();toast(ok?'Cuenta creada · sincronizando…':'Cuenta creada: confirma el correo que te enviaron y luego inicia sesión',6000)}catch(e){toast('⚠ '+e.message,5000)}}},'Crear cuenta'),sqlBtn),
  h('div',{style:'font-size:.78rem;color:var(--muted);margin-top:8px'},'La clave pública («anon / publishable») está pensada para ir en la web: los datos quedan protegidos por tu cuenta. Nunca pegues aquí la clave «service_role / secret».'))}
 await modal('Sincronización entre dispositivos',body,{ok:'Cerrar',cancel:null,wide:true})}
function boot(){if(typeof S==='undefined'||!document.querySelector('#nav .nav')){setTimeout(boot,300);return}
 if(typeof IC!=='undefined'&&!IC.cloud)IC.cloud='<path d="M7 18a4 4 0 010-8 5 5 0 019.6-1A4.5 4.5 0 0117 18z"/>';
 const top=document.getElementById('top'),th=document.getElementById('bTheme');if(top&&th&&!document.getElementById('bSync')){const b=h('button',{class:'ib',id:'bSync',title:'Sincronización',html:typeof ico=='function'?ico('cloud',18):'☁',onclick:syncDialog});top.insertBefore(b,th)}
 const ex=window.exportAll;if(typeof ex=='function')window.exportAll=async function(){for(const f of await DB.all('files'))if(f.remote&&!f.blob)await DB.get('files',f.id);return ex.apply(this,arguments)};
 origGet('kv','sync').then(s=>{if(s)st=Object.assign(st,s);ready=true;paint();if(loggedIn())setTimeout(run,800)});
 window.addEventListener('online',()=>setTimeout(run,800));document.addEventListener('visibilitychange',()=>{if(!document.hidden)setTimeout(run,500)});setInterval(()=>{if(!document.hidden)run();else paint()},60000);setInterval(paint,4000);
 window.Sync={run,kick,syncDialog,token,state:()=>st,cfg:()=>cfg}}
boot()})();
