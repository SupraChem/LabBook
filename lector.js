/* Cuaderno científico · Lector de PDF moderno (estilo Apple): más grande, nítido, con barra flotante, miniaturas, modo oscuro y retoma de lectura.
   Se carga solo (el service worker lo agrega a la página). Aplica a todos los lectores: Archivos, Librería y Lab Meeting Prep. */
(function(){'use strict';
if(window.__ccLector)return;window.__ccLector=2;
const css=document.createElement('style');css.textContent=`
.pjs{position:relative;border-radius:22px!important;overflow:hidden;background:#e9e9ee!important;border:.5px solid rgba(0,0,0,.08);box-shadow:0 1px 2px rgba(0,0,0,.05),0 18px 50px rgba(0,0,0,.14);font-family:-apple-system,BlinkMacSystemFont,"SF Pro Text","Inter","Segoe UI",Roboto,sans-serif}
[data-theme=dark] .pjs{background:#151517!important;border-color:rgba(255,255,255,.08);box-shadow:0 18px 50px rgba(0,0,0,.5)}
.pjs-bar{position:sticky;top:0;z-index:6;gap:8px!important;padding:10px 16px!important;background:rgba(250,250,252,.72)!important;-webkit-backdrop-filter:saturate(200%) blur(28px);backdrop-filter:saturate(200%) blur(28px);border-bottom:.5px solid rgba(0,0,0,.08)!important}
[data-theme=dark] .pjs-bar{background:rgba(38,38,41,.72)!important;border-color:rgba(255,255,255,.08)!important}
.pjs-bar .btn{border:0!important;border-radius:999px!important;padding:6px 14px!important;font-weight:500;background:rgba(120,120,128,.14)!important;color:inherit;transition:background .15s,transform .12s}
.pjs-bar .btn:hover{background:rgba(120,120,128,.26)!important}.pjs-bar .btn:active{transform:scale(.95)}
.pjs-bar input[type=search],.pjs-bar input[type=text]{border:0!important;border-radius:999px!important;background:rgba(120,120,128,.13)!important;padding:8px 16px!important;outline:none}
.pjs-bar input[type=search]:focus{box-shadow:0 0 0 3px color-mix(in srgb,var(--accent) 35%,transparent)}
.pjs-bar input[type=number]{border:0!important;border-radius:10px!important;background:rgba(120,120,128,.13)!important;text-align:center;outline:none}
.pjs-scroll{padding:26px 0 110px!important;background:transparent!important;scroll-behavior:smooth}
.pjs-scroll .pgbox{margin:0 auto 24px!important;border-radius:6px;background:#fff;box-shadow:0 0 0 .5px rgba(0,0,0,.12),0 10px 32px rgba(0,0,0,.18)!important}
.pjs-scroll canvas{display:block;border-radius:6px;animation:pjsin .3s ease both}@keyframes pjsin{from{opacity:0;transform:translateY(4px)}to{opacity:1;transform:none}}
.pjs.dk .pjs-scroll{background:#0b0b0d!important}.pjs.dk .pgbox{background:#111;box-shadow:0 0 0 .5px rgba(255,255,255,.1),0 10px 32px rgba(0,0,0,.6)!important}.pjs.dk .pgbox canvas{filter:invert(.92) hue-rotate(180deg) contrast(.95)}
.pjs-res{background:rgba(250,250,252,.92)!important;-webkit-backdrop-filter:blur(24px);backdrop-filter:blur(24px);border-bottom:.5px solid rgba(0,0,0,.08)!important;border-radius:0 0 16px 16px}
[data-theme=dark] .pjs-res{background:rgba(38,38,41,.92)!important}
.pjs-res div{border-radius:10px;margin:2px 8px}
.ann-bar{background:rgba(250,250,252,.72)!important;-webkit-backdrop-filter:saturate(200%) blur(28px);backdrop-filter:saturate(200%) blur(28px);padding:9px 16px!important;border-bottom:.5px solid rgba(0,0,0,.08)!important}
[data-theme=dark] .ann-bar{background:rgba(38,38,41,.72)!important}
.ann-bar .btn{border-radius:999px!important;border:0!important;background:rgba(120,120,128,.14)}.ann-bar .btn.on{background:var(--accent)!important;color:#fff}
.pjs-pill{position:absolute;left:50%;bottom:20px;transform:translateX(-50%);z-index:8;display:flex;align-items:center;gap:2px;padding:6px 8px;border-radius:999px;color:#fff;background:rgba(28,28,30,.74);-webkit-backdrop-filter:saturate(180%) blur(22px);backdrop-filter:saturate(180%) blur(22px);box-shadow:0 10px 34px rgba(0,0,0,.32),0 0 0 .5px rgba(255,255,255,.12) inset;transition:opacity .25s,transform .25s;font-size:.84rem}
.pjs-pill.hide{opacity:0;pointer-events:none;transform:translateX(-50%) translateY(10px)}
.pjs-pill button{border:0;background:none;color:#fff;border-radius:999px;min-width:34px;height:34px;padding:0 10px;cursor:pointer;font-size:1rem;line-height:1;transition:background .15s}.pjs-pill button:hover{background:rgba(255,255,255,.16)}.pjs-pill button.on{background:rgba(255,255,255,.26)}
.pjs-pill .lb{min-width:50px;text-align:center;font-variant-numeric:tabular-nums;opacity:.92}.pjs-pill .sp{width:1px;height:20px;background:rgba(255,255,255,.2);margin:0 4px}
.pjs-th{position:absolute;left:0;top:56px;bottom:0;width:158px;z-index:7;overflow:auto;padding:12px 0 90px;background:rgba(250,250,252,.82);-webkit-backdrop-filter:saturate(180%) blur(24px);backdrop-filter:saturate(180%) blur(24px);border-right:.5px solid rgba(0,0,0,.08);text-align:center}
[data-theme=dark] .pjs-th{background:rgba(30,30,33,.84);border-color:rgba(255,255,255,.08)}
.pjs-thi{display:block;margin:0 auto 12px;width:122px;cursor:pointer;border-radius:6px;padding:3px;border:2px solid transparent;transition:border-color .15s}.pjs-thi.on{border-color:var(--accent)}.pjs-thi canvas{display:block;width:116px;border-radius:3px;box-shadow:0 1px 6px rgba(0,0,0,.25);background:#fff;min-height:150px}.pjs-thi span{display:block;font-size:.7rem;color:var(--muted);margin-top:3px}
.reader{grid-template-columns:minmax(0,1fr) 300px!important;height:calc(100vh - 140px)!important;gap:16px!important}.reader .pjs{height:100%!important}
.lrd .pjs{height:calc(100vh - 150px)!important;min-height:540px}
.lrd-pdf{background:transparent!important;box-shadow:none!important;border-radius:22px}
.lrd-top .btn,.lrd-tab{border-radius:999px!important}.lrd-top .btn{border:0!important;background:rgba(120,120,128,.14)}.lrd-top .btn.primary{background:var(--accent)!important;color:#fff}
.lrd-side{border-radius:22px!important;-webkit-backdrop-filter:blur(20px);backdrop-filter:blur(20px)}
@media (max-width:1000px){.reader{grid-template-columns:1fr!important;height:auto!important}.reader .pjs,.lrd .pjs{height:80vh!important}.pjs-th{width:120px}.pjs-thi{width:92px}.pjs-thi canvas{width:86px}}
@media (prefers-reduced-motion:reduce){.pjs-scroll canvas{animation:none}.pjs-scroll{scroll-behavior:auto}.pjs-pill{transition:none}}`;document.head.append(css);
/* siempre el visor propio (anotaciones, modo oscuro, miniaturas); solo se usa el nativo si lo eliges en Ajustes */
try{nativePdfOK=function(){return(S.meta&&S.meta.settings&&S.meta.settings.pdfMode)=='native'}}catch(e){}
try{let src=pdfJsSurface.toString(),n0=src.length;const R=(a,b)=>{if(src.includes(a))src=src.replace(a,b);else console.warn('Lector: no se pudo ajustar',a.slice(0,50))};
 R("const dpr=Math.min(2.5,window.devicePixelRatio||1)","const dpr=Math.min(3,Math.max(2,window.devicePixelRatio||1))");
 R("Math.max(220,scroller.clientWidth-20)","Math.max(220,scroller.clientWidth-34)");
 R("vp=page.getViewport({scale:cs*dpr})","vp=page.getViewport({scale:cs*Math.min(dpr,Math.sqrt(2.4e7/(v1.width*v1.height*cs*cs)))})");
 R("return{el:wrap,jump:goTo}",`const bar=wrap.querySelector('.pjs-bar');let zt=null;const zset=z=>{zoom=Math.max(.4,Math.min(5,z));zl.textContent=Math.round(zoom*100)+'%';clearTimeout(zt);zt=setTimeout(layout,150)},fitW=()=>{zoom=1;layout()},fitP=()=>{const hh=scroller.clientHeight-40;zoom=Math.max(.4,Math.min(4,hh/(baseW()*ratio)));layout()};
 [...bar.children].slice(0,4).forEach(e=>e.style.display='none');
 const pb=(t,fn,title)=>{const b=document.createElement('button');b.type='button';b.textContent=t;b.title=title||'';b.onclick=e=>{e.stopPropagation();fn()};return b},lab=t=>{const s=document.createElement('span');s.className='lb';s.textContent=t;return s},sp=()=>{const s=document.createElement('span');s.className='sp';return s};
 const pzl=lab('100%'),pgl=lab('– / –'),pill=document.createElement('div');pill.className='pjs-pill';
 const th=document.createElement('div');th.className='pjs-th';th.style.display='none';wrap.append(th);let thDone=false,io2=null;
 const toggleTh=()=>{const open=th.style.display=='none';th.style.display=open?'block':'none';bT.classList.toggle('on',open);if(open&&!thDone&&pdf){thDone=true;for(let i=1;i<=n;i++){const d=document.createElement('div');d.className='pjs-thi';d.dataset.p=i;d.onclick=()=>goTo(i);const sp2=document.createElement('span');sp2.textContent=i;d.append(sp2);th.append(d)}io2=new IntersectionObserver(es=>es.forEach(async e=>{if(e.isIntersecting&&!e.target.dataset.r){e.target.dataset.r='1';io2.unobserve(e.target);try{const pg=await pdf.getPage(+e.target.dataset.p),v=pg.getViewport({scale:1}),vp=pg.getViewport({scale:(120/v.width)*2}),c=document.createElement('canvas');c.width=vp.width;c.height=vp.height;await pg.render({canvasContext:c.getContext('2d'),viewport:vp}).promise;c.style.minHeight='0';e.target.prepend(c)}catch(er){}}}),{root:th});th.querySelectorAll('.pjs-thi').forEach(x=>io2.observe(x))}};
 const dkOn=()=>localStorage.getItem('cc_pdf_dark')=='1',setDk=v=>{wrap.classList.toggle('dk',v);bD.classList.toggle('on',v)};
 const bT=pb('☰',toggleTh,'Miniaturas de páginas'),bD=pb('◐',()=>{const v=!wrap.classList.contains('dk');localStorage.setItem('cc_pdf_dark',v?'1':'0');setDk(v)},'Modo oscuro del documento');
 pill.append(bT,sp(),pb('−',()=>zset(zoom/1.15),'Alejar'),pzl,pb('+',()=>zset(zoom*1.15),'Acercar'),pb('⤢',fitW,'Ajustar al ancho'),pb('▭',fitP,'Ajustar a la altura'),sp(),pb('‹',()=>goTo(+pgIn.value-1),'Página anterior'),pgl,pb('›',()=>goTo(+pgIn.value+1),'Página siguiente'),sp(),bD);wrap.append(pill);setDk(dkOn());
 new MutationObserver(()=>{pzl.textContent=zl.textContent}).observe(zl,{childList:true,characterData:true,subtree:true});
 let ht=null;const showPill=()=>{pill.classList.remove('hide');clearTimeout(ht);ht=setTimeout(()=>{if(!pill.matches(':hover'))pill.classList.add('hide')},3200)};['mousemove','touchstart','wheel','keydown'].forEach(ev=>wrap.addEventListener(ev,showPill,{passive:true}));showPill();
 let st=null;const POS='cc_pdfpos',loadPos=()=>{try{return JSON.parse(localStorage.getItem(POS)||'{}')}catch(e){return{}}};
 scroller.addEventListener('scroll',()=>{clearTimeout(st);st=setTimeout(()=>{const p=+pgIn.value||1;pgl.textContent=p+' / '+n;th.querySelectorAll('.pjs-thi').forEach(x=>x.classList.toggle('on',+x.dataset.p==p));if(n>0){const m=loadPos();m[fid]=[p,Date.now()];const ks=Object.keys(m);if(ks.length>150){ks.sort((a,b)=>m[a][1]-m[b][1]).slice(0,ks.length-150).forEach(k=>delete m[k])}localStorage.setItem(POS,JSON.stringify(m))}},180)},{passive:true});
 const t0=setInterval(()=>{if(n>0){clearInterval(t0);pgl.textContent=(+pgIn.value||1)+' / '+n;const j=window.__ccJump,sv=loadPos()[fid];if(sv&&sv[0]>1&&!(j&&j.fid==fid&&j.page>1))setTimeout(()=>{if((+pgIn.value||1)<=1)goTo(sv[0])},1200)}},250);setTimeout(()=>clearInterval(t0),20000);
 wrap.addEventListener('wheel',e=>{if(e.ctrlKey||e.metaKey){e.preventDefault();zset(zoom*(e.deltaY<0?1.08:1/1.08))}},{passive:false});
 let pd=0,pz=1;scroller.addEventListener('touchstart',e=>{if(e.touches.length==2){pd=Math.hypot(e.touches[0].clientX-e.touches[1].clientX,e.touches[0].clientY-e.touches[1].clientY);pz=zoom}},{passive:true});scroller.addEventListener('touchmove',e=>{if(e.touches.length==2&&pd){const d=Math.hypot(e.touches[0].clientX-e.touches[1].clientX,e.touches[0].clientY-e.touches[1].clientY);zset(pz*d/pd)}},{passive:true});scroller.addEventListener('touchend',()=>{pd=0});
 wrap.tabIndex=0;wrap.style.outline='none';wrap.addEventListener('keydown',e=>{if(/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)||e.target.isContentEditable)return;if(e.key=='+'||e.key=='='){e.preventDefault();zset(zoom*1.15)}else if(e.key=='-'){e.preventDefault();zset(zoom/1.15)}else if(e.key=='0'){fitW()}else if(e.key=='PageDown'||e.key=='ArrowRight'){e.preventDefault();goTo(+pgIn.value+1)}else if(e.key=='PageUp'||e.key=='ArrowLeft'){e.preventDefault();goTo(+pgIn.value-1)}else if(e.key=='t'||e.key=='T'){toggleTh()}else if(e.key=='d'||e.key=='D'){bD.click()}});
 return{el:wrap,jump:goTo,zoomTo:zset,fitWidth:fitW,fitPage:fitP}`);
 pdfJsSurface=(0,eval)('('+src+')');window.__ccLectorOK=src.length-n0}catch(e){console.error('Lector no aplicado',e)}
})();
