/* Cuaderno científico · lab2_figcore.js — Núcleo de «Figuras»: procesado de datos, picos, ajustes, estadística, color y SVG de publicación (sin DOM). */
(function(){'use strict';
const L2=window.ccLab2=window.ccLab2||{};const K=L2.figc={};
const fin=Number.isFinite;
/* ======== datos ======== */
K.parse=function(text){const L=String(text||'').split(/\r?\n/).map(l=>l.trim()).filter(l=>l&&!/^[#%]/.test(l));if(!L.length)return null;
 const split=l=>{let c;if(/[;\t]/.test(l))c=l.split(/[;\t]/).map(s=>s.trim().replace(',','.'));else if(/\s/.test(l))c=l.split(/\s+/).map(s=>s.replace(',','.'));else c=l.split(',').map(s=>s.trim());return c};
 let names=null,rows=[];const first=split(L[0]);if(first.some(t=>t!==''&&!fin(Number(t)))){names=first;L.shift()}
 L.forEach(l=>{const c=split(l).map(t=>t===''?NaN:Number(t));if(c.length>=2&&fin(c[0]))rows.push(c)});if(rows.length<2)return null;
 const nc=Math.max(...rows.map(r=>r.length))-1,D={x:rows.map(r=>r[0]),xn:names?names[0]:'x',cols:[]};
 for(let j=1;j<=nc;j++)D.cols.push({n:(names&&names[j])||('Serie '+j),y:rows.map(r=>r[j]===undefined?NaN:r[j])});return D};
const clone=D=>({x:D.x.slice(),xn:D.xn,cols:D.cols.map(c=>({n:c.n,y:c.y.slice()}))});K.clone=clone;
function solve(A,b){const n=b.length,M=A.map((r,i)=>r.concat([b[i]]));for(let i=0;i<n;i++){let p=i;for(let r=i+1;r<n;r++)if(Math.abs(M[r][i])>Math.abs(M[p][i]))p=r;if(Math.abs(M[p][i])<1e-13)return null;[M[i],M[p]]=[M[p],M[i]];for(let r=i+1;r<n;r++){const f=M[r][i]/M[i][i];for(let c=i;c<=n;c++)M[r][c]-=f*M[i][c]}}const x=new Array(n);for(let i=n-1;i>=0;i--){let s=M[i][n];for(let c=i+1;c<n;c++)s-=M[i][c]*x[c];x[i]=s/M[i][i]}return x}
/* regresión polinómica local (Savitzky–Golay generalizado, admite x no uniforme y bordes) */
function locpoly(x,y,win,ord,der){const n=x.length,h=Math.max(1,(win-1)>>1),out=new Array(n);der=der||0;
 for(let i=0;i<n;i++){if(!fin(y[i])){out[i]=NaN;continue}const a=Math.max(0,i-h),b=Math.min(n-1,i+h),s=(x[b]-x[a])/2||1,m=Math.min(ord,b-a)+1,A=[],v=new Array(m).fill(0);for(let p=0;p<m;p++)A.push(new Array(m).fill(0));
  for(let j=a;j<=b;j++){if(!fin(y[j]))continue;const t=(x[j]-x[i])/s,pw=[1];for(let k=1;k<2*m;k++)pw.push(pw[k-1]*t);for(let p=0;p<m;p++){v[p]+=pw[p]*y[j];for(let q=0;q<m;q++)A[p][q]+=pw[p+q]}}
  const c=solve(A,v);if(!c){out[i]=y[i];continue}out[i]=der==0?c[0]:der==1?(m>1?c[1]/s:0):(m>2?2*c[2]/(s*s):0)}return out}
K.locpoly=locpoly;
function movavg(y,win,pass){const h=(win-1)>>1;let o=y.slice();for(let p=0;p<(pass||1);p++){const q=o.slice();for(let i=0;i<o.length;i++){let s=0,c=0;for(let j=Math.max(0,i-h);j<=Math.min(o.length-1,i+h);j++)if(fin(q[j])){s+=q[j];c++}o[i]=c?s/c:NaN}}return o}
function polyfit(x,y,ord,w){const m=ord+1,A=[],v=new Array(m).fill(0);for(let p=0;p<m;p++)A.push(new Array(m).fill(0));const x0=x[0],s=(x[x.length-1]-x0)||1;
 for(let j=0;j<x.length;j++){if(!fin(y[j])||(w&&!w[j]))continue;const t=(x[j]-x0)/s*2-1,pw=[1];for(let k=1;k<2*m;k++)pw.push(pw[k-1]*t);for(let p=0;p<m;p++){v[p]+=pw[p]*y[j];for(let q=0;q<m;q++)A[p][q]+=pw[p+q]}}
 const c=solve(A,v);if(!c)return null;return x.map(xx=>{const t=(xx-x0)/s*2-1;let r=0,pt=1;for(let p=0;p<m;p++){r+=c[p]*pt;pt*=t}return r})}
function interp1(x,y,xi){const n=x.length;if(xi<=x[0])return y[0];if(xi>=x[n-1])return y[n-1];let lo=0,hi=n-1;while(hi-lo>1){const m=(lo+hi)>>1;if(x[m]<=xi)lo=m;else hi=m}const f=(xi-x[lo])/(x[hi]-x[lo]||1);return y[lo]+f*(y[hi]-y[lo])}
K.interp1=interp1;
const trapz=(x,y,a,b)=>{let s=0;for(let i=a;i<b;i++)if(fin(y[i])&&fin(y[i+1]))s+=(x[i+1]-x[i])*(y[i]+y[i+1])/2;return s};
const OPS={
 crop:(d,o)=>{const k=d.x.map((v,i)=>i).filter(i=>(!fin(o.a)||d.x[i]>=o.a)&&(!fin(o.b)||d.x[i]<=o.b));d.x=k.map(i=>d.x[i]);d.cols.forEach(c=>{c.y=k.map(i=>c.y[i])});return d},
 blank:(d,o)=>{const j=o.col|0,b=d.cols[j];if(!b)return d;d.cols.forEach((c,i)=>{if(i!==j)c.y=c.y.map((v,k)=>v-b.y[k])});d.cols.splice(j,1);return d},
 baseline:(d,o)=>{const ord=o.ord|0||2;d.cols.forEach(c=>{if(o.m=='anchor'){const R=String(o.ranges||'').split(';').map(s=>s.split(/[-–—]|\s+a\s+/).map(Number)).filter(r=>r.length==2&&fin(r[0])&&fin(r[1]));const w=d.x.map(v=>R.some(r=>v>=Math.min(...r)&&v<=Math.max(...r))?1:0);if(w.reduce((s,v)=>s+v,0)<=ord)return;const f=polyfit(d.x,c.y,ord,w);if(f)c.y=c.y.map((v,i)=>v-f[i])}
  else{let yy=c.y.slice(),f=null;for(let it=0;it<(o.iter||100);it++){f=polyfit(d.x,yy,ord);if(!f)break;let ch=0;yy=yy.map((v,i)=>{const m=Math.min(v,f[i]);ch+=Math.abs(m-v);return m});if(ch<1e-9)break}if(f)c.y=c.y.map((v,i)=>v-f[i])}});return d},
 smooth:(d,o)=>{d.cols.forEach(c=>{c.y=o.m=='ma'?movavg(c.y,o.win|0||5,o.pass|0||1):locpoly(d.x,c.y,o.win|0||9,o.ord|0||3,0)});return d},
 deriv:(d,o)=>{d.cols.forEach(c=>{c.y=locpoly(d.x,c.y,o.win|0||11,Math.max(o.n|0||1,o.ord|0||3),o.n|0||1)});return d},
 norm:(d,o)=>{d.cols.forEach(c=>{const v=c.y.filter(fin);if(!v.length)return;let f=1,off=0;if(o.m=='max')f=Math.max(...v.map(Math.abs));else if(o.m=='minmax'){off=Math.min(...v);f=Math.max(...v)-off}else if(o.m=='at')f=interp1(d.x,c.y.map(q=>fin(q)?q:0),o.x0);else if(o.m=='area'){f=Math.abs(trapz(d.x,c.y,0,d.x.length-1))}if(!fin(f)||f===0)return;c.y=c.y.map(q=>(q-off)/f)});return d},
 interp:(d,o)=>{const n=Math.max(3,o.n|0||200),a=d.x[0],b=d.x[d.x.length-1],xs=Array.from({length:n},(_,i)=>a+(b-a)*i/(n-1));d.cols.forEach(c=>{const ok=d.x.map((v,i)=>i).filter(i=>fin(c.y[i])),X=ok.map(i=>d.x[i]),Y=ok.map(i=>c.y[i]);c.y=X.length>1?xs.map(v=>interp1(X,Y,v)):xs.map(()=>NaN)});d.x=xs;return d},
 diff:(d,o)=>{const j=o.col|0,b=d.cols[j];if(!b)return d;d.cols.forEach((c,i)=>{if(i!==j)c.y=c.y.map((v,k)=>v-b.y[k])});d.cols.splice(j,1);return d}};
const OPN={crop:'Recorte de rango',blank:'Resta de blanco',baseline:'Corrección de línea base',smooth:'Suavizado',deriv:'Derivada',norm:'Normalización',interp:'Interpolación a malla uniforme',diff:'Espectros diferencia'};
K.OPN=OPN;
K.apply=function(D,ops){let d=clone(D);(ops||[]).forEach(o=>{if(OPS[o.op]&&d.cols.length)d=OPS[o.op](d,o)});return d};
K.opText=(o,en)=>{const E=en,n=o.n|0||1;switch(o.op){
 case 'crop':return E?`The data were cropped to ${fin(o.a)?o.a:'start'}–${fin(o.b)?o.b:'end'}.`:`Los datos se recortaron a ${fin(o.a)?o.a:'inicio'}–${fin(o.b)?o.b:'final'}.`;
 case 'blank':return E?'The blank spectrum was subtracted.':'Se restó el espectro del blanco.';
 case 'baseline':return o.m=='anchor'?(E?`The baseline was corrected with a ${o.ord}-order polynomial fitted to the anchor ranges ${o.ranges}.`:`La línea base se corrigió con un polinomio de orden ${o.ord} ajustado a los intervalos de anclaje ${o.ranges}.`):(E?`The baseline was corrected with an iterative modified polynomial fit (order ${o.ord}).`:`La línea base se corrigió con un ajuste polinómico modificado iterativo (orden ${o.ord}).`);
 case 'smooth':return o.m=='ma'?(E?`Curves were smoothed with a moving average (window ${o.win}, ${o.pass||1} pass(es)).`:`Las curvas se suavizaron con media móvil (ventana ${o.win}, ${o.pass||1} pasada/s).`):(E?`Curves were smoothed with a Savitzky–Golay filter (window ${o.win}, polynomial order ${o.ord}).`:`Las curvas se suavizaron con un filtro de Savitzky–Golay (ventana ${o.win}, orden ${o.ord}).`);
 case 'deriv':return E?`The ${n==1?'first':'second'} derivative was computed with a Savitzky–Golay filter (window ${o.win}).`:`Se calculó la ${n==1?'primera':'segunda'} derivada con un filtro de Savitzky–Golay (ventana ${o.win}).`;
 case 'norm':return E?({max:'Spectra were normalised to their maximum.',minmax:'Spectra were min–max normalised.',at:`Spectra were normalised at ${o.x0}.`,area:'Spectra were normalised to unit area.'})[o.m]:({max:'Los espectros se normalizaron a su máximo.',minmax:'Los espectros se normalizaron entre su mínimo y su máximo.',at:`Los espectros se normalizaron en ${o.x0}.`,area:'Los espectros se normalizaron a área unitaria.'})[o.m];
 case 'interp':return E?`Data were interpolated onto a uniform grid of ${o.n} points.`:`Los datos se interpolaron a una malla uniforme de ${o.n} puntos.`;
 case 'diff':return E?'Difference spectra were obtained by subtracting the reference spectrum.':'Se obtuvieron espectros diferencia restando el espectro de referencia.'}return''};
/* ======== picos e isosbésticos ======== */
K.peaks=function(x,y,opt){opt=opt||{};const n=x.length;if(n<7)return[];const win=opt.win||Math.max(5,((n/60)|0)*2+1),ys=locpoly(x,y,win,3,0),v=ys.filter(fin),lo=Math.min(...v),hi=Math.max(...v),rng=hi-lo||1,prom=(opt.prom||0.05)*rng,out=[];
 for(let i=1;i<n-1;i++){if(!(ys[i]>ys[i-1]&&ys[i]>=ys[i+1]))continue;let a=i,lmin=ys[i];for(let j=i-1;j>=0;j--){if(ys[j]>ys[i])break;if(ys[j]<lmin){lmin=ys[j];a=j}}let b=i,rmin=ys[i];for(let j=i+1;j<n;j++){if(ys[j]>ys[i])break;if(ys[j]<rmin){rmin=ys[j];b=j}}
  const base=Math.max(lmin,rmin),pr=ys[i]-base;if(pr<prom)continue;const d=ys[i-1]-2*ys[i]+ys[i+1],off=d?0.5*(ys[i-1]-ys[i+1])/d:0,px=x[i]+off*(x[i+1]-x[i-1])/2,ph=ys[i]-0.25*(ys[i-1]-ys[i+1])*off;
  const half=base+pr/2;let xl=x[a],xr=x[b];for(let j=i;j>a;j--){if(ys[j-1]<=half){xl=x[j-1]+(half-ys[j-1])/(ys[j]-ys[j-1])*(x[j]-x[j-1]);break}}for(let j=i;j<b;j++){if(ys[j+1]<=half){xr=x[j]+(ys[j]-half)/(ys[j]-ys[j+1])*(x[j+1]-x[j]);break}}
  let ar=0;for(let j=a;j<b;j++)ar+=(x[j+1]-x[j])*(Math.max(ys[j]-base,0)+Math.max(ys[j+1]-base,0))/2;out.push({x:px,y:ph,fwhm:Math.abs(xr-xl),area:ar,prom:pr})}return out};
K.isosbestic=function(x,cols){const n=x.length,sd=[];if(cols.length<3)return[];for(let i=0;i<n;i++){const v=cols.map(c=>c[i]).filter(fin);if(v.length<3){sd.push(NaN);continue}const m=v.reduce((s,q)=>s+q,0)/v.length;sd.push(Math.sqrt(v.reduce((s,q)=>s+(q-m)**2,0)/(v.length-1)))}
 const ok=sd.filter(fin),mean=ok.reduce((s,q)=>s+q,0)/ok.length,out=[];for(let i=2;i<n-2;i++){if(!fin(sd[i]))continue;let isMin=true;for(let j=i-2;j<=i+2;j++)if(j!==i&&!(sd[j]>=sd[i]))isMin=false;if(isMin&&sd[i]<0.25*mean)out.push({x:x[i],sd:sd[i],rel:sd[i]/mean})}return out};
/* ======== estadística ======== */
function lg(z){const c=[676.5203681218851,-1259.1392167224028,771.32342877765313,-176.61502916214059,12.507343278686905,-0.13857109526572012,9.9843695780195716e-6,1.5056327351493116e-7];if(z<0.5)return Math.log(Math.PI/Math.sin(Math.PI*z))-lg(1-z);z-=1;let x=0.99999999999980993;for(let i=0;i<8;i++)x+=c[i]/(z+i+1);const t=z+7.5;return 0.5*Math.log(2*Math.PI)+(z+0.5)*Math.log(t)-t+Math.log(x)}
function betacf(a,b,x){const M=300,E=3e-14,F=1e-300;let qab=a+b,qap=a+1,qam=a-1,c=1,d=1-qab*x/qap;if(Math.abs(d)<F)d=F;d=1/d;let h=d;for(let m=1;m<=M;m++){const m2=2*m;let aa=m*(b-m)*x/((qam+m2)*(a+m2));d=1+aa*d;if(Math.abs(d)<F)d=F;c=1+aa/c;if(Math.abs(c)<F)c=F;d=1/d;h*=d*c;aa=-(a+m)*(qab+m)*x/((a+m2)*(qap+m2));d=1+aa*d;if(Math.abs(d)<F)d=F;c=1+aa/c;if(Math.abs(c)<F)c=F;d=1/d;const del=d*c;h*=del;if(Math.abs(del-1)<E)break}return h}
function ibeta(x,a,b){if(x<=0)return 0;if(x>=1)return 1;const bt=Math.exp(lg(a+b)-lg(a)-lg(b)+a*Math.log(x)+b*Math.log(1-x));return x<(a+1)/(a+b+2)?bt*betacf(a,b,x)/a:1-bt*betacf(b,a,1-x)/b}
const mean=a=>a.reduce((s,v)=>s+v,0)/a.length,vari=a=>{const m=mean(a);return a.length>1?a.reduce((s,v)=>s+(v-m)**2,0)/(a.length-1):NaN};
K.stats={mean,sd:a=>Math.sqrt(vari(a)),sem:a=>Math.sqrt(vari(a)/a.length),
 welch(a,b){const na=a.length,nb=b.length;if(na<2||nb<2)return{p:NaN};const va=vari(a)/na,vb=vari(b)/nb,t=(mean(a)-mean(b))/Math.sqrt(va+vb),df=(va+vb)**2/(va*va/(na-1)+vb*vb/(nb-1));return{t,df,p:ibeta(df/(df+t*t),df/2,0.5)}},
 anova(G){const all=[].concat(...G),N=all.length,k=G.length;if(k<2||N-k<1)return{p:NaN};const gm=mean(all);let ssb=0,ssw=0;G.forEach(g=>{const m=mean(g);ssb+=g.length*(m-gm)**2;g.forEach(v=>{ssw+=(v-m)**2})});const d1=k-1,d2=N-k,F=(ssb/d1)/(ssw/d2);return{F,d1,d2,p:ibeta(d2/(d2+d1*F),d2/2,d1/2)}},
 holm(ps){const o=ps.map((p,i)=>[p,i]).sort((a,b)=>a[0]-b[0]),m=ps.length,adj=new Array(m);let mx=0;o.forEach(([p,i],r)=>{mx=Math.max(mx,Math.min(1,p*(m-r)));adj[i]=mx});return adj},
 stars:p=>!fin(p)?'—':p<0.001?'***':p<0.01?'**':p<0.05?'*':'ns',ibeta};
K.fmtP=p=>!fin(p)?'—':p<0.0001?'< 0.0001':p.toFixed(4);

/* ======== color ======== */
const h2r=h=>{h=String(h).replace('#','');if(h.length==3)h=h.split('').map(c=>c+c).join('');return[0,2,4].map(i=>parseInt(h.substr(i,2),16)||0)};
const r2h=a=>'#'+a.map(v=>Math.max(0,Math.min(255,Math.round(v))).toString(16).padStart(2,'0')).join('').toUpperCase();
const s2l=v=>{v/=255;return v<=0.04045?v/12.92:Math.pow((v+0.055)/1.055,2.4)},l2s=v=>255*(v<=0.0031308?12.92*v:1.055*Math.pow(Math.max(v,0),1/2.4)-0.055);
function toLab(hex){const[r,g,b]=h2r(hex).map(s2l),l=Math.cbrt(0.4122214708*r+0.5363325363*g+0.0514459929*b),m=Math.cbrt(0.2119034982*r+0.6806995451*g+0.1073969566*b),s=Math.cbrt(0.0883024619*r+0.2817188376*g+0.6299787005*b);return[0.2104542553*l+0.7936177850*m-0.0040720468*s,1.9779984951*l-2.4285922050*m+0.4505937099*s,0.0259040371*l+0.7827717662*m-0.8086757660*s]}
function fromLab(c){const l=(c[0]+0.3963377774*c[1]+0.2158037573*c[2])**3,m=(c[0]-0.1055613458*c[1]-0.0638541728*c[2])**3,s=(c[0]-0.0894841775*c[1]-1.2914855480*c[2])**3;return r2h([4.0767416621*l-3.3077115913*m+0.2309699292*s,-1.2684380046*l+2.6097574011*m-0.3413193965*s,-0.0041960863*l-0.7034186147*m+1.7076147010*s].map(v=>l2s(Math.max(0,Math.min(1,v)))))}
K.toLab=toLab;K.fromLab=fromLab;
K.colorAt=(stops,t)=>{const L=stops.map(toLab),n=L.length-1;t=Math.max(0,Math.min(1,t));if(n<1)return stops[0];const p=t*n,i=Math.min(n-1,Math.floor(p)),f=p-i;return fromLab(L[i].map((v,k)=>v+f*(L[i+1][k]-v)))};
K.gradient=(stops,n)=>Array.from({length:n},(_,i)=>K.colorAt(stops,n>1?i/(n-1):0));
K.byValues=(stops,vals,log)=>{const f=log?vals.map(v=>v>0?Math.log10(v):NaN):vals,ok=f.filter(fin),a=Math.min(...ok),b=Math.max(...ok);return f.map(v=>K.colorAt(stops,b>a&&fin(v)?(v-a)/(b-a):0))};
K.dE=(a,b)=>{const p=toLab(a),q=toLab(b);return 100*Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2])};
const CVD={Protanopía:[[0.152286,1.052583,-0.204868],[0.114503,0.786281,0.099216],[-0.003882,-0.048116,1.051998]],Deuteranopía:[[0.367322,0.860646,-0.227968],[0.280085,0.672501,0.047413],[-0.011820,0.042940,0.968881]],Tritanopía:[[1.255528,-0.076749,-0.178779],[-0.078411,0.930809,0.147602],[0.004733,0.691367,0.303900]]};
K.cvd=(hex,kind)=>{const c=h2r(hex).map(s2l);if(kind=='gray'){const y=0.2126*c[0]+0.7152*c[1]+0.0722*c[2],g=l2s(y);return r2h([g,g,g])}const M=CVD[kind];return r2h(M.map(r=>l2s(Math.max(0,Math.min(1,r[0]*c[0]+r[1]*c[1]+r[2]*c[2]))))) };
K.lum=hex=>{const c=h2r(hex).map(s2l);return 0.2126*c[0]+0.7152*c[1]+0.0722*c[2]};
K.contrast=(a,b)=>{const x=K.lum(a),y=K.lum(b);return(Math.max(x,y)+0.05)/(Math.min(x,y)+0.05)};
K.isRed=hex=>{const l=toLab(hex),c=Math.hypot(l[1],l[2]);if(c<0.1)return false;let h=Math.atan2(l[2],l[1])*180/Math.PI;if(h<0)h+=360;return h>=10&&h<=45||h>=350};
K.PAL={seq:{'Viridis':['#440154','#46337F','#365D8D','#277F8E','#1FA187','#4AC16D','#9FDA3A','#FDE725'],'Cividis':['#00204D','#575C6D','#A59C74','#FFEA46'],'Mako':['#0B0405','#382A54','#395D9C','#3497A9','#60CEAC','#DEF5E5'],'Plasma':['#0D0887','#6A00A8','#B12A90','#E16462','#FCA636','#F0F921'],'Rocket':['#03051A','#4C1D4B','#A11A5B','#E83F3F','#F69C73','#FAEBDD'],'Turbo':['#30123B','#4662D7','#36AAF9','#1AE4B6','#72FE5E','#C7EF34','#FABA39','#F66B19','#CB2A04','#7A0403'],
 'Negro → cian':['#000000','#2EBDE0'],'Negro → azul eléctrico':['#000000','#2F7BFF'],'Negro → turquesa':['#000000','#1FD1C1'],'Negro → violeta':['#000000','#9B6BFF'],'Negro → naranja':['#000000','#FF9A3C'],'Negro → azul → cian':['#000000','#12286B','#1F6FD1','#3EE0F0'],'Negro → verde → lima':['#000000','#0B4A2C','#2CAA5E','#B6F26B'],
 'Azul → naranja':['#1F3A93','#4A90D9','#B8C4CC','#F5B25A','#E8751A'],'Medianoche → aurora':['#0A0E27','#1B2A5E','#2E5A9C','#3FA3C4','#7FE0C3'],'Océano profundo':['#020B1A','#06304F','#0B5C7A','#1E90A5','#6FD0D0']},
 cat:{'Okabe–Ito':['#000000','#E69F00','#56B4E9','#009E73','#F0E442','#0072B2','#D55E00','#CC79A7'],'Okabe–Ito sin bermellón':['#000000','#E69F00','#56B4E9','#009E73','#F0E442','#0072B2','#CC79A7','#7F7F7F'],'Elegante apagada':['#264653','#2A9D8F','#E9C46A','#F4A261','#E76F51'],'Nórdica':['#2E3440','#5E81AC','#88C0D0','#A3BE8C','#EBCB8B','#D08770','#BF616A','#B48EAD']}};
K.palList=(noRed)=>{const o=[];['seq','cat'].forEach(t=>Object.entries(K.PAL[t]).forEach(([n,s])=>{if(noRed&&s.some(K.isRed))return;o.push({n,s,t})}));return o};
K.JOURNALS=[['custom','Personalizado',120,80],['89,66','Nature · 1 columna (89 mm)',89,66],['183,100','Nature · 2 columnas (183 mm)',183,100],['85,64','ACS · 1 columna (85 mm)',85,64],['178,100','ACS · 2 columnas (178 mm)',178,100],['57,45','Science · 1 columna (57 mm)',57,45],['121,80','Science · 2 columnas (121 mm)',121,80],['85,64','Cell · 1 columna (85 mm)',85,64],['174,100','Cell · 2 columnas (174 mm)',174,100],['90,68','Elsevier · 1 columna (90 mm; verifica)',90,68],['190,110','Elsevier · 2 columnas (190 mm; verifica)',190,110],['83,62','RSC · 1 columna (83 mm; verifica)',83,62],['171,100','RSC · 2 columnas (171 mm; verifica)',171,100]];
K.preflight=function(o){const R=[],add=(s,t)=>R.push({s,t});const pt=o.fs;
 add(pt>=o.minFont?'ok':'bad',`Texto: ${pt} pt (mínimo configurado ${o.minFont} pt).`);add(o.lw>=o.minLine?'ok':'bad',`Línea de datos: ${o.lw} pt (mínimo ${o.minLine} pt).`);add(o.aw>=o.minLine?'ok':'warn',`Ejes: ${o.aw} pt.`);
 add(o.w<=190&&o.h<=240?'ok':'warn',`Tamaño final: ${o.w} × ${o.h} mm.`);
 const C=o.colors||[];if(C.length>1){const views=[['Normal',x=>x],['Protanopía',x=>K.cvd(x,'Protanopía')],['Deuteranopía',x=>K.cvd(x,'Deuteranopía')],['Tritanopía',x=>K.cvd(x,'Tritanopía')],['Escala de grises',x=>K.cvd(x,'gray')]];
  views.forEach(([n,f])=>{const cc=C.map(f);let mn=1e9,pair='';const lim=o.seq?C.length-1:C.length;for(let i=0;i<lim;i++)for(let j=o.seq?i+1:i+1;j<(o.seq?i+2:C.length);j++){const d=K.dE(cc[i],cc[j]);if(d<mn){mn=d;pair=(i+1)+'–'+(j+1)}}
   const th=o.seq?(n=='Escala de grises'?1.5:2):(n=='Escala de grises'?6:8);add(mn>=th?'ok':mn>=th/2?'warn':'bad',`${n}: ${o.seq?'paso mínimo entre vecinos':'diferencia mínima entre series'} ΔE = ${mn.toFixed(1)}${pair?' (series '+pair+')':''}; umbral ${th}.`)})}
 C.forEach((c,i)=>{const k=K.contrast(c,o.bg||'#FFFFFF');if(k<3&&(!o.seq||i==0||i==C.length-1))add('warn',`Serie ${i+1} (${c}): contraste ${k.toFixed(1)}:1 con el fondo (< 3:1); se lee mal en trazos finos.`)});
 add(o.dpi>=600?'ok':'warn',`Resolución de exportación: ${o.dpi} dpi (para líneas conviene ≥ 600 dpi o vector SVG/PDF; para imágenes de tono continuo ≈ 300 dpi).`);
 if(o.manyLines)add('warn',`${o.manyLines} series: considera barra de color o mostrar solo la primera y la última con etiqueta.`);return R};
/* ======== ticks ======== */
function nice(lo,hi,n){n=n||6;const span=hi-lo;if(!(span>0))return{t:[lo],step:1};const raw=span/n,p=Math.pow(10,Math.floor(Math.log10(raw))),f=raw/p,st=(f<1.5?1:f<3?2:f<7?5:10)*p,t=[];for(let v=Math.ceil(lo/st-1e-9)*st;v<=hi+st*1e-9;v+=st)t.push(+v.toPrecision(12));return{t,step:st}}
K.nice=nice;
const dec=st=>Math.max(0,-Math.floor(Math.log10(st)+1e-9)),fmtT=(v,st)=>Math.abs(v)<st*1e-9?'0':v.toFixed(dec(st));
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const FONTS={sans:'Arial, Helvetica, sans-serif',serif:'"Times New Roman", Times, serif',mono:'"Courier New", Courier, monospace'};K.FONTS=FONTS;
let UID=0;
const pt1=v=>(+v.toFixed(2));
/* ======== panel (ejes + series) ======== */
function panel(sp,b,o){o=o||{};const fs=o.fs||sp.fs,id='c'+(++UID),out=[],defs=[];const ser=(sp.series||[]).filter(s=>s.x&&s.x.length&&!s.hidden);
 const L=ser.filter(s=>s.axis!='R'),Rs=ser.filter(s=>s.axis=='R'),allx=[].concat(...ser.map(s=>s.x)).filter(fin);
 let x0=fin(sp.xmin)?sp.xmin:Math.min(...allx),x1=fin(sp.xmax)?sp.xmax:Math.max(...allx);if(!fin(x0)||!fin(x1)){x0=0;x1=1}if(x1<=x0)x1=x0+1;
 const yr=S=>{const v=[];S.forEach(s=>s.y.forEach((q,i)=>{if(fin(q)&&s.x[i]>=x0&&s.x[i]<=x1){v.push(q);if(s.err&&fin(s.err[i])){v.push(q+s.err[i]);v.push(q-s.err[i])}}}));return v};
 const log=!!sp.ylog;let yv=yr(L);if(log)yv=yv.filter(v=>v>0);let y0,y1;
 if(!yv.length){y0=0;y1=1}else{y0=Math.min(...yv);y1=Math.max(...yv)}
 if(log){y0=fin(sp.ymin)&&sp.ymin>0?sp.ymin:Math.pow(10,Math.floor(Math.log10(y0)));y1=fin(sp.ymax)&&sp.ymax>0?sp.ymax:Math.pow(10,Math.ceil(Math.log10(y1)));if(y1<=y0)y1=y0*10}
 else{const pad=(y1-y0)*0.05||Math.abs(y1)*0.1||1;if(!fin(sp.ymin))y0=y0>=0&&y0-pad<0&&(y0<(y1-y0)*0.5)?0:y0-pad;else y0=sp.ymin;if(!fin(sp.ymax))y1+=pad;else y1=sp.ymax;if(y1<=y0)y1=y0+1}
 const rv=yr(Rs);let r0=fin(sp.y2min)?sp.y2min:(rv.length?Math.min(...rv):0),r1=fin(sp.y2max)?sp.y2max:(rv.length?Math.max(...rv):1);if(rv.length&&!fin(sp.y2min)&&!fin(sp.y2max)){const p=(r1-r0)*0.05||1;r0-=p;r1+=p}
 const brk=sp.brk&&sp.brk.length==2&&sp.brk[1]>sp.brk[0]&&sp.brk[0]>x0&&sp.brk[1]<x1?sp.brk:null,gapx=brk?0.02:0,Lx=(x1-x0)-(brk?brk[1]-brk[0]:0);
 const FX=v=>{let u;if(!brk)u=(v-x0)/(x1-x0);else if(v<=brk[0])u=(v-x0)/Lx*(1-gapx);else if(v>=brk[1])u=((v-x0)-(brk[1]-brk[0]))/Lx*(1-gapx)+gapx;else u=(brk[0]-x0)/Lx*(1-gapx)+gapx/2;return b.x+u*b.w};
 const FY=v=>log?b.y+b.h-(Math.log10(Math.max(v,y0*1e-6))-Math.log10(y0))/(Math.log10(y1)-Math.log10(y0))*b.h:b.y+b.h-(v-y0)/(y1-y0)*b.h,FR=v=>b.y+b.h-(v-r0)/(r1-r0)*b.h;
 const aw=sp.aw,tk=fs*0.45,fam=sp.fontFam;out.push(`<clipPath id="${id}"><rect x="${pt1(b.x)}" y="${pt1(b.y)}" width="${pt1(b.w)}" height="${pt1(b.h)}"/></clipPath>`.replace('<clipPath','<clipPath'));
 const g=[];
 /* rejilla y ticks X */
 const nx=nice(x0,x1,Math.max(3,Math.round(b.w/(fs*5.5)))),xt=nx.t.filter(v=>!brk||v<=brk[0]||v>=brk[1]);
 xt.forEach(v=>{const X=FX(v);if(sp.grid)g.push(`<line x1="${pt1(X)}" x2="${pt1(X)}" y1="${pt1(b.y)}" y2="${pt1(b.y+b.h)}" stroke="#000" stroke-opacity=".12" stroke-width="${aw*.6}"/>`);g.push(`<line x1="${pt1(X)}" x2="${pt1(X)}" y1="${pt1(b.y+b.h)}" y2="${pt1(b.y+b.h+tk)}" stroke="#000" stroke-width="${aw}"/>`);if(!o.noXLabels)g.push(`<text x="${pt1(X)}" y="${pt1(b.y+b.h+tk+fs*1.0)}" text-anchor="middle" font-size="${fs}">${fmtT(v,nx.step)}</text>`)});
 if(sp.minor&&!brk){const m=nx.step/2;for(let v=Math.ceil(x0/m)*m;v<=x1+1e-9;v+=m){const X=FX(v);g.push(`<line x1="${pt1(X)}" x2="${pt1(X)}" y1="${pt1(b.y+b.h)}" y2="${pt1(b.y+b.h+tk*.5)}" stroke="#000" stroke-width="${aw*.8}"/>`)}}
 /* Y */
 let yt=[],ystep=1,ye=0;if(log){const a=Math.round(Math.log10(y0)),c=Math.round(Math.log10(y1));for(let k=a;k<=c;k++){yt.push(Math.pow(10,k));if(sp.minor||true)for(let m=2;m<=9&&k<c;m++)g.push(`<line x1="${pt1(b.x)}" x2="${pt1(b.x-tk*.55)}" y1="${pt1(FY(m*Math.pow(10,k)))}" y2="${pt1(FY(m*Math.pow(10,k)))}" stroke="#000" stroke-width="${aw*.7}"/>`)}}
 else{const ny=nice(y0,y1,Math.max(3,Math.round(b.h/(fs*3.2))));yt=ny.t;ystep=ny.step;const mx=Math.max(...yt.map(Math.abs));if(sp.yfac!==false&&mx>0&&(mx>=1e4||mx<1e-2))ye=Math.floor(Math.log10(mx))}
 yt.forEach(v=>{const Y=FY(v);if(Y<b.y-.5||Y>b.y+b.h+.5)return;if(sp.grid)g.push(`<line x1="${pt1(b.x)}" x2="${pt1(b.x+b.w)}" y1="${pt1(Y)}" y2="${pt1(Y)}" stroke="#000" stroke-opacity=".12" stroke-width="${aw*.6}"/>`);g.push(`<line x1="${pt1(b.x-tk)}" x2="${pt1(b.x)}" y1="${pt1(Y)}" y2="${pt1(Y)}" stroke="#000" stroke-width="${aw}"/>`);
  const lab=log?`10<tspan baseline-shift="super" font-size="${fs*.7}">${Math.round(Math.log10(v))}</tspan>`:(ye?fmtT(v/Math.pow(10,ye),ystep/Math.pow(10,ye)):fmtT(v,ystep));g.push(`<text x="${pt1(b.x-tk-fs*.3)}" y="${pt1(Y+fs*.35)}" text-anchor="end" font-size="${fs}">${lab}</text>`)});
 if(sp.minor&&!log&&yt.length>1){const m=ystep/2;for(let v=Math.ceil(y0/m)*m;v<=y1+1e-9;v+=m)g.push(`<line x1="${pt1(b.x-tk*.5)}" x2="${pt1(b.x)}" y1="${pt1(FY(v))}" y2="${pt1(FY(v))}" stroke="#000" stroke-width="${aw*.8}"/>`)}
 if(ye)g.push(`<text x="${pt1(b.x)}" y="${pt1(b.y-fs*.35)}" font-size="${fs}">×10<tspan baseline-shift="super" font-size="${fs*.7}">${ye}</tspan></text>`);
 /* eje derecho */
 if(Rs.length){const nr=nice(r0,r1,Math.max(3,Math.round(b.h/(fs*3.2))));nr.t.forEach(v=>{const Y=FR(v);if(Y<b.y-.5||Y>b.y+b.h+.5)return;g.push(`<line x1="${pt1(b.x+b.w)}" x2="${pt1(b.x+b.w+tk)}" y1="${pt1(Y)}" y2="${pt1(Y)}" stroke="#000" stroke-width="${aw}"/><text x="${pt1(b.x+b.w+tk+fs*.3)}" y="${pt1(Y+fs*.35)}" font-size="${fs}">${fmtT(v,nr.step)}</text>`)});if(o.lab!==false&&sp.yl2)g.push(`<text transform="translate(${pt1(b.x+b.w+tk+fs*3.4)} ${pt1(b.y+b.h/2)}) rotate(90)" text-anchor="middle" font-size="${fs}" ${sp.bold?'font-weight="bold"':''}>${esc(sp.yl2)}</text>`)}
 /* eje superior */
 if(sp.top&&!o.inset){const cv=sp.top=='eV'?v=>1239.84198/v:v=>1e7/v,inv=cv,a=cv(x1),c=cv(x0),lo=Math.min(a,c),hi=Math.max(a,c),nt=nice(lo,hi,5);nt.t.forEach(v=>{const xx=inv(v);if(xx<x0||xx>x1||(brk&&xx>brk[0]&&xx<brk[1]))return;const X=FX(xx);g.push(`<line x1="${pt1(X)}" x2="${pt1(X)}" y1="${pt1(b.y)}" y2="${pt1(b.y-tk)}" stroke="#000" stroke-width="${aw}"/><text x="${pt1(X)}" y="${pt1(b.y-tk-fs*.3)}" text-anchor="middle" font-size="${fs}">${sp.top=='eV'?fmtT(v,nt.step):Math.round(v)}</text>`)});if(o.lab!==false)g.push(`<text x="${pt1(b.x+b.w/2)}" y="${pt1(b.y-tk-fs*1.55)}" text-anchor="middle" font-size="${fs}" ${sp.bold?'font-weight="bold"':''}>${sp.top=='eV'?'Energy (eV)':'Wavenumber (cm<tspan baseline-shift="super" font-size="'+fs*.7+'">−1</tspan>)'}</text>`)}
 /* sombreados y líneas de referencia (bajo las curvas) */
 (sp.ann||[]).forEach(a=>{if(a.t=='shade'&&fin(a.a)&&fin(a.b))g.push(`<rect x="${pt1(FX(Math.min(a.a,a.b)))}" y="${pt1(b.y)}" width="${pt1(Math.abs(FX(a.b)-FX(a.a)))}" height="${pt1(b.h)}" fill="${a.c||'#888'}" fill-opacity=".15" clip-path="url(#${id})"/>`)});
 /* series */
 const sers=[];ser.forEach(s=>{const F=s.axis=='R'?FR:FY,col=s.color||'#000',lw=s.lw||sp.lw,kind=s.kind||'line';let d='',pen=false;
  if(s.err){s.x.forEach((xx,i)=>{if(!fin(s.y[i])||!fin(s.err[i])||xx<x0||xx>x1)return;const X=FX(xx),a=F(s.y[i]+s.err[i]),c=F(s.y[i]-s.err[i]),cw=sp.ms*.5;sers.push(`<path d="M${pt1(X)} ${pt1(a)}V${pt1(c)}M${pt1(X-cw)} ${pt1(a)}H${pt1(X+cw)}M${pt1(X-cw)} ${pt1(c)}H${pt1(X+cw)}" stroke="${col}" stroke-width="${lw*.7}" fill="none"/>`)})}
  if(kind!='pts'){s.x.forEach((xx,i)=>{const yy=s.y[i];if(!fin(yy)||!fin(xx)||(log&&yy<=0)||(brk&&xx>brk[0]&&xx<brk[1])){pen=false;return}d+=(pen?'L':'M')+pt1(FX(xx))+' '+pt1(F(yy));pen=true});sers.push(`<path d="${d}" fill="none" stroke="${col}" stroke-width="${lw}" stroke-linejoin="round" stroke-linecap="round"${s.dash?` stroke-dasharray="${s.dash}"`:''}/>`)}
  if(kind=='pts'||kind=='both'){const c=[];s.x.forEach((xx,i)=>{const yy=s.y[i];if(!fin(yy)||!fin(xx)||xx<x0||xx>x1||(log&&yy<=0))return;c.push(`<circle cx="${pt1(FX(xx))}" cy="${pt1(F(yy))}" r="${pt1(sp.ms/2)}"/>`)});sers.push(`<g fill="${col}" fill-opacity="${s.alpha||0.9}" stroke="${s.edge||'none'}" stroke-width=".4">${c.join('')}</g>`)}});
 g.push(`<g clip-path="url(#${id})">${sers.join('')}`);
 (sp.ann||[]).forEach(a=>{if(a.t=='v'&&fin(a.x)){const X=FX(a.x);g.push(`<line x1="${pt1(X)}" x2="${pt1(X)}" y1="${pt1(b.y)}" y2="${pt1(b.y+b.h)}" stroke="${a.c||'#555'}" stroke-width="${aw}" stroke-dasharray="3 2"/>`);if(a.text)g.push(`<text x="${pt1(X+fs*.3)}" y="${pt1(b.y+fs*1.1)}" font-size="${fs*.9}" fill="${a.c||'#333'}">${esc(a.text)}</text>`)}
  else if(a.t=='h'&&fin(a.y)){const Y=FY(a.y);g.push(`<line x1="${pt1(b.x)}" x2="${pt1(b.x+b.w)}" y1="${pt1(Y)}" y2="${pt1(Y)}" stroke="${a.c||'#555'}" stroke-width="${aw}" stroke-dasharray="3 2"/>`);if(a.text)g.push(`<text x="${pt1(b.x+b.w-fs*.3)}" y="${pt1(Y-fs*.3)}" text-anchor="end" font-size="${fs*.9}" fill="${a.c||'#333'}">${esc(a.text)}</text>`)}
  else if(a.t=='text'&&fin(a.x)&&fin(a.y))g.push(`<text x="${pt1(FX(a.x))}" y="${pt1(FY(a.y))}" font-size="${fs}" fill="${a.c||'#000'}">${esc(a.text)}</text>`);
  else if(a.t=='arrow'&&fin(a.x1)&&fin(a.y1)&&fin(a.x2)&&fin(a.y2)){if(!defs.length)defs.push(`<marker id="${id}a" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="${fs*.5}" markerHeight="${fs*.5}" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="${a.c||'#000'}"/></marker>`);g.push(`<line x1="${pt1(FX(a.x1))}" y1="${pt1(FY(a.y1))}" x2="${pt1(FX(a.x2))}" y2="${pt1(FY(a.y2))}" stroke="${a.c||'#000'}" stroke-width="${aw*1.2}" marker-end="url(#${id}a)"/>${a.text?`<text x="${pt1(FX(a.x1))}" y="${pt1(FY(a.y1)-fs*.4)}" font-size="${fs*.9}" text-anchor="middle">${esc(a.text)}</text>`:''}`)}});
 (sp.marks||[]).forEach(m=>{if(!fin(m.x)||!fin(m.y)||m.x<x0||m.x>x1)return;const X=FX(m.x),Y=FY(m.y);g.push(`<path d="M${pt1(X)} ${pt1(Y-fs*.3)}v${-fs*.45}" stroke="#000" stroke-width="${aw*.8}"/><text x="${pt1(X)}" y="${pt1(Y-fs*.85)}" text-anchor="middle" font-size="${fs*.85}">${esc(m.t)}</text>`)});
 g.push('</g>');
 /* marco y ejes */
 if(sp.axStyle=='open')g.push(`<path d="M${pt1(b.x)} ${pt1(b.y)}V${pt1(b.y+b.h)}H${pt1(b.x+b.w)}" fill="none" stroke="#000" stroke-width="${aw}"/>`);else g.push(`<rect x="${pt1(b.x)}" y="${pt1(b.y)}" width="${pt1(b.w)}" height="${pt1(b.h)}" fill="none" stroke="#000" stroke-width="${aw}"/>`);
 if(brk){const X=FX(brk[0])+(FX(brk[1])-FX(brk[0]))/2;for(const dx of[-1,1])g.push(`<line x1="${pt1(X+dx*fs*.5-fs*.25)}" y1="${pt1(b.y+b.h+fs*.25)}" x2="${pt1(X+dx*fs*.5+fs*.25)}" y2="${pt1(b.y+b.h-fs*.25)}" stroke="#000" stroke-width="${aw}"/>`)}
 /* etiquetas de ejes */
 if(o.lab!==false){if(sp.xl&&!o.noXLabels)g.push(`<text x="${pt1(b.x+b.w/2)}" y="${pt1(b.y+b.h+tk+fs*2.55)}" text-anchor="middle" font-size="${fs}" ${sp.bold?'font-weight="bold"':''}>${esc(sp.xl)}</text>`);if(sp.yl)g.push(`<text transform="translate(${pt1(b.x-tk-fs*(log||ye?3.0:3.0))} ${pt1(b.y+b.h/2)}) rotate(-90)" text-anchor="middle" font-size="${fs}" ${sp.bold?'font-weight="bold"':''}>${esc(sp.yl)}</text>`)}
 /* leyenda */
 if(sp.legend&&sp.legend.on&&!o.inset){const E=ser.filter(s=>s.name&&!s.noLegend);if(E.length){const lh=fs*1.25,w=Math.max(...E.map(s=>s.name.length))*fs*.55+fs*2.6,h_=E.length*lh+fs*.4,pos=sp.legend.pos||'tr',lx=pos.includes('r')?b.x+b.w-w-fs*.3:b.x+fs*.4,ly=pos.includes('t')?b.y+fs*.4:b.y+b.h-h_-fs*.3;E.forEach((s,i)=>{const yy=ly+lh*(i+.7);g.push(`<line x1="${pt1(lx)}" x2="${pt1(lx+fs*1.4)}" y1="${pt1(yy-fs*.3)}" y2="${pt1(yy-fs*.3)}" stroke="${s.color}" stroke-width="${Math.max(sp.lw,1.2)}"/><text x="${pt1(lx+fs*1.7)}" y="${pt1(yy)}" font-size="${fs*.9}">${esc(s.name)}</text>`)})}}
 /* inset */
 if(sp.inset&&sp.inset.on&&!o.inset){const I=sp.inset,f=I.frac||0.38,w=b.w*f,hh=b.h*f,pos=I.pos||'tr',ix=pos.includes('r')?b.x+b.w-w-fs*.6:b.x+fs*2.6,iy=pos.includes('t')?b.y+fs*1.4:b.y+b.h-hh-fs*2.4;
  if([I.x0,I.x1,I.y0,I.y1].every(fin)){const sub=Object.assign({},sp,{xmin:I.x0,xmax:I.x1,ymin:I.y0,ymax:I.y1,legend:null,inset:null,ann:[],marks:[],top:'',xl:'',yl:'',grid:0,minor:0,brk:null,ylog:false});g.push(`<rect x="${pt1(ix-fs*2.4)}" y="${pt1(iy-fs*.5)}" width="${pt1(w+fs*2.9)}" height="${pt1(hh+fs*2.3)}" fill="${sp.bg||'#fff'}" fill-opacity=".92"/>`);{const si=panel(sub,{x:ix,y:iy,w,h:hh},{fs:fs*.72,inset:true,lab:false});g.push('<defs>'+si.defs.join('')+'</defs>'+si.svg)}
   const R1=FX(I.x0),R2=FX(I.x1),Y1=FY(I.y1),Y2=FY(I.y0);g.push(`<rect x="${pt1(Math.min(R1,R2))}" y="${pt1(Math.min(Y1,Y2))}" width="${pt1(Math.abs(R2-R1))}" height="${pt1(Math.abs(Y2-Y1))}" fill="none" stroke="#555" stroke-width="${aw*.7}" stroke-dasharray="2 2"/>`)}}
 return{svg:g.join(''),defs:out.concat(defs),dom:{x0,x1,y0,y1,FX,FY}}}
/* ======== barras con error y significancia ======== */
function barsPanel(sp,b,o){o=o||{};const fs=sp.fs,aw=sp.aw,B=sp.bars,G=B.groups,id='c'+(++UID),g=[],tk=fs*.45;let top=Math.max(...G.map(q=>Math.max(q.m+(q.e||0),...(q.pts||[]).filter(fin)))),sigN=(B.sig||[]).length;if(!fin(top)||top<=0)top=1;
 const y0=fin(sp.ymin)?sp.ymin:Math.min(0,...G.map(q=>q.m)),y1=fin(sp.ymax)?sp.ymax:top*1.08+(sigN?top*0.1*(sigN+0.5):0),FY=v=>b.y+b.h-(v-y0)/(y1-y0)*b.h,n=G.length,FX=i=>b.x+(i+.5)/n*b.w,bw=b.w/n*0.62;
 const ny=nice(y0,y1,Math.max(3,Math.round(b.h/(fs*3.2))));let ye=0;const mx=Math.max(...ny.t.map(Math.abs));if(sp.yfac!==false&&mx>0&&(mx>=1e4||mx<1e-2))ye=Math.floor(Math.log10(mx));
 ny.t.forEach(v=>{const Y=FY(v);if(Y<b.y-.5||Y>b.y+b.h+.5)return;if(sp.grid)g.push(`<line x1="${pt1(b.x)}" x2="${pt1(b.x+b.w)}" y1="${pt1(Y)}" y2="${pt1(Y)}" stroke="#000" stroke-opacity=".12" stroke-width="${aw*.6}"/>`);g.push(`<line x1="${pt1(b.x-tk)}" x2="${pt1(b.x)}" y1="${pt1(Y)}" y2="${pt1(Y)}" stroke="#000" stroke-width="${aw}"/><text x="${pt1(b.x-tk-fs*.3)}" y="${pt1(Y+fs*.35)}" text-anchor="end" font-size="${fs}">${ye?fmtT(v/Math.pow(10,ye),ny.step/Math.pow(10,ye)):fmtT(v,ny.step)}</text>`)});
 if(ye)g.push(`<text x="${pt1(b.x)}" y="${pt1(b.y-fs*.35)}" font-size="${fs}">×10<tspan baseline-shift="super" font-size="${fs*.7}">${ye}</tspan></text>`);
 G.forEach((q,i)=>{const X=FX(i),yb=FY(Math.max(y0,0)),yt=FY(q.m);g.push(`<rect x="${pt1(X-bw/2)}" y="${pt1(Math.min(yb,yt))}" width="${pt1(bw)}" height="${pt1(Math.abs(yb-yt))}" fill="${q.color}" stroke="#000" stroke-width="${aw*.7}"/>`);
  if(fin(q.e)&&q.e>0)g.push(`<path d="M${pt1(X)} ${pt1(FY(q.m-q.e))}V${pt1(FY(q.m+q.e))}M${pt1(X-bw*.2)} ${pt1(FY(q.m+q.e))}H${pt1(X+bw*.2)}M${pt1(X-bw*.2)} ${pt1(FY(q.m-q.e))}H${pt1(X+bw*.2)}" stroke="#000" stroke-width="${aw}" fill="none"/>`);
  if(sp.showPts)(q.pts||[]).forEach((v,k)=>{const jx=((k%5)-2)*bw*.1;g.push(`<circle cx="${pt1(X+jx)}" cy="${pt1(FY(v))}" r="${pt1(sp.ms*.28)}" fill="#fff" stroke="#000" stroke-width=".5"/>`)});
  const lab=String(q.n),rot=lab.length>9||n>6;g.push(rot?`<text transform="translate(${pt1(X)} ${pt1(b.y+b.h+tk+fs*.9)}) rotate(-35)" text-anchor="end" font-size="${fs}">${esc(lab)}</text>`:`<text x="${pt1(X)}" y="${pt1(b.y+b.h+tk+fs)}" text-anchor="middle" font-size="${fs}">${esc(lab)}</text>`);g.push(`<line x1="${pt1(X)}" x2="${pt1(X)}" y1="${pt1(b.y+b.h)}" y2="${pt1(b.y+b.h+tk)}" stroke="#000" stroke-width="${aw}"/>`)});
 (B.sig||[]).forEach((s,k)=>{const top0=Math.max(...[s.a,s.b].map(i=>G[i].m+(G[i].e||0)),...[s.a,s.b].flatMap(i=>(sp.showPts?G[i].pts||[]:[]))),lvl=top0+top*0.06+k*top*0.1,Y=FY(lvl),xa=FX(s.a),xb=FX(s.b);g.push(`<path d="M${pt1(xa)} ${pt1(Y+fs*.4)}V${pt1(Y)}H${pt1(xb)}V${pt1(Y+fs*.4)}" fill="none" stroke="#000" stroke-width="${aw}"/><text x="${pt1((xa+xb)/2)}" y="${pt1(Y-fs*.2)}" text-anchor="middle" font-size="${fs}" ${s.t=='ns'?'':'font-weight="bold"'}>${esc(s.t)}</text>`)});
 g.push(sp.axStyle=='open'?`<path d="M${pt1(b.x)} ${pt1(b.y)}V${pt1(b.y+b.h)}H${pt1(b.x+b.w)}" fill="none" stroke="#000" stroke-width="${aw}"/>`:`<rect x="${pt1(b.x)}" y="${pt1(b.y)}" width="${pt1(b.w)}" height="${pt1(b.h)}" fill="none" stroke="#000" stroke-width="${aw}"/>`);
 if(sp.yl)g.push(`<text transform="translate(${pt1(b.x-tk-fs*3.0)} ${pt1(b.y+b.h/2)}) rotate(-90)" text-anchor="middle" font-size="${fs}" ${sp.bold?'font-weight="bold"':''}>${esc(sp.yl)}</text>`);return{svg:g.join(''),defs:[]}}
/* ======== figura completa ======== */
K.figSvg=function(sp){const fs=sp.fs,W=sp.w*72/25.4,H=sp.h*72/25.4,defs=[],body=[];sp=Object.assign({fontFam:FONTS[sp.font]||FONTS.sans},sp);
 const cb=sp.cbar&&sp.cbar.on&&sp.cbar.colors&&sp.cbar.colors.length,hasR=(sp.series||[]).some(s=>s.axis=='R'&&!s.hidden);
 const ml=fs*(sp.bars?4.6:4.4),mr=fs*1.0+(cb?fs*(sp.cbar.title?6.2:5.2):0)+(hasR?fs*4.2:0),mt=fs*(sp.top?3.9:1.5),mb=fs*3.6,hasRes=sp.resid&&sp.resid.series&&sp.resid.series.length;
 const pw=W-ml-mr,tot=H-mt-mb;let mainH=tot,resH=0,gap=0;if(hasRes){gap=fs*.9;resH=(tot-gap)*0.26;mainH=tot-gap-resH}
 const bx={x:ml,y:mt,w:pw,h:mainH};let res;
 if(sp.bars)res=barsPanel(sp,bx);else res=panel(sp,bx,{noXLabels:hasRes});defs.push(...res.defs);body.push(res.svg);
 if(hasRes){const r2=Object.assign({},sp,{series:sp.resid.series,ylog:false,yl:sp.resid.yl||'Residuals',legend:null,inset:null,ann:[{t:'h',y:0}],marks:[],top:'',ymin:NaN,ymax:NaN,yfac:false,xmin:res.dom?res.dom.x0:NaN,xmax:res.dom?res.dom.x1:NaN});const rr=panel(r2,{x:ml,y:mt+mainH+gap,w:pw,h:resH},{});defs.push(...rr.defs);body.push(rr.svg)}
 if(cb){const c=sp.cbar,x=ml+pw+fs*.9+(hasR?fs*4.2:0),w=fs*.9,y=mt,h=Math.min(mainH,H*0.6),gid='cbg'+(++UID),n=c.colors.length;defs.push(`<linearGradient id="${gid}" x1="0" y1="1" x2="0" y2="0">${c.colors.map((q,i)=>`<stop offset="${n>1?i/(n-1):0}" stop-color="${q}"/>`).join('')}</linearGradient>`);
  body.push(`<rect x="${pt1(x)}" y="${pt1(y)}" width="${pt1(w)}" height="${pt1(h)}" fill="url(#${gid})" stroke="#000" stroke-width="${sp.aw*.8}"/>`);
  const a=c.vmin,z=c.vmax;if(fin(a)&&fin(z)&&z>a){let ticks=[],lab=v=>String(+v.toPrecision(3));if(c.log&&a>0){const k0=Math.floor(Math.log10(a)),k1=Math.ceil(Math.log10(z));for(let k=k0;k<=k1;k++){const v=Math.pow(10,k);if(v>=a*0.999&&v<=z*1.001)ticks.push(v)}ticks=[a].concat(ticks.filter(v=>v>a*1.15&&v<z*0.87),[z])}else{ticks=nice(a,z,4).t;if(!ticks.includes(a))ticks.unshift(a);if(!ticks.includes(z))ticks.push(z);if(ticks.length>6)ticks=[a,(a+z)/2,z]}
   const F=v=>c.log&&a>0?(Math.log10(v)-Math.log10(a))/(Math.log10(z)-Math.log10(a)):(v-a)/(z-a);ticks.forEach(v=>{const Y=y+h-F(v)*h;body.push(`<line x1="${pt1(x+w)}" x2="${pt1(x+w+fs*.35)}" y1="${pt1(Y)}" y2="${pt1(Y)}" stroke="#000" stroke-width="${sp.aw*.8}"/><text x="${pt1(x+w+fs*.5)}" y="${pt1(Y+fs*.35)}" font-size="${fs*.9}">${lab(v)}</text>`)});if(c.title)body.push(`<text x="${pt1(x)}" y="${pt1(y-fs*.4)}" font-size="${fs*.9}" ${sp.bold?'font-weight="bold"':''}>${esc(c.title)}</text>`)}}
 if(sp.panel)body.push(`<text x="${pt1(fs*.3)}" y="${pt1(fs*1.15)}" font-size="${fs*1.6}" font-weight="bold">${esc(sp.panel)}</text>`);
 const bg=sp.transparent?'':`<rect width="${pt1(W)}" height="${pt1(H)}" fill="${sp.bg||'#fff'}"/>`,inner=`<g font-family="${esc(sp.fontFam)}" fill="#000">${bg}${body.join('')}</g>`;
 return{svg:`<svg xmlns="http://www.w3.org/2000/svg" width="${sp.w}mm" height="${sp.h}mm" viewBox="0 0 ${pt1(W)} ${pt1(H)}"><defs>${defs.join('')}</defs>${inner}</svg>`,inner:`<defs>${defs.join('')}</defs>${inner}`,wpt:W,hpt:H}};
K.compose=function(figs,cols,gap,bg){cols=Math.max(1,cols|0||1);const g=(gap||2)*72/25.4,rows=Math.ceil(figs.length/cols),cw=[],rh=[];figs.forEach((f,i)=>{const c=i%cols,r=(i/cols)|0;cw[c]=Math.max(cw[c]||0,f.wpt);rh[r]=Math.max(rh[r]||0,f.hpt)});
 const W=cw.reduce((s,v)=>s+v,0)+g*(cols-1),H=rh.reduce((s,v)=>s+v,0)+g*(rows-1);const cx=c=>cw.slice(0,c).reduce((s,v)=>s+v,0)+g*c,ry=r=>rh.slice(0,r).reduce((s,v)=>s+v,0)+g*r;
 const parts=figs.map((f,i)=>`<g transform="translate(${pt1(cx(i%cols))} ${pt1(ry((i/cols)|0))})">${f.inner}</g>`);return{svg:`<svg xmlns="http://www.w3.org/2000/svg" width="${pt1(W*25.4/72)}mm" height="${pt1(H*25.4/72)}mm" viewBox="0 0 ${pt1(W)} ${pt1(H)}">${bg?`<rect width="${pt1(W)}" height="${pt1(H)}" fill="${bg}"/>`:''}${parts.join('')}</svg>`,wpt:W,hpt:H}};

/* ======== textos reproducibles ======== */
K.methods=function(o,en){const L=[];(o.ops||[]).forEach(x=>{const t=K.opText(x,en);if(t)L.push(t)});
 if(o.fit)L.push(o.fit);
 if(o.palette)L.push(en?`Colours were generated by perceptual (OKLab) interpolation of the "${o.palette}" palette${o.byValue?` and assigned ${o.log?'logarithmically':'linearly'} to the ${o.what||'variable'}`:''}, and verified for colour-vision-deficiency (protanopia, deuteranopia, tritanopia) and greyscale legibility.`:`Los colores se generaron por interpolación perceptual (OKLab) de la paleta «${o.palette}»${o.byValue?` y se asignaron de forma ${o.log?'logarítmica':'lineal'} a ${o.what||'la variable'}`:''}, y se comprobó su legibilidad para daltonismo (protanopía, deuteranopía, tritanopía) y en escala de grises.`);
 if(o.stats)L.push(o.stats);if(o.software)L.push(o.software);return L.join(' ')};
K.caption=function(o,en){const s=[];s.push(en?`Figure ${o.panel||''}. ${o.title||'[Describe the figure]'}.`:`Figura ${o.panel||''}. ${o.title||'[Describe la figura]'}.`);
 if(o.what)s.push(en?`${o.what}.`:`${o.what}.`);if(o.cond)s.push(en?`Conditions: ${o.cond}.`:`Condiciones: ${o.cond}.`);if(o.err)s.push(en?`Data are ${o.err}.`:`Los datos son ${o.err}.`);if(o.sig)s.push(o.sig);return s.join(' ')};
const num=v=>fin(v)?+(+v).toPrecision(6):null;
K.python=function(sp,meta){meta=meta||{};const L=[],q=s=>JSON.stringify(String(s));
 L.push('# Figura reproducible generada por Cuaderno científico · '+new Date().toISOString().slice(0,10));if(meta.log)L.push('# Procesado previo aplicado a los datos: '+meta.log.replace(/\n/g,' '));
 L.push('import numpy as np','import matplotlib.pyplot as plt','','mm = 1/25.4',`plt.rcParams.update({'font.family': 'sans-serif', 'font.sans-serif': ['Arial', 'Helvetica', 'DejaVu Sans'], 'font.size': ${sp.fs}, 'axes.linewidth': ${sp.aw}, 'svg.fonttype': 'none', 'pdf.fonttype': 42, 'lines.linewidth': ${sp.lw}})`,`fig, ax = plt.subplots(figsize=(${sp.w} * mm, ${sp.h} * mm), constrained_layout=True)`);
 if(sp.bars){const B=sp.bars;L.push(`names = ${JSON.stringify(B.groups.map(g=>g.n))}`,`means = ${JSON.stringify(B.groups.map(g=>num(g.m)))}`,`errs = ${JSON.stringify(B.groups.map(g=>num(g.e)||0))}`,`colors = ${JSON.stringify(B.groups.map(g=>g.color))}`,`ax.bar(range(len(names)), means, yerr=errs, color=colors, edgecolor='black', linewidth=${sp.aw*.7}, capsize=${(sp.fs*.3).toFixed(1)}, error_kw={'elinewidth': ${sp.aw}})`);
  if(sp.showPts){L.push(`points = ${JSON.stringify(B.groups.map(g=>(g.pts||[]).map(num)))}`,`for i, p in enumerate(points):`,`    ax.scatter(np.full(len(p), i) + np.linspace(-0.12, 0.12, len(p)), p, s=${(sp.ms*sp.ms*.4).toFixed(1)}, facecolor='white', edgecolor='black', linewidth=0.5, zorder=3)`)}
  L.push('ax.set_xticks(range(len(names)))',`ax.set_xticklabels(names${B.groups.length>6?', rotation=35, ha="right"':''})`);(B.sig||[]).forEach((s,k)=>{L.push(`# ${B.groups[s.a].n} vs ${B.groups[s.b].n}: ${s.t}`,`top = max(means[${s.a}] + errs[${s.a}], means[${s.b}] + errs[${s.b}]) * ${1.06+k*0.1}`,`ax.plot([${s.a}, ${s.a}, ${s.b}, ${s.b}], [top, top*1.02, top*1.02, top], color='black', linewidth=${sp.aw})`,`ax.text(${(s.a+s.b)/2}, top*1.025, ${q(s.t)}, ha='center', va='bottom')`)})}
 else{(sp.series||[]).filter(s=>!s.hidden).forEach((s,i)=>{const x=JSON.stringify(s.x.map(num)).replace(/null/g,'np.nan'),y=JSON.stringify(s.y.map(num)).replace(/null/g,'np.nan');L.push(`x${i} = np.array(${x}, dtype=float)`,`y${i} = np.array(${y}, dtype=float)`);const k=s.kind||'line';
   if(s.err)L.push(`e${i} = np.array(${JSON.stringify(s.err.map(num)).replace(/null/g,'np.nan')}, dtype=float)`);
   if(k=='pts'||k=='both')L.push(`ax.${s.err?`errorbar(x${i}, y${i}, yerr=e${i}, fmt='o', markersize=${sp.ms}, capsize=2`:`plot(x${i}, y${i}, 'o', markersize=${sp.ms}`}, color=${q(s.color)}${s.name?', label='+q(s.name):''})`);
   if(k!='pts')L.push(`ax.plot(x${i}, y${i}, color=${q(s.color)}${s.dash?', linestyle="--"':''}${k=='line'&&s.name?', label='+q(s.name):''})`)});
  if(sp.ylog)L.push("ax.set_yscale('log')");if(fin(sp.xmin)||fin(sp.xmax))L.push(`ax.set_xlim(${fin(sp.xmin)?sp.xmin:'None'}, ${fin(sp.xmax)?sp.xmax:'None'})`);if(fin(sp.ymin)||fin(sp.ymax))L.push(`ax.set_ylim(${fin(sp.ymin)?sp.ymin:'None'}, ${fin(sp.ymax)?sp.ymax:'None'})`);
  (sp.ann||[]).forEach(a=>{if(a.t=='v')L.push(`ax.axvline(${a.x}, color='0.35', linestyle='--', linewidth=${sp.aw})`);if(a.t=='h')L.push(`ax.axhline(${a.y}, color='0.35', linestyle='--', linewidth=${sp.aw})`);if(a.t=='shade')L.push(`ax.axvspan(${a.a}, ${a.b}, color='0.5', alpha=0.15, linewidth=0)`);if(a.t=='text')L.push(`ax.text(${a.x}, ${a.y}, ${q(a.text)})`)});
  if(sp.legend&&sp.legend.on)L.push('ax.legend(frameon=False)')}
 if(sp.xl)L.push(`ax.set_xlabel(${q(sp.xl)}${sp.bold?', fontweight="bold"':''})`);if(sp.yl)L.push(`ax.set_ylabel(${q(sp.yl)}${sp.bold?', fontweight="bold"':''})`);
 if(sp.axStyle=='open')L.push("ax.spines[['top', 'right']].set_visible(False)");if(sp.grid)L.push('ax.grid(alpha=0.15, linewidth=0.4)');
 if(sp.cbar&&sp.cbar.on&&sp.cbar.colors){L.push('from matplotlib.colors import LinearSegmentedColormap, Normalize, LogNorm',`cmap = LinearSegmentedColormap.from_list('escala', ${JSON.stringify(sp.cbar.colors)})`,`norm = ${sp.cbar.log?'LogNorm':'Normalize'}(vmin=${sp.cbar.vmin}, vmax=${sp.cbar.vmax})`,`cb = fig.colorbar(plt.cm.ScalarMappable(norm=norm, cmap=cmap), ax=ax, pad=0.02, fraction=0.05)`,`cb.set_label(${q(sp.cbar.title||'')})`)}
 if(sp.panel)L.push(`ax.text(-0.02, 1.02, ${q(sp.panel)}, transform=ax.transAxes, fontsize=${sp.fs*1.6}, fontweight='bold', va='bottom', ha='right')`);
 L.push("fig.savefig('figura.pdf')","fig.savefig('figura.svg')","fig.savefig('figura.png', dpi=600)");return L.join('\n')+'\n'};
})();
