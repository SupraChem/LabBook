/* Cuaderno científico · Menú v3: distribución ordenada en secciones, iconos y colores coherentes por sección, barra lateral con desplazamiento propio,
   Recientes al final, buscador Ctrl+K con saltos por sección, menús contextuales y pestañas con estilo unificado.
   Se carga solo después de menu.js y menu2.js (el service worker lo agrega a la página). */
(function(){'use strict';
if(window.__ccMenu3)return;window.__ccMenu3=1;
const V6=[{n:'',flat:true,i:['Inicio','Buscar','Proyectos']},{n:'Cuaderno',i:['Bitácora','Tablero','Calendario','Pendientes','Notas','Lab Meeting Prep']},{n:'Laboratorio',i:['Datos','Compuestos','Titulaciones','Calculadora']},{n:'Análisis',i:['Espectros','RMN','Constantes','Química','Colour Scale']},{n:'Literatura',i:['Referencias','Librería','Vigilancia','Revisión','Biblioteca','Archivos']},{n:'Redacción',i:['Escritura','Glosario','Tópicos','Mapa']},{n:'',flat:true,i:['Seguridad']}];
const V7=[{n:'',flat:true,i:['Inicio','Buscar','Proyectos']},{n:'Cuaderno',i:['Bitácora','Tablero','Calendario','Pendientes','Notas','Lab Meeting Prep']},{n:'Laboratorio',i:['Datos','Compuestos','Titulaciones','Calculadora']},{n:'Análisis',i:['Espectros','RMN','Simulador RMN','Constantes','Química','Colour Scale']},{n:'Literatura',i:['Referencias','Librería','Vigilancia','Revisión','Biblioteca','Archivos']},{n:'Redacción',i:['Escritura','Glosario','Tópicos','Mapa']},{n:'',flat:true,i:['Seguridad']}];
const V5=[{n:'',flat:true,i:['Inicio','Buscar','Proyectos']},{n:'Cuaderno',i:['Bitácora','Tablero','Calendario','Pendientes','Notas','Lab Meeting Prep']},{n:'Laboratorio',i:['Datos','Compuestos','Titulaciones','Calculadora']},{n:'Análisis',i:['Espectros','RMN','Constantes','Química','Colour Scale']},{n:'Literatura',i:['Referencias','Librería','Vigilancia','Biblioteca','Archivos']},{n:'Redacción',i:['Escritura','Glosario','Tópicos','Mapa']},{n:'',flat:true,i:['Seguridad']}];
const V4=[{n:'',flat:true,i:['Inicio','Buscar','Proyectos']},{n:'Cuaderno',i:['Bitácora','Tablero','Calendario','Pendientes','Notas','Lab Meeting Prep']},{n:'Laboratorio',i:['Datos','Compuestos','Titulaciones','Calculadora']},{n:'Análisis',i:['Espectros','RMN','Constantes','Química','Colour Scale']},{n:'Literatura',i:['Referencias','Biblioteca','Librería','Vigilancia','Archivos']},{n:'Escritura',i:['Escritura']},{n:'Conocimiento',i:['Glosario','Tópicos','Mapa']},{n:'Sistema',i:['Seguridad']}];
const V3=[{n:'',flat:true,i:['Inicio','Buscar','Proyectos']},{n:'Cuaderno',i:['Bitácora','Tablero','Calendario','Pendientes','Notas','Lab Meeting Prep']},{n:'Laboratorio',i:['Datos','Compuestos','Espectros','Calculadora','Colour Scale']},{n:'Literatura',i:['Referencias','Biblioteca','Librería','Archivos']},{n:'Conocimiento',i:['Glosario','Tópicos','Mapa']},{n:'Sistema',i:['Seguridad']}];
const OLD=[{n:'',flat:true,i:['Inicio','Bitácora','Tablero','Lab Meeting Prep','Librería']},{n:'Laboratorio',i:['Datos','Compuestos','Calculadora','Espectros','Calendario','Pendientes']},{n:'Literatura',i:['Referencias','Biblioteca','Archivos']},{n:'Info',i:['Notas','Glosario','Tópicos','Mapa']}];
const clone=o=>JSON.parse(JSON.stringify(o)),sig=a=>JSON.stringify(a.map(g=>({n:g.n,i:g.i.filter(x=>x!='Colour Scale')}))),KNOWN=[V4,V3,OLD,V5,V6,V7].map(sig);
const GCOL={'Cuaderno':'#ff9f0a','Laboratorio':'#34c759','Análisis':'#5856d6','Literatura':'#ff2d55','Redacción':'#30b0c7'},TOP=new Set(['Inicio','Buscar','Proyectos']),BOT=new Set(['Seguridad','Papelera']);
const P=d=>`<path d="${d}"/>`,SV=b=>`<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="#fff" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${b}</svg>`;
const SVG={
'Buscar':SV('<circle cx="11" cy="11" r="6.5"/>'+P('m16 16 4.5 4.5')),
'Proyectos':SV(P('M12 4 3.5 8.5 12 13l8.5-4.5zM3.5 12.5 12 17l8.5-4.5M3.5 16.5 12 21l8.5-4.5')),
'Titulaciones':SV(P('M12 3.5c3 3.8 5.5 6.5 5.5 9.5a5.5 5.5 0 0 1-11 0c0-3 2.5-5.7 5.5-9.5zM9.5 13.5a2.5 2.5 0 0 0 2.5 2.5')),
'Química':SV(P('M12 3.5 19.4 7.75v8.5L12 20.5l-7.4-4.25v-8.5zM12 8.2l3.7 2.1v4.2L12 16.6l-3.7-2.1v-4.2z')),
'RMN':SV(P('M3.5 19.5h17M5 19.5V15M8 19.5V8M11 19.5v-6M13.5 19.5V5M16 19.5v-7M19 19.5V16')),
'Constantes':SV(P('M7 4.5v15M7 12l9-7.5M10.5 9.5 17 19.5')),
'Vigilancia':SV(P('M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z')+'<circle cx="12" cy="12" r="2.8"/>'),
'Simulador RMN':SV(P('M3.5 19.5h17M5 19.5V13M8 19.5V8M11 19.5v-6M13.5 19.5V5M16 19.5v-7')+'<path d="M17.5 4.5l2 2-2 2"/>'),
'Revisión':SV(P('M9 6h11M9 12h11M9 18h11M4 6l1.2 1.2L7 5M4 12l1.2 1.2L7 11M4 18l1.2 1.2L7 17')),
'Escritura':SV(P('M5 4.5h9l4 4v11a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-14a1 1 0 0 1 1-1zM14 4.5v4h4M8 13h8M8 16.5h5')),
'Seguridad':SV(P('M12 3.5 5 6.2v5.3c0 4.4 2.9 7.6 7 9 4.1-1.4 7-4.6 7-9V6.2zM9 12l2.2 2.2L15.2 10'))};
const css=document.createElement('style');css.textContent=`
#sb #nav{flex:0 1 auto;max-height:min(62vh,calc(100vh - 290px));overflow-y:auto;overscroll-behavior:contain;scrollbar-width:thin;padding:2px 8px 8px}
#sb #nav::-webkit-scrollbar{width:6px}#sb #nav::-webkit-scrollbar-thumb{background:rgba(120,120,128,.35);border-radius:6px}
#sb.tiles .nav{min-height:34px;padding:4px 8px;margin:1px 0;font-size:.9rem}
#sb.tiles .nav>span:first-child{width:24px;height:24px;border-radius:7px}#sb.tiles .nav svg{width:14px!important;height:14px!important}
#sb.tiles .nav.on{background:color-mix(in srgb,var(--tc,var(--accent)) 15%,transparent)!important;color:var(--text)!important;font-weight:600}
#sb.tiles .nav.on::before{background:var(--tc,var(--accent))!important}
#sb.tiles .nav.on .c{background:color-mix(in srgb,var(--tc,var(--accent)) 24%,transparent);color:var(--text)}
#nav .navg:not(.navs){color:color-mix(in srgb,var(--gc,var(--muted)) 62%,var(--muted));padding:14px 10px 5px;margin-top:6px;border-top:.5px solid var(--line);font-size:.64rem}
#nav>.navg:first-child,#nav>.nav+.navg.navs{border-top:0;margin-top:0}
#nav .navg:hover{color:var(--text)}
#nav .navg.navrc{color:var(--muted)}#nav .navc.rcn{font-size:.84rem;color:var(--muted);min-height:30px}
#nav .navfoot{margin-top:10px;padding:10px 4px 2px;border-top:.5px solid var(--line)}
#sb .brand small{color:var(--muted);font-size:.7rem}
.navsearch{position:sticky;top:0;z-index:2}
.pop{border-radius:14px!important;padding:6px!important;min-width:220px!important;box-shadow:var(--shadow2),0 0 0 .5px var(--line)!important;animation:pop3 .12s ease-out}
@keyframes pop3{from{opacity:0;transform:scale(.97)}to{opacity:1;transform:none}}
.pop div{padding:7px 10px!important;border-radius:8px!important;font-size:.88rem}
.pop div:hover{background:color-mix(in srgb,var(--accent) 16%,transparent)!important;color:var(--text)!important}
.pop div.dg:hover{background:color-mix(in srgb,var(--bad) 16%,transparent)!important;color:var(--bad)!important}
html .seg,html [class$="-tabs"],html [class*="-tabs "]{display:inline-flex;flex-wrap:nowrap;gap:2px;padding:3px;background:var(--panel2);border-radius:12px;max-width:100%;overflow-x:auto;scrollbar-width:none}
html .seg::-webkit-scrollbar,html [class$="-tabs"]::-webkit-scrollbar{display:none}
html .seg button,html [class$="-tabs"]>button,html [class*="-tabs "]>button{border:0;background:transparent;color:var(--text);border-radius:9px;padding:6px 14px;font-size:.85rem;white-space:nowrap;cursor:pointer;transition:background .15s}
html .seg button:hover,html [class$="-tabs"]>button:hover{background:rgba(120,120,128,.14)}
html .seg button.on,html [class$="-tabs"]>button.on,html [class*="-tabs "]>button.on{background:var(--panel);color:var(--text);font-weight:600;box-shadow:0 1px 3px rgba(0,0,0,.18)}
.pal-chips{display:flex;gap:6px;padding:8px 14px 2px;flex-wrap:wrap}.pal-chips button{border:0;border-radius:999px;background:rgba(120,120,128,.14);padding:3px 11px;font-size:.74rem;color:var(--text);cursor:pointer}.pal-chips button:hover{background:rgba(120,120,128,.26)}
.pal-it.sel{box-shadow:inset 3px 0 0 var(--accent)}.pal-foot span{display:inline-flex;align-items:center;gap:4px}
@media (max-width:800px){#sb.tiles .nav{min-height:44px}#sb #nav{max-height:none}}`;document.head.append(css);
const label=e=>(e.children[1]&&e.children[1].textContent)||e.textContent.trim();
function migrate(){const s=S.meta&&S.meta.settings;if(!s||s.navV7)return false;const M=window.ccMenu;if(M&&M.DEF){M.DEF.length=0;V7.forEach(g=>M.DEF.push(clone(g)))}
 if(Array.isArray(s.navCfg)&&s.navV===2){if(KNOWN.includes(sig(s.navCfg)))s.navCfg=clone(V7);else{const add=(grp,after,lab)=>{if(s.navCfg.some(g=>g.i.includes(lab)))return;const g=s.navCfg.find(x=>x.n==grp);if(g){const k=g.i.indexOf(after);g.i.splice(k>=0?k+1:g.i.length,0,lab)}};add('Literatura','Vigilancia','Revisión');add('Análisis','RMN','Simulador RMN')}}
 [['cc_nav_tiles','1'],['cc_nav_icons','1'],['cc_nav_rc_closed','1']].forEach(([k,v])=>{if(localStorage.getItem(k)===null)localStorage.setItem(k,v)});
 s.navV5=1;s.navV6=1;s.navV7=1;try{saveMeta()}catch(e){}return true}
function polish(){const nav=$('#nav');if(!nav)return;let cur='';
 [...nav.children].forEach(e=>{const c=e.classList;if(c.contains('navg')&&!c.contains('navs')){cur=e.textContent.replace(/[▾\d]/g,'').trim();if(cur=='Recientes')c.add('navrc');const col=GCOL[cur];if(col)e.style.setProperty('--gc',col)}else if(c.contains('nav')&&!c.contains('navc')){const l=label(e),col=TOP.has(l)?'#007aff':BOT.has(l)?'#8e8e93':(GCOL[cur]||'#8e8e93');e.style.setProperty('--tc',col);if(SVG[l]&&e.children[0])e.children[0].innerHTML=SVG[l]}});
 const hd=[...nav.children].find(e=>e.classList.contains('navrc')),ft=nav.querySelector('.navfoot');if(hd&&ft){const blk=[hd];let n=hd.nextElementSibling;while(n&&n.classList.contains('rcn')){blk.push(n);n=n.nextElementSibling}blk.forEach(x=>nav.insertBefore(x,ft))}
 const v=nav.querySelector('.navfoot span');if(v&&/^v\d+$/.test(v.textContent.trim()))v.textContent='v39'}
let busy=false;const _rn=renderNav;renderNav=function(){const a=arguments;_rn.apply(this,a);try{if(migrate()&&!busy){busy=true;try{_rn.apply(this,a)}finally{busy=false}}}catch(e){console.error(e)}try{polish()}catch(e){console.error('Menú v3',e)}};
if(typeof cmdPalette=='function'){const _cp=cmdPalette;cmdPalette=function(){if(document.querySelector('.pal-back'))return;_cp.apply(this,arguments);const back=document.querySelector('.pal-back');if(!back)return;const list=back.querySelector('.pal-list'),inp=back.querySelector('input');if(!list||!inp)return;const chips=h('div',{class:'pal-chips'});inp.after(chips);
  const deco=()=>{let head='';const hs=[];[...list.children].forEach(c=>{if(c.classList.contains('pal-h')){head=c.textContent.trim();if(!hs.some(x=>x[0]==head))hs.push([head,c])}else if(c.classList.contains('pal-it')&&/^(Ir a|Recientes)$/.test(head)){const tx=c.querySelector('.tx'),ic=c.querySelector('.ic'),l=tx&&tx.firstChild&&tx.firstChild.textContent;if(l&&SVG[l]&&ic&&!ic.querySelector('svg')){ic.innerHTML=SVG[l]}}});
   chips.innerHTML='';if(hs.length>1)hs.forEach(([n,el])=>chips.append(h('button',{type:'button',onclick:()=>{el.scrollIntoView({block:'start',behavior:'smooth'});inp.focus()}},n)))};
  new MutationObserver(deco).observe(list,{childList:true});deco()}}
window.ccMenu3={V6,polish,SVG};
try{if(document.querySelector('#nav .nav'))renderNav()}catch(e){}
})();
