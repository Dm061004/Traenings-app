/* Mad: stregkoder, egne varer, kalorier og protein. Én post pr. dag i mad, én pr. vare i varer (tal pr. 100 g). */
(()=>{
const A=window.APP,{st,$,esc,nf,toast,shift,today,cap,fd}=A,OFF='https://world.openfoodfacts.org';
const r1=n=>Math.round(n*10)/10,norm=s=>String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ø/g,'oe').replace(/æ/g,'ae');
const tal=v=>{const n=parseFloat(String(v).replace(/\s/g,'').replace(',','.'));return isFinite(n)&&n>=0?n:null};
/* cirkatal pr. 100 g: navn|kcal|protein|en almindelig portion i gram */
const B=`Kyllingebryst, stegt|165|31|150
Kyllingebryst, råt|110|23|150
Kyllingelår uden skind, stegt|190|25|120
Hakket oksekød 4-7 %, stegt|170|27|125
Hakket oksekød 8-12 %, stegt|215|26|125
Oksebøf, stegt|200|29|200
Svinemørbrad, stegt|145|27|150
Flæskesteg|290|25|100
Laks, bagt|206|22|125
Torsk, kogt|95|21|150
Tun i vand, drænet|110|25|100
Rejer, kogte|90|20|100
Makrel i tomat|200|12|60
Æg|140|12,5|55
Æggehvide|50|11|33
Ris, kogte|130|2,7|200
Ris, tørre|355|7,5|70
Pasta, kogt|150|5,5|200
Pasta, tør|355|12,5|100
Kartofler, kogte|80|2|200
Søde kartofler, bagte|90|2|200
Pommes frites|290|3,5|150
Rugbrød|210|6|50
Franskbrød|260|8,5|35
Bolle|270|9|60
Havregryn|370|13|60
Müsli|380|10|50
Cornflakes|375|8|30
Skyr, naturel|62|11|200
Græsk yoghurt 2 %|73|9|200
Yoghurt naturel|63|4|200
Hytteost|85|12|100
Skummetmælk|35|3,6|200
Minimælk|37|3,6|200
Letmælk|47|3,5|200
Sødmælk|63|3,4|200
Kakaomælk|62|3,5|250
Ost 30+|260|30|20
Ost 45+|350|25|20
Smør|740|0,7|10
Olivenolie|880|0|10
Mayonnaise|720|1|15
Ketchup|100|1,2|15
Proteinpulver, valle|390|78|30
Peanutbutter|610|26|20
Mandler|600|21|30
Cashewnødder|580|18|30
Banan|90|1,1|120
Æble|52|0,3|150
Pære|57|0,4|150
Appelsin|47|0,9|150
Blåbær|50|0,7|100
Jordbær|33|0,7|100
Vindruer|68|0,6|100
Avocado|190|2|70
Broccoli|33|2,8|100
Gulerod|38|0,8|80
Agurk|13|0,7|100
Tomat|18|0,9|80
Majs|90|3|80
Ærter|80|5,5|80
Kidneybønner|115|8|100
Kikærter|130|7,5|100
Linser, kogte|115|9|150
Tofu|125|13|100
Leverpostej|250|11|20
Skinkepålæg|105|19|20
Kyllingepålæg|100|20|20
Spegepølse|420|18|10
Pizza|250|11|350
Burger|250|13|220
Hotdog|260|10|130
Mørk chokolade|560|8|20
Mælkechokolade|540|7|25
Chips|530|6|50
Vingummi|340|5|50
Øl|42|0,4|330
Sodavand|42|0|330
Juice|45|0,6|200`.split('\n').map(l=>{const[n,k,p,s]=l.split('|');return['b_'+norm(n).replace(/[^a-z0-9]+/g,'_'),{n,k:+k,p:tal(p),s:+s,b:1}]});
let dag='',q='',net=null,soeger=0,valg=null,andre={},visAlle=false;
const d0=()=>dag||today(),L=d=>st.mad[d]?.l||[],sum=(d,k)=>L(d).reduce((s,x)=>s+(x[k]||0),0),maal=()=>{const w=st.body[Object.keys(st.body).sort().pop()]?.kg||0,p=A.pref();return{p:p.mp??(w?Math.round(w*1.8/5)*5:0),k:p.mk||0}};
const rk=(n,v,g,u)=>`<div class="mrk"><b>${n}</b><span class="num">${nf(v,0)}${g?` af ${nf(g,0)}`:''}${u}</span>${g?`<span class="bar"><i style="width:${Math.min(100,v/g*100)}%;background:var(${n==='Protein'&&v>=g?'--r0':'--m2'})"></i></span>`:''}</div>`;
const tal2=d=>{const g=maal();return rk('Protein',sum(d,'p'),g.p,' g')+rk('Kalorier',sum(d,'k'),g.k,' kcal')};
/* måltider. Mad fra før opdelingen har intet måltid og placeres efter klokkeslættet */
const MT={mo:'Morgenmad',fr:'Frokost',af:'Aftensmad',me:'Mellemmåltid'},efterKl=t=>{const d=new Date(t),h=d.getHours()+d.getMinutes()/60;return h>=4&&h<10.5?'mo':h>=10.5&&h<14.5?'fr':h>=17&&h<21.5?'af':'me'},mt=x=>MT[x.m]?x.m:efterKl(x.t||0);let maalt='';const nu=()=>maalt||efterKl(Date.now());
/* fejl vises inde i vinduet, for beskeden øverst ligger bagved */
const ups=(d,t)=>{const p=$(d).querySelector('.dfejl');p.textContent=t;p.hidden=false},vis=d=>{$(d).querySelector('.dfejl').hidden=true;$(d).showModal()};
/* varer */
const vare=i=>st.varer[i]||andre[i]||B.find(b=>b[0]===i)?.[1],kode=c=>{c=String(c).replace(/\D/g,'');return c.length===12?'0'+c:c},erKode=s=>/^\d{8}$|^\d{12,14}$/.test(s.replace(/\s/g,''));
function gemVare(i,o){st.varer[i]={...(st.varer[i]||{}),...o};A.write('varer',i)}
function gemDag(d,l){if(l.length)st.mad[d]={l};else delete st.mad[d];A.write('mad',d);A.draw()}
const pr=v=>`${nf(v.k,0)} kcal og ${nf(v.p,1)} g protein pr. 100 g`;
const raekke=([i,v])=>`<li><button data-v="${esc(i)}"><span><b>${esc(v.n)}</b><small>${v.m?esc(v.m)+', ':''}${nf(v.k,0)} kcal, ${nf(v.p,1)} g protein pr. 100 g</small></span><span aria-hidden="true">${v.f?'★':'+'}</span></button></li>`;
/* dagen */
function tegnDag(){const d=d0(),l=L(d),ro=A.RO(),g=maal();$('mdag').textContent=d===today()?'I dag':d===shift(today(),-1)?'I går':cap(fd(d,{weekday:'long',day:'numeric',month:'long'}));$('mfrem').disabled=d>=today();
 $('mtal').innerHTML=tal2(d);$('mliste').innerHTML=Object.entries(MT).map(([k,n])=>{const X=l.map((x,i)=>[x,i]).filter(([x])=>mt(x)===k),s=f=>X.reduce((a,[x])=>a+(x[f]||0),0);return`<section class="card l"><div class="mth"><div><h2>${n}</h2>${X.length?`<small>${nf(s('k'),0)} kcal, ${nf(s('p'),0)} g protein</small>`:ro?'<small>Intet skrevet ind</small>':''}</div>${ro?'':`<button data-m="${k}" aria-label="Tilføj til ${n.toLowerCase()}"><span aria-hidden="true">+</span></button>`}</div>${X.length?`<ul class="ml">${X.map(([x,i])=>`<li><button data-n="${i}" ${ro?'disabled':''}><span><b>${esc(x.n)}</b><small>${x.g?nf(x.g,0)+' g, ':''}${nf(x.p,0)} g protein</small></span><span class="num">${nf(x.k,0)} kcal</span></button></li>`).join('')}</ul>`:''}</section>`}).join('');
 const U=Array.from({length:7},(_,i)=>{const x=shift(today(),i-6);return[x,Math.round(sum(x,'p'))]}),mx=Math.max(g.p,...U.map(u=>u[1]),1),H=76,V=U.slice(0,6).filter(u=>u[1]);$('mugew').hidden=!U.some(u=>u[1]);
 $('mad7').innerHTML=U.map(([x,v])=>`<div class="${v?'':'nul'}"><i style="height:${v?Math.max(20,v/mx*H):2}px">${v?`<b>${v}</b>`:''}</i>${x===today()?'I dag':cap(fd(x,{weekday:'short'}).slice(0,3))}</div>`).join('')+(g.p?`<hr style="bottom:${19.5+g.p/mx*H}px">`:'');
 $('msnit').textContent=V.length>1?`I snit ${nf(V.reduce((s,u)=>s+u[1],0)/V.length,0)} g om dagen før i dag.`:'';
 $('mmaal').hidden=ro;$('mmt').textContent=g.p&&A.pref().mp==null?'Proteinmålet er et forslag på 1,8 g pr. kilo, du vejer.':'';for(const[i,v]of[['madp',g.p],['madk',g.k]])if(document.activeElement!==$(i))$(i).value=v||''}
$('mtil').onclick=()=>{dag=shift(d0(),-1);tegnDag()};$('mfrem').onclick=()=>{if(d0()<today()){dag=shift(d0(),1);if(dag===today())dag='';tegnDag()}};$('mliste').onclick=e=>{const t=e.target.closest('[data-m]');if(t){if(!A.ready())return;maalt=t.dataset.m;q='';net=null;$('msoeg').value='';location.hash='spis';return}const b=e.target.closest('[data-n]');if(!b||!A.ready())return;const n=+b.dataset.n,x=L(d0())[n];if(x.g)aabn(x.v||'',{n:x.n,k:x.k/x.g*100,p:x.p/x.g*100},x.g,n);else hurtig(n)};
$('madf').onsubmit=e=>{e.preventDefault();if(!A.ready())return;const p=Math.round(tal($('madp').value)||0),k=Math.round(tal($('madk').value)||0);if(p>500||k>15000)return toast('Tjek tallene. Protein er i gram pr. dag.');document.activeElement?.blur();$('mmaal').open=false;A.setPref({mp:p,mk:k});toast('Målene er gemt')};
/* find mad */
function mine(){const M={};for(const[i,v]of Object.entries(andre))if(v&&!v.b)M[i]={...v,f:0,at:0};Object.assign(M,st.varer);return Object.entries(M).filter(([,v])=>v&&v.n).sort((a,b)=>(b[1].f||0)-(a[1].f||0)||(b[1].at||0)-(a[1].at||0))}
function tegnFind(){if(A.RO())return location.replace('#mad');$('mspish').textContent='Tilføj til '+MT[nu()].toLowerCase();const w=norm(q).split(/\s+/).filter(Boolean),pas=([,v])=>{const t=norm(v.n+' '+(v.m||''));return w.every(x=>t.includes(x))},M=mine(),ko=erKode(q);
 const a=w.length?M.filter(pas):M.slice(0,visAlle?300:12),b=B.filter(([i])=>!st.varer[i]).filter(x=>!w.length||pas(x));
 $('mminew').hidden=!a.length;$('mminh').textContent=w.length?'Dine varer':'Seneste og favoritter';$('mmine').innerHTML=a.map(raekke).join('');$('mflere').hidden=!!w.length||visAlle||M.length<=12;
 $('mbasw').hidden=!b.length||ko;$('mbas').innerHTML=(w.length||visAlle||!M.length?b:b.slice(0,8)).map(raekke).join('');$('mbflere').hidden=!!w.length||visAlle||!M.length;
 $('mnet').hidden=!ko&&q.trim().length<3;$('mnet').disabled=!!soeger;$('mnet').textContent=soeger?'Søger …':ko?'Slå stregkoden op':'Søg efter flere varer';
 $('mresw').hidden=!net;if(net)$('mres').innerHTML=net.length?net.map(raekke).join(''):'<li class="mute" style="padding:12px 0">Ingen varer med det navn. Opret den selv nedenfor.</li>'}
$('msoeg').oninput=e=>{q=e.target.value;net=null;tegnFind()};$('msf').onsubmit=e=>{e.preventDefault();$('msoeg').blur();if(!$('mnet').hidden)$('mnet').click()};
$('mflere').onclick=$('mbflere').onclick=()=>{visAlle=true;tegnFind()};
const klik=e=>{const b=e.target.closest('[data-v]');if(!b||!A.ready())return;const i=b.dataset.v,v=net?.find(x=>x[0]===i)?.[1]||vare(i);if(v)aabn(i,v)};for(const i of['mmine','mbas','mres'])$(i).onclick=klik;
$('mnet').onclick=()=>erKode(q)?slaaOp(kode(q)):soegNet();$('mback').onclick=()=>location.hash='mad';
async function off(u){const c=new AbortController,t=setTimeout(()=>c.abort(),12000);try{const r=await fetch(OFF+u,{signal:c.signal,credentials:'omit',referrerPolicy:'no-referrer'});if(r.status===404)return null;if(!r.ok)throw 0;return await r.json()}finally{clearTimeout(t)}}
/* tallene er skrevet ind af frivillige, så det umulige sorteres fra */
function fraOff(p){const N=p.nutriments||{},kj=N['energy-kj_100g']??N.energy_100g;let k=N['energy-kcal_100g']??(kj!=null?kj/4.184:null),pr=N.proteins_100g;k=k==null||k===''?null:+k;pr=pr==null||pr===''?null:+pr;if(!(k>=0&&k<=950))k=null;if(!(pr>=0&&pr<=100)||k!=null&&pr*4>k*1.25+8)pr=null;const s=+p.serving_quantity;
 return{n:String(p.product_name_da||p.product_name||'').trim().slice(0,80),m:String(p.brands||'').split(',')[0].trim().slice(0,40),k:k==null?null:r1(k),p:pr==null?null:r1(pr),...(s>0&&s<=1500?{s:Math.round(s)}:{})}}
const FE='fields=code,product_name,product_name_da,brands,nutriments,serving_quantity';
async function slaaOp(c){const v=vare(c);if(v)return aabn(c,v);if(soeger)return;const g=++nr;soeger=g;tegnFind();toast('Slår stregkoden op …');let r,fejl=0;try{r=await off(`/api/v2/product/${c}?${FE}`)}catch{fejl=1}if(soeger!==g)return;soeger=0;if($('v-spis').hidden)return;tegnFind();$('toast').hidden=true;
 if(fejl)return nyVare({c},navigator.onLine?'Varedatabasen svarer ikke lige nu. Skriv tallene fra pakken, eller prøv igen om lidt.':'Du har ikke net. Skriv tallene fra pakken, så husker appen varen.');
 const x=r?.product&&r.status!==0?fraOff(r.product):null;if(!x)return nyVare({c},'Varen findes ikke i databasen endnu. Skriv tallene fra pakken, så kan I begge scanne den næste gang.');if(!x.n||x.k==null||x.p==null)return nyVare({c,...x},'Databasen mangler nogle af tallene. Skriv dem fra pakken.');net=[[c,x]];aabn(c,x)}
let nr=0;
async function soegNet(){if(soeger)return;const g=++nr,s=q.trim();soeger=g;tegnFind();let r=null,ok=false;for(let i=0;i<2&&!ok&&soeger===g;i++)try{r=await off(`/cgi/search.pl?search_terms=${encodeURIComponent(s)}&search_simple=1&action=process&json=1&page_size=30&tagtype_0=countries&tag_contains_0=contains&tag_0=denmark&${FE}`);ok=true}catch{if(!i)await new Promise(f=>setTimeout(f,1500))}
 if(soeger!==g)return;soeger=0;if(ok&&q.trim()===s)net=(r?.products||[]).map(p=>[kode(p.code||''),fraOff(p)]).filter(([c,v])=>c&&v.n&&v.k!=null&&v.p!=null);if(!ok)toast('Søgningen er optaget lige nu. Prøv igen om lidt, eller scan stregkoden.');if(!$('v-spis').hidden)tegnFind()}
/* mængde */
const regn=()=>{const g=tal($('mg').value)||0;return{g,k:r1(valg.v.k*g/100),p:r1(valg.v.p*g/100)}};
function aabn(i,v,g,n=-1){const o=st.varer[i]||{};valg={i,v,n,d:d0()};$('mvh').textContent=v.n;$('mvs').textContent=(v.m?v.m+'. ':'')+pr(v)+'.'+(v.b?' Cirkatal.':'');const S=[...new Set([o.g,v.s,100].filter(Boolean))];$('mg').value=nf(g||S[0],0).replace(/\./g,'');$('mch').innerHTML=S.map(x=>`<button type="button" data-g="${x}">${x===v.s?'Portion, ':x===o.g?'Som sidst, ':''}${x} g</button>`).join('');
 $('mvm').value=n>=0?mt(L(d0())[n]):nu();$('mok').textContent=n>=0?'Gem ændringen':'Tilføj';$('mslet').hidden=n<0;$('mfav').hidden=n>=0||!i;$('mfav').setAttribute('aria-pressed',!!o.f);$('mfav').textContent=o.f?'★ Favorit':'☆ Gør til favorit';$('mret').hidden=n>=0||!i;opd();vis('mvd')}
function opd(){const r=regn();$('mvsum').innerHTML=`<b class="num">${nf(r.k,0)}</b> kcal <b class="num">${nf(r.p,1)}</b> g protein`}
$('mg').oninput=opd;$('mg').onfocus=()=>$('mg').select();$('mch').onclick=e=>{const g=e.target.dataset.g;if(g){$('mg').value=g;opd()}};$('mvx').onclick=()=>$('mvd').close();
$('mfav').onclick=()=>{const f=$('mfav').getAttribute('aria-pressed')!=='true';$('mfav').setAttribute('aria-pressed',f);$('mfav').textContent=f?'★ Favorit':'☆ Gør til favorit'};
const rens=v=>({n:v.n,k:v.k,p:v.p,...(v.m?{m:v.m}:{}),...(v.s?{s:v.s}:{}),...(v.b?{b:1}:{})});
$('mvf').onsubmit=e=>{e.preventDefault();if(!valg||!A.ready())return;const r=regn(),{i,v,n,d}=valg;if(!r.g||r.g>5000)return ups('mvd','Skriv, hvor mange gram du spiste.');const l=[...L(d)];
 if(n>=0)l[n]={...l[n],...r,m:$('mvm').value};else{l.push({n:v.n,...r,m:$('mvm').value,...(i?{v:i}:{}),t:Date.now()});if(i)gemVare(i,{...rens(v),g:r.g,at:Date.now(),f:$('mfav').getAttribute('aria-pressed')==='true'?1:0})}
 $('mvd').close();gemDag(d,l);toast(n>=0?'Ændringen er gemt':`${v.n} er tilføjet til ${MT[$('mvm').value].toLowerCase()}`);if(n<0){dag=d===today()?'':d;location.hash='mad'}};
function slet(n,d){const l=L(d),x=l[n];if(!x)return;gemDag(d,l.filter((_,i)=>i!==n));toast(`${x.n} er slettet`,()=>{const m=[...L(d)];m.splice(n,0,x);gemDag(d,m)})}
$('mslet').onclick=()=>{$('mvd').close();slet(valg.n,valg.d)};
/* egne varer. Tal fra pakken gælder pr. 100 g */
let ny=null;function nyVare(x,t=''){ny=x;$('mnh').textContent=x.ret?'Ret varen':'Ny vare';$('mnt').textContent=t||'Tallene står på pakken under Næringsindhold pr. 100 g.';$('mnn').value=x.n||'';$('mnk').value=x.k!=null?nf(x.k,1).replace(/\./g,''):'';$('mnp').value=x.p!=null?nf(x.p,1):'';$('mns').value=x.s||'';vis('mnd')}
$('mret').onclick=()=>{const{i,v}=valg;$('mvd').close();nyVare({...v,c:i,ret:1})};$('mnyv').onclick=()=>nyVare(erKode(q)?{c:kode(q)}:{n:q.trim()});$('mnx').onclick=()=>$('mnd').close();
$('mnf').onsubmit=e=>{e.preventDefault();if(!A.ready())return;const n=$('mnn').value.trim(),k=tal($('mnk').value),p=tal($('mnp').value),s=Math.round(tal($('mns').value)||0);if(!n)return ups('mnd','Skriv, hvad varen hedder.');if(k==null||k>950)return ups('mnd','Skriv kalorier (kcal) pr. 100 g. Det er højst 900.');if(p==null||p>100)return ups('mnd','Skriv protein i gram pr. 100 g.');if(p*4>k*1.25+8)return ups('mnd','Tallene passer ikke sammen. Tjek, at du har skrevet kcal og ikke kJ.');
 const i=ny.c||'v'+Date.now().toString(36),o={n,k,p,at:Date.now(),...(ny.m?{m:ny.m}:{})};st.varer[i]={...(st.varer[i]||{})};delete st.varer[i].b;if(s)o.s=s;else delete st.varer[i].s;gemVare(i,o);$('mnd').close();net=null;tegnFind();aabn(i,st.varer[i])};
/* hurtig: kun tal, fx når man spiser ude */
let hn=-1;function hurtig(n=-1){hn=n;const x=n>=0?L(d0())[n]:{};$('mhn').value=x.n&&x.n!=='Hurtig tilføjelse'?x.n:'';$('mhk').value=x.k??'';$('mhp').value=x.p??'';$('mhm').value=n>=0?mt(x):nu();$('mhs').hidden=n<0;vis('mhd')}
$('mhur').onclick=()=>hurtig();$('mhx').onclick=()=>$('mhd').close();$('mhs').onclick=()=>{$('mhd').close();slet(hn,d0())};
$('mhf').onsubmit=e=>{e.preventDefault();if(!A.ready())return;const k=tal($('mhk').value),p=tal($('mhp').value);if(!k&&!p)return ups('mhd','Skriv kalorier eller protein.');if(k>10000||p>500)return ups('mhd','Tjek tallene.');const d=d0(),l=[...L(d)],x={n:$('mhn').value.trim()||'Hurtig tilføjelse',k:r1(k||0),p:r1(p||0),m:$('mhm').value,t:hn>=0?l[hn].t:Date.now()};if(hn>=0)l[hn]=x;else l.push(x);$('mhd').close();gemDag(d,l);toast(hn>=0?'Ændringen er gemt':'Maden er tilføjet');location.hash='mad'};
/* scanner: kameraets billede læses på telefonen og sendes ingen steder */
let strm=null,skan=0,zx=null;const FM={formats:['EAN13','EAN8','UPCA','UPCE'],tryHarder:true,maxNumberOfSymbols:1};
const laeser=()=>zx??=new Promise((f,x)=>{const s=document.createElement('script');s.src='skan/laes.js';s.onload=()=>{ZXingWASM.prepareZXingModule({overrides:{locateFile:n=>new URL('skan/'+n,document.baseURI).href},fireImmediately:true}).then(()=>f(ZXingWASM),x)};s.onerror=x;document.body.append(s)}).catch(e=>{zx=null;throw e});
const udAf=r=>{const c=r.find(x=>x.isValid!==false&&x.text)?.text;return c&&/^\d{8,14}$/.test(c)?kode(c):''};
/* et stillbillede prøves i flere udsnit og størrelser, for stregkoden kan fylde lidt eller meget */
async function laesBillede(Z,b){const c=document.createElement('canvas'),x=c.getContext('2d',{willReadFrequently:true});for(const u of[1,.7,.45])for(const m of[1600,1000,600]){const w=b.width*u,h=b.height*u,k=Math.min(1,m/Math.max(w,h));if(k===1&&m<1600&&Math.max(w,h)<m)continue;c.width=w*k;c.height=h*k;x.drawImage(b,(b.width-w)/2,(b.height-h)/2,w,h,0,0,c.width,c.height);const f=udAf(await Z.readBarcodes(x.getImageData(0,0,c.width,c.height),FM));if(f)return f}return''}
function stop(){skan++;strm?.getTracks().forEach(t=>t.stop());strm=null;$('mvid').srcObject=null;if($('mskd').open)$('mskd').close()}
async function start(){const g=++skan;$('mskt').textContent='Starter kameraet …';$('mlys').hidden=true;$('mskd').showModal();const zp=laeser();zp.catch(()=>{});
 try{const s=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:'environment'},width:{ideal:1920},height:{ideal:1080}}});if(g!==skan)return s.getTracks().forEach(t=>t.stop());strm=s;const v=$('mvid');v.srcObject=s;await v.play();const t=s.getVideoTracks()[0];if(t.getCapabilities?.().torch){$('mlys').hidden=false;$('mlys').setAttribute('aria-pressed',false)}t.applyConstraints?.({advanced:[{focusMode:'continuous'}]}).catch(()=>{})}
 catch(e){if(g===skan)$('mskt').textContent=e?.name==='NotAllowedError'?'Appen må ikke bruge kameraet. Giv lov, når telefonen spørger, eller tag et billede i stedet.':'Kameraet kan ikke startes. Tag et billede af stregkoden, eller tast tallene.';return}
 let Z;try{Z=await zp}catch{if(g===skan)$('mskt').textContent='Scanneren kan ikke hentes. Den kræver net første gang.';return}
 if(g!==skan)return;$('mskt').textContent='Hold stregkoden inden for rammen.';const c=document.createElement('canvas'),x=c.getContext('2d',{willReadFrequently:true}),v=$('mvid');let sidst='',t0=Date.now(),nr2=0;
 while(g===skan){const w=v.videoWidth,h=v.videoHeight;if(w&&v.readyState>1){const b=Math.min(w,h*1.4)*.95,k=Math.min(1,[1100,750][nr2++%2]/b),hh=Math.min(h*.6,b*.6);c.width=b*k;c.height=hh*k;x.drawImage(v,(w-b)/2,(h-hh)/2,b,hh,0,0,c.width,c.height);let r=[];try{r=await Z.readBarcodes(x.getImageData(0,0,c.width,c.height),FM)}catch{}if(g!==skan)return;const f=udAf(r);
   /* samme kode to gange i træk, så en fejllæsning ikke slipper igennem */
   if(f&&f===sidst){navigator.vibrate?.(60);stop();return slaaOp(f)}if(f)sidst=f;if(Date.now()-t0>12000)$('mskt').textContent='Går det trægt? Hold telefonen lidt længere væk, eller tast tallene under stregkoden.'}
  await new Promise(f=>setTimeout(f,110))}}
