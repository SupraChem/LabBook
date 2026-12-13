/* Cuaderno científico · Colour Scale: generador de escalas de color para figuras (página independiente integrada al menú «Info»).
   Se carga solo (el service worker lo agrega a la página). Necesita el archivo colour-scale.html en la misma carpeta. */
(function(){'use strict';
if(window.__ccColour)return;window.__ccColour=1;
const _rm=renderMain;renderMain=function(){if(S.view=='cscale'){const root=$('#page');root.innerHTML='';BUS.clear();$('#addbar').style.display='none';root.style.maxWidth='none';
  const fr=h('iframe',{src:'colour-scale.html',title:'Colour Scale',allow:'fullscreen',allowfullscreen:true,style:'width:100%;height:calc(100vh - 118px);min-height:560px;border:0;border-radius:20px;background:#fff;box-shadow:var(--shadow)'});
  fr.addEventListener('load',()=>{try{const d=fr.contentDocument,dark=document.documentElement.dataset.theme=='dark',isd=d.body.classList.contains('dark');if(dark!==isd){const t=d.getElementById('theme');t&&t.click()}}catch(e){}});
  root.append(h('div',{style:'display:flex;align-items:baseline;gap:12px;margin:0 0 10px;flex-wrap:wrap'},h('h1',{style:'margin:0;font-size:1.5rem;letter-spacing:-.02em'},'Colour Scale'),h('span',{style:'color:var(--muted);font-size:.88rem'},'Escalas de color para tus figuras: paletas, daltonismo, contraste, gráficos y exportación'),h('span',{style:'flex:1'}),h('a',{class:'btn sm',href:'colour-scale.html',target:'_blank',rel:'noopener'},'Abrir en pestaña nueva')),fr);return}
 return _rm.apply(this,arguments)};
const _rn=renderNav;renderNav=function(){_rn.apply(this,arguments);const nav=$('#nav'),trash=nav.lastElementChild;nav.insertBefore(h('div',{class:'nav'+(S.view=='cscale'?' on':''),onclick:()=>setView('cscale')},h('span',{html:ico('image',18),style:'display:inline-flex'}),h('span',{},'Colour Scale')),trash)};
try{if(document.querySelector('#nav .nav'))renderNav()}catch(e){}
})();
