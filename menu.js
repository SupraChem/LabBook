/* Cuaderno científico · Menú lateral moderno: iconos de color, grupos plegables, modo compacto, buscador de comandos (Ctrl+K) y orden editable.
   Se carga solo (el service worker lo agrega a la página). Debe cargarse al final. */
(function(){'use strict';
if(window.__ccMenu)return;window.__ccMenu=2;
const css=document.createElement('style');css.textContent=`
#sb{width:var(--sbw);background:color-mix(in srgb,var(--panel) 72%,transparent)!important;-webkit-backdrop-filter:saturate(200%) blur(30px)!important;backdrop-filter:saturate(200%) blur(30px)!important}
#sb .brand{padding:16px 14px 8px;gap:10px;align-items:center}#sb .brand b{font-size:1.02rem;letter-spacing:-.015em}#sb .logo{width:34px;height:34px;border-radius:10px;box-shadow:0 4px 12px color-mix(in srgb,var(--accent) 40%,transparent)}
.sb-mini-btn{margin-left:auto;border:0;background:rgba(120,120,128,.12);color:var(--muted);width:28px;height:28px;border-radius:9px;cursor:pointer;font-size:.9rem;line-height:1;transition:background .15s}.sb-mini-btn:hover{background:rgba(120,120,128,.24);color:var(--text)}
.navsearch{display:flex;align-items:center;gap:8px;margin:6px 12px 6px;padding:8px 12px;border-radius:12px;background:rgba(120,120,128,.12);color:var(--muted);cursor:pointer;font-size:.88rem;transition:background .15s}.navsearch:hover{background:rgba(120,120,128,.2)}.navsearch kbd{margin-left:auto;font:inherit;font-size:.7rem;padding:1px 6px;border-radius:6px;background:rgba(120,120,128,.18)}
#sb .navl{padding:4px 10px 6px}
#sb .nav{gap:10px;padding:6px 9px;border-radius:12px;margin:1px 0;font-size:.92rem;transition:background .15s,transform .1s}
#sb .nav:hover{background:rgba(120,120,128,.11)}#sb .nav:active{transform:scale(.985)}
#sb .nav.on{background:color-mix(in srgb,var(--accent) 15%,transparent);color:var(--accent);font-weight:600}
#sb .nav>span:first-child{width:27px;height:27px;border-radius:8px;display:grid!important;place-items:center;background:var(--tc,var(--accent));box-shadow:inset 0 0 0 .5px rgba(0,0,0,.1),0 1px 2px rgba(0,0,0,.12);flex:none}#sb.ni .nav>span:first-child{background:linear-gradient(160deg,color-mix(in srgb,var(--tc,var(--accent)) 78%,#fff),var(--tc,var(--accent)));box-shadow:inset 0 0 0 .5px rgba(0,0,0,.1),inset 0 1px 0 rgba(255,255,255,.28),0 1px 2px rgba(0,0,0,.14)}
#sb .nav svg{width:15px!important;height:15px!important;color:#fff!important}#sb.ni .nav svg{width:16px!important;height:16px!important;stroke:#fff!important}
#sb .nav .c{margin-left:auto;font-size:.7rem;padding:1px 8px;border-radius:999px;background:rgba(120,120,128,.16);color:var(--muted);font-weight:500}#sb .nav.on .c{background:color-mix(in srgb,var(--accent) 22%,transparent);color:var(--accent)}
.navg{display:flex;align-items:center;gap:6px;padding:14px 12px 4px;font-size:.66rem;text-transform:uppercase;letter-spacing:.09em;color:var(--muted);cursor:pointer;user-select:none;font-weight:700}.navg .ch{display:inline-block;transition:transform .18s;font-size:.7rem}.navg.cl .ch{transform:rotate(-90deg)}.navg:hover{color:var(--text)}.navg small{margin-left:auto;font-weight:500;letter-spacing:0;text-transform:none;padding:0 7px;border-radius:999px;background:rgba(120,120,128,.16)}
.navfoot{padding:8px 12px 2px;display:flex;gap:6px}.navfoot .btn{flex:1;border:0;background:rgba(120,120,128,.1);border-radius:10px}
#sb .sect{font-size:.66rem;letter-spacing:.09em;font-weight:700}
#sb .sbfoot{background:transparent}
#sb.mini{width:72px!important}#sb.mini .brand>div:nth-child(2),#sb.mini .navsearch span,#sb.mini .navsearch kbd,#sb.mini .nav>span:nth-child(2),#sb.mini .nav .c,#sb.mini .navfoot,#sb.mini #sbBody,#sb.mini #stor,#sb.mini .navg small{display:none!important}
#sb.mini .brand{justify-content:center;padding:14px 6px 6px;flex-direction:column;gap:8px}#sb.mini .sb-mini-btn{margin:0}#sb.mini .navsearch{justify-content:center;margin:6px 10px;padding:9px 0}#sb.mini .nav{justify-content:center;padding:6px 0}#sb.mini .navg{justify-content:center;padding:8px 0 2px;font-size:0}#sb.mini .navg::after{content:'';width:22px;height:1px;background:var(--line)}#sb.mini .navg .ch{display:none}#sb.mini .sbfoot{flex-direction:column;gap:6px;padding:8px 4px}
@media (max-width:1100px){#sb.mini{width:var(--sbw)!important}#sb.mini .brand>div:nth-child(2),#sb.mini .navsearch span,#sb.mini .navsearch kbd,#sb.mini .nav>span:nth-child(2),#sb.mini .nav .c,#sb.mini .navfoot,#sb.mini #sbBody,#sb.mini #stor{display:revert!important}}
.pal-back{position:fixed;inset:0;z-index:300;background:rgba(0,0,0,.28);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);display:flex;align-items:flex-start;justify-content:center;padding-top:11vh;animation:palin .15s ease}@keyframes palin{from{opacity:0}to{opacity:1}}
.pal{width:min(660px,94vw);background:color-mix(in srgb,var(--panel) 88%,transparent);-webkit-backdrop-filter:saturate(200%) blur(34px);backdrop-filter:saturate(200%) blur(34px);border-radius:20px;box-shadow:0 30px 80px rgba(0,0,0,.35),0 0 0 .5px rgba(255,255,255,.18) inset;overflow:hidden;animation:palup .18s cubic-bezier(.2,.8,.2,1)}@keyframes palup{from{transform:translateY(-10px) scale(.98);opacity:0}to{transform:none;opacity:1}}
.pal input{width:100%;border:0!important;outline:none;background:transparent!important;padding:18px 20px;font-size:1.08rem;border-bottom:.5px solid var(--line)!important;border-radius:0!important;box-shadow:none!important}
.pal-list{max-height:55vh;overflow:auto;padding:6px}.pal-h{font-size:.66rem;text-transform:uppercase;letter-spacing:.09em;color:var(--muted);padding:10px 12px 4px;font-weight:700}
.pal-it{display:flex;align-items:center;gap:12px;padding:8px 12px;border-radius:12px;cursor:pointer;font-size:.94rem}.pal-it.sel{background:color-mix(in srgb,var(--accent) 16%,transparent)}.pal-it .ic{width:28px;height:28px;border-radius:8px;display:grid;place-items:center;background:var(--tc,rgba(120,120,128,.2));color:#fff;font-size:.9rem;flex:none}.pal-it .tx{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.pal-it .tx small{color:var(--muted);margin-left:8px}.pal-it .ht{font-size:.72rem;color:var(--muted)}
.pal-foot{display:flex;gap:14px;padding:9px 16px;border-top:.5px solid var(--line);font-size:.72rem;color:var(--muted);background:rgba(120,120,128,.06)}
@media (prefers-reduced-motion:reduce){.pal,.pal-back{animation:none}}`;document.head.append(css);
/* ---------- configuración de grupos ---------- */
const DEF=[{n:'',flat:true,i:['Inicio','Bitácora','Tablero','Lab Meeting Prep','Librería']},{n:'Laboratorio',i:['Datos','Compuestos','Calculadora','Espectros','Calendario','Pendientes']},{n:'Literatura',i:['Referencias','Biblioteca','Archivos']},{n:'Info',i:['Notas','Glosario','Tópicos','Mapa','Colour Scale']}];
const GC=['#34c759','#ff9500','#af52de','#30b0c7','#ff2d55'],IC={'Inicio':'#007aff','Bitácora':'#ff3b30','Tablero':'#30b0c7','Lab Meeting Prep':'#5856d6','Librería':'#ff2d55','Colour Scale':'#ff9f0a','Papelera':'#8e8e93'};
const clone=o=>JSON.parse(JSON.stringify(o)),cfg=()=>{const s=S.meta.settings;if(!Array.isArray(s.navCfg)||s.navV!==2){s.navCfg=clone(DEF);s.navV=2;s.navCS=1}else if(!s.navCS){s.navCS=1;if(!s.navCfg.some(g=>g.i.includes('Colour Scale'))){const g=s.navCfg.find(x=>x.n=='Info')||s.navCfg[s.navCfg.length-1];g&&g.i.push('Colour Scale')}try{saveMeta()}catch(e){}}return s.navCfg},closedSet=()=>{try{return new Set(JSON.parse(localStorage.getItem('cc_nav_closed')||'[]'))}catch(e){return new Set()}};
const label=e=>(e.children[1]&&e.children[1].textContent)||e.textContent.trim(),norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
window.__navAll=window.__navAll||new Set();window.__navEls=new Map();

/* ---------- iconos propios (trazo redondeado, 24×24) ---------- */
const P_=d=>`<path d="${d}"/>`,CI_=(x,y,r)=>`<circle cx="${x}" cy="${y}" r="${r}"/>`;
const NI={
'Inicio':P_('M3.5 11 12 4l8.5 7M5.5 9.8V19a1 1 0 0 0 1 1H10v-5h4v5h3.5a1 1 0 0 0 1-1V9.8'),
'Bitácora':P_('M6.5 3.5h10a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2h-10zM6.5 3.5v17M10 8.5h5M10 12h3.5'),
'Tablero':'<rect x="3.5" y="4" width="4.6" height="16" rx="1.4"/><rect x="9.7" y="4" width="4.6" height="10" rx="1.4"/><rect x="15.9" y="4" width="4.6" height="13" rx="1.4"/>',
'Lab Meeting Prep':'<rect x="5" y="4.5" width="14" height="16.5" rx="2.2"/>'+P_('M9 4.5V3.6a.6.6 0 0 1 .6-.6h4.8a.6.6 0 0 1 .6.6v.9M8.5 11h7M8.5 14.5h7M8.5 18h4'),
'Librería':'<rect x="4" y="4" width="4.2" height="16" rx="1.2"/><rect x="9.9" y="4" width="4.2" height="16" rx="1.2"/>'+P_('m16.4 5.3 3.6.9a1 1 0 0 1 .7 1.2l-3.5 12.2a1 1 0 0 1-1.2.7l-3.6-.9'),
'Datos':P_('M4.5 6.2c0-1.5 3.4-2.7 7.5-2.7s7.500 1.2 7.5 2.7-3.400 2.700-7.500 2.700-7.500-1.200-7.500-2.700zM4.5 6.2v5.800c0 1.500 3.400 2.700 7.500 2.700s7.500-1.200 7.500-2.700V6.2M4.5 12v5.800c0 1.500 3.400 2.700 7.500 2.700s7.500-1.200 7.500-2.700V12'),
'Compuestos':P_('M9.500 3.500h5M10.200 3.500v5.600L5.100 18a1.700 1.700 0 0 0 1.500 2.500h10.800a1.700 1.700 0 0 0 1.500-2.500l-5.100-8.900V3.500M7.800 14.500h8.400'),
'Calculadora':'<rect x="5" y="3.5" width="14" height="17" rx="2.4"/><rect x="8" y="6.500" width="8" height="3.200" rx=".8"/>'+P_('M8.500 13.500h.01M12 13.500h.01M15.500 13.500h.01M8.500 17h.01M12 17h.01M15.500 17h.01'),
'Espectros':P_('M3.500 20h17M4.500 17c2.200 0 2.300-9.500 4.600-9.500S11.200 17 13.200 17s2-6 3.500-6S19 17 19.800 17'),
'Calendario':'<rect x="4" y="5" width="16" height="15" rx="2.400"/>'+P_('M4 10h16M8.500 3.200v3.600M15.500 3.200v3.600'),
'Pendientes':P_('M9.500 6.500H20M9.500 12H20M9.500 17.500H20M4 6.500l1.200 1.200L7.200 5.500M4 12l1.200 1.200L7.200 11M4 17.500l1.200 1.200 2-2.200'),
'Referencias':P_('M10.500 8H6.800a.8.800 0 0 0-.8.800v3.700a.8.800 0 0 0 .8.800h2.700a3 3 0 0 1-3 3M18 8h-3.700a.8.800 0 0 0-.8.800v3.700a.8.800 0 0 0 .8.800H17a3 3 0 0 1-3 3'),
'Biblioteca':P_('M3.500 7.500a2 2 0 0 1 2-2h3.700l2 2.200h7.300a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z'),
'Archivos':P_('M7 3.500h6.500L19 9v10.500a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1v-15a1 1 0 0 1 1-1zM13.500 3.500V9H19M9 13.500h6M9 17h4'),
'Notas':P_('M4.500 19.500 5.300 15 16 4.300a2 2 0 0 1 2.800 0l.9.9a2 2 0 0 1 0 2.800L9 18.700zM13.800 6.500l3.700 3.700M14 20h6'),
'Glosario':P_('M5 4.500h12.500a1 1 0 0 1 1 1V18H7.500A2.500 2.500 0 0 0 5 20.500zM5 20.500V4.500M9 8.500h6M9 12h4.500'),
'Tópicos':P_('M5 9h14M5 15h14M10.200 4 8.800 20M15.200 4l-1.400 16'),
'Mapa':CI_(12,6,2.300)+CI_(5.500,18,2.300)+CI_(18.500,18,2.300)+P_('m11 8-4.200 8M13 8l4.200 8M8 18h8'),
'Colour Scale':P_('M12 3.200a8.800 8.800 0 1 0 0 17.600c1.300 0 2-.9 2-1.900 0-.5-.2-.9-.5-1.300-.3-.4-.5-.8-.5-1.300 0-1 .8-1.800 1.800-1.800H17a3.800 3.800 0 0 0 3.800-3.800C20.800 6.400 17 3.200 12 3.200z')+CI_(7.600,11.200,.9)+CI_(10,7.600,.9)+CI_(14.500,7.600,.9),
'Papelera':P_('M4.500 7h15M9.500 7V4.500a.5.5 0 0 1 .5-.5h4a.5.5 0 0 1 .5.5V7M6.500 7l.9 12a1.500 1.500 0 0 0 1.500 1.400h6.200a1.500 1.500 0 0 0 1.500-1.400L17.500 7M10 11v5.500M14 11v5.500')
};
const NI_ON=()=>localStorage.getItem('cc_nav_icons')==='1';
const NAVSVG=l=>NI_ON()&&NI[l]?`<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${NI[l]}</svg>`:null;
/* ---------- recientes ---------- */
const recents=()=>{try{return JSON.parse(localStorage.getItem('cc_recents')||'[]')}catch(e){return[]}};
function pushRecent(r){const L=recents().filter(x=>!(x.k==r.k&&x.id==r.id));L.unshift(r);localStorage.setItem('cc_recents',JSON.stringify(L.slice(0,8)))}
/* ---------- menú ---------- */
const _rn=renderNav;renderNav=function(){_rn.apply(this,arguments);try{regroup()}catch(e){console.error('Menú',e)}};
function ensureChrome(){const sb=$('#sb');if(!sb)return;const brand=sb.querySelector('.brand');sb.classList.toggle('ni',NI_ON());const lg=sb.querySelector('#logo');if(lg&&lg.dataset.n!=(NI_ON()?'1':'0')){lg.dataset.n=NI_ON()?'1':'0';lg.innerHTML=NI_ON()?NAVSVG('Compuestos').replace('width="16" height="16"','width="20" height="20"'):ico('flask',18)}
 if(brand&&!brand.querySelector('.sb-mini-btn')){const b=h('button',{class:'sb-mini-btn',title:'Menú compacto / completo',onclick:()=>{const m=!sb.classList.contains('mini');sb.classList.toggle('mini',m);localStorage.setItem('cc_nav_mini',m?'1':'0');b.textContent=m?'»':'«'}},'«');brand.append(b);if(localStorage.getItem('cc_nav_mini')=='1'){sb.classList.add('mini');b.textContent='»'}}
 if(!sb.querySelector('.navsearch')){const ns=h('div',{class:'navsearch',title:'Buscar o ir a… (Ctrl+K)',onclick:()=>cmdPalette()},h('span',{html:ico('search',15),style:'display:inline-flex'}),h('span',{},'Buscar o ir a…'),h('kbd',{},'Ctrl K'));sb.insertBefore(ns,$('#nav'))}}
function regroup(){ensureChrome();const nav=$('#nav'),els=[...nav.children].filter(e=>e.classList&&e.classList.contains('nav')),map=new Map();els.forEach(e=>{const l=label(e);map.set(l,e);window.__navAll.add(l);window.__navEls.set(l,e);e.title=l;const sv=NAVSVG(l);if(sv&&e.children[0])e.children[0].innerHTML=sv});const used=new Set(),closed=closedSet(),trash=map.get('Papelera'),auto=localStorage.getItem('cc_nav_auto')!=='0';nav.innerHTML='';
 let openG=localStorage.getItem('cc_nav_open');const onEl=els.find(e=>e.classList.contains('on')),actG=onEl&&cfg().find(g=>!g.flat&&g.i.includes(label(onEl)));
 if(auto){const lastL=localStorage.getItem('cc_nav_last')||'';if(onEl&&label(onEl)!==lastL){localStorage.setItem('cc_nav_last',label(onEl));if(actG){openG=actG.n;localStorage.setItem('cc_nav_open',openG)}}if(openG===null){const f=cfg().find(g=>!g.flat);openG=f?f.n:'__none';localStorage.setItem('cc_nav_open',openG)}}
 const tint=(e,c)=>e.style.setProperty('--tc',c);
 cfg().forEach((g,gi)=>{const items=g.i.map(n=>map.get(n)).filter(Boolean);if(!items.length)return;items.forEach(e=>{used.add(e);tint(e,IC[label(e)]||GC[(gi-1+GC.length)%GC.length])});if(g.flat){items.forEach(e=>nav.append(e));return}const act=items.some(e=>e.classList.contains('on')),cl=auto?(g.n!==openG):(closed.has(g.n)&&!act),hd=h('div',{class:'navg'+(cl?' cl':''),title:cl?'Mostrar':'Ocultar',onclick:()=>{if(auto){localStorage.setItem('cc_nav_open',g.n===openG?'__none':g.n)}else{const c=closedSet();c.has(g.n)?c.delete(g.n):c.add(g.n);localStorage.setItem('cc_nav_closed',JSON.stringify([...c]))}renderNav()}},h('span',{class:'ch'},'▾'),g.n,cl?h('small',{},items.length):'');nav.append(hd);if(!cl)items.forEach(e=>nav.append(e))});
 const rest=els.filter(e=>!used.has(e)&&e!==trash);if(rest.length){nav.append(h('div',{class:'navg'},h('span',{class:'ch'},'▾'),'Otros'));rest.forEach(e=>{tint(e,'#8e8e93');nav.append(e)})}
 if(trash){tint(trash,IC['Papelera']);nav.append(h('div',{style:'height:8px'}));nav.append(trash)}
 nav.append(h('div',{class:'navfoot'},h('button',{class:'btn sm',onclick:orderDialog},'Ordenar menú')));
 try{const on=nav.querySelector('.nav.on');if(on)pushRecent({k:'nav',id:label(on),l:label(on)});else if(S.view=='page'){const p=curPage();if(p)pushRecent({k:'page',id:p.id,l:(p.icon||'📄')+' '+(p.title||'Sin título')})}}catch(e){}}
function orderDialog(){const w=clone(cfg()),box=h('div',{style:'max-height:62vh;overflow:auto'}),all=[...window.__navAll].filter(x=>x!='Papelera');
 const draw=()=>{box.innerHTML='';const placed=new Set(w.flatMap(g=>g.i)),loose=all.filter(x=>!placed.has(x));
  w.forEach((g,gi)=>{const nm=g.flat?h('span',{style:'flex:1;font-weight:600'},'Fuera de grupos (arriba, sin encabezado)'):h('input',{type:'text',value:g.n,style:'flex:1;font-weight:600',onchange:()=>{g.n=nm.value.trim()||g.n}}),mv=(arr,i,d)=>{const j=i+d;if(j<0||j>=arr.length)return;[arr[i],arr[j]]=[arr[j],arr[i]];draw()};
   const card=h('div',{class:'nmg-g',style:'background:var(--panel3);border-radius:12px;padding:8px 10px;margin:8px 0'},h('div',{class:'nmg-r',style:'display:flex;gap:6px;align-items:center;padding:3px 0'},nm,h('button',{class:'ib',title:'Subir grupo',onclick:()=>mv(w,gi,-1)},'▲'),h('button',{class:'ib',title:'Bajar grupo',onclick:()=>mv(w,gi,1)},'▼'),g.flat?'':h('button',{class:'ib',title:'Eliminar grupo (sus elementos quedan en «Otros»)',onclick:()=>{w.splice(gi,1);draw()}},'×')));
   g.i.forEach((it,ii)=>{const sel=h('select',{style:'max-width:140px;font-size:.78rem',onchange:()=>{const t=w[+sel.value];g.i.splice(ii,1);t.i.push(it);draw()}},w.map((x,k)=>h('option',{value:k},x.n||'Fuera de grupos')));sel.value=gi;card.append(h('div',{style:'display:flex;gap:6px;align-items:center;padding:3px 0'},h('span',{style:'flex:1'},it),sel,h('button',{class:'ib',onclick:()=>mv(g.i,ii,-1)},'▲'),h('button',{class:'ib',onclick:()=>mv(g.i,ii,1)},'▼')))});box.append(card)});
  if(loose.length){const card=h('div',{style:'background:var(--panel3);border-radius:12px;padding:8px 10px;margin:8px 0'},h('div',{style:'font-size:.78rem;color:var(--muted);margin-bottom:4px'},'Sin grupo (aparecen en «Otros»)'));loose.forEach(it=>{const sel=h('select',{style:'max-width:160px;font-size:.78rem',onchange:()=>{if(sel.value!=='')w[+sel.value].i.push(it);draw()}},h('option',{value:''},'Mover a…'),w.map((x,k)=>h('option',{value:k},x.n||'Fuera de grupos')));card.append(h('div',{style:'display:flex;gap:6px;align-items:center;padding:3px 0'},h('span',{style:'flex:1'},it),sel))});box.append(card)}
  box.append(h('div',{class:'tools'},h('button',{class:'btn sm',onclick:()=>{const n=(prompt('Nombre del nuevo grupo:')||'').trim();if(n){w.push({n,i:[]});draw()}}},'＋ Nuevo grupo'),h('button',{class:'btn sm',onclick:()=>{w.length=0;clone(DEF).forEach(x=>w.push(x));draw()}},'Restablecer propuesta')))};
 const autoCb=h('input',{type:'checkbox',onchange:()=>{localStorage.setItem('cc_nav_auto',autoCb.checked?'1':'0');renderNav()}});autoCb.checked=localStorage.getItem('cc_nav_auto')!=='0';
 const icCb=h('input',{type:'checkbox',onchange:()=>{localStorage.setItem('cc_nav_icons',icCb.checked?'1':'0');renderNav()}});icCb.checked=NI_ON();
 draw();modal('Ordenar menú lateral',h('div',{},h('label',{style:'display:flex;gap:8px;align-items:center;margin-bottom:8px;font-size:.92rem'},autoCb,'Al cambiar de sección, colapsar automáticamente las demás'),h('label',{style:'display:flex;gap:8px;align-items:center;margin-bottom:8px;font-size:.92rem'},icCb,'Usar los iconos nuevos (trazo redondeado)'),box),{ok:'Guardar',wide:true}).then(v=>{if(!v)return;S.meta.settings.navCfg=w;S.meta.settings.navV=2;saveMeta();renderNav()})}
/* ---------- buscador de comandos (Ctrl+K) ---------- */
const goView=lbl=>{const e=window.__navEls.get(lbl);e&&e.click()},clickPrimary=(lbl,txt)=>{goView(lbl);setTimeout(()=>{const bs=[...document.querySelectorAll('#page .btn.primary')],b=txt?bs.find(x=>x.textContent.includes(txt)):bs[0];b&&b.click()},220)};
const has=f=>typeof f=='function';
function actions(){const A=[];const add=(l,ic,c,fn,ht)=>A.push({s:'Acciones',l,ic,c,fn,ht});
 if(has(window.pickTemplate))add('Nueva página','＋','#007aff',()=>{const c=curPage(),n=c&&nodeById(c.sec)||kidsOf(null)[0];n?pickTemplate(n):addNode('notebook',null)},'en la ubicación actual');
 if(has(window.quickNoteDialog))add('Nota rápida','✎','#ff9500',()=>quickNoteDialog());
 add('Nuevo evento','📅','#34c759',()=>clickPrimary('Calendario','Evento'),'Calendario');add('Nuevo pendiente','☑','#34c759',()=>clickPrimary('Pendientes','Detallado'),'Pendientes');
 add('Nuevo compuesto','🧪','#34c759',()=>clickPrimary('Compuestos','Nuevo'),'Compuestos');add('Nuevo término del glosario','📘','#af52de',()=>clickPrimary('Glosario','Nuevo'),'Info');
 add('Agregar artículo a la Librería','📚','#ff2d55',()=>clickPrimary('Librería','Agregar'),'Librería');
 add('Nuevo Lab Meeting Prep','🗒','#5856d6',()=>clickPrimary('Lab Meeting Prep'),'');
 if(window.ccCmp)add('Masa molar desde una fórmula','⚗','#34c759',async()=>{const r=await ccCmp.pickMW();if(r)toast(r.name+': '+r.mw.toFixed(3)+' g/mol',5000)});
 add('Calculadora de rendimiento de síntesis','%','#34c759',()=>{goView('Calculadora');setTimeout(()=>{const b=[...document.querySelectorAll('#page .seg button')].find(x=>x.textContent.includes('Rendimiento'));b&&b.click()},220)});
 add('Ordenar menú lateral','☰','#8e8e93',orderDialog);add('Menú compacto / completo','◧','#8e8e93',()=>$('.sb-mini-btn')&&$('.sb-mini-btn').click());
 const rl=$('#bReload');if(rl)add('Actualizar la app','↻','#8e8e93',()=>rl.click());
 [['Cambiar tema claro/oscuro','toggleTheme'],['Mostrar/ocultar herramientas','toggleDock'],['Copia de seguridad (descargar)','exportAll'],['Importar copia de seguridad','importDialog'],['Ajustes','settings'],['Resumen de la semana (copiar)','weekSummary']].forEach(([l,f])=>{if(has(window[f]))add(l,'⚙','#8e8e93',()=>window[f]())});
 [['Agregar tabla','table'],['Agregar gráfico','chart'],['Agregar calculadora','calc'],['Agregar prueba estadística','stat']].forEach(([l,t])=>{if(has(window.addBlock))add(l,'▦','#30b0c7',()=>addBlock(t),'a la página actual')});
 add('Imprimir','🖨','#8e8e93',()=>window.print());return A}
function paletteItems(q){const t=norm(q).split(/\s+/).filter(Boolean),ok=s=>t.every(x=>norm(s).includes(x)),out=[];
 const nav=[...window.__navEls.keys()].map(l=>({s:'Ir a',l,ic:'→',svg:NAVSVG(l),c:IC[l]||'#007aff',fn:()=>goView(l)}));
 const act=actions();
 if(!t.length){const rc=recents().filter(r=>r.k=='nav'?window.__navEls.has(r.id):true).slice(0,6).map(r=>r.k=='nav'?{s:'Recientes',l:r.l,ic:'↺',svg:NAVSVG(r.id),c:IC[r.id]||'#8e8e93',fn:()=>goView(r.id)}:{s:'Recientes',l:r.l,ic:'↺',c:'#8e8e93',fn:()=>go(r.id)});return[...rc,...act.slice(0,8),...nav.slice(0,0)]}
 nav.filter(x=>ok(x.l)).forEach(x=>out.push(x));act.filter(x=>ok(x.l+' '+(x.ht||''))).forEach(x=>out.push(x));
 try{live().filter(p=>ok(p.title||'')).slice(0,6).forEach(p=>out.push({s:'Páginas',l:(p.icon||'📄')+' '+(p.title||'Sin título'),ic:'📄',c:'#007aff',fn:()=>go(p.id)}))}catch(e){}
 try{if(window.ccLbr)ccLbr.P().filter(p=>!p.trash&&ok((p.title||'')+' '+(p.authors||[]).map(a=>a.f).join(' ')+' '+(p.journal||'')+' '+(p.year||''))).slice(0,6).forEach(p=>out.push({s:'Artículos',l:p.title||'(sin título)',ht:[(p.authors||[])[0]&&p.authors[0].f,p.year].filter(Boolean).join(' · '),ic:'📚',c:'#ff2d55',fn:()=>{ccLbr.LS.cur=p.id;ccLbr.LS.sec='all';p.fid?ccLbr.openPaper(p):goView('Librería')}}))}catch(e){}
 try{if(window.ccGloss)ccGloss.list().filter(x=>ok(x.term+' '+(x.aliases||[]).join(' '))).slice(0,5).forEach(x=>out.push({s:'Glosario',l:x.term,ic:'📘',c:'#af52de',fn:()=>ccGloss.open(x.id)}))}catch(e){}
 try{if(window.ccCmp)ccCmp.list().filter(c=>ok(c.name+' '+c.formula+' '+(c.cas||''))).slice(0,5).forEach(c=>out.push({s:'Compuestos',l:c.name,ht:(+c.mw).toFixed(2)+' g/mol',ic:'🧪',c:'#34c759',fn:()=>{goView('Compuestos');setTimeout(()=>{const i=$('#page input[type=search]');if(i){i.value=c.name;i.dispatchEvent(new Event('input'))}},250)}}))}catch(e){}
 return out}
cmdPalette=function(){if(document.querySelector('.pal-back'))return;let items=[],sel=0;const inp=h('input',{type:'text',placeholder:'Buscar páginas, artículos, compuestos… o escribir un comando',autocomplete:'off',spellcheck:false}),list=h('div',{class:'pal-list'}),close=()=>back.remove(),run=i=>{const it=items[i];if(!it)return;close();setTimeout(()=>it.fn(),30)};
 const draw=()=>{items=paletteItems(inp.value);list.innerHTML='';if(!items.length){list.append(h('div',{style:'padding:22px;text-align:center;color:var(--muted)'},'Sin resultados'));return}let last='';items.forEach((it,i)=>{if(it.s!==last){last=it.s;list.append(h('div',{class:'pal-h'},it.s))}const r=h('div',{class:'pal-it'+(i==sel?' sel':''),onclick:()=>run(i),onmousemove:()=>{if(sel!==i){sel=i;list.querySelectorAll('.pal-it').forEach((e,k)=>e.classList.toggle('sel',items[k]===items[sel]&&k==sel))}}},(()=>{const s=h('span',{class:'ic',style:'--tc:'+it.c});if(it.svg)s.innerHTML=it.svg.replace('width="16" height="16"','width="16" height="16" style="color:#fff"');else s.textContent=it.ic;return s})(),h('span',{class:'tx'},it.l,it.ht?h('small',{},it.ht):''));r.dataset.i=i;list.append(r)})};
 inp.oninput=()=>{sel=0;draw()};inp.onkeydown=e=>{const n=items.length;if(e.key=='ArrowDown'){e.preventDefault();sel=Math.min(n-1,sel+1);draw();const el=list.querySelector('.pal-it.sel');el&&el.scrollIntoView({block:'nearest'})}else if(e.key=='ArrowUp'){e.preventDefault();sel=Math.max(0,sel-1);draw();const el=list.querySelector('.pal-it.sel');el&&el.scrollIntoView({block:'nearest'})}else if(e.key=='Enter'){e.preventDefault();run(sel)}else if(e.key=='Escape')close()};
 const back=h('div',{class:'pal-back',onmousedown:e=>{if(e.target==back)close()}},h('div',{class:'pal'},inp,list,h('div',{class:'pal-foot'},h('span',{},'↑↓ navegar'),h('span',{},'↵ abrir'),h('span',{},'Esc cerrar'))));document.body.append(back);draw();inp.focus()};
window.ccMenu={DEF,regroup,orderDialog,cfg,palette:()=>cmdPalette()};
try{if(document.querySelector('#nav .nav'))renderNav()}catch(e){}
})();
