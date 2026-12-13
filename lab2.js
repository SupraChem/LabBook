/* Cuaderno científico · lab2.js
   Cargador ligero (≈7 KB): menú de etiquetas plegable, contador de palabras y series en la cabecera de página,
   secciones nuevas con carga diferida (Fórmulas, Ajuste de datos, Series, Estadísticas, Verificar citas, Etiquetas)
   y pestañas nuevas en Compuestos. Se carga solo (el service worker lo agrega antes de menu.js). */
(function(){'use strict';
if(window.__lab2)return;window.__lab2=1;
const L2=window.ccLab2=window.ccLab2||{};
const VIEWS={
 fig:{n:'Figuras',f:'lab2_fig.js',m:'fig',i:'📈',t:'Figuras para publicación'},
 fq:{n:'Fórmulas',f:'lab2_fq.js',m:'fq',i:'🧮',t:'Fórmulas de fotofísica y supramolecular'},
 fit:{n:'Ajuste de datos',f:'lab2_fit.js',m:'fit',i:'📉',t:'Ajuste de datos'},
 serie:{n:'Series',f:'lab2_doc.js',m:'serie',i:'📚',t:'Series de páginas'},
 stat:{n:'Estadísticas',f:'lab2_doc.js',m:'stat',i:'📊',t:'Estadísticas y copias de seguridad'},
 cita:{n:'Verificar citas',f:'lab2_doc.js',m:'cita',i:'🔎',t:'Verificar referencias'},
 tag:{n:'Etiquetas',f:'lab2_doc.js',m:'tag',i:'🏷️',t:'Etiquetas'}};
const NAVV=['fig','fq','fit','serie','stat','cita'];
const css=document.createElement('style');css.textContent=`
#tgBox{padding:0 12px 4px}#tgBox .tgh,.tg-fold{display:flex;align-items:center;gap:6px;padding:8px 2px 4px;font-size:.66rem;text-transform:uppercase;letter-spacing:.09em;color:var(--muted);cursor:pointer;font-weight:700;user-select:none}
#tgBox .tgh:hover,.tg-fold:hover{color:var(--text)}.tgh .ch,.tg-fold .ch{display:inline-block;transition:transform .18s;font-size:.7rem}.tgh.cl .ch,.tg-fold.cl .ch{transform:rotate(-90deg)}
#tgBox .tgh small{margin-left:auto;font-weight:500;letter-spacing:0;padding:0 7px;border-radius:999px;background:rgba(120,120,128,.16)}
#tgBox .tgq{width:100%;margin:2px 0 6px;font-size:.8rem;padding:4px 8px}
#tgBox .tgc{display:flex;flex-wrap:wrap;gap:5px;max-height:150px;overflow:auto;padding:2px 0 4px}
.tg2{padding:2px 9px;border-radius:999px;background:var(--panel2);font-size:.76rem;cursor:pointer;white-space:nowrap}.tg2:hover{background:var(--accent-soft)}.tg2.on{background:var(--accent);color:#fff}.tg2 small{opacity:.65;margin-left:4px}
#sb.mini #tgBox{display:none}
.l2-wc{background:var(--panel2)!important;color:var(--muted)!important}`;document.head.append(css);
/* ---------- carga diferida ---------- */
const P=new Map();
function load(f){if(!P.has(f))P.set(f,new Promise((ok,no)=>{const s=document.createElement('script');s.src=f;s.async=true;s.onload=ok;s.onerror=()=>{P.delete(f);no(new Error('No se pudo cargar '+f))};document.head.append(s)}));return P.get(f)}
L2.load=load;
/* ---------- utilidades compartidas ---------- */
const strip=s=>String(s||'').replace(/<[^>]+>/g,' ').replace(/&nbsp;/g,' ').replace(/&[a-z#0-9]+;/gi,' ');
const WRE=/[\p{L}\p{N}]+(?:['’-][\p{L}\p{N}]+)*/gu,WC=new Map();
function textOf(p){return(p.blocks||[]).map(b=>{const d=b&&b.d||{};return strip((d.html||'')+' '+(d.note||'')+' '+(d.text||''))}).join(' ')}
function wordsOf(p){const k=p.id+':'+(p.updated||0),c=WC.get(k);if(c!==undefined)return c;const n=((p.title||'')+' '+textOf(p)).match(WRE);const v=n?n.length:0;if(WC.size>2000)WC.clear();WC.set(k,v);return v}
const SRE=/^\s*(.*?)\s*(\d+)\s*\/\s*(\d+)\s*[·:\-–—]/;
function serieOf(p){const m=SRE.exec(p.title||'');return m&&m[1]?{name:m[1].trim(),n:+m[2],t:+m[3],key:m[1].trim().toLowerCase()+'/'+m[3]}:null}
function serieList(p){const s=serieOf(p);if(!s)return null;const L=live().map(x=>({p:x,s:serieOf(x)})).filter(x=>x.s&&x.s.key==s.key).sort((a,b)=>a.s.n-b.s.n);return{s,L}}
L2.u={strip,textOf,wordsOf,serieOf,serieList,WRE};
/* ---------- cabecera de página: palabras y navegación de serie ---------- */
if(typeof headEl=='function'&&!window.__l2h){window.__l2h=1;const _h=headEl;headEl=function(p){const w=_h.apply(this,arguments);try{const m=w.querySelector('.meta')||w;
 m.append(h('span',{class:'chip l2-wc',title:'Palabras en esta página',style:'cursor:default'},wordsOf(p).toLocaleString('es')+' palabras'));
 const sl=serieList(p);if(sl&&sl.L.length>1){const i=sl.L.findIndex(x=>x.p.id==p.id),pv=sl.L[i-1],nx=sl.L[i+1];
  if(pv)m.append(h('span',{class:'chip',title:pv.p.title,onclick:()=>go(pv.p.id)},'← '+pv.s.n+'/'+pv.s.t));
  m.append(h('span',{class:'chip',title:'Ver la serie completa',onclick:()=>setView('serie')},'📚 '+sl.s.name+' '+sl.s.n+'/'+sl.s.t));
  if(nx)m.append(h('span',{class:'chip',title:nx.p.title,onclick:()=>go(nx.p.id)},nx.s.n+'/'+nx.s.t+' →'))}}catch(e){console.error(e)}return w}}
/* ---------- etiquetas plegables ---------- */
const TK='cc_tags_open',isOpen=()=>localStorage.getItem(TK)==='1';
function allTags(){const m=new Map();live().forEach(p=>(p.tags||[]).forEach(t=>{t=String(t).trim();if(t)m.set(t,(m.get(t)||0)+1)}));return[...m.entries()].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0],'es'))}
L2.allTags=allTags;
function foldExisting(){const body=document.getElementById('sbBody');if(!body)return false;let hd=null;
 for(const e of body.querySelectorAll('.sect')){if(/^\s*etiquetas\b/i.test(e.textContent)&&e.textContent.trim().length<40){hd=e;break}}
 if(!hd)return false;
 const kids=[];let n=hd.nextElementSibling;while(n&&!n.classList.contains('sect')){kids.push(n);n=n.nextElementSibling}
 if(!kids.length)return false;
 const apply=()=>{const o=isOpen();hd.classList.toggle('cl',!o);kids.forEach(k=>{k.style.display=o?'':'none'})};
 if(!hd.dataset.fold){hd.dataset.fold='1';hd.classList.add('tg-fold');hd.title='Mostrar / ocultar etiquetas';hd.insertBefore(h('span',{class:'ch'},'▾'),hd.firstChild);
  hd.addEventListener('click',e=>{if(e.target.closest('button'))return;localStorage.setItem(TK,isOpen()?'0':'1');apply()})}
 apply();return true}
let tq='';
function tagBox(){const sb=document.getElementById('sb');if(!sb)return;let box=document.getElementById('tgBox');
 if(foldExisting()){if(box)box.remove();return}
 const nav=document.getElementById('nav');if(!nav)return;if(!box){box=h('div',{id:'tgBox'});nav.after(box)}
 const tags=allTags(),open=isOpen(),sel=L2.tagSel||'',sig=JSON.stringify([tags,open,sel,tq]);if(box._sig===sig)return;box._sig=sig;box.innerHTML='';
 box.append(h('div',{class:'tgh'+(open?'':' cl'),title:'Mostrar / ocultar etiquetas',onclick:()=>{localStorage.setItem(TK,open?'0':'1');box._sig='';tagBox()}},h('span',{class:'ch'},'▾'),'Etiquetas',h('small',{},tags.length)));
 if(!open)return;
 if(!tags.length){box.append(h('div',{style:'font-size:.78rem;color:var(--muted);padding:2px 2px 6px'},'Aún no hay etiquetas. Agrégalas en la cabecera de una página.'));return}
 const q=h('input',{type:'search',class:'tgq',placeholder:'Filtrar etiquetas…',value:tq,oninput:e=>{tq=e.target.value;draw()}}),c=h('div',{class:'tgc'});
 const draw=()=>{c.innerHTML='';const t=tq.toLowerCase();tags.filter(x=>!t||x[0].toLowerCase().includes(t)).slice(0,300).forEach(([k,n])=>c.append(h('span',{class:'tg2'+(sel==k&&S.view=='tag'?' on':''),onclick:()=>{L2.tagSel=k;setView('tag')}},'#'+k,h('small',{},n))))};
 draw();box.append(tags.length>12?q:'',c)}
let raf=0;const body0=document.getElementById('sbBody');
if(body0&&window.MutationObserver)new MutationObserver(()=>{if(raf)return;raf=requestAnimationFrame(()=>{raf=0;try{tagBox()}catch(e){}})}).observe(body0,{childList:true});
/* ---------- menú: elementos nuevos ---------- */
function migrate(){try{const s=S.meta&&S.meta.settings;if(!s||!Array.isArray(s.navCfg))return;let ch=false;
 const add=(g,items)=>{const grp=s.navCfg.find(x=>x.n==g);if(!grp)return;items.forEach(i=>{if(!s.navCfg.some(x=>x.i.includes(i)))grp.i.push(i)})};
 if(!s.navLab2){add('Laboratorio',['Fórmulas','Ajuste de datos']);add('Info',['Series','Estadísticas','Verificar citas']);s.navLab2=1;ch=true}
 if(!s.navLab3){add('Laboratorio',['Figuras']);s.navLab3=1;ch=true}
 if(ch)saveMeta()}catch(e){}}
const _rn=renderNav;renderNav=function(){migrate();_rn.apply(this,arguments);const nav=document.getElementById('nav');if(!nav)return;const trash=nav.lastElementChild;
 NAVV.forEach(k=>{const d=VIEWS[k];nav.insertBefore(h('div',{class:'nav'+(S.view==k?' on':''),onclick:()=>setView(k)},h('span',{style:'display:inline-flex;width:18px;justify-content:center'},d.i),h('span',{},d.n)),trash)});
 try{tagBox()}catch(e){console.error(e)}};
/* ---------- vistas ---------- */
const _rm=renderMain;renderMain=function(){const v=S.view,d=VIEWS[v];
 if(d){const root=$('#page');root.innerHTML='';BUS.clear();$('#addbar').style.display='none';
  const go_=()=>{root.innerHTML='';BUS.clear();try{L2[d.m].render(root)}catch(e){console.error(e);root.append(h('div',{class:'empty'},h('span',{class:'big'},'⚠️'),'Error en esta sección: '+e.message))}};
  if(L2[d.m]&&L2[d.m].render){go_();return}
  root.append(h('div',{class:'vt'},h('h1',{},d.t),h('div',{class:'sub'},'Cargando…')));
  load(d.f).then(()=>{if(S.view!==v)return;if(!L2[d.m])throw new Error('Módulo no disponible');go_()}).catch(e=>{root.innerHTML='';root.append(h('div',{class:'empty'},h('span',{class:'big'},'⚠️'),'No se pudo cargar esta sección: '+e.message))});return}
 const r=_rm.apply(this,arguments);
 if(v=='cmpd'&&window.ccCmp){if(L2.cmp)L2.cmp.decorate();else load('lab2_cmp.js').then(()=>{if(S.view=='cmpd'&&L2.cmp)L2.cmp.decorate()}).catch(()=>{})}
 return r};
/* ---------- copia de seguridad automática (diferida) ---------- */
const idle=window.requestIdleCallback||(f=>setTimeout(f,3000));
setTimeout(()=>idle(()=>{try{const last=+localStorage.getItem('cc_bk_last')||0;if(Date.now()-last>20*3600*1000)load('lab2_doc.js').then(()=>L2.bk&&L2.bk.auto()).catch(()=>{})}catch(e){}}),15000);
try{if(document.querySelector('#nav .nav'))renderNav()}catch(e){}
})();
