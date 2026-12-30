/* Løb, gang og cykling med GPS. Turen gemmes løbende på telefonen, så den overlever, at appen bliver lukket. */
(()=>{
const A=window.APP,{st,$,esc,nf,fd,toast}=A,LS=localStorage,NK='tl:tur';
const SL={lob:{n:'Løb',v:'løb',max:9,hver:'løbetur'},gang:{n:'Gang',v:'gå',max:4,hver:'gåtur'},cykel:{n:'Cykling',v:'cykel',max:25,hver:'cykeltur'}};
let slags=SL[LS.getItem('tl:slags')]?LS.getItem('tl:slags'):'lob',aaben='',antal=20;
/* regning */
const R=Math.PI/180,afst=(a,b)=>{const x=(b[1]-a[1])*R*Math.cos((a[0]+b[0])/2*R),y=(b[0]-a[0])*R;return Math.hypot(x,y)*6371008.8};
const tid=s=>{s=Math.max(0,Math.floor(s));const h=Math.floor(s/3600),m=Math.floor(s/60)%60;return(h?h+':'+String(m).padStart(2,'0'):m)+':'+String(s%60).padStart(2,'0')};
const km=m=>(Math.floor(m/10)/100).toLocaleString('da-DK',{minimumFractionDigits:2,maximumFractionDigits:2});
const fart=(t,m,s)=>{if(m<20||s<3)return'–';if(t==='cykel')return nf(m/s*3.6,1);const p=Math.round(s/m*1000);return p>5999?'–':tid(p)},enhed=t=>t==='cykel'?'km/t':'min/km';
/* ruten pakkes som tekst (Googles polyline-format), så en tur kun fylder få kB */
const pak=P=>{let s='',a=0,b=0;const e=v=>{v=v<0?~(v<<1):v<<1;while(v>=32){s+=String.fromCharCode((32|v&31)+63);v>>=5}s+=String.fromCharCode(v+63)};for(const p of P){const x=Math.round(p[0]*1e5),y=Math.round(p[1]*1e5);e(x-a);e(y-b);a=x;b=y}return s};
const ud=s=>{const P=[];let i=0,a=0,b=0;const d=()=>{let v=0,k=0,c;do{c=s.charCodeAt(i++)-63;v|=(c&31)<<k;k+=5}while(c>=32&&i<s.length);return v&1?~(v>>1):v>>1};while(i<s.length){a+=d();b+=d();P.push([a/1e5,b/1e5])}return P};
const tynd=(P,tol)=>{if(P.length<3)return P;const keep=new Set([0,P.length-1]),S=[[0,P.length-1]];while(S.length){const[i,j]=S.pop(),c=Math.cos(P[i][0]*R),q=p=>[(p[1]-P[i][1])*c*111195,(p[0]-P[i][0])*111195],[ex,ey]=q(P[j]),l=ex*ex+ey*ey;let mx=0,k=0;for(let n=i+1;n<j;n++){const[x,y]=q(P[n]),t=l?Math.max(0,Math.min(1,(x*ex+y*ey)/l)):0,d=Math.hypot(x-t*ex,y-t*ey);if(d>mx){mx=d;k=n}}if(mx>tol){keep.add(k);S.push([i,k],[k,j])}}return P.filter((_,i)=>keep.has(i))};
/* punkter: [bredde, længde, sekunder i bevægelse, meter i alt] */
const vedM=(P,m)=>{let a=0,b=P.length-1;if(!P.length||m>P[b][3])return null;while(a<b){const c=(a+b)>>1;P[c][3]<m?a=c+1:b=c}const q=P[a],p=P[a-1];return p&&q[3]>p[3]?p[2]+(q[2]-p[2])*(m-p[3])/(q[3]-p[3]):q[2]};
const hurtigst=(P,m)=>{let b=null;for(const p of P){const e=vedM(P,p[3]+m);if(e===null)break;if(b===null||e-p[2]<b)b=e-p[2]}return b===null?null:Math.round(b)};
const flad=t=>t.dele.flat();
/* stykker af ruten; g = GPS'en var væk lige før stykket */
const stykker=t=>{const U=[];for(const d of t.dele){let s=null;if(d.length<2)continue;for(const p of d){if(!s||p[4])U.push(s={g:!!(s&&p[4]),p:[]});s.p.push(p)}}return U};
/* turen, der er i gang */
let lomme=false,tur=null,vagt=null,laas=null,ur=0,sidstGemt=0,sidsteFix=0,foelg=true,gps={k:'',t:''};
const iGang=()=>!!tur?.fra,sek=()=>tur?tur.foer+(tur.fra?(Date.now()-tur.fra)/1000:0):0;
const husk=()=>{if(!tur)return;tur.set=Date.now();sidstGemt=tur.set;try{LS.setItem(NK,JSON.stringify(tur.nat?{...tur,op:[]}:tur))}catch{toast('Telefonen er løbet tør for plads. Afslut turen, så den bliver gemt.')}};
const glem=()=>{tur=null;LS.removeItem(NK)};
async function vaagen(){if(!iGang()||document.hidden||laas||klar()&&!lomme)return;try{laas=await navigator.wakeLock.request('screen');laas.addEventListener('release',()=>{laas=null;tegnNu()})}catch{laas=null}tegnNu()}
/* i iPhone-appen (mappen iphone) måler telefonen selv, også når den er låst, og siden henter punkterne derfra */
const NAT=window.webkit?.messageHandlers?.gps||null;let natS=null;
const nat=async(k,t0,siden=1e15)=>{try{return natS=await NAT.postMessage({k,t0,siden})}catch{return null}};
/* med Overland må telefonen låses: egne punkter (log) og Overlands punkter (op) lægges sammen til én rute */
const OVK='tl:ov:',forbundet=p=>!!LS.getItem(OVK+p),klar=()=>!!tur?.ov&&!!tur.op.length&&(tur.nat||tur.op.some(p=>p[0]>Date.now()-60000&&p[0]<=tur.op[tur.op.length-1][0]-5000))&&(!tur.nat||natS?.koerer)&&Date.now()-tur.op[tur.op.length-1][0]<60000;
function regn(t){const O=t.op.filter(p=>p[3]>=0&&p[3]<=40),X=[...O];let j=0;for(const p of t.log){while(j<O.length&&O[j][0]<p[0]-6000)j++;if(!(j<O.length&&O[j][0]<=p[0]+6000))X.push(p)}X.sort((a,b)=>a[0]-b[0]);
 t.dele=[];t.hul=0;let foer=0,m=0,k=0;for(const[fra,til]of[...t.iv,...(t.fra?[[t.fra,Infinity]]:[])]){const d=[];let sidst=0,gab=false;while(k<X.length&&X[k][0]<fra)k++;for(;k<X.length&&X[k][0]<=til;k++){const[ms,a,b,n]=X[k],s=foer+(ms-fra)/1000,q=d[d.length-1];if(!q){d.push([a,b,s,m]);sidst=ms;continue}const v=afst(q,[a,b]);
   if(ms-sidst>30000&&v>50){t.hul+=Math.round((ms-sidst)/1000);gab=true}sidst=ms;if(v>=Math.max(5,Math.min(n*.6,14))&&s>q[2]&&v/(s-q[2])<=SL[t.slags].max){m=Math.round((m+v)*10)/10;d.push([a,b,s,m,...(gab?[1]:[])]);gab=false}}t.dele.push(d);foer+=(til-fra)/1000}
 if(!t.dele.length)t.dele=[[]]}
const sov=()=>{laas?.release?.().catch(()=>{});laas=null};
function lyt(){if(tur?.nat){gps={k:'',t:'Finder din placering …'};nat('start',tur.t0).then(()=>spoerg());return tegnNu()}if(vagt!==null)return;if(!navigator.geolocation){gps={k:'fejl',t:'Telefonen kan ikke finde din placering.'};return tegnNu()}
 gps={k:'',t:'Finder din placering …'};vagt=navigator.geolocation.watchPosition(fix,e=>{gps=e.code===1?{k:'fejl',t:'Appen må ikke se din placering. Giv lov i telefonens indstillinger, og prøv igen.'}:{k:'svag',t:'Leder efter GPS. Gå ud, hvor der er frit udsyn til himlen.'};if(e.code===1&&vagt!==null){navigator.geolocation.clearWatch(vagt);vagt=null}tegnNu()},{enableHighAccuracy:true,maximumAge:0,timeout:20000})}
const stopLyt=()=>{if(tur?.nat)nat('stop',tur.t0);if(vagt!==null)navigator.geolocation.clearWatch(vagt);vagt=null};
function fix(g){if(!tur)return;const{latitude:a,longitude:b,accuracy:n}=g.coords,p=[+a.toFixed(6),+b.toFixed(6)];
 gps=n<=20?{k:'god',t:'Godt GPS-signal'}:n<=40?{k:'svag',t:'Svagt GPS-signal'}:{k:'svag',t:'GPS-signalet er for svagt til at måle'};
 if(n<=100)her=p;
 if(tur.ov){if(iGang()&&n<=40){tur.log.push([Date.now(),...p,Math.round(n)]);regn(tur);sidsteFix=Date.now();if(Date.now()-sidstGemt>4000)husk()}}
 else if(iGang()&&n<=40){const nu=Date.now(),del=tur.dele[tur.dele.length-1],q=del[del.length-1],s=sek();
  if(!q){const f=flad(tur).pop();del.push([...p,s,f?f[3]:0]);sidsteFix=nu;husk()}
  else{const m=afst(q,p),dt=s-q[2],hul=(nu-sidsteFix)/1000;if(hul>30&&m>50){tur.hul=(tur.hul||0)+Math.round(hul);tur.gab=1}
   /* små udsving tæller ikke, og spring, der er hurtigere end muligt, bliver kasseret */
   if(m>=Math.max(5,Math.min(n*.6,14))&&dt>0&&m/dt<=SL[tur.slags].max){const f=Math.floor(q[3]/1000),x=q[3]+m;del.push([...p,Math.round(s*10)/10,Math.round(x*10)/10,...(tur.gab?[1]:[])]);delete tur.gab;
    if(Math.floor(x/1000)>f){const k=Math.floor(x/1000);toast(`${k} km på ${tid(s)}`);navigator.vibrate?.(200)}}
   sidsteFix=nu;if(nu-sidstGemt>4000)husk()}}
 tegnNu();tegnKort()}
const meter=()=>{const P=tur?flad(tur):[];return P.length?P[P.length-1][3]:0};
/* tempo nu: de seneste 30 sekunder */
const tempoNu=()=>{const P=tur.dele[tur.dele.length-1],s=sek();if(!iGang()||P.length<2||s-P[P.length-1][2]>15)return'–';const n=P.length-1;let i=n;while(i>0&&P[n][2]-P[i][2]<30)i--;return fart(tur.slags,P[n][3]-P[i][3],P[n][2]-P[i][2])};
function begynd(){if(tur)return location.hash='loebnu';if(!A.ready())return toast('Dine data er ikke hentet endnu. Prøv igen om lidt.');
 tur={pid:A.pid(),slags,t0:Date.now(),foer:0,fra:Date.now(),dele:[[]],...(NAT||forbundet(A.pid())?{ov:1,nat:NAT?1:0,log:[],op:[],iv:[]}:{})};her=null;foelg=true;sidsteFix=Date.now();husk();lyt();vaagen();spoerg();location.hash='loebnu'}
function pause(){if(!iGang())return;tur.foer=sek();if(tur.ov)tur.iv.push([tur.fra,Date.now()]);tur.fra=0;husk();stopLyt();sov();gps={k:'',t:'Turen er på pause'};tegnNu()}
function videre(){if(!tur||tur.fra||tur.slutter)return;delete tur.slut;tur.fra=Date.now();if(!tur.ov&&tur.dele[tur.dele.length-1].length)tur.dele.push([]);sidsteFix=Date.now();husk();lyt();vaagen();spoerg();tegnNu()}
/* måling til gemt tur */
function byg(t,s){const P=flad(t),m=P.length?P[P.length-1][3]:0,splits=[],b={};let f=0;for(let k=1;k*1000<=m;k++){const e=vedM(P,k*1000);splits.push(Math.round(e-f));f=e}
 for(const x of[1000,5000,10000]){const h=hurtigst(P,x);if(h)b[x]=h}
 return{type:t.slags,t0:t.t0,date:A.iso(new Date(t.t0)),sec:Math.round(s),m:Math.round(m),...(S=>({line:S.map(x=>pak(tynd(x.p,3))),...(S.some(x=>x.g)?{gab:S.flatMap((x,i)=>x.g?[i]:[])}:{})}))(stykker(t)),splits,best:b,...(t.hul?{hul:t.hul}:{})}}
/* GPX-fil fra en anden app eller et ur. Tiden mellem to stykker i filen er pause */
const TYP=[[/run|jog|løb|^9$/i,'lob'],[/walk|hik|gang|gå|^10$/i,'gang'],[/cycl|bik|ride|cykl|^1$/i,'cykel']];
function laesGpx(txt){const x=new DOMParser().parseFromString(txt,'text/xml'),E=(e,n)=>[...e.getElementsByTagNameNS('*',n)];if(x.querySelector('parsererror')||!E(x,'trkpt').length)throw'Filen er ikke en GPX-fil med en rute.';
 const ty=E(x,'type').find(e=>e.parentNode.localName==='trk')?.textContent.trim()||'',t={slags:TYP.find(([k])=>k.test(ty))?.[1]||slags,t0:0,dele:[],hul:0};let foer=0,m=0,alt=0;
 for(const g of E(x,'trkseg')){const d=[];let t1=0,sidst=0;for(const e of E(g,'trkpt')){const a=+e.getAttribute('lat'),b=+e.getAttribute('lon'),n=Date.parse(E(e,'time')[0]?.textContent.trim());if(!e.hasAttribute('lat')||!(Math.abs(a)<=90&&Math.abs(b)<=180))continue;alt++;if(!n)continue;t.t0||=n;t1||=n;if(n<sidst)continue;sidst=n;
   const s=foer+(n-t1)/1000,q=d[d.length-1];if(!q){d.push([a,b,s,m]);continue}const v=afst(q,[a,b]);if(v>=5&&s>q[2]&&v/(s-q[2])<=SL[t.slags].max){m+=v;d.push([a,b,s,m])}}
  if(d.length){t.dele.push(d);foer+=(sidst-t1)/1000}}
 if(!t.t0)throw alt?'Filen mangler tidspunkter, så tempoet kan ikke regnes ud.':'Filen er ikke en GPX-fil med en rute.';if(t.t0>Date.now()+864e5)throw'Turen i filen ligger i fremtiden.';if(m<50)throw'Turen i filen er under 50 meter.';return byg(t,foer)}
/* Overland måler med låst telefon og sender selv punkterne til databasen. Her bliver de til almindelige ture */
function fraPunkter(o){const t={slags:o.slags,t0:o.tur,dele:[[]],hul:0},d=t.dele[0];let m=0,sidst=0,gab=false;
 for(const[ms,a,b,n]of o.p){const s=(ms-o.tur)/1000;if(n<0||n>40||s<0)continue;const q=d[d.length-1];if(!q){d.push([a,b,s,0]);sidst=ms;continue}const v=afst(q,[a,b]);
  if(ms-sidst>30000&&v>50){t.hul+=Math.round((ms-sidst)/1000);gab=true}sidst=ms;if(v>=Math.max(5,Math.min(n*.6,14))&&s>q[2]&&v/(s-q[2])<=SL[o.slags].max){m+=v;d.push([a,b,s,m,...(gab?[1]:[])]);gab=false}}
 return m<50?null:byg(t,((o.slut||sidst)-o.tur)/1000)}
let ov=null,ovSidst=0,ovPid='',ovKoerer=false;
async function hentOverland(nu){const p=A.pid();if(ovPid!==p){ov=null;ovPid=p;ovSidst=0;tegnOv();$('ovlink').hidden=true}if(ovKoerer||document.hidden||!A.ready()||!nu&&Date.now()-ovSidst<15000)return;ovKoerer=true;ovSidst=Date.now();
 try{const r=await SYNK.kald(p,'raa_hent');if(!r||A.pid()!==p||!A.ready())return;ov=r;r.sat&&r.sidst?LS.setItem(OVK+p,'1'):LS.removeItem(OVK+p);const vaek=[];let nye=0,sidste='',korte=0;
  for(const o of r.ture){if(!SL[o.slags]){vaek.push(o.tur);continue}const i='o'+o.tur.toString(36);if(!Object.values(st.runs).some(x=>x&&Math.abs(x.t0-o.tur)<6e4)){const d=fraPunkter(o);if(d){st.runs[i]=d;A.write('runs',i);nye++;sidste=i;continue}if(o.p.length)korte++}
   /* punkterne slettes først, når turen er nået frem til databasen */
   if(!SYNK.venter(p))vaek.push(o.tur)}
  if(vaek.length)await SYNK.kald(p,'raa_faerdig',{ture:vaek});
  if(nye){A.draw();toast(nye===1?`Ny tur fra Overland: ${km(st.runs[sidste].m)} km`:`${nye} nye ture fra Overland`)}else if(korte)toast('En tur fra Overland var under 50 meter og blev ikke gemt.');if(r.ture.length)setTimeout(()=>hentOverland(true),nye?4000:SYNK.venter(p)?15000:500)}finally{ovKoerer=false;tegnOv()}}
function tegnOv(){const f=ov?.sidst;$('ovstat').hidden=!ov?.sat;$('lhint').textContent=NAT?'Du kan låse telefonen og bruge andre apps undervejs.':forbundet(A.pid())?'Tryk Læg i lommen, når du er i gang. Så bliver skærmen sort, og ruten bliver målt hele vejen. Lås kun telefonen, hvis appen skriver, at du må.':'Tryk Læg i lommen, når du er i gang. Så bliver skærmen sort, og ruten bliver målt hele vejen. Lås ikke telefonen på sideknappen.';$('ovstat').textContent=f?`Overland er forbundet. Sidste kontakt ${fd(A.iso(new Date(f)))} kl. ${new Date(f).toLocaleTimeString('da-DK',{hour:'2-digit',minute:'2-digit'})}.`:'Overland har ikke sendt noget endnu. Slå Tracking til i Overland, og tryk Send Now.';$('ovny').textContent=ov?.sat?'Forbind Overland igen':'Forbind Overland'}
$('ovny').onclick=async()=>{if(!A.ready())return toast('Dine data er ikke hentet endnu. Prøv igen om lidt.');$('ovny').disabled=true;const p=A.pid(),r=await SYNK.kald(p,'overland_noegle');$('ovny').disabled=false;if(!r||A.pid()!==p)return toast('Det kræver net. Prøv igen.');
 const u=window.KONF.url+'/functions/v1/overland';$('ovaabn').href='overland://setup?'+Object.entries({url:u,token:r.noegle,device_id:p}).map(([k,v])=>k+'='+encodeURIComponent(v)).join('&');$('ovu').value=u;$('ovk').value=r.noegle;$('ovlink').hidden=false;ov={...(ov||{}),sat:true,sidst:null};tegnOv()};
for(const[b,i]of[['ovcu','ovu'],['ovck','ovk']])$(b).onclick=async()=>{try{await navigator.clipboard.writeText($(i).value);toast('Kopieret')}catch{$(i).select();toast('Hold fingeren på teksten for at kopiere.')}};
setInterval(()=>hentOverland(),60000);setInterval(()=>{if(!$('v-loeb').hidden&&ov?.sat&&!ov.sidst)hentOverland(true)},5000);
$('lhent').onclick=()=>$('lfil').click();
$('lfil').onchange=async()=>{const F=[...$('lfil').files];$('lfil').value='';if(!F.length)return;if(!A.ready())return toast('Dine data er ikke hentet endnu. Prøv igen om lidt.');const ny=[],hvem=A.pid();let fejl='',kendt=0;
 for(const f of F)try{if(f.size>3e7)throw'Filen er for stor.';const d=laesGpx(await f.text()),i='g'+d.t0.toString(36);if(!A.ready()||A.pid()!==hvem)return;if(Object.values(st.runs).some(o=>o&&Math.abs(o.t0-d.t0)<6e4)){kendt++;continue}st.runs[i]=d;A.write('runs',i);ny.push(i)}catch(e){fejl=typeof e==='string'?e:'Filen kunne ikke læses.'}
 if(!ny.length)return toast(fejl||'Turen er allerede hentet.');if(!tur)slags=st.runs[ny[0]].type;if(ny.length===1){aaben=ny[0];location.hash='tur'}else A.draw();
 toast((ny.length===1?'Turen er hentet':`${ny.length} ture er hentet`)+(fejl?'. En fil kunne ikke læses.':''),()=>{for(const i of ny){delete st.runs[i];A.write('runs',i)}location.hash='loeb';A.draw()})};
/* Overland i en tur, der er startet her i appen */
let spoerger=false;
async function punkter(t,siden){if(t.nat){if(!NAT)return null;const r=await nat('hent',t.t0,siden);if(!r)return null;t.op=[...(siden?t.op:[]),...r.p];return r}
 for(;;){const r=await SYNK.kald(t.pid,'maal',{t0:t.t0,slags:t.slags,slut:t.slut||0,siden});if(!r)return null;if(t.pid===A.pid()&&ov)ov.sidst=r.sidst;const X=new Map((siden?t.op:[]).map(p=>[p[0],p]));for(const p of r.p)X.set(p[0],p);t.op=[...X.values()].sort((a,b)=>a[0]-b[0]);if(r.p.length<5000)return r;siden=r.p[4999][0]}}
async function spoerg(){const t=tur;if(!t?.ov||spoerger||document.hidden)return;spoerger=true;try{const n=t.op.length,r=await punkter(t,n?t.op[n-1][0]:0);if(tur!==t)return;t.net=!!r;if(t.nat&&r){const o=t.op[t.op.length-1],a=o&&Date.now()-o[0]<20000?o[3]:null;if(o)her=[o[1],o[2]];gps=r.lov==='nej'||r.fejl==='nej'?{k:'fejl',t:'Appen må ikke se din placering. Giv lov i telefonens indstillinger, og prøv igen.'}:r.lov==='spoerg'?{k:'',t:'Giv appen lov til at se din placering.'}:!r.praecis?{k:'fejl',t:'Slå Præcis placering til for appen i telefonens indstillinger.'}:a===null?{k:'svag',t:'Leder efter GPS. Gå ud, hvor der er frit udsyn til himlen.'}:a<=20?{k:'god',t:'Godt GPS-signal'}:{k:'svag',t:a<=40?'Svagt GPS-signal':'GPS-signalet er for svagt til at måle'}}if(t.op.length!==n){regn(t);if(!t.nat||Date.now()-sidstGemt>4000)husk();tegnKort()}if(klar()&&laas&&!lomme)sov();tegnNu()}finally{spoerger=false}}
setInterval(()=>{if(iGang())spoerg()},NAT?1000:5000);
/* ture, der er gemt, før Overland havde sendt det sidste */
const EK='tl:efter',efter=()=>{try{return JSON.parse(LS.getItem(EK))||[]}catch{return[]}},gemEfter=l=>{try{l.length?LS.setItem(EK,JSON.stringify(l)):LS.removeItem(EK)}catch{}};
let efterKoerer=false;
async function hentEfter(){const p=A.pid();if(efterKoerer||document.hidden||!A.ready()||!efter().some(t=>t.pid===p))return;efterKoerer=true;
 try{for(const t of efter().filter(t=>t.pid===p)){const slet=()=>gemEfter(efter().filter(x=>x.id!==t.id)),r=await punkter(t,t.op.length?t.op[t.op.length-1][0]:0);if(!r||A.pid()!==p||!A.ready())return;
  if(st.runs[t.id]){regn(t);const d=byg(t,t.foer);if(JSON.stringify(d)!==JSON.stringify(st.runs[t.id])&&d.m>=50){st.runs[t.id]=d;A.write('runs',t.id);if(aaben===t.id)vist='';A.draw();setTimeout(hentEfter,3000)}}
  if(!st.runs[t.id]||t.op.some(x=>x[0]>=t.slut)||Date.now()-t.slut>1728e5){if(!SYNK.venter(p)&&await SYNK.kald(p,'raa_faerdig',{ture:[t.t0]}))slet()}}}finally{efterKoerer=false}}
setInterval(hentEfter,10000);
async function afslut(){if(!tur)return;if(tur.ov&&!tur.slutter){const t=tur;t.slut=t.iv[t.iv.length-1][1];t.slutter=1;$('lknap').querySelectorAll('button').forEach(b=>b.disabled=true);$('lgps').textContent=t.nat?'Gemmer turen …':'Henter det sidste fra Overland …';
  const ud=Date.now()+(navigator.onLine===false?0:6000);try{for(;;){const r=await Promise.race([punkter(t,t.op.length?t.op[t.op.length-1][0]:0),new Promise(k=>setTimeout(()=>k(null),6000))]);if(!r||t.nat||t.op.some(x=>x[0]>=t.slut)||Date.now()>ud)break;await new Promise(k=>setTimeout(k,1500))}}finally{delete t.slutter;$('lknap').dataset.i=''}
  if(tur!==t)return;if(t.fra){delete t.slut;return tegnNu()}regn(t);husk();tegnNu()}
 const m=meter(),s=sek();
 if(m<50){if(tur.ov)delete tur.slut;return toast(tur.ov&&!tur.nat&&!tur.op.length?'Der er ingen rute endnu. Åbn Overland, vent lidt, og prøv igen.':'Turen er under 50 meter og kan ikke gemmes. Fortsæt, eller slet den.')}
 if(!A.ready()||A.pid()!==tur.pid)return toast('Turen ligger på telefonen, men kan ikke gemmes endnu. Log ind i din egen profil, og prøv igen.');
 const id='t'+tur.t0.toString(36);st.runs[id]=byg(tur,s);A.write('runs',id);const mangler=tur.ov&&!tur.nat&&!tur.op.some(x=>x[0]>=tur.slut);
 if(tur.ov&&!tur.nat)gemEfter([...efter(),{id,pid:tur.pid,slags:tur.slags,t0:tur.t0,slut:tur.slut,iv:tur.iv,foer:tur.foer,fra:0,log:tur.log,op:tur.op}]);glem();aaben=id;toast(mangler?'Turen er gemt. Mangler der noget af ruten, kommer det, når Overland har sendt det.':'Turen er gemt');location.replace('#tur')}
function kasser(){const t=tur;if(!t||t.slutter)return;if(t.ov&&!t.nat)SYNK.kald(t.pid,'raa_faerdig',{ture:[t.t0]});glem();stopLyt();sov();location.replace('#loeb');toast('Turen er slettet',()=>{if(tur)return;tur=t;husk();location.hash='loebnu'})}
/* kort hentes først, når der er brug for det */
let bib=null;const hentKort=()=>bib??=new Promise((ok,nej)=>{const l=document.createElement('link');l.rel='stylesheet';l.href='kort/leaflet.css';document.head.prepend(l);const s=document.createElement('script');s.src='kort/leaflet.js';s.onload=()=>ok(window.L);s.onerror=()=>{bib=null;nej()};document.head.append(s)});
const nytKort=(L,el)=>{const k=L.map(el,{zoomControl:false,attributionControl:false}).setView([56.1,10.6],6);L.control.attribution({prefix:false}).addTo(k);L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>'}).addTo(k);return k};
const streg=(L,g,P)=>{L.polyline(P,{color:'#fff',weight:9,opacity:.9,interactive:false}).addTo(g);L.polyline(P,{color:'#2453c0',weight:5,interactive:false}).addTo(g)};
const rute=(L,g,D,G)=>{D.forEach((d,i)=>{if(G(i)&&i){L.polyline([D[i-1].at(-1),d[0]],{color:'#5b6b80',weight:4,dashArray:'2 9',interactive:false}).addTo(g)}});D.forEach(d=>{if(d.length>1)streg(L,g,d)})};
let her=null,nk=null,ng=null,prik=null,nuTegnet=0;
function tegnKort(tving){if(!tur||lomme||$('v-loebnu').hidden)return;hentKort().then(L=>{if(!tur||$('v-loebnu').hidden)return;
 if(!nk){nk=nytKort(L,$('lkort'));nk.on('dragstart',()=>{foelg=false;$('lfind').hidden=false});ng=L.layerGroup().addTo(nk);nuTegnet=0}
 nk.invalidateSize({pan:false});const n=flad(tur).length;if(n!==nuTegnet||tving){nuTegnet=n;ng.clearLayers();const S=stykker(tur);rute(L,ng,S.map(x=>x.p.map(p=>[p[0],p[1]])),i=>S[i].g)}
 const h=her||flad(tur).pop();if(h){const q=[h[0],h[1]];prik?prik.setLatLng(q):prik=L.circleMarker(q,{radius:9,color:'#fff',weight:3,fillColor:'#ffb800',fillOpacity:1,interactive:false});prik.addTo(nk).bringToFront();if(foelg)nk.setView(q,Math.max(nk.getZoom(),16),{animate:false})}}).catch(()=>{})}
function tegnNu(){if(!tur||$('v-loebnu').hidden||tur.slutter)return luk();const m=meter(),s=sek(),i=iGang();$('lkmt').textContent=km(m);$('ltid').textContent=tid(s);$('ltem').textContent=tempoNu();$('lsnit').textContent=fart(tur.slags,m,s);$('ltemt').textContent=tur.slags==='cykel'?'Fart nu':'Tempo nu';$('lsnitt').textContent='Snit, '+enhed(tur.slags);
 const stille=i&&!tur.nat&&gps.k==='god'&&(Date.now()-sidsteFix)>20000;const o=i&&!tur.nat&&klar()&&(stille||gps.k!=='god');$('lgps').className=o?'god':stille?'svag':gps.k;$('lgps').textContent=o?'Overland måler din rute':stille?'Leder efter GPS …':gps.t+(i&&!laas&&!klar()&&gps.k!=='fejl'?(gps.t.endsWith('…')||gps.t.endsWith('.')?'':'.')+' Hold selv skærmen tændt.':'');
 tegnLaas(i);if($('lknap').dataset.i!==String(i)){$('lknap').dataset.i=i;$('lknap').innerHTML=i?'<button class="main hel" data-g="pause">Pause</button>':'<button class="gul" data-g="videre">Fortsæt</button><button class="main" data-g="slut">Afslut og gem</button>'}$('lslet').hidden=i;$('llom').hidden=!i||!!tur.nat;if(!i)luk();if(lomme){$('lokm').textContent=km(m);$('lotid').textContent=tid(s);$('logps').textContent=!laas?'Skærmen kan slukke af sig selv. Sæt Autolås til Aldrig i telefonens indstillinger under Skærm og lysstyrke.':gps.k==='god'&&!stille?'Ruten bliver målt':'Leder efter GPS …'}}
/* lommeskærm: skærmen er tændt, men sort og låst for tryk, så GPS'en kører videre. En hjemmeside får ingen GPS, når telefonen er låst */
function luk(){if(!lomme)return;lomme=false;$('lomme').hidden=true;if(klar())sov();tegnKort(true)}
$('llom').onclick=()=>{if(!iGang())return;lomme=true;$('lomme').hidden=false;vaagen();tegnNu();$('lolaas').focus({preventScroll:true})};
{let u=0;const b=$('lolaas'),af=()=>{clearTimeout(u);u=0;b.classList.remove('hold')},ned=()=>{if(u)return;b.classList.add('hold');u=setTimeout(()=>{af();luk();tegnNu()},1200)};b.addEventListener('pointerdown',ned);for(const k of['pointerup','pointercancel','pointerleave'])b.addEventListener(k,af);b.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();ned()}});b.addEventListener('keyup',af);$('lomme').addEventListener('contextmenu',e=>e.preventDefault());$('lomme').addEventListener('touchmove',e=>e.preventDefault(),{passive:false})}
function tegnLaas(i){const o=$('llaas'),k=klar();o.hidden=!i;if(!i)return;const lang=Date.now()-tur.fra>60000,s=!tur.ov?'':k?'k':tur.nat?'g':tur.net===false?'n':lang?'v':'s';o.className=k?'klar':'';$('llaast').textContent=!tur.ov?tur.hul>60?`Ruten mangler ${Math.round(tur.hul/60)} min, fordi telefonen var låst. Tryk Læg i lommen i stedet for at låse den.`:'Lås ikke telefonen, for så stopper målingen. Tryk Læg i lommen, hvis den skal i lommen.':{k:'Klar. Du kan låse telefonen eller bruge andre apps.',g:'Venter på GPS. Lås ikke telefonen endnu.',n:'Ingen forbindelse til databasen. Hold skærmen tændt, til der er net.',v:(tur.hul>60?`Ruten mangler ${Math.round(tur.hul/60)} min. `:'')+'Overland sender ikke noget, så lås ikke telefonen. Tryk Læg i lommen, eller åbn Overland, og slå Tracking til.',s:'Lås ikke telefonen endnu. Venter på Overland. Du kan også trykke Læg i lommen.'}[s];$('llaasa').hidden=s!=='v'}
$('lknap').onclick=e=>({pause,videre,slut:afslut})[e.target.dataset.g]?.();$('lslet').onclick=kasser;$('lstart').onclick=begynd;$('lfind').onclick=()=>{foelg=true;$('lfind').hidden=true;tegnKort()};
/* oversigt */
const alle=()=>Object.entries(st.runs).filter(([,r])=>r&&r.m).sort((a,b)=>b[1].t0-a[1].t0);
const mini=r=>{const D=(r.line||[]).map(ud),P=D.flat();if(P.length<2)return'<svg class="rute" viewBox="0 0 52 52" aria-hidden="true"></svg>';const c=Math.cos(P[0][0]*R),X=P.map(p=>p[1]*c),Y=P.map(p=>-p[0]),x=Math.min(...X),y=Math.min(...Y),w=Math.max(...X)-x,h=Math.max(...Y)-y,k=34/Math.max(w,h,1e-6);return`<svg class="rute" viewBox="0 0 52 52" aria-hidden="true"><path d="${D.map(d=>'M'+d.map(p=>((p[1]*c-x)*k+26-w*k/2).toFixed(1)+' '+((-p[0]-y)*k+26-h*k/2).toFixed(1)).join('L')).join('')}"/></svg>`};
const naar=r=>{const d=new Date(r.t0);return A.cap(fd(r.date,{weekday:'long',day:'numeric',month:'long',year:r.date.slice(0,4)===A.today().slice(0,4)?undefined:'numeric'}))+' kl. '+String(d.getHours()).padStart(2,'0')+'.'+String(d.getMinutes()).padStart(2,'0')};
function tegnListe(){const X=alle().filter(([,r])=>r.type===slags),ro=A.RO(),t=A.today(),man=A.shift(t,-A.wdOf(t));
 $('ltype').innerHTML=Object.entries(SL).map(([k,s])=>`<button data-s="${k}" aria-pressed="${k===slags}">${s.n}</button>`).join('');
 $('lstart').hidden=$('lhint').hidden=$('lhent').hidden=ro;$('lvej').hidden=ro||!!NAT;$('lstart').textContent=tur?'Tilbage til turen':`Start ${SL[slags].hver}`;$('lstart').className='main wide';
 const U=[];for(let i=7;i>=0;i--){const m=A.shift(man,-7*i),e=A.shift(m,6),l=X.filter(([,r])=>r.date>=m&&r.date<=e);U.push([m,l.reduce((s,[,r])=>s+r.m,0),l.length])}
 const mx=Math.max(...U.map(u=>u[1]),1),nu=U[7];$('lstat').hidden=!X.length;$('ltom').hidden=!!X.length;$('ltom').textContent=ro?`Der er ingen ${SL[slags].hver}e endnu.`:`Når du har gemt din første ${SL[slags].hver}, ser du ruten, tempoet og kilometer pr. uge her.`;if(ro)$('ltom').textContent='Der er ingen gemte ture endnu.';
 if(X.length){$('lugeh').textContent=nu[2]?`${km(nu[1])} km i denne uge`:'Ingen ture i denne uge endnu';
  $('luge').innerHTML=U.map(([m,v],i)=>`<div class="${v?'':'nul'}"><b>${v?nf(v/1000,v<99500?1:0):''}</b><i style="height:${Math.round(v/mx*82)}px"></i>${i===7?'Nu':'Uge '+uge(m)}</div>`).join('');
  const L=X.reduce((a,b)=>b[1].m>a[1].m?b:a),B=d=>{const l=X.filter(([,r])=>r.best?.[d]);return l.length?Math.min(...l.map(([,r])=>r.best[d])):null},b1=B(1000),b5=B(5000);
  $('lfakta').innerHTML=[[km(L[1].m)+' km','Længste tur'],...(slags==='cykel'?[[nf(Math.max(...X.map(([,r])=>r.m/r.sec*3.6)),1)+' km/t','Højeste snit']]:[[b1?tid(b1):'–','Hurtigste km']]),[b5?tid(b5):'–','Hurtigste 5 km']].map(([a,b])=>`<div><span class="num">${a}</span><span>${b}</span></div>`).join('')}
 $('lliste').innerHTML=X.slice(0,antal).map(([i,r])=>`<li><button data-r="${esc(i)}">${mini(r)}<span><b>${esc(naar(r).split(' kl.')[0])}</b><small>${tid(r.sec)}, ${fart(r.type,r.m,r.sec)} ${enhed(r.type)}</small></span><span class="num">${km(r.m)} km</span></button></li>`).join('');$('lliste').hidden=!X.length;$('lflere').hidden=X.length<=antal}
