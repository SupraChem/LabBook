/* Cuaderno científico · lab2_fit.js — Ajuste de datos: titulaciones (K), decaimientos exponenciales y regresiones lineales (carga diferida). */
(function(){'use strict';
const L2=window.ccLab2=window.ccLab2||{};
const R=8.314462618,KBH=Math.log(1.380649e-23/6.62607015e-34);
/* ======== matemática ======== */
function parseTable(t){const rows=[];String(t||'').split(/\r?\n/).forEach(l=>{l=l.trim();if(!l||/^[#%]/.test(l))return;let c;if(/[;\t]/.test(l))c=l.split(/[;\t]+/).map(s=>s.trim().replace(',','.'));else if(/\s/.test(l))c=l.split(/\s+/).map(s=>s.replace(',','.'));else c=l.split(',').map(s=>s.trim());const v=c.map(Number);if(v.length>=2&&v.every(Number.isFinite))rows.push(v)});return rows}
function solve(A,b){const n=b.length,M=A.map((r,i)=>r.concat([b[i]]));for(let i=0;i<n;i++){let p=i;for(let r=i+1;r<n;r++)if(Math.abs(M[r][i])>Math.abs(M[p][i]))p=r;if(Math.abs(M[p][i])<1e-14)return null;[M[i],M[p]]=[M[p],M[i]];for(let r=i+1;r<n;r++){const f=M[r][i]/M[i][i];for(let c=i;c<=n;c++)M[r][c]-=f*M[i][c]}}const x=new Array(n);for(let i=n-1;i>=0;i--){let s=M[i][n];for(let c=i+1;c<n;c++)s-=M[i][c]*x[c];x[i]=s/M[i][i]}return x}
/* mínimos cuadrados lineales ponderados: X = lista de columnas, y, w (opcional) */
function lsq(X,y,w){const k=X.length,n=y.length,A=[],b=[];for(let i=0;i<k;i++){A.push(new Array(k).fill(0));b.push(0)}
 for(let r=0;r<n;r++){const wr=w?w[r]:1;for(let i=0;i<k;i++){b[i]+=wr*X[i][r]*y[r];for(let j=0;j<k;j++)A[i][j]+=wr*X[i][r]*X[j][r]}}
 const c=solve(A,b);if(!c)return null;let sse=0;const res=new Array(n);for(let r=0;r<n;r++){let m=0;for(let i=0;i<k;i++)m+=c[i]*X[i][r];res[r]=y[r]-m;sse+=(w?w[r]:1)*res[r]*res[r]}return{c,sse,res}}
function golden(f,a,b,tol){const g=(Math.sqrt(5)-1)/2;let c=b-g*(b-a),d=a+g*(b-a),fc=f(c),fd=f(d);while(Math.abs(b-a)>(tol||1e-5)){if(fc<fd){b=d;d=c;fd=fc;c=b-g*(b-a);fc=f(c)}else{a=c;c=d;fc=fd;d=a+g*(b-a);fd=f(d)}}return(a+b)/2}
function nelder(f,x0,step,iter){const n=x0.length;let P=[x0.slice()];for(let i=0;i<n;i++){const p=x0.slice();p[i]+=step;P.push(p)}let F=P.map(f);
 for(let it=0;it<(iter||400);it++){const o=F.map((v,i)=>i).sort((a,b)=>F[a]-F[b]);P=o.map(i=>P[i]);F=o.map(i=>F[i]);if(Math.abs(F[n]-F[0])<1e-12*(1+Math.abs(F[0])))break;
  const c=new Array(n).fill(0);for(let i=0;i<n;i++)for(let j=0;j<n;j++)c[j]+=P[i][j]/n;const mv=(a,t)=>c.map((v,j)=>v+t*(a[j]-v)),xr=mv(P[n],-1),fr=f(xr);
  if(fr<F[0]){const xe=mv(P[n],-2),fe=f(xe);if(fe<fr){P[n]=xe;F[n]=fe}else{P[n]=xr;F[n]=fr}}else if(fr<F[n-1]){P[n]=xr;F[n]=fr}else{const xc=fr<F[n]?mv(P[n],-.5):mv(P[n],.5),fc=f(xc);if(fc<Math.min(fr,F[n])){P[n]=xc;F[n]=fc}else{for(let i=1;i<=n;i++){P[i]=P[0].map((v,j)=>v+.5*(P[i][j]-v));F[i]=f(P[i])}}}}
 let b=0;for(let i=1;i<=n;i++)if(F[i]<F[b])b=i;return{x:P[b],f:F[b]}}
/* equilibrios de unión */
function f11(H0,G0,K){const s=H0+G0+1/K;const hg=2*H0*G0/(s+Math.sqrt(Math.max(s*s-4*H0*G0,0)));return[hg/H0]}
function f12(H0,G0,K1,K2){let lo=0,hi=G0;const F=g=>{const d=1+K1*g+K1*K2*g*g;return g+H0*(K1*g+2*K1*K2*g*g)/d-G0};for(let i=0;i<70;i++){const m=(lo+hi)/2;if(F(m)>0)hi=m;else lo=m}const g=(lo+hi)/2,d=1+K1*g+K1*K2*g*g;return[K1*g/d,K1*K2*g*g/d]}
/* ajuste global: cada columna de señal comparte K, con a + b1·f1 (+ b2·f2) lineales */
function evalK(model,D,p){const F=D.G.map(g=>model==1?f11(D.H0,g,Math.pow(10,p[0])):f12(D.H0,g,Math.pow(10,p[0]),Math.pow(10,p[1])));let sse=0;const fits=[];
 for(const y of D.Y){const X=[D.G.map(()=>1)];for(let j=0;j<(model==1?1:2);j++)X.push(F.map(f=>f[j]));const r=lsq(X,y);if(!r)return{sse:Infinity};sse+=r.sse;fits.push(r)}return{sse,fits,F}}
function fitModel(model,D,start){const obj=p=>{const e=evalK(model,D,p);return isFinite(e.sse)?e.sse:1e300};
 if(model==1){let bi=-1,bv=Infinity;for(let l=-1;l<=9.01;l+=.25){const v=obj([l]);if(v<bv){bv=v;bi=l}}const l=golden(l_=>obj([l_]),bi-.5,bi+.5,1e-6);return{p:[l],e:evalK(1,D,[l])}}
 let best=null;const s0=start!==undefined?start:1,starts=[[s0,s0-1],[s0,s0],[s0-1,s0],[s0,s0-2],[s0+1,s0-1]];for(const s of starts){const r=nelder(obj,s,.7,500);if(!best||r.f<best.f)best=r}return{p:best.x,e:evalK(2,D,best.x)}}
function bootstrap(model,D,fit,B){const out=[],n=D.G.length;for(let b=0;b<B;b++){const Y=D.Y.map((y,c)=>{const res=fit.e.fits[c].res,yh=y.map((v,i)=>v-res[i]);return yh.map(v=>v+res[Math.floor(Math.random()*n)])});const D2={H0:D.H0,G:D.G,Y};let r;if(model==1){const obj=l=>{const e=evalK(1,D2,[l]);return isFinite(e.sse)?e.sse:1e300};const c=fit.p[0],l=golden(obj,c-2,c+2,1e-4);r=[l]}else{const obj=p=>{const e=evalK(2,D2,p);return isFinite(e.sse)?e.sse:1e300};r=nelder(obj,fit.p,.3,150).x}out.push(r)}return out}
const pct=(a,q)=>{const s=a.slice().sort((x,y)=>x-y);return s[Math.min(s.length-1,Math.max(0,Math.round(q*(s.length-1))))]};
/* decaimientos */
function fitDecay(t,I,N,opt){opt=opt||{};const k=[],y=[];for(let i=0;i<t.length;i++)if(t[i]>=opt.t0&&isFinite(I[i])){k.push(t[i]-opt.t0);y.push(I[i])}const n=y.length;if(n<N*2+3)return null;const w=opt.poisson?y.map(v=>1/Math.max(v,1)):null;
 const ev=taus=>{const X=taus.map(tc=>k.map(x=>Math.exp(-x/tc)));if(opt.bg)X.push(k.map(()=>1));let r=lsq(X,y,w);if(!r)return null;let act=taus.map((_,i)=>i);
  for(let g=0;g<5&&r&&act.length;g++){const neg=act.filter((i,j)=>r.c[j]<0);if(!neg.length)break;act=act.filter(i=>!neg.includes(i));const X2=act.map(i=>X[i]);if(opt.bg)X2.push(X[X.length-1]);r=X2.length?lsq(X2,y,w):null}
  if(!r)return null;const amp=taus.map(()=>0);act.forEach((i,j)=>{amp[i]=r.c[j]});return{r,amp,bg:opt.bg?r.c[act.length]:0,taus}};
 const span=k[n-1]-k[0]||1,lt=Math.log(span/4),obj=p=>{const e=ev(p.map(Math.exp));return e?e.r.sse:1e300};
 let best=null;const starts=N==1?[[lt],[lt-1],[lt+1]]:N==2?[[lt-1.5,lt],[lt-2,lt-.5],[lt-1,lt+.5]]:[[lt-2,lt-1,lt],[lt-2.5,lt-1,lt+.3]];
 for(const s of starts){const r=nelder(obj,s,.5,600);if(!best||r.f<best.f)best=r}
 const taus=best.x.map(Math.exp),e=ev(taus);if(!e)return null;const kp=N+(opt.bg?1:0)+e.amp.filter(a=>a>0).length,dof=Math.max(1,n-kp);
 return{taus,amp:e.amp,bg:e.bg,chi2:e.r.sse/dof,res:e.r.res,k,y,n,w}}
/* regresión lineal con incertidumbres */
const T975=[0,12.706,4.303,3.182,2.776,2.571,2.447,2.365,2.306,2.262,2.228,2.201,2.179,2.160,2.145,2.131,2.120,2.110,2.101,2.093,2.086,2.080,2.074,2.069,2.064,2.060,2.056,2.052,2.048,2.045,2.042];
const tq=df=>df<1?NaN:df<=30?T975[df]:df<=60?2.0:1.96;
function linreg(x,y){const n=x.length;if(n<2)return null;const mx=x.reduce((s,v)=>s+v,0)/n,my=y.reduce((s,v)=>s+v,0)/n;let sxx=0,sxy=0,syy=0;for(let i=0;i<n;i++){sxx+=(x[i]-mx)**2;sxy+=(x[i]-mx)*(y[i]-my);syy+=(y[i]-my)**2}if(!sxx)return null;const m=sxy/sxx,b=my-m*mx;let sse=0;const res=y.map((v,i)=>{const r=v-(m+0)*0-(m*x[i]+b);sse+=r*r;return r});const df=n-2,s2=df>0?sse/df:NaN,sm=Math.sqrt(s2/sxx),sb=Math.sqrt(s2*(1/n+mx*mx/sxx));return{m,b,sm,sb,r2:syy?1-sse/syy:1,n,df,res,t:tq(df),sd:Math.sqrt(s2)}}
L2.fitMath={parseTable,solve,lsq,golden,nelder,f11,f12,fitModel,evalK,bootstrap,fitDecay,linreg,pct};
/* ======== gráficos SVG ======== */
const nice=v=>Math.abs(v)>=1e4||(Math.abs(v)<1e-2&&v!==0)?v.toExponential(1):(+v.toPrecision(3)).toString();
function plot(o){const W=o.w||560,Hh=o.h||300,m={l:58,r:14,t:12,b:40};const xs=[],ys=[];o.s.forEach(s=>s.x.forEach((v,i)=>{xs.push(v);ys.push(s.y[i])}));if(!xs.length)return'';
 let x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);if(x0==x1){x0-=1;x1+=1}if(y0==y1){y0-=1;y1+=1}const py=(y1-y0)*.08;y0-=py;y1+=py;
 const X=v=>m.l+(v-x0)/(x1-x0)*(W-m.l-m.r),Y=v=>Hh-m.b-(v-y0)/(y1-y0)*(Hh-m.t-m.b);let s=`<svg viewBox="0 0 ${W} ${Hh}" xmlns="http://www.w3.org/2000/svg" font-family="sans-serif" font-size="11"><rect width="100%" height="100%" fill="#fff"/>`;
 for(let i=0;i<=5;i++){const yv=y0+(y1-y0)*i/5,xv=x0+(x1-x0)*i/5;s+=`<line x1="${m.l}" x2="${W-m.r}" y1="${Y(yv)}" y2="${Y(yv)}" stroke="#ececf0"/><text x="${m.l-5}" y="${Y(yv)+4}" text-anchor="end" fill="#555">${nice(yv)}</text><text x="${X(xv)}" y="${Hh-m.b+14}" text-anchor="middle" fill="#555">${nice(xv)}</text>`}
 if(y0<0&&y1>0)s+=`<line x1="${m.l}" x2="${W-m.r}" y1="${Y(0)}" y2="${Y(0)}" stroke="#999" stroke-dasharray="4 3"/>`;
 s+=`<rect x="${m.l}" y="${m.t}" width="${W-m.l-m.r}" height="${Hh-m.t-m.b}" fill="none" stroke="#999"/><text x="${(W+m.l)/2}" y="${Hh-4}" text-anchor="middle" fill="#333">${o.xl||''}</text><text transform="translate(12 ${Hh/2}) rotate(-90)" text-anchor="middle" fill="#333">${o.yl||''}</text>`;
 o.s.forEach(q=>{if(q.line){const pts=q.x.map((v,i)=>X(v).toFixed(1)+','+Y(q.y[i]).toFixed(1)).join(' ');s+=`<polyline points="${pts}" fill="none" stroke="${q.c}" stroke-width="1.8"/>`}else q.x.forEach((v,i)=>{s+=`<circle cx="${X(v)}" cy="${Y(q.y[i])}" r="${q.r||3}" fill="${q.c}" fill-opacity=".8"/>`})});return s+'</svg>'}
const PAL=['#007aff','#ff3b30','#34c759','#ff9500','#af52de'];
/* ======== interfaz ======== */
const css=document.createElement('style');css.textContent=`.ft-w{display:grid;grid-template-columns:minmax(260px,380px) minmax(0,1fr);gap:14px}.ft-in{display:flex;flex-direction:column;gap:8px}.ft-in textarea{width:100%;font-family:ui-monospace,Menlo,monospace;font-size:.82rem}.ft-in label{display:flex;flex-direction:column;gap:2px;font-size:.78rem;color:var(--muted)}.ft-r{background:var(--panel);border-radius:14px;box-shadow:var(--shadow);padding:12px 14px;line-height:1.55;font-size:.9rem}.ft-r table{border-collapse:collapse;font-size:.84rem}.ft-r td,.ft-r th{padding:3px 10px;border-bottom:.5px solid var(--line);text-align:left}.ft-ch{background:#fff;border-radius:12px;box-shadow:var(--shadow);padding:6px;margin-top:10px;overflow:auto}.ft-ch svg{max-width:100%;height:auto;display:block}.ft-2{display:grid;grid-template-columns:1fr 1fr;gap:6px}.ft-warn{color:var(--warn)}.ft-bad{color:var(--bad)}@media(max-width:900px){.ft-w{grid-template-columns:1fr}}`;document.head.append(css);
const LS='cc_fit';let ST={};try{ST=JSON.parse(localStorage.getItem(LS)||'{}')}catch(e){}const sv=()=>{try{localStorage.setItem(LS,JSON.stringify(ST))}catch(e){}};
let TAB=ST.tab||'k';
const fmt=v=>!isFinite(v)?'—':(Math.abs(v)>=1e5||(Math.abs(v)<1e-3&&v!==0)?v.toExponential(3):(+v.toPrecision(4)).toString());
const SAMPLE_K='# [G]0 (mM)   señal 1   señal 2\n0      7.500  7.200\n0.05   7.480  7.185\n0.10   7.455  7.168\n0.20   7.415  7.141\n0.40   7.350  7.098\n0.80   7.265  7.040\n1.60   7.170  6.977\n3.20   7.085  6.920\n6.40   7.030  6.883';
function out(root,res,svgs,title){const box=h('div');box.append(res);svgs.forEach(s=>{const c=h('div',{class:'ft-ch'});c.innerHTML=s;box.append(c)});
 box.append(h('div',{class:'tools'},h('button',{class:'btn sm',onclick:()=>{navigator.clipboard.writeText(res.innerText);toast('Resultado copiado')}},'Copiar resumen'),
  svgs[0]?h('button',{class:'btn sm',onclick:()=>dlBlob('ajuste.svg',svgs[0],'image/svg+xml')},'Descargar gráfico (SVG)'):'',
  h('button',{class:'btn sm',onclick:()=>{const p=newPage(null,'blank',title+' · '+today());p.icon='📉';p.blocks=[B('text',{html:'<h2>'+title+'</h2>'+res.innerHTML+svgs.map(s=>'<div>'+s+'</div>').join('')})];DB.put('pages',p);go(p.id)}},'Crear página con el resultado')));return box}
/* ---------- pestaña K ---------- */
function tabK(host){const v=ST.k||(ST.k={model:'1',h0:'0.1',gu:'1e-3',data:SAMPLE_K,boot:'1'});
 const ta=h('textarea',{rows:12});ta.value=v.data;ta.oninput=()=>{v.data=ta.value;sv()};
 const h0=h('input',{type:'text',value:v.h0,oninput:e=>{v.h0=e.target.value;sv()}}),gu=h('select',{onchange:e=>{v.gu=e.target.value;sv()}},[['1','M'],['1e-3','mM'],['1e-6','µM'],['1e-9','nM']].map(o=>h('option',{value:o[0]},o[1]))),hu=h('select',{onchange:e=>{v.hu=e.target.value;sv()}},[['1','M'],['1e-3','mM'],['1e-6','µM'],['1e-9','nM']].map(o=>h('option',{value:o[0]},o[1]))),md=h('select',{onchange:e=>{v.model=e.target.value;sv()}},h('option',{value:'1'},'1:1 (H + G ⇌ HG)'),h('option',{value:'2'},'1:2 secuencial (HG y HG₂)')),bt=h('input',{type:'checkbox',onchange:e=>{v.boot=e.target.checked?'1':'0';sv()}});
 gu.value=v.gu;hu.value=v.hu||'1e-3';bt.checked=v.boot!=='0';const res=h('div',{class:'ft-r'},'Pega los datos y pulsa «Ajustar».'),box=h('div');
 const run=()=>{const rows=parseTable(ta.value);if(rows.length<4){res.innerHTML='Se necesitan al menos 4 filas (columna 1 = [G]₀, columnas siguientes = señales).';return}
  const gm=+gu.value,H0=parseFloat(String(h0.value).replace(',','.'))*(+hu.value);if(!(H0>0)){res.textContent='Indica [H]₀ (> 0).';return}
  const nc=rows[0].length-1,G=rows.map(r=>r[0]*gm),Y=[];for(let c=1;c<=nc;c++)Y.push(rows.map(r=>r[c]));const D={H0,G,Y},model=+md.value;
  const t0=performance.now();const fit=fitModel(model,D,Math.log10(1/H0)),e=fit.e;if(!isFinite(e.sse)){res.textContent='No se pudo ajustar (revisa los datos).';return}
  const n=G.length*nc,np=(model==1?1:2)+nc*(model==1?2:3),sd=Math.sqrt(e.sse/Math.max(1,n-np)),aic=n*Math.log(e.sse/n+1e-300)+2*np;
  const K=Math.pow(10,fit.p[0]);let html='';
  let ci=null,ci2=null;if(bt.checked){const B_=model==1?300:60,bs=bootstrap(model,D,fit,B_);ci=[pct(bs.map(r=>r[0]),.025),pct(bs.map(r=>r[0]),.975)];if(model==2)ci2=[pct(bs.map(r=>r[1]),.025),pct(bs.map(r=>r[1]),.975)]}
  const kf=(l,c)=>fmt(Math.pow(10,l))+(c?' (IC95 % '+fmt(Math.pow(10,c[0]))+' – '+fmt(Math.pow(10,c[1]))+')':'')+' M⁻¹';
  html+=model==1?`<b>K = ${kf(fit.p[0],ci)}</b><br>ΔG = ${fmt(-R*298.15*Math.log(K)/1000)} kJ/mol (298 K) · log K = ${fmt(fit.p[0])}`:`<b>K₁ = ${kf(fit.p[0],ci)}</b><br><b>K₂ = ${kf(fit.p[1],ci2)}</b><br>α = 4K₂/K₁ = ${fmt(4*Math.pow(10,fit.p[1]-fit.p[0]))}`;
  html+=`<br>Desviación de los residuos (SE<sub>y</sub>) = ${fmt(sd)} · n = ${n} puntos · ${nc} señal(es) global(es)`;
  const fmax=Math.max(...e.F.map(f=>f.reduce((s,x)=>s+x,0)));html+=`<br>Fracción máxima de receptor unido en la titulación = ${fmt(fmax*100)} %`;
  const warn=[];if(fmax<0.5)warn.push('No llegaste al 50 % de saturación: K queda poco definida; amplía el intervalo de [G]₀.');if(K*H0<0.1)warn.push('K·[H]₀ < 0,1: unión muy débil para esta concentración de receptor.');if(K*H0>100)warn.push('K·[H]₀ > 100: unión muy fuerte; usa menor [H]₀ o una titulación de competencia.');if(model==1&&ci&&ci[1]-ci[0]>2)warn.push('El intervalo de confianza abarca más de dos décadas de K.');
  if(warn.length)html+='<br><span class="ft-warn">⚠ '+warn.join('<br>⚠ ')+'</span>';
  html+='<table style="margin-top:8px"><tr><th>Señal</th><th>y(H libre)</th>'+(model==1?'<th>Δy (HG)</th>':'<th>Δy (HG)</th><th>Δy (HG₂)</th>')+'</tr>'+e.fits.map((r,i)=>'<tr><td>'+(i+1)+'</td>'+r.c.map(c=>'<td>'+fmt(c)+'</td>').join('')+'</tr>').join('')+'</table>';
  if(model==2){const f1=fitModel(1,D),n1=(1)+nc*2,a1=n*Math.log(f1.e.sse/n+1e-300)+2*n1;html+=`<br>Comparación (AIC): 1:2 = ${fmt(aic)} · 1:1 = ${fmt(a1)} → ${aic<a1-2?'<b>el modelo 1:2 mejora el ajuste</b>':'<b>no hay evidencia suficiente para 1:2; usa 1:1</b>'}`}
  else{const f2=fitModel(2,D,fit.p[0]),a2=n*Math.log(f2.e.sse/n+1e-300)+2*(2+nc*3);html+=`<br>Comprobación 1:2 (AIC): 1:1 = ${fmt(aic)} · 1:2 = ${fmt(a2)} → ${a2<aic-2?'<span class="ft-warn">el modelo 1:2 ajusta mejor: considera estequiometría distinta</span>':'1:1 es suficiente'}`}
  html+=`<br><span style="color:var(--muted);font-size:.78rem">Ajuste no lineal del modelo exacto con análisis global (y = y₀ + Σ Δyᵢ·fracciónᵢ, parámetros lineales por proyección). ${Math.round(performance.now()-t0)} ms.</span>`;
  res.innerHTML=html;
  const gx=G.map(g=>g/gm),gmax=Math.max(...gx),curve=[],fx=[];for(let i=0;i<=80;i++){const g=gmax*i/80;fx.push(g)}
  const s1=[];Y.forEach((y,c)=>{s1.push({x:gx,y,c:PAL[c%5]});const r=e.fits[c],fy=fx.map(g=>{const F=model==1?f11(H0,g*gm,K):f12(H0,g*gm,Math.pow(10,fit.p[0]),Math.pow(10,fit.p[1]));return r.c.reduce((s,cc,j)=>s+cc*(j==0?1:F[j-1]),0)});s1.push({x:fx,y:fy,c:PAL[c%5],line:1})});
  const s2=e.fits.map((r,c)=>({x:gx,y:r.res,c:PAL[c%5],r:3.5}));
  const uni=gu.options[gu.selectedIndex].text;box.innerHTML='';box.append(out(box,res,[plot({s:s1,xl:'[G]₀ ('+uni+')',yl:'señal'}),plot({s:s2,xl:'[G]₀ ('+uni+')',yl:'residuos',h:200})],'Ajuste de titulación'))};
 box.append(res);
 host.append(h('div',{class:'ft-w'},h('div',{class:'ft-in'},h('label',{},'Datos (columna 1 = [G]₀; columnas siguientes = señales; admite tabulador, espacios, «;» y decimales con coma)',ta),h('div',{class:'ft-2'},h('label',{},'[H]₀ (constante)',h0),h('label',{},'Unidad de [H]₀',hu),h('label',{},'Unidad de [G]₀',gu),h('label',{},'Modelo',md)),h('label',{style:'flex-direction:row;align-items:center;gap:6px'},bt,'Intervalo de confianza por bootstrap (más lento)'),h('div',{class:'tools'},h('button',{class:'btn primary',onclick:run},'Ajustar'),h('button',{class:'btn',onclick:()=>{ta.value=SAMPLE_K;v.data=SAMPLE_K;sv()}},'Datos de ejemplo')),h('div',{style:'font-size:.76rem;color:var(--muted)'},'La señal debe ser la del receptor (δ de RMN, absorbancia o intensidad). Si la especie observada es el huésped, invierte los papeles de H y G antes de ajustar.')),box))}
/* ---------- pestaña decaimientos ---------- */
const SAMPLE_D=(()=>{let s='# t (ns)  cuentas\n';let seed=7;const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647};for(let t=0;t<=40;t+=1){const y=5000*Math.exp(-t/3.2)+800*Math.exp(-t/12)+20;s+=t+'\t'+Math.round(y+(rnd()-.5)*2*Math.sqrt(y))+'\n'}return s})();
function tabD(host){const v=ST.d||(ST.d={n:'2',t0:'0',bg:'1',po:'1',data:SAMPLE_D});
 const ta=h('textarea',{rows:12});ta.value=v.data;ta.oninput=()=>{v.data=ta.value;sv()};
 const n=h('select',{onchange:e=>{v.n=e.target.value;sv()}},['1','2','3'].map(x=>h('option',{value:x},x+' exponencial'+(x>1?'es':'')))),t0=h('input',{type:'text',value:v.t0,oninput:e=>{v.t0=e.target.value;sv()}}),bg=h('input',{type:'checkbox',onchange:e=>{v.bg=e.target.checked?'1':'0';sv()}}),po=h('input',{type:'checkbox',onchange:e=>{v.po=e.target.checked?'1':'0';sv()}});n.value=v.n;bg.checked=v.bg!=='0';po.checked=v.po!=='0';
 const res=h('div',{class:'ft-r'},'Pega t y señal (por ejemplo, el histograma de TCSPC) y pulsa «Ajustar».'),box=h('div');
 const run=()=>{const rows=parseTable(ta.value);if(rows.length<8){res.textContent='Se necesitan al menos 8 puntos.';return}const t=rows.map(r=>r[0]),I=rows.map(r=>r[1]),N=+n.value;let st=parseFloat(String(t0.value).replace(',','.'));if(!isFinite(st))st=t[I.indexOf(Math.max(...I))];
  const r=fitDecay(t,I,N,{t0:st,bg:bg.checked,poisson:po.checked});if(!r){res.textContent='No se pudo ajustar: reduce el número de exponenciales o amplía la ventana.';return}
  const ord=r.taus.map((x,i)=>i).sort((a,b)=>r.taus[a]-r.taus[b]),sa=ord.reduce((s,i)=>s+r.amp[i],0),sat=ord.reduce((s,i)=>s+r.amp[i]*r.taus[i],0),sat2=ord.reduce((s,i)=>s+r.amp[i]*r.taus[i]**2,0);
  let html='<table><tr><th>i</th><th>τ</th><th>amplitud</th><th>% intensidad</th></tr>'+ord.map((i,j)=>`<tr><td>${j+1}</td><td>${fmt(r.taus[i])}</td><td>${fmt(r.amp[i])}</td><td>${fmt(sat?r.amp[i]*r.taus[i]/sat*100:NaN)}</td></tr>`).join('')+'</table>';
  html+=`τ<sub>amp</sub> = <b>${fmt(sa?sat/sa:NaN)}</b> · τ<sub>int</sub> = <b>${fmt(sat?sat2/sat:NaN)}</b>${bg.checked?' · fondo = '+fmt(r.bg):''}<br>χ² reducido = <b>${fmt(r.chi2)}</b> (≈ 1 con pesos de Poisson y un modelo adecuado) · ${r.n} puntos desde t₀ = ${fmt(st)}`;
  if(po.checked&&r.chi2>1.5)html+='<br><span class="ft-warn">⚠ χ² alto: prueba otro número de exponenciales, revisa t₀ o el fondo.</span>';if(r.amp.some(a=>a===0))html+='<br><span class="ft-warn">⚠ Una amplitud se anuló (no negativa): sobra una exponencial.</span>';
  html+='<br><span style="color:var(--muted);font-size:.78rem">Ajuste de la cola sin deconvolución de la IRF: válido cuando τ es mucho mayor que el ancho de la IRF y t₀ está después del pulso. Para componentes cercanos a la IRF usa reconvolución en el software del equipo.</span>';res.innerHTML=html;
  const fx=r.k.map(k=>k+st),fy=r.k.map((k,i)=>r.bg+r.taus.reduce((s,tc,j)=>s+r.amp[j]*Math.exp(-k/tc),0)),wr=r.res.map((x,i)=>r.w?x*Math.sqrt(r.w[i]):x);
  box.innerHTML='';box.append(out(box,res,[plot({s:[{x:fx,y:r.y.map(Math.log10).map(x=>isFinite(x)?x:0),c:'#8e8e93',r:2.5},{x:fx,y:fy.map(y=>y>0?Math.log10(y):0),c:'#ff3b30',line:1}],xl:'t',yl:'log₁₀(señal)'}),plot({s:[{x:fx,y:wr,c:'#007aff',r:2.5}],xl:'t',yl:'residuos ponderados',h:190})],'Ajuste de decaimiento'))};
 box.append(res);host.append(h('div',{class:'ft-w'},h('div',{class:'ft-in'},h('label',{},'Datos (t, señal)',ta),h('div',{class:'ft-2'},h('label',{},'Número de exponenciales',n),h('label',{},'t₀ de inicio del ajuste (vacío = máximo)',t0)),h('label',{style:'flex-direction:row;align-items:center;gap:6px'},bg,'Ajustar fondo constante'),h('label',{style:'flex-direction:row;align-items:center;gap:6px'},po,'Pesos de Poisson (σ² = señal)'),h('div',{class:'tools'},h('button',{class:'btn primary',onclick:run},'Ajustar'),h('button',{class:'btn',onclick:()=>{ta.value=SAMPLE_D;v.data=SAMPLE_D;sv()}},'Datos de ejemplo'))),box))}
/* ---------- pestaña regresión ---------- */
const PRE={lin:{n:'Lineal simple (y frente a x)',xl:'x',yl:'y',tx:x=>x,ty:y=>y,out:r=>`y = (${fmt(r.m)} ± ${fmt(r.t*r.sm)})·x + (${fmt(r.b)} ± ${fmt(r.t*r.sb)})`},
 sv:{n:'Stern–Volmer (x = [Q], y = I₀/I)',xl:'[Q]',yl:'I₀/I',tx:x=>x,ty:y=>y,out:r=>`K_SV = ${fmt(r.m)} ± ${fmt(r.t*r.sm)} (unidad de 1/[Q]) · ordenada = ${fmt(r.b)} (debería ser 1)`},
 beer:{n:'Beer–Lambert (x = c en M, y = A)',xl:'c (M)',yl:'A',tx:x=>x,ty:y=>y,out:r=>`ε·l = ${fmt(r.m)} ± ${fmt(r.t*r.sm)} M⁻¹ (ε en M⁻¹cm⁻¹ si l = 1 cm) · ordenada = ${fmt(r.b)}`},
 arr:{n:'Arrhenius (x = T en K, y = k)',xl:'1/T (K⁻¹)',yl:'ln k',tx:x=>1/x,ty:y=>Math.log(y),out:r=>`E<sub>a</sub> = ${fmt(-r.m*R/1000)} ± ${fmt(r.t*r.sm*R/1000)} kJ/mol · A = ${fmt(Math.exp(r.b))}`},
 eyr:{n:'Eyring (x = T en K, y = k)',xl:'1/T (K⁻¹)',yl:'ln(k/T)',tx:x=>1/x,ty:(y,x)=>Math.log(y/x),out:r=>`ΔH‡ = ${fmt(-r.m*R/1000)} ± ${fmt(r.t*r.sm*R/1000)} kJ/mol · ΔS‡ = ${fmt(R*(r.b-KBH))} ± ${fmt(r.t*r.sb*R)} J/(mol·K)`},
 vh:{n:"van 't Hoff (x = T en K, y = K)",xl:'1/T (K⁻¹)',yl:'ln K',tx:x=>1/x,ty:y=>Math.log(y),out:r=>`ΔH = ${fmt(-r.m*R/1000)} ± ${fmt(r.t*r.sm*R/1000)} kJ/mol · ΔS = ${fmt(r.b*R)} ± ${fmt(r.t*r.sb*R)} J/(mol·K)`},
 gui:{n:'Guinier (x = q² , y = I)',xl:'q²',yl:'ln I',tx:x=>x,ty:y=>Math.log(y),out:r=>r.m<0?`R<sub>g</sub> = ${fmt(Math.sqrt(-3*r.m))} (unidad de 1/q) · R esfera = ${fmt(Math.sqrt(-3*r.m)*Math.sqrt(5/3))}`:'La pendiente debe ser negativa.'}};
function tabL(host){const v=ST.l||(ST.l={p:'sv',data:'0 1\n0.005 1.5\n0.010 2.0\n0.015 2.5\n0.020 3.0'});const ta=h('textarea',{rows:10});ta.value=v.data;ta.oninput=()=>{v.data=ta.value;sv()};
 const p=h('select',{onchange:e=>{v.p=e.target.value;sv()}},Object.entries(PRE).map(([k,o])=>h('option',{value:k},o.n)));p.value=v.p;const res=h('div',{class:'ft-r'},'Pega x e y y pulsa «Ajustar».'),box=h('div');
 const run=()=>{const P=PRE[p.value],rows=parseTable(ta.value).filter(r=>{const x=P.tx(r[0]),y=P.ty(r[1],r[0]);return isFinite(x)&&isFinite(y)});if(rows.length<3){res.textContent='Se necesitan al menos 3 puntos válidos (log y 1/T requieren valores positivos).';return}
  const X=rows.map(r=>P.tx(r[0])),Y=rows.map(r=>P.ty(r[1],r[0])),r=linreg(X,Y);if(!r){res.textContent='No se pudo ajustar.';return}
  res.innerHTML=`${P.out(r)}<br>R² = <b>${fmt(r.r2)}</b> · desviación de los residuos = ${fmt(r.sd)} · n = ${r.n}${r.df<1?'<br><span class="ft-warn">⚠ Sin grados de libertad: no hay incertidumbres.</span>':''}<br><span style="color:var(--muted);font-size:.78rem">Incertidumbres = intervalo de confianza del 95 % (t de Student, ${r.df} g.l.).</span>`;
  const x0=Math.min(...X),x1=Math.max(...X);box.innerHTML='';box.append(out(box,res,[plot({s:[{x:X,y:Y,c:'#007aff'},{x:[x0,x1],y:[r.m*x0+r.b,r.m*x1+r.b],c:'#ff3b30',line:1}],xl:P.xl,yl:P.yl}),plot({s:[{x:X,y:r.res,c:'#007aff'}],xl:P.xl,yl:'residuos',h:180})],'Regresión: '+P.n))};
 box.append(res);host.append(h('div',{class:'ft-w'},h('div',{class:'ft-in'},h('label',{},'Datos (x, y)',ta),h('label',{},'Tipo de ajuste',p),h('div',{class:'tools'},h('button',{class:'btn primary',onclick:run},'Ajustar'))),box))}
function render(root){root.append(h('div',{class:'vt'},h('h1',{},'Ajuste de datos'),h('div',{class:'sub'},'Titulaciones con análisis global e intervalos de confianza, decaimientos exponenciales y regresiones con incertidumbres. Todo se calcula en tu dispositivo.')));
 const tabs=[['k','Constante de asociación (K)'],['d','Decaimientos'],['l','Regresión lineal y termodinámica']],body=h('div');
 const seg=h('div',{class:'seg',style:'margin:8px 0'},tabs.map(([k,l])=>h('button',{class:TAB==k?'on':'',onclick:()=>{TAB=k;ST.tab=k;sv();renderAll()}},l)));root.append(seg,body);({k:tabK,d:tabD,l:tabL})[TAB](body)}
L2.fit={render};
})();
