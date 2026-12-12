/* Cuaderno científico · Lector de PDF mejorado (más grande, más nítido, estilo Apple).
   Se carga solo (el service worker lo agrega a la página). Aplica a todos los lectores: Archivos, Librería y Lab Meeting Prep. */
(function(){'use strict';
if(window.__ccLector)return;window.__ccLector=1;
const css=document.createElement('style');css.textContent=`
.pjs{border-radius:20px!important;overflow:hidden;background:#e8e8ed!important;border:.5px solid rgba(0,0,0,.09);box-shadow:0 1px 2px rgba(0,0,0,.06),0 14px 40px rgba(0,0,0,.12);font-family:-apple-system,BlinkMacSystemFont,"SF Pro Text","Segoe UI",Roboto,sans-serif}
[data-theme=dark] .pjs{background:#161618!important;border-color:rgba(255,255,255,.09);box-shadow:0 14px 40px rgba(0,0,0,.45)}
.pjs-bar{position:sticky;top:0;z-index:6;gap:6px!important;padding:9px 14px!important;background:rgba(251,251,253,.78)!important;-webkit-backdrop-filter:saturate(180%) blur(24px);backdrop-filter:saturate(180%) blur(24px);border-bottom:.5px solid rgba(0,0,0,.1)!important}
[data-theme=dark] .pjs-bar{background:rgba(40,40,43,.78)!important;border-color:rgba(255,255,255,.1)!important}
.pjs-bar .btn{border:0!important;border-radius:999px!important;padding:5px 13px!important;font-weight:500;background:rgba(120,120,128,.14)!important;color:inherit;transition:background .15s,transform .1s}
.pjs-bar .btn:hover{background:rgba(120,120,128,.24)!important}.pjs-bar .btn:active{transform:scale(.96)}
.pjs-bar input[type=search],.pjs-bar input[type=text]{border:0!important;border-radius:999px!important;background:rgba(120,120,128,.13)!important;padding:7px 15px!important}
.pjs-bar input[type=number]{border:0!important;border-radius:9px!important;background:rgba(120,120,128,.13)!important;text-align:center}
.pjs-scroll{padding:22px 0 36px!important;background:transparent!important;scroll-behavior:smooth}
.pjs-scroll .pgbox{margin:0 auto 20px!important;border-radius:5px;background:#fff;box-shadow:0 0 0 .5px rgba(0,0,0,.14),0 8px 26px rgba(0,0,0,.18)!important}
.pjs-scroll canvas{display:block;border-radius:5px;animation:pjsin .28s ease both}@keyframes pjsin{from{opacity:0}to{opacity:1}}
.pjs-res{background:rgba(251,251,253,.92)!important;-webkit-backdrop-filter:blur(20px);backdrop-filter:blur(20px);border-bottom:.5px solid rgba(0,0,0,.08)!important}
[data-theme=dark] .pjs-res{background:rgba(40,40,43,.92)!important}
.pjs-status{font-size:.95rem}
.ann-bar{background:rgba(251,251,253,.8)!important;-webkit-backdrop-filter:saturate(180%) blur(22px);backdrop-filter:saturate(180%) blur(22px);padding:8px 14px!important;border-bottom:.5px solid rgba(0,0,0,.08)!important}
[data-theme=dark] .ann-bar{background:rgba(40,40,43,.8)!important}
.ann-bar .btn{border-radius:999px!important;border:0!important;background:rgba(120,120,128,.13)}.ann-bar .btn.on{background:var(--accent)!important;color:#fff}
.reader{grid-template-columns:minmax(0,1fr) 300px!important;height:calc(100vh - 140px)!important;gap:16px!important}.reader .pjs{height:100%!important}
.lrd .pjs{height:calc(100vh - 150px)!important;min-height:520px}
@media (max-width:1000px){.reader{grid-template-columns:1fr!important;height:auto!important}.reader .pjs,.lrd .pjs{height:78vh!important}}
@media (prefers-reduced-motion:reduce){.pjs-scroll canvas{animation:none}.pjs-scroll{scroll-behavior:auto}}`;document.head.append(css);
try{let src=pdfJsSurface.toString(),n0=src.length;const R=(a,b)=>{if(src.includes(a))src=src.replace(a,b);else console.warn('Lector: no se pudo ajustar',a.slice(0,50))};
 R("const dpr=Math.min(2.5,window.devicePixelRatio||1)","const dpr=Math.min(3,Math.max(2,window.devicePixelRatio||1))");
 R("Math.max(220,scroller.clientWidth-20)","Math.max(220,scroller.clientWidth-30)");
 R("vp=page.getViewport({scale:cs*dpr})","vp=page.getViewport({scale:cs*Math.min(dpr,Math.sqrt(2.4e7/(v1.width*v1.height*cs*cs)))})");
 R("return{el:wrap,jump:goTo}",`const bar=wrap.querySelector('.pjs-bar');let zt=null;const zset=z=>{zoom=Math.max(.4,Math.min(5,z));zl.textContent=Math.round(zoom*100)+'%';clearTimeout(zt);zt=setTimeout(layout,150)},fitW=()=>{zoom=1;layout()},fitP=()=>{const hh=scroller.clientHeight-30;zoom=Math.max(.4,Math.min(4,hh/(baseW()*ratio)));layout()};
 const mk=(t,fn,title)=>{const b=btn(t,fn,title);return b};const pv=mk('‹',()=>goTo(+pgIn.value-1),'Página anterior'),nx=mk('›',()=>goTo(+pgIn.value+1),'Página siguiente'),fp=mk('Página',fitP,'Ajustar a la altura');bar.insertBefore(pv,bar.querySelector('input[type=number]'));bar.insertBefore(nx,bar.querySelector('.pg-n').nextSibling);bar.insertBefore(fp,bar.querySelector('input[type=search]'));
 wrap.addEventListener('wheel',e=>{if(e.ctrlKey||e.metaKey){e.preventDefault();zset(zoom*(e.deltaY<0?1.08:1/1.08))}},{passive:false});
 let pd=0,pz=1;scroller.addEventListener('touchstart',e=>{if(e.touches.length==2){pd=Math.hypot(e.touches[0].clientX-e.touches[1].clientX,e.touches[0].clientY-e.touches[1].clientY);pz=zoom}},{passive:true});scroller.addEventListener('touchmove',e=>{if(e.touches.length==2&&pd){const d=Math.hypot(e.touches[0].clientX-e.touches[1].clientX,e.touches[0].clientY-e.touches[1].clientY);zset(pz*d/pd)}},{passive:true});scroller.addEventListener('touchend',()=>{pd=0});
 wrap.tabIndex=0;wrap.style.outline='none';wrap.addEventListener('keydown',e=>{if(/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)||e.target.isContentEditable)return;if(e.key=='+'||e.key=='='){e.preventDefault();zset(zoom*1.15)}else if(e.key=='-'){e.preventDefault();zset(zoom/1.15)}else if(e.key=='0'){fitW()}else if(e.key=='PageDown'||e.key=='ArrowRight'){e.preventDefault();goTo(+pgIn.value+1)}else if(e.key=='PageUp'||e.key=='ArrowLeft'){e.preventDefault();goTo(+pgIn.value-1)}});
 return{el:wrap,jump:goTo,zoomTo:zset,fitWidth:fitW,fitPage:fitP}`);
 pdfJsSurface=(0,eval)('('+src+')');window.__ccLectorOK=src.length-n0}catch(e){console.error('Lector no aplicado',e)}
})();
