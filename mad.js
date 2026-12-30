/* Mad: stregkoder, egne varer, kalorier og protein. Én post pr. dag i mad, én pr. vare i varer (tal pr. 100 g). */
(()=>{
const A=window.APP,{st,$,esc,nf,toast,shift,today,cap,fd}=A,OFF='https://world.openfoodfacts.org';
const r1=n=>Math.round(n*10)/10,norm=s=>String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ø/g,'oe').replace(/æ/g,'ae');
const tal=v=>{const n=parseFloat(String(v).replace(/\s/g,'').replace(',','.'));return isFinite(n)&&n>=0?n:null};
/* cirkatal pr. 100 g: navn|kcal|protein|en almindelig portion i gram|kulhydrat|fedt */
const B=`Kyllingebryst, stegt|165|31|150|0|3.6
Kyllingebryst, råt|110|23|150|0|2
Kyllingelår uden skind, stegt|190|25|120|0|10
Hakket oksekød 4-7 %, stegt|170|27|125|0|6
Hakket oksekød 8-12 %, stegt|215|26|125|0|12
Oksebøf, stegt|200|29|200|0|9
Svinemørbrad, stegt|145|27|150|0|4
Flæskesteg|290|25|100|0|21
Laks, bagt|206|22|125|0|13
Torsk, kogt|95|21|150|0|1
Tun i vand, drænet|110|25|100|0|1
Rejer, kogte|90|20|100|0|1
Makrel i tomat|200|12|60|5|14.5
Æg|140|12,5|55|1|9.7
Æggehvide|50|11|33|1|0
Ris, kogte|130|2,7|200|28|0.3
Ris, tørre|355|7,5|70|78|1
Pasta, kogt|150|5,5|200|30|0.7
Pasta, tør|355|12,5|100|72|1.5
Kartofler, kogte|80|2|200|17|0.1
Søde kartofler, bagte|90|2|200|20|0.2
Pommes frites|290|3,5|150|37|14
Rugbrød|210|6|50|40|1.8
Franskbrød|260|8,5|35|50|2.5
Bolle|270|9|60|50|3
Havregryn|370|13|60|58|7
Müsli|380|10|50|65|7.5
Cornflakes|375|8|30|84|1
Skyr, naturel|62|11|200|4|0.2
Græsk yoghurt 2 %|73|9|200|4|2
Yoghurt naturel|63|4|200|5|3.5
Hytteost|85|12|100|3|4
Skummetmælk|35|3,6|200|5|0.1
Minimælk|37|3,6|200|5|0.4
Letmælk|47|3,5|200|5|1.5
Sødmælk|63|3,4|200|5|3.5
Kakaomælk|62|3,5|250|8|1.7
Ost 30+|260|30|20|1|16
Ost 45+|350|25|20|1|27
Smør|740|0,7|10|0.5|82
Olivenolie|880|0|10|0|98
Mayonnaise|720|1|15|3|79
Ketchup|100|1,2|15|23|0.1
Proteinpulver, valle|390|78|30|7|5
Peanutbutter|610|26|20|14|50
Mandler|600|21|30|7|51
Cashewnødder|580|18|30|28|45
Banan|90|1,1|120|21|0.3
Æble|52|0,3|150|12|0.2
Pære|57|0,4|150|13|0.1
Appelsin|47|0,9|150|10|0.1
Blåbær|50|0,7|100|11|0.4
Jordbær|33|0,7|100|7|0.3
Vindruer|68|0,6|100|16|0.2
Avocado|190|2|70|2|19
Broccoli|33|2,8|100|4|0.4
Gulerod|38|0,8|80|8|0.2
Agurk|13|0,7|100|1.5|0.1
Tomat|18|0,9|80|3|0.2
Majs|90|3|80|17|1.2
Ærter|80|5,5|80|10|0.4
Kidneybønner|115|8|100|14|0.5
Kikærter|130|7,5|100|19|2
Linser, kogte|115|9|150|17|0.5
Tofu|125|13|100|2|7.5
Leverpostej|250|11|20|8|21
Skinkepålæg|105|19|20|2|2
Kyllingepålæg|100|20|20|2|1.5
Spegepølse|420|18|10|1|38
Pizza|250|11|350|30|9
Burger|250|13|220|22|12
Hotdog|260|10|130|25|13
Mørk chokolade|560|8|20|35|42
Mælkechokolade|540|7|25|57|31
Chips|530|6|50|53|34
Vingummi|340|5|50|78|0.2
Øl|42|0,4|330|3|0
Sodavand|42|0|330|10|0
Juice|45|0,6|200|10|0.1`.split('\n').map(l=>{const[n,k,p,s,c,f]=l.split('|');return['b_'+norm(n).replace(/[^a-z0-9]+/g,'_'),{n,k:+k,p:tal(p),c:+c,f:+f,s:+s,b:1}]});
let dag='',q='',net=null,soeger=0,valg=null,andre={},visAlle=false;
const d0=()=>dag||today(),L=d=>st.mad[d]?.l||[],basis=i=>B.find(b=>b[0]===i)?.[1];
/* mad fra før kulhydrat og fedt kom med får tallene fra varen, hvis den har dem */
const af=(x,k)=>x[k]??(k==='c'||k==='f'?(z=>z!=null&&x.g?z*x.g/100:null)(st.varer[x.v]?.[k==='f'?'t':k]??basis(x.v)?.[k]):null),sum=(d,k)=>L(d).reduce((s,x)=>s+(af(x,k)||0),0);
const maal=()=>{const w=st.body[Object.keys(st.body).sort().pop()]?.kg||0,o=A.pref(),p=o.mp??(w?Math.round(w*1.8/5)*5:0),k=o.mk||0,f=k?Math.round(k*.3/9):0;return{p,k,f,c:k?Math.max(0,Math.round((k-p*4-f*9)/4)):0,w}};
/* måltider. Mad fra før opdelingen har intet måltid og placeres efter klokkeslættet */
const MT={mo:'Morgenmad',fr:'Frokost',af:'Aftensmad',me:'Mellemmåltid'},efterKl=t=>{const d=new Date(t),h=d.getHours()+d.getMinutes()/60;return h>=4&&h<10.5?'mo':h>=10.5&&h<14.5?'fr':h>=17&&h<21.5?'af':'me'},mt=x=>MT[x.m]?x.m:efterKl(x.t||0);let maalt='';const nu=()=>maalt||efterKl(Date.now());
/* fejl vises inde i vinduet, for beskeden øverst ligger bagved */
const ups=(d,t)=>{const p=$(d).querySelector('.dfejl');p.textContent=t;p.hidden=false},vis=d=>{$(d).querySelector('.dfejl').hidden=true;$(d).showModal()};
/* varer */
const vare=i=>{const v=st.varer[i]||andre[i],b=basis(i);return v?{...v,c:v.c??b?.c,t:v.t??b?.f}:b&&{...b,t:b.f,f:0}},kode=c=>{c=String(c).replace(/\D/g,'');return c.length===12?'0'+c:c},erKode=s=>/^\d{8}$|^\d{12,14}$/.test(s.replace(/\s/g,''));
function gemVare(i,o){st.varer[i]={...(st.varer[i]||{}),...o};A.write('varer',i)}
function gemDag(d,l,v=st.mad[d]?.v||0){if(l.length||v)st.mad[d]={l,...(v?{v}:{})};else delete st.mad[d];A.write('mad',d);A.draw()}
const pr=v=>`${nf(v.k,0)} kcal og ${nf(v.p,1)} g protein pr. 100 g`;
const raekke=([i,v])=>`<li><button data-v="${esc(i)}"><span><b>${esc(v.n)}</b><small>${v.i?`Ret, ${nf(v.k*v.s/100,0)} kcal og ${nf(v.p*v.s/100,0)} g protein pr. portion`:`${v.m?esc(v.m)+', ':''}${nf(v.k,0)} kcal, ${nf(v.p,1)} g protein pr. 100 g`}</small></span><span aria-hidden="true">${v.f?'★':'+'}</span></button></li>`;
/* dagen */
const IK={mo:'<path d="M3 18h18M7 18a5 5 0 0 1 10 0M12 4v4M4.500 10.500l2 1.500M19.500 10.500l-2 1.500"/>',fr:'<circle cx="12" cy="12" r="4.500"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.400 1.400M17.600 17.600L19 19M5 19l1.400-1.400M17.600 6.400L19 5"/>',af:'<path d="M20 14.500A8.500 8.500 0 1 1 9.500 4a7 7 0 0 0 10.500 10.500z"/>',me:'<path d="M12 8c-2-2-8-1-8 5 0 4 3 8 5 8 1.200 0 1.800-.6 3-.6s1.800.6 3 .6c2 0 5-4 5-8 0-6-6-7-8-5zM12 8c0-2.500 1-4 3-5"/>'};
let m7='p';const uge0=d=>shift(d,-((A.D(d).getDay()+6)%7));
/* måleren er en halvcirkel af streger, der fyldes op mod kaloriemålet */
function maaler(k,g){const n=41,f=g?Math.min(n,Math.round(k/g*n)):0;return`<svg viewBox="0 0 220 118" aria-hidden="true">${Array.from({length:n},(_,i)=>{const v=Math.PI*(1-i/(n-1)),x=Math.cos(v),y=Math.sin(v);return`<line class="${i<f?'on':''}" x1="${(110+x*88).toFixed(1)}" y1="${(110-y*88).toFixed(1)}" x2="${(110+x*104).toFixed(1)}" y2="${(110-y*104).toFixed(1)}"/>`}).join('')}</svg>`}
const mak=(k,n,v,g)=>`<div class="mak ${k}"><b>${n}</b><span class="num">${nf(v,0)} g</span><span class="bar"><i style="width:${g?Math.min(100,v/g*100):0}%"></i></span><small>${g?`af ${nf(g,0)} g`:'Intet mål'}</small></div>`;
const sidste=(d,k)=>{for(let i=1;i<8;i++){const x=shift(d,-i),X=L(x).filter(y=>mt(y)===k);if(X.length)return[x,X]}};
/* swipe til venstre på en linje viser Slet. Det er almindelig vandret rulning, så siden kan stadig rulles op og ned */
const sletK=(i,n)=>`<button class="msl" data-sl="${i}" aria-label="Slet ${esc(n)}">Slet</button>`;
for(const i of['mliste','rti'])$(i).addEventListener('scroll',e=>{const x=e.target;if(x.tagName==='LI'&&x.scrollLeft>8)$(i).querySelectorAll('li.sw').forEach(y=>{if(y!==x&&y.scrollLeft)y.scrollTo({left:0,behavior:'smooth'})})},true);
function tegnDag(){const d=d0(),l=L(d),ro=A.RO(),g=maal(),K=Math.round(sum(d,'k')),u0=uge0(d);$('mdag').textContent=d===today()?'I dag':d===shift(today(),-1)?'I går':cap(fd(d,{weekday:'long',day:'numeric',month:'long'}));$('mfrem').disabled=u0>=uge0(today());
 $('muge').innerHTML=Array.from({length:7},(_,i)=>{const x=shift(u0,i);return`<button data-d="${x}" ${x>today()?'disabled':''} ${x===d?'aria-current="date"':''} aria-label="${esc(fd(x,{weekday:'long',day:'numeric',month:'long'}))}${L(x).length?', mad skrevet ind':''}"><span>${cap(fd(x,{weekday:'short'}).slice(0,3))}</span><b>${+x.slice(8)}</b><i class="${L(x).length?'on':''}"></i></button>`}).join('');
 const mgl=l.filter(x=>af(x,'c')==null||af(x,'f')==null).length;
 $('mtal').innerHTML=`<div class="mgau">${maaler(K,g.k)}<div><b class="num">${nf(K,0)}</b><span>kcal spist</span></div></div><p class="mrest">${g.k?K<=g.k?`<b>${nf(g.k-K,0)} tilbage</b> af ${nf(g.k,0)}`:`<b>${nf(K-g.k,0)} over</b> målet på ${nf(g.k,0)}`:ro?'Intet kaloriemål':'<button id="mfind" class="link">Find mit kaloriemål</button>'}</p><div class="maks">${mak('p','Protein',sum(d,'p'),g.p)}${mak('c','Kulhydrat',sum(d,'c'),g.c)}${mak('f','Fedt',sum(d,'f'),g.f)}</div>${mgl?`<p class="mute mgl">Kulhydrat og fedt mangler for ${mgl} ${mgl===1?'ting':'ting'}.</p>`:''}`;
 const gl=d!==today()&&l.length;$('mkopi').hidden=ro||!gl&&!kilder().length;$('mkopi').textContent=gl?'Kopiér hele dagen til i dag':'Kopiér en hel dag hertil';const vd=st.mad[d]?.v||0;$('mvand').innerHTML=`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3s7 7.500 7 12a7 7 0 0 1-14 0c0-4.500 7-12 7-12z"/></svg><div><b>Vand</b> <span class="num">${nf(vd/1000,2)} l</span><div class="glas" aria-hidden="true">${Array.from({length:8},(_,i)=>`<i class="${vd>=(i+1)*250?'on':''}"></i>`).join('')}</div></div>${ro?'':`<button data-w="-250" aria-label="Fjern et glas vand" ${vd?'':'disabled'}>−</button><button data-w="250" aria-label="Tilføj et glas vand, 2,5 dl">+</button>`}`;
 $('mliste').innerHTML=Object.entries(MT).map(([k,n])=>{const X=l.map((x,i)=>[x,i]).filter(([x])=>mt(x)===k),s=f=>X.reduce((a,[x])=>a+(x[f]||0),0);const G=!X.length&&!ro?sidste(d,k):null;return`<section class="card l"><div class="mth"><svg viewBox="0 0 24 24" aria-hidden="true">${IK[k]}</svg><div><h2>${n}</h2>${X.length?`<small>${nf(s('k'),0)} kcal, ${nf(s('p'),0)} g protein</small>`:ro?'<small>Intet skrevet ind</small>':''}</div>${ro?'':`<button data-m="${k}" aria-label="Tilføj til ${n.toLowerCase()}"><span aria-hidden="true">+</span></button>`}</div>${X.length?`<ul class="ml">${X.map(([x,i])=>`<li class="${ro?'':'sw'}"><button data-n="${i}" ${ro?'disabled':''}><span><b>${esc(x.n)}</b><small>${x.g?nf(x.g,0)+' g, ':''}${nf(x.p,0)} g protein</small></span><span class="num">${nf(x.k,0)} kcal</span></button>${ro?'':sletK(i,x.n)}</li>`).join('')}</ul>${!ro&&X.length>1&&X.every(([x])=>x.g)?`<button class="link mfast" data-fast="${k}">Gem som ret</button>`:''}`:G?`<button class="mgen" data-gen="${k}"><span><b>Gentag fra ${G[0]===shift(today(),-1)?'i går':G[0]===shift(d,-1)?'dagen før':fd(G[0],{weekday:'long'})}</b><small>${esc(G[1].map(x=>x.n).join(', '))}</small></span><span class="num">${nf(G[1].reduce((a,x)=>a+x.k,0),0)} kcal</span></button>`:''}</section>`}).join('');
 const e=m7==='p'?'g':'kcal',mm=g[m7],U=Array.from({length:7},(_,i)=>{const x=shift(today(),i-6);return[x,Math.round(sum(x,m7))]}),mx=Math.max(mm,...U.map(u=>u[1]),1),H=76,V=U.slice(0,6).filter(u=>u[1]);$('mugew').hidden=!U.some(([x])=>L(x).length);
 document.querySelectorAll('#m7v button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.k===m7));
 $('mad7').innerHTML=U.map(([x,v])=>`<div class="${v?'':'nul'}"><i style="height:${v?Math.max(20,v/mx*H):2}px">${v?`<b>${v}</b>`:''}</i>${x===today()?'I dag':cap(fd(x,{weekday:'short'}).slice(0,3))}</div>`).join('')+(mm?`<hr style="bottom:${19.5+mm/mx*H}px">`:'');
 $('msnit').textContent=[V.length>1?`I snit ${nf(V.reduce((s,u)=>s+u[1],0)/V.length,0)} ${e} om dagen før i dag.`:'',mm?`Stregen er dit mål på ${nf(mm,0)} ${e}.`:''].join(' ');
 $('mmaal').hidden=ro;$('mmt').textContent=(g.p&&A.pref().mp==null?'Proteinmålet er et forslag på 1,8 g pr. kilo, du vejer. ':'')+(g.k?`Af ${nf(g.k,0)} kcal er resten fordelt med ${nf(g.f,0)} g fedt (30 %) og ${nf(g.c,0)} g kulhydrat.`:'');for(const[i,v]of[['madp',g.p],['madk',g.k]])if(document.activeElement!==$(i))$(i).value=v||''}
const gaa=d=>{dag=d>=today()?'':d;tegnDag()};$('mtil').onclick=()=>gaa(shift(d0(),-7));$('mfrem').onclick=()=>gaa(shift(d0(),7));$('muge').onclick=e=>{const b=e.target.closest('[data-d]');if(b)gaa(b.dataset.d)};
$('m7v').onclick=e=>{if(e.target.dataset.k){m7=e.target.dataset.k;tegnDag()}};$('mtal').onclick=e=>{if(e.target.id==='mfind'){$('mmaal').open=$('mber').open=true;$('mber').scrollIntoView({block:'start',behavior:'smooth'})}};
$('mvand').onclick=e=>{const w=e.target.closest('[data-w]')?.dataset.w;if(!w||!A.ready())return;const d=d0();gemDag(d,[...L(d)],Math.min(10000,Math.max(0,(st.mad[d]?.v||0)+ +w)))};
function gentag(k){const d=d0(),G=sidste(d,k);if(!G)return;const N=G[1].map((x,i)=>({...x,m:k,t:Date.now()+i}));gemDag(d,[...L(d),...N]);toast(`${MT[k]} er tilføjet`,()=>gemDag(d,L(d).filter(x=>!N.some(n=>n.t===x.t&&n.n===x.n))))}
/* en hel dag kopieres med måltiderne på plads */
function kopi(fra,til){const N=L(fra).map((x,i)=>({...x,m:mt(x),t:Date.now()+i}));if(!N.length||!A.ready())return;gemDag(til,[...L(til),...N]);toast(`${N.length} ting er kopieret`,()=>gemDag(til,L(til).filter(x=>!N.some(n=>n.t===x.t&&n.n===x.n))))}
const dagnavn=x=>x===today()?'I dag':x===shift(today(),-1)?'I går':cap(fd(x,{weekday:'long',day:'numeric',month:'long'})),kilder=()=>Object.keys(st.mad).filter(x=>x<=today()&&x!==d0()&&L(x).length).sort().reverse().slice(0,14);
$('mkopi').onclick=()=>{const d=d0();if(d!==today()&&L(d).length){kopi(d,today());dag='';tegnDag();$('main').scrollTop=0;return}$('mkt').textContent=L(d).length?'Maden lægges oven i det, der allerede står på dagen.':`Vælg, hvilken dag der skal kopieres til ${d===today()?'i dag':fd(d,{weekday:'long'})}.`;$('mkl').innerHTML=kilder().map(x=>`<li><button data-d="${x}"><span><b>${dagnavn(x)}</b><small>${esc(L(x).map(y=>y.n).join(', '))}</small></span><span class="num">${nf(sum(x,'k'),0)} kcal</span></button></li>`).join('');$('mkd').showModal()};
$('mkl').onclick=e=>{const b=e.target.closest('[data-d]');if(b){$('mkd').close();kopi(b.dataset.d,d0())}};$('mkx').onclick=()=>$('mkd').close();
/* hele retter: en vare med ingredienser. Tallene gemmes pr. 100 g af den færdige ret, og en portion er vægten delt med antallet */
let ret=null,tilRet=false;const RK=()=>'tl:ret:'+A.pid(),husk=()=>{try{ret?localStorage.setItem(RK(),JSON.stringify(ret)):localStorage.removeItem(RK())}catch{}};
const nyRet=(o={})=>{ret={id:'',n:'',po:1,w:0,i:[],...o};husk();if(location.hash==='#ret')tegnRet();else location.hash='ret'};
function regnRet(){const I=ret.i,g=I.reduce((s,x)=>s+x.g,0),S=f=>I.reduce((s,x)=>s+(x[f]||0),0),hel=f=>I.every(x=>x[f]!=null),po=ret.po>0?ret.po:1,w=ret.w||g;return{g,w,po,k:S('k'),p:S('p'),c:hel('c')?S('c'):null,f:hel('f')?S('f'):null}}
function tegnRet(){tilRet=true;if(A.RO()||!A.loaded())return A.loaded()&&location.replace('#mad');if(!ret){try{ret=JSON.parse(localStorage.getItem(RK()))}catch{}if(!Array.isArray(ret?.i))ret={id:'',n:'',po:1,w:0,i:[]}}
 $('rth').textContent=ret.id?'Ret retten':'Ny ret';for(const[i,v]of[['rtn',ret.n],['rtp',ret.po?nf(ret.po,1):''],['rtw',ret.w||'']])if(document.activeElement!==$(i))$(i).value=v;
 $('rti').innerHTML=ret.i.length?ret.i.map((x,n)=>`<li class="sw"><button data-n="${n}"><span><b>${esc(x.n)}</b><small>${nf(x.g,0)} g, ${nf(x.p,0)} g protein</small></span><span class="num">${nf(x.k,0)} kcal</span></button>${sletK(n,x.n)}</li>`).join(''):'<li class="mute" style="padding:14px 0">Tilføj det, retten er lavet af. Du kan scanne, søge eller vælge fra listen.</li>';
 $('rtx').textContent=ret.id?'Slet retten fra dine varer':'Kassér retten';$('rtx').hidden=!ret.id&&!ret.i.length&&!ret.n;tegnSum()}
function tegnSum(){const r=regnRet();$('rts').hidden=!ret.i.length;$('rts').innerHTML=`<b>Pr. portion${r.w?`, ${nf(r.w/r.po,0)} g`:''}</b><p class="mvs2"><b class="num">${nf(r.k/r.po,0)}</b> kcal <b class="num">${nf(r.p/r.po,1)}</b> g protein</p>${r.c!=null&&r.f!=null?`<small class="mute">${nf(r.c/r.po,1)} g kulhydrat og ${nf(r.f/r.po,1)} g fedt</small>`:''}`}
$('rtn').oninput=()=>{ret.n=$('rtn').value;husk()};$('rtp').oninput=()=>{ret.po=tal($('rtp').value)||0;husk();tegnSum()};$('rtw').oninput=()=>{ret.w=Math.round(tal($('rtw').value)||0);husk();tegnSum()};
$('rta').onclick=()=>{q='';net=null;$('msoeg').value='';location.hash='spis'};$('rtb').onclick=()=>{tilRet=false;location.hash='mad'};$('mret2').onclick=()=>{ret=null;location.hash='ret'};
$('rti').onclick=e=>{const sl=e.target.closest('[data-sl]');if(sl){if(A.ready())sletIng(+sl.dataset.sl);return}const b=e.target.closest('[data-n]');if(!b||!A.ready())return;const n=+b.dataset.n,x=ret.i[n],h=f=>x[f]/x.g*100;aabn(x.v||'',{n:x.n,k:h('k'),p:h('p'),...(x.c!=null?{c:h('c')}:{}),...(x.f!=null?{t:h('f')}:{})},x.g,n)};
$('rtx').onclick=()=>{const g=ret,v=ret.id&&st.varer[ret.id];if(!A.ready())return;if(v){delete st.varer[g.id];A.write('varer',g.id)}ret=null;husk();tilRet=false;location.hash='mad';toast(v?'Retten er slettet':'Retten er kasseret',()=>{if(v){st.varer[g.id]=v;A.write('varer',g.id)}else{ret=g;husk();location.hash='ret'}})};
$('rtg').onclick=()=>{if(!A.ready())return;const f=t=>{$('rtf').textContent=t;$('rtf').hidden=false},r=regnRet(),n=ret.n.trim();if(!n)return f('Skriv, hvad retten hedder.');if(!ret.i.length)return f('Tilføj mindst én ingrediens.');if(!(ret.po>0&&ret.po<=100))return f('Skriv, hvor mange portioner retten giver.');if(ret.w&&(ret.w<r.g*.2||ret.w>r.g*4||r.k/ret.w*100>950))return f('Den færdige vægt passer ikke med ingredienserne. Tjek tallet, eller lad feltet stå tomt.');
 $('rtf').hidden=true;const h=x=>r1(x/r.w*100),i=ret.id||'r'+Date.now().toString(36),fra=ret.fra,o={n,k:h(r.k),p:h(r.p),s:Math.round(r.w/r.po),i:ret.i,po:ret.po,at:Date.now()},g=st.varer[i]||{};st.varer[i]={...(g.f?{f:1}:{}),...o,...(r.c!=null?{c:h(r.c)}:{}),...(r.f!=null?{t:h(r.f)}:{}),...(ret.w?{w:ret.w}:{})};A.write('varer',i);ret=null;husk();tilRet=false;q='';net=null;$('msoeg').value='';
 if(fra){location.hash='mad';toast(`${n} ligger nu under dine varer`)}else{location.hash='spis';toast('Retten er gemt');aabn(i,vare(i))}};
function fast(k){nyRet({fra:'dag',i:L(d0()).filter(x=>mt(x)===k).map(x=>({n:x.n,g:x.g,k:x.k,p:x.p,...(x.v?{v:x.v}:{}),...(af(x,'c')!=null?{c:r1(af(x,'c'))}:{}),...(af(x,'f')!=null?{f:r1(af(x,'f'))}:{})}))})}
$('mliste').onclick=e=>{const sl=e.target.closest('[data-sl]');if(sl){if(A.ready())slet(+sl.dataset.sl,d0());return}const t=e.target.closest('[data-m]');if(t){if(!A.ready())return;maalt=t.dataset.m;tilRet=false;q='';net=null;$('msoeg').value='';location.hash='spis';return}const gt=e.target.closest('[data-gen]')?.dataset.gen,ft=e.target.closest('[data-fast]')?.dataset.fast;if(gt||ft){if(A.ready())gt?gentag(gt):fast(ft);return}const b=e.target.closest('[data-n]');if(!b||!A.ready())return;const n=+b.dataset.n,x=L(d0())[n];if(x.g)aabn(x.v||'',{n:x.n,k:x.k/x.g*100,p:x.p/x.g*100,...(af(x,'c')!=null?{c:af(x,'c')/x.g*100}:{}),...(af(x,'f')!=null?{t:af(x,'f')/x.g*100}:{})},x.g,n);else hurtig(n)};
$('madf').onsubmit=e=>{e.preventDefault();if(!A.ready())return;const p=Math.round(tal($('madp').value)||0),k=Math.round(tal($('madk').value)||0);if(p>500||k>15000)return toast('Tjek tallene. Protein er i gram pr. dag.');document.activeElement?.blur();$('mmaal').open=false;A.setPref({mp:p,mk:k});toast('Målene er gemt')};
/* Mifflin-St Jeor gange aktivitet. Alder og højde bruges kun her og gemmes ikke */
/* Hvile: Mifflin-St Jeor, Henry (Oxford) under 18 år, eller Katch-McArdle når fedtprocenten er kendt.
   Dagen uden gang er hvile gange 1,25-1,5 (fordøjelse, sidde, stå, småting). Oveni kommer
   gang: 0,55 kcal pr. kg pr. km ud over hvile, med et skridt på 0,414 af højden (0,413 for kvinder)
   styrketræning: 2,5 kcal pr. kg pr. time ud over hvile, det vil sige 3,5 MET med pauser */
const BF=['mba','mbh','mbw','mbs','mbt','mbmi','mbfp','mbk','mbj','mbm'],hel=i=>{const t=$(i).value.replace(/\D/g,'');return t===''?null:+t};
function beregn(){const a=tal($('mba').value),h=tal($('mbh').value),w=tal($('mbw').value),s=hel('mbs'),t=tal($('mbt').value)||0,mi=hel('mbmi')??60,fp=tal($('mbfp').value),u=a<18,m=u&&$('mbm').value==='-350'?0:+$('mbm').value,nej=x=>{$('mbr').textContent=x;$('mbg').hidden=$('mbd').hidden=true;return 0};
 if(!(a>=13&&a<=100&&h>=120&&h<=230&&w>=35&&w<=250))return nej('Skriv alder, højde og vægt.');if(s==null)return nej('Skriv, hvor mange skridt du går om dagen.');if(s>60000)return nej('Det er mange skridt. Skriv dit snit for én dag.');if(t>14||mi>300)return nej('Tjek, hvor tit og hvor længe du træner.');if($('mbfp').value.trim()&&!(fp>=4&&fp<=60))return nej('Fedtprocenten skal være mellem 4 og 60. Feltet må gerne stå tomt.');
 const f=$('mbk').value,hv=fp?370+21.6*w*(1-fp/100):u?(f==='m'?15.6*w+2.66*h+299:9.4*w+2.49*h+462):10*w+6.25*h-5*a+(f==='m'?5:-161),dag=hv*(+$('mbj').value-1),gang=s*h/1e5*(f==='m'?.414:.413)*w*.55,tr=t*mi/60*2.5*w/7,H=hv+dag+gang+tr,rd=x=>Math.round(x/50)*50,k=Math.max(f==='m'?1500:1200,rd(H+m));
 $('mbr').innerHTML=`<b class="num">${nf(k,0)}</b> kcal om dagen`;$('mbd').hidden=$('mbg').hidden=false;
 $('mbd').innerHTML=[['Kroppen i hvile',hv],['Hverdag og fordøjelse',dag],[`${nf(s,0)} skridt`,gang],...(tr?[['Styrketræning, fordelt på ugen',tr]]:[]),['Holder vægten',H,1],...(m?[[m>0?'For at tage på':'For at tabe dig',m]]:[])].map(([n,v,b])=>`<div${b?' class="ialt"':''}><dt>${n}</dt><dd class="num">${v<0?'−':''}${nf(b?rd(v):Math.abs(Math.round(v)),0)}</dd></div>`).join('')+`<p class="mute">${u&&$('mbm').value==='-350'?'Under 18 regner appen ikke med vægttab. ':''}${H+m<k-50?'Målet er sat op til det mindste, appen foreslår. ':''}Alle beregnere kan ramme 10 % ved siden af. Vej dig et par uger, og ret målet, hvis vægten ikke går den vej, du vil.</p>`;return k}
$('mbf').oninput=beregn;$('mber').ontoggle=()=>{if($('mber').open){const g=A.pref().ber;if(g&&!$('mba').value)for(const i of BF)if(g[i]!=null)$(i).value=g[i];const w=maal().w;if(w)$('mbw').value=nf(w,1);beregn()}};$('mbf').onsubmit=e=>{e.preventDefault();const k=beregn();if(!k||!A.ready())return;document.activeElement?.blur();A.setPref({mk:k,ber:Object.fromEntries(BF.map(i=>[i,$(i).value]))});$('mber').open=$('mmaal').open=false;toast('Kaloriemålet er gemt');A.draw();$('main').scrollTop=0};
/* find mad */
function mine(){const M={};for(const[i,v]of Object.entries(andre))if(v&&!v.b)M[i]={...v,f:0,at:0};Object.assign(M,st.varer);return Object.entries(M).filter(([,v])=>v&&v.n).sort((a,b)=>(b[1].f||0)-(a[1].f||0)||(b[1].at||0)-(a[1].at||0))}
function tegnFind(){if(A.RO())return location.replace('#mad');$('mspish').textContent=tilRet?'Tilføj ingrediens':'Tilføj til '+MT[nu()].toLowerCase();$('mback').textContent=tilRet?'‹ Retten':'‹ Mad';$('mhur').hidden=$('mret2').hidden=tilRet;const w=norm(q).split(/\s+/).filter(Boolean),pas=([,v])=>{const t=norm(v.n+' '+(v.m||''));return w.every(x=>t.includes(x))},M=mine().filter(([i])=>!tilRet||i!==ret?.id),ko=erKode(q);
 const a=w.length?M.filter(pas):M.slice(0,visAlle?300:12),b=B.map(([i,v])=>[i,{...v,f:0}]).filter(([i])=>!st.varer[i]).filter(x=>!w.length||pas(x));
 $('mminew').hidden=!a.length;$('mminh').textContent=w.length?'Dine varer':'Seneste og favoritter';$('mmine').innerHTML=a.map(raekke).join('');$('mflere').hidden=!!w.length||visAlle||M.length<=12;
 $('mbasw').hidden=!b.length||ko;$('mbas').innerHTML=(w.length||visAlle||!M.length?b:b.slice(0,8)).map(raekke).join('');$('mbflere').hidden=!!w.length||visAlle||!M.length;
 $('mnet').hidden=!ko&&q.trim().length<3;$('mnet').disabled=!!soeger;$('mnet').textContent=soeger?'Søger …':ko?'Slå stregkoden op':'Søg efter flere varer';
 $('mresw').hidden=!net;if(net)$('mres').innerHTML=net.length?net.map(raekke).join(''):'<li class="mute" style="padding:12px 0">Ingen varer med det navn. Opret den selv nedenfor.</li>'}
$('msoeg').oninput=e=>{q=e.target.value;net=null;tegnFind()};$('msf').onsubmit=e=>{e.preventDefault();$('msoeg').blur();if(!$('mnet').hidden)$('mnet').click()};
$('mflere').onclick=$('mbflere').onclick=()=>{visAlle=true;tegnFind()};
const klik=e=>{const b=e.target.closest('[data-v]');if(!b||!A.ready())return;const i=b.dataset.v,v=net?.find(x=>x[0]===i)?.[1]||vare(i);if(v)aabn(i,v)};for(const i of['mmine','mbas','mres'])$(i).onclick=klik;
$('mnet').onclick=()=>erKode(q)?slaaOp(kode(q)):soegNet();$('mback').onclick=()=>location.hash=tilRet?'ret':'mad';
async function off(u){const c=new AbortController,t=setTimeout(()=>c.abort(),12000);try{const r=await fetch(OFF+u,{signal:c.signal,credentials:'omit',referrerPolicy:'no-referrer'});if(r.status===404)return null;if(!r.ok)throw 0;return await r.json()}finally{clearTimeout(t)}}
/* tallene er skrevet ind af frivillige, så det umulige sorteres fra */
function fraOff(p){const N=p.nutriments||{},kj=N['energy-kj_100g']??N.energy_100g;let k=N['energy-kcal_100g']??(kj!=null?kj/4.184:null),pr=N.proteins_100g;k=k==null||k===''?null:+k;pr=pr==null||pr===''?null:+pr;if(!(k>=0&&k<=950))k=null;if(!(pr>=0&&pr<=100)||k!=null&&pr*4>k*1.25+8)pr=null;const mk=v=>v!=null&&v!==''&&+v>=0&&+v<=100?r1(+v):undefined,c=mk(N.carbohydrates_100g),t=mk(N.fat_100g),s=+p.serving_quantity;
 return{n:String(p.product_name_da||p.product_name||'').trim().slice(0,80),m:String(p.brands||'').split(',')[0].trim().slice(0,40),k:k==null?null:r1(k),p:pr==null?null:r1(pr),...(c!=null?{c}:{}),...(t!=null?{t}:{}),...(s>0&&s<=1500?{s:Math.round(s)}:{})}}
const FE='fields=code,product_name,product_name_da,brands,nutriments,serving_quantity';
async function slaaOp(c){const v=vare(c);if(v)return aabn(c,v);if(soeger)return;const g=++nr;soeger=g;tegnFind();toast('Slår stregkoden op …');let r,fejl=0;try{r=await off(`/api/v2/product/${c}?${FE}`)}catch{fejl=1}if(soeger!==g)return;soeger=0;if($('v-spis').hidden)return;tegnFind();$('toast').hidden=true;
 if(fejl)return nyVare({c},navigator.onLine?'Varedatabasen svarer ikke lige nu. Skriv tallene fra pakken, eller prøv igen om lidt.':'Du har ikke net. Skriv tallene fra pakken, så husker appen varen.');
 const x=r?.product&&r.status!==0?fraOff(r.product):null;if(!x)return nyVare({c},'Varen findes ikke i databasen endnu. Skriv tallene fra pakken, så kan I begge scanne den næste gang.');if(!x.n||x.k==null||x.p==null)return nyVare({c,...x},'Databasen mangler nogle af tallene. Skriv dem fra pakken.');net=[[c,x]];aabn(c,x)}
let nr=0;
async function soegNet(){if(soeger)return;const g=++nr,s=q.trim();soeger=g;tegnFind();let r=null,ok=false;for(let i=0;i<2&&!ok&&soeger===g;i++)try{r=await off(`/cgi/search.pl?search_terms=${encodeURIComponent(s)}&search_simple=1&action=process&json=1&page_size=30&tagtype_0=countries&tag_contains_0=contains&tag_0=denmark&${FE}`);ok=true}catch{if(!i)await new Promise(f=>setTimeout(f,1500))}
 if(soeger!==g)return;soeger=0;if(ok&&q.trim()===s)net=(r?.products||[]).map(p=>[kode(p.code||''),fraOff(p)]).filter(([c,v])=>c&&v.n&&v.k!=null&&v.p!=null);if(!ok)toast('Søgningen er optaget lige nu. Prøv igen om lidt, eller scan stregkoden.');if(!$('v-spis').hidden)tegnFind()}
/* mængde */
const regn=()=>{const g=tal($('mg').value)||0;return{g,k:r1(valg.v.k*g/100),p:r1(valg.v.p*g/100),...(valg.v.c!=null?{c:r1(valg.v.c*g/100)}:{}),...(valg.v.t!=null?{f:r1(valg.v.t*g/100)}:{})}};
function aabn(i,v,g,n=-1){const o=st.varer[i]||{};valg={i,v,n,d:d0()};$('mvh').textContent=v.n;$('mvs').textContent=(v.m?v.m+'. ':'')+pr(v)+'.'+(v.b?' Cirkatal.':'');const S=[...new Set([o.g,v.s,100].filter(Boolean))];$('mg').value=nf(g||S[0],0).replace(/\./g,'');$('mch').innerHTML=S.map(x=>`<button type="button" data-g="${x}">${x===v.s?'Portion, ':x===o.g?'Som sidst, ':''}${x} g</button>`).join('');
 $('mvml').hidden=tilRet;$('mvm').value=n>=0&&!tilRet?mt(L(d0())[n]):nu();$('mok').textContent=n>=0?'Gem ændringen':'Tilføj';$('mslet').hidden=n<0;$('mfav').hidden=n>=0||!i||tilRet;$('mfav').setAttribute('aria-pressed',!!o.f);$('mfav').textContent=o.f?'★ Favorit':'☆ Gør til favorit';$('mret').hidden=n>=0||!i||tilRet&&!!v.i;$('mret').textContent=v.i?'Ret ingredienserne':'Ret tallene';opd();vis('mvd');if(n<0&&!net?.some(x=>x[1]===v))berig(i,v)}
/* varer gemt før kulhydrat og fedt kom med: hent de to tal, hvis varen ellers er den samme */
async function berig(i,v){if(!erKode(i)||v.c!=null&&v.t!=null||!navigator.onLine)return;try{const x=fraOff((await off(`/api/v2/product/${i}?${FE}`))?.product||{});if(x.k==null||Math.abs(x.k-v.k)>Math.max(3,v.k*.03))return;if(x.c!=null)v.c??=x.c;if(x.t!=null)v.t??=x.t;if(valg?.v===v&&$('mvd').open)opd()}catch{}}
function opd(){const r=regn();$('mvsum').innerHTML=`<b class="num">${nf(r.k,0)}</b> kcal <b class="num">${nf(r.p,1)}</b> g protein${r.c!=null&&r.f!=null?`<small>${nf(r.c,1)} g kulhydrat og ${nf(r.f,1)} g fedt</small>`:''}`}
$('mg').oninput=opd;$('mg').onfocus=()=>$('mg').select();$('mch').onclick=e=>{const g=e.target.dataset.g;if(g){$('mg').value=g;opd()}};$('mvx').onclick=()=>$('mvd').close();
$('mfav').onclick=()=>{const f=$('mfav').getAttribute('aria-pressed')!=='true';$('mfav').setAttribute('aria-pressed',f);$('mfav').textContent=f?'★ Favorit':'☆ Gør til favorit'};
const rens=v=>({n:v.n,k:v.k,p:v.p,...(v.c!=null?{c:v.c}:{}),...(v.t!=null?{t:v.t}:{}),...(v.m?{m:v.m}:{}),...(v.s?{s:v.s}:{}),...(v.b?{b:1}:{}),...(v.i?{i:v.i,po:v.po,...(v.w?{w:v.w}:{})}:{})});
$('mvf').onsubmit=e=>{e.preventDefault();if(!valg||!A.ready())return;const r=regn(),{i,v,n,d}=valg;if(!r.g||r.g>5000)return ups('mvd',tilRet?'Skriv mængden i gram.':'Skriv, hvor mange gram du spiste.');if(tilRet){const x={n:v.n,...(i?{v:i}:{}),...r};if(n>=0)ret.i[n]=x;else ret.i.push(x);husk();$('mvd').close();if(location.hash==='#ret')tegnRet();else location.hash='ret';return}const l=[...L(d)];
 if(n>=0)l[n]={...l[n],...r,m:$('mvm').value};else{l.push({n:v.n,...r,m:$('mvm').value,...(i?{v:i}:{}),t:Date.now()});if(i)gemVare(i,{...rens(v),g:r.g,at:Date.now(),f:$('mfav').getAttribute('aria-pressed')==='true'?1:0})}
 $('mvd').close();gemDag(d,l);toast(n>=0?'Ændringen er gemt':`${v.n} er tilføjet til ${MT[$('mvm').value].toLowerCase()}`);if(n<0){dag=d===today()?'':d;location.hash='mad'}};
function slet(n,d){const l=L(d),x=l[n];if(!x)return;gemDag(d,l.filter((_,i)=>i!==n));toast(`${x.n} er slettet`,()=>{const m=[...L(d)];m.splice(n,0,x);gemDag(d,m)})}
$('mslet').onclick=()=>{$('mvd').close();if(tilRet)return sletIng(valg.n);slet(valg.n,valg.d)};
function sletIng(n){const x=ret.i[n];ret.i.splice(n,1);husk();tegnRet();toast(`${x.n} er fjernet`,()=>{if(ret){ret.i.splice(n,0,x);husk();tegnRet()}})}
/* egne varer. Tal fra pakken gælder pr. 100 g */
let ny=null;function nyVare(x,t=''){ny=x;$('mnh').textContent=x.ret?'Ret varen':'Ny vare';$('mnt').textContent=t||'Tallene står på pakken under Næringsindhold pr. 100 g.';$('mnn').value=x.n||'';$('mnk').value=x.k!=null?nf(x.k,1).replace(/\./g,''):'';$('mnp').value=x.p!=null?nf(x.p,1):'';$('mns').value=x.s||'';$('mnc').value=x.c!=null?nf(x.c,1):'';$('mnf2').value=x.t!=null?nf(x.t,1):'';vis('mnd')}
$('mret').onclick=()=>{const{i,v}=valg;$('mvd').close();if(v.i)return nyRet({id:i,n:v.n,po:v.po,w:v.w||0,i:v.i.map(x=>({...x}))});nyVare({...v,c:i,ret:1})};$('mnyv').onclick=()=>nyVare(erKode(q)?{c:kode(q)}:{n:q.trim()});$('mnx').onclick=()=>$('mnd').close();
$('mnf').onsubmit=e=>{e.preventDefault();if(!A.ready())return;const n=$('mnn').value.trim(),k=tal($('mnk').value),p=tal($('mnp').value),s=Math.round(tal($('mns').value)||0);if(!n)return ups('mnd','Skriv, hvad varen hedder.');if(k==null||k>950)return ups('mnd','Skriv kalorier (kcal) pr. 100 g. Det er højst 900.');if(p==null||p>100)return ups('mnd','Skriv protein i gram pr. 100 g.');const kh=$('mnc').value.trim()?tal($('mnc').value):undefined,fe=$('mnf2').value.trim()?tal($('mnf2').value):undefined;if(kh===null||kh>100||fe===null||fe>100)return ups('mnd','Kulhydrat og fedt er i gram pr. 100 g. Lad felterne stå tomme, hvis du ikke kender tallene.');if(p*4>k*1.25+8)return ups('mnd','Tallene passer ikke sammen. Tjek, at du har skrevet kcal og ikke kJ.');
 const i=ny.c||'v'+Date.now().toString(36),o={n,k,p,at:Date.now(),...(ny.m?{m:ny.m}:{})};st.varer[i]={...(st.varer[i]||{})};delete st.varer[i].b;for(const[a,b]of[['c',kh],['t',fe]])if(b!=null)o[a]=b;else delete st.varer[i][a];if(s)o.s=s;else delete st.varer[i].s;gemVare(i,o);$('mnd').close();net=null;tegnFind();aabn(i,vare(i))};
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
window.MAD={andre:v=>{andre=v||{};if(!$('v-spis').hidden)tegnFind()},nulstil(){stop();dag=q=maalt='';ret=null;tilRet=false;net=null;soeger=0;valg=ny=null;andre={};visAlle=false;$('msoeg').value='';$('madp').value=$('madk').value='';$('mmaal').open=$('mber').open=false;for(const i of BF.slice(0,7))$(i).value='';$('mbk').value='m';$('mbj').value='1.25';$('mbm').value='0';m7='p'},tegn(v){if(v!=='spis'&&$('mskd').open)stop();if(v==='mad'){maalt='';tilRet=false;tegnDag()}if(v==='ret'){$('rtf').hidden=true;tegnRet()}if(v==='spis')tegnFind()}};
})();
