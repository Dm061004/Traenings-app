/* Muskelkroppen og øvelserne i 3D. Figurer, bevægelser og udstyr er fra talktofit-3d-exercises (MIT), maskinerne fra gym3d (MIT). Se oev/ */
(()=>{
const A=window.APP,{st,$,esc,nf}=A,B='oev',VER='1',mrk='#e5483d';
/* id:[navn, muskel, hjælpemuskler] */
const K=Object.fromEntries(`incline-machine-chest-press|Skråt brystpres i maskine|Bryst|Skuldre,Triceps
machine-pec-fly|Pec deck|Bryst|Skuldre
barbell-bench-press|Bænkpres|Bryst|Skuldre,Triceps
dumbbell-bench-press|Bænkpres med håndvægte|Bryst|Skuldre,Triceps
barbell-incline-bench-press|Skråt bænkpres|Bryst|Skuldre,Triceps
cable-pec-fly|Flyes i kabel|Bryst|Skuldre
push-up|Armbøjninger|Bryst|Skuldre,Triceps,Mave
parallel-bar-dips|Dips|Bryst|Triceps,Skuldre
wide-grip-lat-pulldown|Lat pulldown, bredt greb|Ryg|Biceps,Skuldre
lat-pulldown|Lat pulldown|Ryg|Biceps,Skuldre
machine-neutral-row|Roning i maskine|Ryg|Biceps,Skuldre
machine-seated-cable-row|Siddende roning i kabel|Ryg|Biceps,Skuldre
barbell-bent-over-row|Foroverbøjet roning|Ryg|Biceps,Skuldre
pull-ups|Pull-ups|Ryg|Biceps
barbell-deadlift|Dødløft|Ryg|Balder,Baglår
dumbbell-single-arm-row|Roning med én håndvægt|Ryg|Biceps
chest-supported-t-bar-row|T-bar roning med brystpude|Ryg|Biceps,Skuldre
back-extension|Rygstræk|Ryg|Balder,Baglår
cable-low-single-arm-lateral-raise|Sidehævninger i kabel|Skuldre|
dumbbell-lateral-raise|Sidehævninger med håndvægte|Skuldre|
machine-lateral-raise|Sidehævninger i maskine|Skuldre|
barbell-overhead-press|Skulderpres med stang|Skuldre|Triceps
dumbbell-seated-overhead-press|Siddende skulderpres med håndvægte|Skuldre|Triceps
selectorized-overhead-press-machine|Skulderpres i maskine|Skuldre|Triceps
reverse-pec-deck|Omvendt pec deck|Skuldre|Ryg
cable-rope-face-pulls|Face pulls|Skuldre|Ryg
machine-preacher-curl|Preacher curl i maskine|Biceps|Underarme
barbell-curl|Bicepscurl med stang|Biceps|Underarme
dumbbell-curl|Bicepscurl med håndvægte|Biceps|Underarme
dumbbell-hammer-curl|Hammercurl|Biceps|Underarme
cable-bar-curl|Bicepscurl i kabel|Biceps|Underarme
cable-bar-pushdown|Triceps pushdown|Triceps|
cable-rope-pushdown|Triceps pushdown med reb|Triceps|
cable-rope-overhead-tricep-extension|Triceps over hovedet i kabel|Triceps|
barbell-close-grip-bench-press|Smalt bænkpres|Triceps|Bryst,Skuldre
machine-tricep-extension|Triceps i maskine|Triceps|
cable-wrist-curl|Håndledscurl i kabel|Underarme|
cable-bar-reverse-grip-curl|Omvendt curl i kabel|Underarme|Biceps
dumbbell-wrist-curl|Håndledscurl med håndvægte|Underarme|
dumbbell-wrist-extension|Håndledsstræk med håndvægte|Underarme|
kneeling-cable-crunch|Mavebøjning i kabel|Mave|
crunches|Mavebøjninger|Mave|
hanging-leg-raise|Hængende benløft|Mave|
front-plank-on-elbows|Planke|Mave|
machine-crunch|Mavebøjning i maskine|Mave|
machine-single-leg-extension|Leg extension, ét ben|Forlår|
machine-leg-extension|Leg extension|Forlår|
barbell-squat|Squat|Forlår|Balder,Inderlår,Baglår
machine-leg-press|Benpres|Forlår|Balder,Inderlår,Baglår
machine-hack-squat|Hack squat|Forlår|Balder
bulgarian-split-squat|Bulgarsk split squat|Forlår|Balder
seated-leg-curl|Siddende leg curl|Baglår|Lægge
lying-leg-curl|Liggende leg curl|Baglår|Lægge
barbell-romanian-deadlift|Rumænsk dødløft|Baglår|Balder,Ryg
barbell-hip-thrust|Hip thrust|Balder|Baglår
machine-hip-abduction|Yderlår i maskine|Balder|
glute-kickback-machine|Kickback i maskine|Balder|Baglår
walking-lunge|Gående lunges|Balder|Forlår
machine-hip-adduction|Inderlår i maskine|Inderlår|
copenhagen-plank|Copenhagen-planke|Inderlår|Mave
dumbbell-sumo-squat|Sumosquat med håndvægt|Inderlår|Balder,Forlår
standing-calf-raise-machine|Stående lægpres|Lægge|
machine-seated-calf-raise|Siddende lægpres|Lægge|
calf-press|Lægpres i benpres|Lægge|`.split('\n').map(l=>{const[i,n,m,h]=l.split('|');return[i,[n,m,h?h.split(','):[]]]}));
/* appens egne øvelser og tegninger */
const NAVN={'incline machine press':'incline-machine-chest-press','adductor machine':'machine-hip-adduction','seated curl':'seated-leg-curl','sl extension':'machine-single-leg-extension','cable crunch reverse':'kneeling-cable-crunch','wide-grip lat pulldown':'wide-grip-lat-pulldown','lateral raise':'cable-low-single-arm-lateral-raise','machine upper row':'machine-neutral-row','preacher curl':'machine-preacher-curl','tricep extension':'cable-bar-pushdown','wrist curl':'cable-wrist-curl','forearm curl':'cable-bar-reverse-grip-curl','skulderpres':'barbell-overhead-press','siddende roning':'machine-seated-cable-row','håndvægtpres':'dumbbell-bench-press',bicepscurl:'barbell-curl','sidehævninger':'dumbbell-lateral-raise','leg curl':'lying-leg-curl'};
for(const[i,[n]]of Object.entries(K))NAVN[n.toLowerCase()]??=i;
const BIL={'incline-chest-press-machine':'incline-machine-chest-press','bench-press':'barbell-bench-press','db-bench-press':'dumbbell-bench-press','pec-deck':'machine-pec-fly',dips:'parallel-bar-dips','push-up':'push-up',ohp:'barbell-overhead-press','machine-shoulder-press':'selectorized-overhead-press-machine','lateral-raise':'dumbbell-lateral-raise','cable-lateral-raise':'cable-low-single-arm-lateral-raise','lat-pulldown':'lat-pulldown','pull-up':'pull-ups','chest-supported-machine-row':'machine-neutral-row','seated-cable-row':'machine-seated-cable-row','barbell-row':'barbell-bent-over-row','machine-preacher-curl':'machine-preacher-curl','barbell-curl':'barbell-curl','tricep-pushdown':'cable-bar-pushdown','cable-overhead-tricep-extension':'cable-rope-overhead-tricep-extension','cable-wrist-curl':'cable-wrist-curl','reverse-curl':'cable-bar-reverse-grip-curl','cable-crunch':'kneeling-cable-crunch','sit-ups':'crunches',squat:'barbell-squat','leg-press':'machine-leg-press','hip-thrust':'barbell-hip-thrust',deadlift:'barbell-deadlift','romanian-deadlift':'barbell-romanian-deadlift','leg-extension':'machine-leg-extension','single-leg-extension':'machine-single-leg-extension','leg-curl':'lying-leg-curl','seated-leg-curl':'seated-leg-curl','hip-adduction':'machine-hip-adduction'};
const klip=x=>{const e=st.ex[x];return!e?'':e.pic!=null?BIL[e.pic]||'':NAVN[(e.name||'').trim().toLowerCase()]||''};
const FEJL={"incline-machine-chest-press":[["half","elbows","Kun halvvejs"],["off","back","Ryggen slipper puden"],["neck","neck","Hovedet falder frem"]],"machine-pec-fly":[["bent","elbows","Albuerne bøjes, så det bliver et pres"],["slouch","back","Øvre ryg falder sammen"],["tempo","torso","For hurtige gentagelser"]],"barbell-bench-press":[["flare","elbows","Albuerne peger ud til siden"],["half","chest","Kun halvvejs ned"],["hips","hips","Hoften slipper bænken"]],"dumbbell-bench-press":[["flare","elbows","Albuerne peger ud til siden"],["half","chest","Kun halvvejs ned"],["hips","hips","Hoften slipper bænken"]],"barbell-incline-bench-press":[["flare","elbows","Albuerne peger ud til siden"],["half","chest","Kun halvvejs ned"]],"cable-pec-fly":[["bent","elbows","Albuerne bøjes, så det bliver et pres"],["slouch","back","Øvre ryg falder sammen"],["tempo","torso","For hurtige gentagelser"]],"push-up":[["sag","hips","Hoften hænger"],["pike","hips","Hoften er for høj"],["half","elbows","Kun halvvejs ned"]],"parallel-bar-dips":[["half","elbows","Kun halvvejs ned"],["shrug","shoulders","Skuldrene kryber op mod ørerne"],["flare","elbows","Albuerne peger ud til siden"]],"wide-grip-lat-pulldown":[["swing","back","Du læner dig for langt tilbage"],["half","elbows","Stangen stopper for højt"],["shrug","shoulders","Skuldrene kryber op mod ørerne"]],"lat-pulldown":[["swing","back","Du læner dig for langt tilbage"],["half","elbows","Stangen stopper for højt"],["shrug","shoulders","Skuldrene kryber op mod ørerne"]],"machine-neutral-row":[["half","elbows","Albuerne stopper for tidligt"],["slouch","back","Øvre ryg falder sammen"],["shrug","shoulders","Skuldrene kryber op mod ørerne"]],"machine-seated-cable-row":[["swing","back","Du læner dig for langt tilbage"],["slouch","back","Øvre ryg falder sammen"],["shrug","shoulders","Skuldrene kryber op mod ørerne"]],"barbell-bent-over-row":[["back","back","Ryggen krummer"],["swing","back","Kroppen rykker op"],["half","elbows","Albuerne stopper for tidligt"]],"pull-ups":[["half","elbows","Hagen kommer ikke over stangen"],["kick","hips","Benene sparker med"],["neck","neck","Hagen strækkes mod stangen"]],"barbell-deadlift":[["back","back","Ryggen krummer"],["squat","hips","Hoften starter for lavt"],["over","back","Du læner dig tilbage i toppen"]],"dumbbell-single-arm-row":[["back","back","Ryggen krummer"],["swing","back","Kroppen rykker op"],["half","elbows","Albuerne stopper for tidligt"]],"chest-supported-t-bar-row":[["half","elbows","Albuerne stopper for tidligt"],["neck","neck","Hovedet kastes tilbage"],["shrug","shoulders","Skuldrene kryber op mod ørerne"]],"back-extension":[["over","back","Du går for højt op"],["neck","neck","Hovedet kastes tilbage"],["tempo","torso","For hurtige gentagelser"]],"cable-low-single-arm-lateral-raise":[["swing","back","Kroppen svinger med"],["high","shoulders","Armene løftes for højt"],["bent","elbows","Albuerne bøjes for meget"]],"dumbbell-lateral-raise":[["swing","back","Kroppen svinger med"],["high","shoulders","Armene løftes for højt"],["bent","elbows","Albuerne bøjes for meget"]],"machine-lateral-raise":[["shrug","shoulders","Skuldrene kryber op mod ørerne"],["high","shoulders","Armene løftes for højt"],["bent","elbows","Albuerne bøjes for meget"]],"barbell-overhead-press":[["arch","back","Lænden svajer"],["half","elbows","Armene stopper for tidligt"],["front","arms","Vægten glider frem"]],"dumbbell-seated-overhead-press":[["arch","back","Lænden svajer"],["half","elbows","Armene stopper for tidligt"],["front","arms","Vægten glider frem"]],"selectorized-overhead-press-machine":[["arch","back","Lænden svajer"],["half","elbows","Armene stopper for tidligt"],["tempo","torso","For hurtige gentagelser"]],"reverse-pec-deck":[["bent","elbows","Albuerne bøjes, så det bliver et pres"],["far","shoulders","Armene går for langt tilbage"],["tempo","torso","For hurtige gentagelser"]],"cable-rope-face-pulls":[["low","elbows","Albuerne falder ned"],["swing","back","Du læner dig tilbage for at trække"],["shrug","shoulders","Skuldrene kryber op mod ørerne"]],"machine-preacher-curl":[["half","elbows","Kun halvvejs"],["shrug","shoulders","Skuldrene kryber op mod ørerne"],["tempo","torso","For hurtige gentagelser"]],"barbell-curl":[["swing","back","Kroppen svinger med"],["drift","elbows","Albuerne glider frem"],["wrists","wrists","Håndleddene knækker bagover"]],"dumbbell-curl":[["swing","back","Kroppen svinger med"],["drift","elbows","Albuerne glider frem"],["wrists","wrists","Håndleddene knækker bagover"]],"dumbbell-hammer-curl":[["swing","back","Kroppen svinger med"],["drift","elbows","Albuerne glider frem"],["wrists","wrists","Håndleddene knækker bagover"]],"cable-bar-curl":[["swing","back","Kroppen svinger med"],["drift","elbows","Albuerne glider frem"],["wrists","wrists","Håndleddene knækker bagover"]],"cable-bar-pushdown":[["drift","elbows","Albuerne glider frem"],["lean","torso","Du læner dig ind over vægten"],["half","elbows","Armene strækkes ikke helt"]],"cable-rope-pushdown":[["drift","elbows","Albuerne glider frem"],["lean","torso","Du læner dig ind over vægten"],["half","elbows","Armene strækkes ikke helt"]],"cable-rope-overhead-tricep-extension":[["wide","elbows","Albuerne peger ud til siden"],["arch","back","Lænden svajer"],["half","elbows","Armene strækkes ikke helt"]],"barbell-close-grip-bench-press":[["flare","elbows","Albuerne peger ud til siden"],["half","chest","Kun halvvejs ned"],["hips","hips","Hoften slipper bænken"]],"machine-tricep-extension":[["half","elbows","Armene strækkes ikke helt"],["shrug","shoulders","Skuldrene kryber op mod ørerne"],["tempo","torso","For hurtige gentagelser"]],"cable-wrist-curl":[["half","wrists","Kun halvvejs"],["lift","elbows","Underarmene slipper benene"],["tempo","torso","For hurtige gentagelser"]],"cable-bar-reverse-grip-curl":[["swing","back","Kroppen svinger med"],["drift","elbows","Albuerne glider frem"],["wrists","wrists","Håndleddene knækker bagover"]],"dumbbell-wrist-curl":[["half","wrists","Kun halvvejs"],["lift","elbows","Underarmene slipper benene"],["tempo","torso","For hurtige gentagelser"]],"dumbbell-wrist-extension":[["half","wrists","Kun halvvejs"],["lift","elbows","Underarmene slipper benene"],["tempo","torso","For hurtige gentagelser"]],"kneeling-cable-crunch":[["hips","hips","Hoften trækkes tilbage for at hjælpe"],["flat","back","Ryggen ruller ikke sammen"]],"crunches":[["neck","neck","Du trækker i nakken"],["half","torso","Kun halvvejs"],["tempo","torso","For hurtige gentagelser"]],"hanging-leg-raise":[["half","hips","Benene løftes for lidt"],["swing","torso","Kroppen svinger"]],"front-plank-on-elbows":[["sag","hips","Hoften hænger"],["pike","hips","Hoften er for høj"],["neck","neck","Hovedet falder frem"]],"machine-crunch":[["neck","neck","Du trækker i nakken"],["half","torso","Kun halvvejs"],["tempo","torso","For hurtige gentagelser"]],"machine-single-leg-extension":[["half","knees","Knæene strækkes ikke helt"],["lift","back","Ryggen slipper puden"],["tempo","torso","For hurtige gentagelser"]],"machine-leg-extension":[["half","knees","Knæene strækkes ikke helt"],["lift","back","Ryggen slipper puden"],["tempo","torso","For hurtige gentagelser"]],"barbell-squat":[["knees","knees","Knæene falder indad"],["lean","torso","Brystet falder frem"],["half","hips","Du kommer ikke langt nok ned"]],"machine-leg-press":[["knees","knees","Knæene falder indad"],["half","knees","Kun halvvejs ned"]],"machine-hack-squat":[["knees","knees","Knæene falder indad"],["half","hips","Ikke dybt nok"],["tempo","torso","For hurtige gentagelser"]],"bulgarian-split-squat":[["knees","knees","Knæene falder indad"],["lean","torso","Overkroppen tipper ind over forreste ben"],["half","knees","Bageste knæ kommer ikke langt nok ned"]],"seated-leg-curl":[["half","knees","Kun halvvejs"],["lean","torso","Kroppen læner frem for at hjælpe"],["tempo","torso","For hurtige gentagelser"]],"lying-leg-curl":[["half","knees","Kun halvvejs"],["lift","hips","Hoften løftes for at hjælpe"],["tempo","torso","For hurtige gentagelser"]],"barbell-romanian-deadlift":[["back","back","Ryggen krummer"],["squat","knees","Du sætter dig i stedet for at bøje i hoften"],["over","back","Du læner dig tilbage i toppen"]],"barbell-hip-thrust":[["half","hips","Hoften kommer ikke højt nok op"],["arch","back","Lænden svajer"],["tempo","torso","For hurtige gentagelser"]],"machine-hip-abduction":[["half","knees","Benene åbnes kun halvt"],["slouch","back","Øvre ryg falder sammen"],["tempo","torso","For hurtige gentagelser"]],"glute-kickback-machine":[["arch","back","Lænden svajer"],["open","hips","Hoften drejer ud"],["half","hips","Benet stopper halvvejs"]],"walking-lunge":[["knees","knees","Knæene falder indad"],["lean","torso","Overkroppen tipper ind over forreste ben"],["slouch","back","Øvre ryg falder sammen"]],"machine-hip-adduction":[["half","knees","Benene samles kun halvt"],["slouch","back","Øvre ryg falder sammen"],["tempo","torso","For hurtige gentagelser"]],"copenhagen-plank":[["sag","hips","Hoften synker"],["roll","torso","Brystet ruller frem"],["neck","neck","Hovedet falder frem"]],"dumbbell-sumo-squat":[["knees","knees","Knæene falder indad"],["heels","feet","Hælene slipper gulvet"],["back","back","Ryggen krummer"]],"standing-calf-raise-machine":[["half","feet","Hælene kommer kun halvt op"],["soft","torso","Kroppen vipper frem"],["tempo","torso","For hurtige gentagelser"]],"machine-seated-calf-raise":[["half","feet","Hælene kommer kun halvt op"],["soft","torso","Kroppen vipper frem"],["tempo","torso","For hurtige gentagelser"]],"calf-press":[["half","feet","Kun halvvejs"],["tempo","torso","For hurtige gentagelser"]]};
const X=window.OEVT;
const koen=()=>(p=>p.k3?.k||p.ber?.mbk)(A.pref())==='k'?'female':'male',kan=(()=>{try{return'DecompressionStream'in window&&!!document.createElement('canvas').getContext('webgl2')}catch{return false}})();
let mod=null;const motor=()=>mod??=new Promise((ok,nej)=>{const s=document.createElement('script');s.src=`${B}/afspil.js?v=${VER}`;s.onload=()=>ok(window.OEV3D);s.onerror=()=>{mod=null;s.remove();nej()};document.head.append(s)});
/* css-farve til tal, som figuren kan bruge */
const farve=c=>{const e=$('m3f');e.style.color=c;return getComputedStyle(e).color};
/* ---- kroppen under Muskler ---- */
let P=null,PK='',venter=false,valgt='',sidst=null,GR=[];
async function klar(){const s=koen();if(P&&PK===s)return true;if(venter||!kan)return false;venter=true;
 try{const M=await motor();P??=new M($('m3c'),{data:B,onMuscle:n=>vaelg(n?GR[n-1]:'')});P.pause();if(!await P.load('krop',s))throw 0;PK=s;GR=P.names;$('v-muskler').classList.add('med3d');return true}catch{return false}finally{venter=false}}
async function krop(col,ti){if(col)sidst=[col,ti];if(!sidst||$('v-muskler').hidden||!await klar())return;
 P.colour(GR.map(g=>{const c=sidst[0](g),tom=/--(m|b)0\)/.test(c);return g===valgt?[mrk,1]:[farve(c),tom?0:valgt?.4:1]}));panel()}
const rolig=()=>matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth';
function vaelg(g){valgt=valgt===g?'':g;krop();if(valgt)requestAnimationFrame(()=>$('m3').parentElement.scrollIntoView({block:'start',behavior:rolig()}))}
const rk=(i,n,u,x)=>`<li><button data-o="${i}"${x?` data-x="${x}"`:''} ${i?'':'disabled'}><span><b>${esc(n)}</b><small>${u}</small></span>${i?'<i aria-hidden="true">3D</i>':''}</button></li>`;
function panel(){const p=$('m3p');$('m3h').hidden=!!valgt;p.hidden=!valgt;if(!valgt)return;const R=A.ugeMus(),L=A.live().filter(([,e])=>e.type!=='cardio').map(([i,e])=>[i,e,A.musOf(e)]).filter(([,,m])=>m[0]===valgt||m[1].includes(valgt)).sort((a,b)=>(b[2][0]===valgt)-(a[2][0]===valgt)),har=new Set(L.map(l=>klip(l[0]))),F=Object.entries(K).filter(([i,k])=>k[1]===valgt&&!har.has(i)),l=A.lastMus(valgt);
 p.innerHTML=`<div class="m3t"><h2>${valgt}</h2><button id="m3x" aria-label="Luk ${valgt.toLowerCase()}">×</button></div><p class="mute">${nf(R[valgt]?.n||0,1)} sæt i ugen${l?`, sidst trænet ${A.ago(l)}`:''}</p>${L.length?`<h3>Dine øvelser</h3><ul>${L.map(([i,e,m])=>rk(klip(i),e.name,m[0]===valgt?'Træner den mest':'Hjælper til',i)).join('')}</ul>`:`<p>Ingen af dine øvelser træner ${valgt.toLowerCase()}.</p>`}${F.length?`<details class="fold"><summary>Andre øvelser (${F.length})</summary><ul>${F.map(([i,k])=>rk(i,k[0],k[2].length?'Også '+k[2].join(' og ').toLowerCase():'Kun den')).join('')}</ul></details>`:''}`}
$('m3p').onclick=e=>{if(e.target.closest('#m3x'))return vaelg(valgt);const b=e.target.closest('[data-o]');if(b?.dataset.o)vis(b.dataset.o,b.dataset.x)};
$('m3r').onclick=e=>{const v=e.target.dataset.v;if(v)P?.turnTo(+v)};
/* ---- én øvelse i 3D ---- */
let Q=null,oid='',ox='',nr=0,fejl='';
async function vis(i,x){oid=i;ox=x||'';const no=(st.ex[ox]?.note||'').trim();$('o3n').textContent=no;$('o3n').hidden=!no;$('o3a').hidden=!ox;fejl='';const g=++nr,k=K[i];$('o3h').textContent=st.ex[x]?.name||k[0];$('o3u').textContent=x&&st.ex[x]&&st.ex[x].name.toLowerCase()!==k[0].toLowerCase()?`Vist som: ${k[0]}`:'';$('o3m').innerHTML=X.M[i].slice().sort((a,b)=>b[1]-a[1]).map(([n,s])=>`<li><span>${n}</span><i style="--s:${s*100}%"></i><small>${s>=.8?'Meget':s>=.45?'En del':'Lidt'}</small></li>`).join('');$('o3t').textContent='Henter øvelsen …';$('o3c').classList.remove('klar');
 $('o3f').innerHTML=(FEJL[i]||[]).map(([a,r,n])=>`<button data-f="${a}" data-r="${r}" aria-pressed="false">${n}</button>`).join('');fejlVis();if(!$('o3d').open){$('o3d').showModal();$('o3d').scrollTop=0}
 try{if(!kan)throw 1;const M=await motor();if(g!==nr)return;Q??=new M($('o3c'),{data:B,accent:mrk,turn:true,onFrame:f=>{if(!skub){const e=$('o3l');e.max=Q?Q.frames-1:100;e.value=f}}});Q.play();Q.speed=1;knap();if(!await Q.load(i,koen(),X.M[i].map(m=>m[1]))||g!==nr)return;$('o3t').textContent='';$('o3c').classList.add('klar')}
 catch(e){if(g===nr)$('o3t').textContent=e===1?'Telefonen kan ikke vise 3D. Opdatér den til den nyeste iOS.':navigator.onLine?'Øvelsen kan ikke hentes lige nu. Luk, og prøv igen.':'Øvelsen er ikke hentet endnu. Den kræver net første gang.'}}
let skub=false;const knap=()=>{$('o3p').textContent=Q?.playing===false?'Afspil':'Pause';$('o3s').setAttribute('aria-pressed',Q?.speed<1)};
function fejlVis(){$('o3f').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.f===fejl));$('o3g').hidden=$('o3i').hidden=!fejl;const fb=$('o3f').querySelector('[aria-pressed=true]');$('o3i').innerHTML=fb&&X.R[fb.textContent]?`<b>Gør i stedet:</b> ${X.R[fb.textContent]}`:'';$('o3e').hidden=!$('o3f').children.length}
let forkert=true;const sam=()=>{const b=$('o3f').querySelector(`[data-f="${fejl}"]`);Q?.compare(b?{id:fejl,region:b.dataset.r}:null,forkert);$('o3g').querySelectorAll('button').forEach(k=>k.setAttribute('aria-pressed',(k.dataset.w==='1')===forkert));fejlVis()};
$('o3f').onclick=e=>{const f=e.target.dataset.f;if(!f||!$('o3c').classList.contains('klar'))return;fejl=fejl===f?'':f;forkert=true;sam();if(fejl){Q.play();knap()}if(fejl)$('o3d').scrollTo({top:0,behavior:rolig()})};$('o3g').onclick=e=>{const w=e.target.dataset.w;if(w){forkert=w==='1';sam()}};
$('o3l').oninput=()=>{if(!Q)return;skub=true;Q.pause();Q.seek(+$('o3l').value);skub=false;knap()};$('o3v').onclick=e=>{const v=e.target.dataset.v;if(!v||!$('o3c').classList.contains('klar'))return;if(fejl){fejl='';sam()}Q.turnTo(+v)};
$('o3p').onclick=()=>{Q?.playing?Q.pause():Q?.play();knap()};$('o3s').onclick=()=>{if(Q)Q.speed=Q.speed<1?1:.4;knap()};$('o3x').onclick=()=>$('o3d').close();
/* figuren standses, når vinduet lukkes, så telefonen ikke arbejder videre */
$('o3d').addEventListener('close',()=>{nr++;Q?.pause()});
$('tg3').onclick=()=>{const x=window.TEGN.aaben();$('tgd').close();vis(klip(x),x)};$('o3a').onclick=()=>{const x=ox;$('o3d').close();window.TEGN.billede(x)};
/* dagens øvelser hentes stille på forhånd, så de også kan ses uden net i centeret */
const HT=new Set;let hg=false;async function forud(X){if(hg||!kan||!navigator.serviceWorker?.controller)return;hg=true;const h=async u=>{if(HT.has(u))return null;const r=await fetch(`${B}/${u}`);if(!r.ok)throw 0;const b=await r.blob();HT.add(u);return b};
 try{const s=koen();await h(`afspil.js?v=${VER}`);await h(s+'.jpg');for(const i of new Set(X.map(klip).filter(Boolean))){if(!navigator.onLine)break;const b=await h(`k/${i}-${s}.gz`);if(!b)continue;const a=await new Response(b.stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(),n=new DataView(a).getUint32(4,true),j=JSON.parse(new TextDecoder().decode(new Uint8Array(a,8,n-8)));
  for(const u of['r/'+j.rig,...[j.prop,j.stationary,...(j.pieces||[]).map(p=>p[0]),...(j.rigid||[])].filter(Boolean).map(e=>'u/'+e)])await h(u+'.gz')}}catch{}hg=false}
const hent=()=>{$('m3h').textContent='Tryk på en muskel, eller træk for at dreje.'};hent();
window.OEV={forud,krop,vis,klip,kan};
if(!$('v-muskler').hidden)A.draw();
})();