const uge=s=>{const d=A.D(s);d.setDate(d.getDate()+3);const j=new Date(d.getFullYear(),0,4,12);return 1+Math.round(((d-j)/864e5-3+(j.getDay()+6)%7)/7)};
$('ltype').onclick=e=>{const s=e.target.dataset.s;if(!s)return;if(tur)return toast('Afslut den tur, der er i gang, først.');slags=s;antal=20;LS.setItem('tl:slags',s);tegnListe()};
$('lliste').onclick=e=>{const b=e.target.closest('[data-r]');if(b){aaben=b.dataset.r;location.hash='tur'}};$('lflere').onclick=()=>{antal+=20;tegnListe()};
/* én tur */
let tk=null,tg=null,vist='';
function tegnTur(){const r=st.runs[aaben];if(!r){if(A.loaded())location.replace('#loeb');return}
 $('th').textContent=`${km(r.m)} km ${SL[r.type]?.v==='løb'?'løb':r.type==='gang'?'gang':'cykling'}`;$('tsub').textContent=naar(r);
 $('tfakta').innerHTML=[[tid(r.sec),'Tid'],[fart(r.type,r.m,r.sec),(r.type==='cykel'?'Snitfart, ':'Snittempo, ')+enhed(r.type)],r.best?.[5000]?[tid(r.best[5000]),'Hurtigste 5 km']:[r.best?.[1000]?tid(r.best[1000]):'–','Hurtigste km']].map(([a,b])=>`<div><span class="num">${a}</span><span>${b}</span></div>`).join('');
 const S=r.splits||[],h=Math.min(...S),rest=r.m-S.length*1000;$('tsplitw').hidden=!S.length;$('tsplit').innerHTML=S.map((s,i)=>`<li><span>${i+1} km</span><span class="bar"><i style="width:${Math.round(h/s*100)}%"></i></span><span class="num">${r.type==='cykel'?nf(3600/s,1)+' km/t':tid(s)}</span></li>`).join('');
 $('tnote').hidden=!r.hul;$('tnote').textContent=r.hul?`GPS'en var væk i ${r.hul<90?r.hul+' sekunder':Math.round(r.hul/60)+' minutter'}. ${r.gab?'Dér er ruten stiplet':'Dér er ruten tegnet som en lige streg'}, og distancen kan være for kort. Det sker, når telefonen er låst. Tryk Læg i lommen, når du er i gang, så måler den hele vejen.`:'';$('tslet').hidden=!A.ready();
 const D=(r.line||[]).map(ud);$('tkort').hidden=!D.length;if(D.length)hentKort().then(L=>{if($('v-tur').hidden||aaben!==($('v-tur').dataset.id=aaben))return;if(!tk){tk=nytKort(L,$('tkort'));L.control.zoom({position:'topright',zoomInTitle:'Zoom ind',zoomOutTitle:'Zoom ud'}).addTo(tk);tg=L.featureGroup().addTo(tk)}
  tk.invalidateSize({pan:false});if(vist===aaben)return;vist=aaben;tg.clearLayers();rute(L,tg,D,i=>r.gab?.includes(i));const o=(p,c,t)=>L.circleMarker(p,{radius:8,color:'#fff',weight:3,fillColor:c,fillOpacity:1}).bindTooltip(t).addTo(tg);o(D[0][0],'#1f9d57','Start');o(D.at(-1).at(-1),'#0f1a2e','Slut');tk.fitBounds(tg.getBounds(),{padding:[26,26],maxZoom:17,animate:false})}).catch(()=>{$('tkort').hidden=true})}