$('mscan').onclick=()=>{if(A.ready())start()};$('mskx').onclick=stop;$('mskd').addEventListener('cancel',stop);document.addEventListener('visibilitychange',()=>{if(document.hidden&&$('mskd').open)stop()});
$('mlys').onclick=()=>{const p=$('mlys').getAttribute('aria-pressed')!=='true';strm?.getVideoTracks()[0]?.applyConstraints({advanced:[{torch:p}]}).then(()=>$('mlys').setAttribute('aria-pressed',p)).catch(()=>{$('mlys').hidden=true})};
$('mfoto').onclick=()=>$('mfil').click();$('mfil').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;$('mskt').textContent='Læser billedet …';try{const Z=await laeser(),b=await createImageBitmap(f),r=await laesBillede(Z,b);if(r){stop();return slaaOp(r)}$('mskt').textContent='Der var ingen stregkode at læse. Prøv tættere på og med mere lys.'}catch{$('mskt').textContent='Billedet kan ikke læses. Tast tallene under stregkoden i stedet.'}};
$('mtast').onclick=()=>{stop();$('msoeg').focus()};
window.MAD={andre:v=>{andre=v||{};if(!$('v-spis').hidden)tegnFind()},nulstil(){stop();dag=q=maalt='';net=null;soeger=0;valg=ny=null;andre={};visAlle=false;$('msoeg').value='';$('madp').value=$('madk').value='';$('mmaal').open=false},tegn(v){if(v!=='spis'&&$('mskd').open)stop();if(v==='mad'){maalt='';tegnDag()}if(v==='spis')tegnFind()}};
})();
