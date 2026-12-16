/* Cuaderno científico · Menú por secciones (v4): 7 entradas en una barra estrecha de iconos y las pantallas de cada una como pestañas sobre la página.
   Fijados y recientes en el panel lateral, avisos en los iconos, teclas Alt+1…7 y botón para volver al menú clásico.
   Se carga solo después de menu.js, menu2.js y menu3.js (el service worker lo agrega a la página). No cambia ningún dato. */
(function(){'use strict';
if(window.__ccMenu4)return;window.__ccMenu4=1;
const P=d=>`<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="#fff" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
const HUBS=[
 {id:'hoy',n:'Hoy',c:'#007aff',ic:P('M3.5 11 12 4l8.5 7M5.5 9.8V19a1 1 0 0 0 1 1H10v-5h4v5h3.5a1 1 0 0 0 1-1V9.8'),tabs:[['Resumen','Inicio'],['Calendario'],['Pendientes'],['Proyectos']]},
 {id:'cuaderno',n:'Cuaderno',c:'#ff9f0a',ic:P('M6.5 3.5h10a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2h-10zM6.5 3.5v17M10 8.5h5M10 12h3.5'),tabs:[['Bitácora'],['Tablero'],['Notas'],['Lab Meeting','Lab Meeting Prep'],['Glosario'],['Tópicos'],['Mapa']]},
 {id:'lab',n:'Laboratorio',c:'#34c759',ic:P('M9.5 3.5h5M10.2 3.5v5.6L5.1 18a1.7 1.7 0 0 0 1.5 2.5h10.8a1.7 1.7 0 0 0 1.5-2.5l-5.1-8.9V3.5M7.8 14.5h8.4'),tabs:[['Datos'],['Compuestos'],['Titulaciones'],['Calculadoras','Calculadora']]},
 {id:'analisis',n:'Análisis',c:'#5856d6',ic:P('M3.5 20h17M4.5 17c2.2 0 2.3-9.5 4.6-9.5S11.2 17 13.2 17s2-6 3.5-6S19 17 19.8 17'),tabs:[['Espectros'],['RMN'],['Simulador RMN'],['Constantes'],['Química']]},
 {id:'lit',n:'Literatura',c:'#ff2d55',ic:P('M4 4h4.2v16H4zM9.9 4h4.2v16H9.9zM16.4 5.3l3.6.9a1 1 0 0 1 .7 1.2l-3.5 12.2a1 1 0 0 1-1.2.7l-3.6-.9'),tabs:[['Referencias'],['Leer','Librería'],['Biblioteca'],['Archivos'],['Vigilancia'],['Revisión']]},
 {id:'esc',n:'Escritura',c:'#30b0c7',ic:P('M4.5 19.5 5.3 15 16 4.3a2 2 0 0 1 2.8 0l.9.9a2 2 0 0 1 0 2.8L9 18.7zM13.8 6.5l3.7 3.7M14 20h6'),tabs:[['Documentos','Escritura'],['Figuras','Colour Scale']]},
 {id:'sys',n:'Sistema',c:'#8e8e93',ic:P('M12 3.5 5 6.2v5.3c0 4.4 2.9 7.6 7 9 4.1-1.4 7-4.6 7-9V6.2zM9 12l2.2 2.2L15.2 10'),tabs:[['Seguridad'],['Papelera']]}];
const BADGE_FROM=['Vigilancia','Pendientes'];
const css=document.createElement('style');css.textContent=`
#rail{width:78px;flex:none;height:100vh;display:flex;flex-direction:column;align-items:center;gap:2px;padding:10px 6px;background:var(--mat);-webkit-backdrop-filter:saturate(180%) blur(24px);backdrop-filter:saturate(180%) blur(24px);border-right:.5px solid var(--line);overflow-y:auto;scrollbar-width:none;z-index:62}
#rail::-webkit-scrollbar{display:none}
#rail .rsp{flex:1}
.rb{position:relative;width:66px;border:0;background:transparent;border-radius:12px;padding:6px 2px 5px;display:flex;flex-direction:column;align-items:center;gap:3px;cursor:pointer;color:var(--text);font:inherit;transition:background .15s}
.rb:hover{background:rgba(120,120,128,.12)}.rb:focus-visible{outline:2px solid var(--accent);outline-offset:1px}
.rb.on{background:color-mix(in srgb,var(--hc) 14%,transparent)}.rb.on::before{content:'';position:absolute;left:-6px;top:20%;bottom:20%;width:3px;border-radius:3px;background:var(--hc)}
.rb .ri{width:34px;height:34px;border-radius:10px;display:grid;place-items:center;background:linear-gradient(160deg,color-mix(in srgb,var(--hc) 78%,#fff),var(--hc,#888));box-shadow:inset 0 0 0 .5px rgba(0,0,0,.1),inset 0 1px 0 rgba(255,255,255,.28),0 1px 2px rgba(0,0,0,.14)}
.rb .rl{font-size:.64rem;font-weight:600;letter-spacing:.01em;white-space:nowrap}
.rb.search .ri{background:rgba(120,120,128,.18);box-shadow:none}.rb.search svg{stroke:var(--text)}
.rb .rbd{position:absolute;top:2px;right:6px;min-width:16px;height:16px;border-radius:99px;background:#ff3b30;color:#fff;font:600 .62rem/16px sans-serif;text-align:center;font-style:normal;padding:0 4px}
#hubtabs{display:flex;align-items:center;gap:12px;padding:8px 18px 0;overflow-x:auto;scrollbar-width:none;flex:none}
#hubtabs::-webkit-scrollbar{display:none}
#hubtabs .ht-t{display:flex;align-items:center;gap:7px;font-weight:700;font-size:.95rem;white-space:nowrap}
#hubtabs .ht-t i{width:10px;height:10px;border-radius:50%;background:var(--hc)}
#hubtabs .ht-s{display:inline-flex;gap:2px;padding:3px;background:var(--panel2);border-radius:12px}
#hubtabs .ht-s button{position:relative;border:0;background:transparent;color:var(--text);border-radius:9px;padding:6px 13px;font-size:.85rem;white-space:nowrap;cursor:pointer;transition:background .15s}
#hubtabs .ht-s button:hover{background:rgba(120,120,128,.14)}#hubtabs .ht-s button.on{background:var(--panel);font-weight:600;box-shadow:0 1px 3px rgba(0,0,0,.18)}
#hubtabs .ht-s button sup{margin-left:4px;color:#fff;background:#ff3b30;border-radius:99px;padding:0 5px;font-size:.62rem;font-weight:600}
#hubtabs .ht-pin{border:0;background:transparent;color:var(--muted);font-size:1.05rem;cursor:pointer;padding:2px 6px;border-radius:8px}#hubtabs .ht-pin.on{color:#ff9f0a}#hubtabs .ht-pin:hover{background:rgba(120,120,128,.14)}
#hubpins{padding:6px 10px 2px}#hubpins .hp-h{font-size:.64rem;text-transform:uppercase;letter-spacing:.09em;color:var(--muted);font-weight:700;padding:6px 6px 3px}
#hubpins .hp{display:flex;align-items:center;gap:8px;padding:5px 8px;border-radius:9px;cursor:pointer;font-size:.88rem}#hubpins .hp:hover{background:rgba(120,120,128,.12)}#hubpins .hp i{width:8px;height:8px;border-radius:50%;background:var(--hc)}#hubpins .hp.on{background:color-mix(in srgb,var(--hc) 14%,transparent);font-weight:600}
#hubsw{margin:6px 12px;padding:6px 10px;border:0;border-radius:10px;background:rgba(120,120,128,.1);color:var(--muted);font-size:.78rem;cursor:pointer;text-align:left}#hubsw:hover{background:rgba(120,120,128,.2);color:var(--text)}
body.hubs #sb #nav,body.hubs #sb .navsearch{display:none!important}
body:not(.hubs) #rail,body:not(.hubs) #hubtabs,body:not(.hubs) #hubpins{display:none!important}
@media (max-width:1100px){#rail{position:fixed;left:0;right:0;bottom:0;top:auto;width:auto;height:62px;flex-direction:row;justify-content:space-around;gap:0;padding:4px 4px calc(4px + env(safe-area-inset-bottom));border-right:0;border-top:.5px solid var(--line);overflow-x:auto;overflow-y:hidden}#rail .rsp{display:none}.rb{width:auto;flex:1;min-width:46px;padding:3px 0}.rb .ri{width:28px;height:28px}.rb .rl{font-size:.58rem}.rb.on::before{left:25%;right:25%;top:-4px;bottom:auto;width:auto;height:3px}body.hubs #col{padding-bottom:64px}#hubtabs{padding:6px 10px 0}}
@media print{#rail,#hubtabs,#hubpins,#hubsw{display:none!important}}`;document.head.append(css);
const mode=()=>localStorage.getItem('cc_menu_mode')||'hubs';
const label=e=>(e.children[1]&&e.children[1].textContent)||e.textContent.trim();
const navMap=()=>{const m=new Map(window.__navEls||[]);document.querySelectorAll('#nav .nav:not(.navc)').forEach(e=>{const l=label(e);if(l)m.set(l,e)});return m};
const lastGet=()=>{try{return JSON.parse(localStorage.getItem('cc_hub_last')||'{}')}catch(e){return{}}},lastSet=o=>localStorage.setItem('cc_hub_last',JSON.stringify(o));
const pinsGet=()=>{try{return JSON.parse(localStorage.getItem('cc_nav_pins')||'[]')}catch(e){return[]}},pinsSet=a=>localStorage.setItem('cc_nav_pins',JSON.stringify(a));
const goLabel=l=>{const e=navMap().get(l);if(e)e.click()};
function avail(hub,M){return hub.tabs.map(([t,l])=>({t,l:l||t,el:M.get(l||t)})).filter(x=>x.el)}
function current(M){for(const[l,e]of M){if(e.classList&&e.classList.contains('on'))return l}return null}
function hubOf(l){return HUBS.find(h_=>h_.tabs.some(([t,x])=>(x||t)==l))}
function badgeOf(M,l){const e=M.get(l),c=e&&e.querySelector('.c');const n=c?parseInt(c.textContent,10):0;return n>0?n:0}
function ensure(){let r=$('#rail');if(!r){r=h('nav',{id:'rail','aria-label':'Secciones'});document.body.insertBefore(r,$('#sb'))}
 if(!$('#hubtabs')&&$('#col')&&$('#scroll'))$('#col').insertBefore(h('div',{id:'hubtabs'}),$('#scroll'));
 const sb=$('#sb');if(sb&&!$('#hubpins'))sb.insertBefore(h('div',{id:'hubpins'}),$('#sbBody'));
 if(sb&&!$('#hubsw'))sb.insertBefore(h('button',{id:'hubsw',type:'button',onclick:()=>{localStorage.setItem('cc_menu_mode',mode()=='hubs'?'classic':'hubs');renderNav()}}),sb.querySelector('.sbfoot'))}
function render(){ensure();const hubsOn=mode()=='hubs';document.body.classList.toggle('hubs',hubsOn);const sw=$('#hubsw');if(sw)sw.textContent=hubsOn?'☰ Cambiar al menú clásico':'▦ Menú por secciones';if(!hubsOn)return;
 const M=navMap(),act=current(M),aHub=act?hubOf(act):(S.view=='page'?HUBS[1]:null),last=lastGet(),rail=$('#rail');rail.innerHTML='';
 rail.append(h('button',{class:'rb search',type:'button',title:'Buscar o ir a… (Ctrl+K)','aria-label':'Buscar',onclick:()=>{if(typeof cmdPalette=='function')cmdPalette()}},h('span',{class:'ri',html:`<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke-width="1.9" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/></svg>`}),h('span',{class:'rl'},'Buscar')));
 const vis=HUBS.filter(x=>avail(x,M).length);vis.forEach((x,i)=>{const A=avail(x,M),n=A.reduce((s,a)=>s+(BADGE_FROM.includes(a.l)?badgeOf(M,a.l):0),0);rail.append(h('button',{class:'rb'+(aHub&&aHub.id==x.id?' on':''),type:'button',style:'--hc:'+x.c,title:x.n+'  (Alt+'+(i+1)+')','aria-label':x.n,'aria-current':aHub&&aHub.id==x.id?'true':null,onclick:()=>{const want=last[x.id],t=A.find(a=>a.l==want)||A[0];goLabel(t.l)}},h('span',{class:'ri',html:x.ic}),h('span',{class:'rl'},x.n),n?h('i',{class:'rbd'},n>99?'99+':n):''))});
 rail.append(h('span',{class:'rsp'}));
 const bar=$('#hubtabs');if(bar){bar.innerHTML='';if(aHub&&act&&hubOf(act)){const A=avail(aHub,M);last[aHub.id]=act;lastSet(last);const pins=pinsGet(),isPin=pins.includes(act);bar.style.setProperty('--hc',aHub.c);bar.append(h('div',{class:'ht-t'},h('i'),aHub.n),h('div',{class:'ht-s',role:'tablist'},A.map(a=>h('button',{type:'button',role:'tab',class:a.l==act?'on':'','aria-selected':a.l==act?'true':'false',onclick:()=>goLabel(a.l)},a.t,BADGE_FROM.includes(a.l)&&badgeOf(M,a.l)?h('sup',{},badgeOf(M,a.l)):''))),h('button',{class:'ht-pin'+(isPin?' on':''),type:'button',title:isPin?'Quitar de fijados':'Fijar esta pestaña como atajo','aria-label':isPin?'Quitar de fijados':'Fijar esta pestaña',onclick:()=>{const a=pinsGet(),i=a.indexOf(act);i>=0?a.splice(i,1):a.push(act);pinsSet(a);render()}},isPin?'★':'☆'));bar.style.display='flex'}else bar.style.display='none'}
 const hp=$('#hubpins');if(hp){hp.innerHTML='';const pins=pinsGet().filter(l=>M.get(l));if(pins.length){hp.append(h('div',{class:'hp-h'},'★ Atajos'));pins.forEach(l=>{const x=hubOf(l);hp.append(h('div',{class:'hp'+(l==act?' on':''),style:'--hc:'+(x?x.c:'#8e8e93'),tabindex:'0',role:'link',onclick:()=>goLabel(l),onkeydown:e=>{if(e.key=='Enter'||e.key==' '){e.preventDefault();goLabel(l)}}},h('i'),(()=>{const t=x&&x.tabs.find(([a,b])=>(b||a)==l);return t?t[0]:l})()))})}}}
const _rn=renderNav;let busy=false;renderNav=function(){_rn.apply(this,arguments);if(busy)return;busy=true;try{render()}catch(e){console.error('Menú v4',e)}finally{busy=false}};
document.addEventListener('keydown',e=>{if(mode()!='hubs'||!e.altKey||e.ctrlKey||e.metaKey)return;const m=/^Digit([1-7])$/.exec(e.code);if(!m)return;const M=navMap(),vis=HUBS.filter(x=>avail(x,M).length),x=vis[+m[1]-1];if(!x)return;e.preventDefault();const A=avail(x,M),t=A.find(a=>a.l==lastGet()[x.id])||A[0];goLabel(t.l)});
window.ccMenu4={HUBS,render,hubOf};
try{if(document.querySelector('#nav .nav'))renderNav()}catch(e){}
})();