$('tslet').onclick=()=>{const i=aaben,r=st.runs[i];if(!r||!A.ready())return;delete st.runs[i];A.write('runs',i);location.replace('#loeb');toast('Turen er slettet',()=>{st.runs[i]=r;A.write('runs',i);A.draw()})};$('tback').onclick=()=>location.hash='loeb';
function tegn(v){const n=v==='loebnu'&&!!tur;document.body.classList.toggle('lober',n);clearInterval(ur);ur=0;if(v==='loebnu'){if(!tur)return location.replace('#loeb');ur=setInterval(tegnNu,1000);tegnNu();tegnKort(true);if(iGang()){lyt();vaagen();spoerg()}}if(v==='loeb'){tegnListe();tegnOv()}hentOverland();hentEfter();if(v==='tur')tegnTur()}
document.addEventListener('visibilitychange',()=>{if(document.hidden)husk();else{vaagen();tegnNu();tegnKort();spoerg();hentEfter();hentOverland()}});addEventListener('pagehide',husk);
window.LOEB={tegn,tur:()=>tur?.pid||'',nulstil(){aaben='';vist='';antal=20}};
/* blev appen lukket midt i en tur, står den på pause fra sidste gang, den blev gemt */
try{const t=JSON.parse(LS.getItem(NK));if(t?.dele&&SL[t.slags]){delete t.slutter;if(t.ov&&t.fra){if(Date.now()-t.set>432e5){const X=[...t.log,...t.op].map(p=>p[0]),z=Math.max(t.fra,t.set,...X.slice(-1),...(t.op.length?[t.op[t.op.length-1][0]]:[]));t.foer+=(z-t.fra)/1000;t.iv.push([t.fra,z]);t.fra=0}}else if(t.fra){t.foer+=Math.max(0,(t.set-t.fra)/1000);t.fra=0;t.afbrudt=true}tur=t;slags=t.slags;gps={k:'',t:t.afbrudt?'Appen blev lukket, så turen er sat på pause':t.fra?'Finder din placering …':'Turen er på pause'};if(t.nat&&t.fra)setTimeout(()=>{if(!iGang())return;lyt();location.hash='loebnu'},0)}}catch{}
})();
