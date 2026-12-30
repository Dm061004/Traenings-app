/* Sikkerhedskopi og tændt skærm under træning */
(()=>{
const A=window.APP,{st,$,esc,nf,fd,today,toast}=A,KOL={exercises:'ex',days:'days',programs:'programs',plans:'plans',body:'body',prefs:'prefs',runs:'runs',mad:'mad',varer:'varer'},NAVN={danial:'Danial',hammar:'Hammar'};
/* skærmen holdes tændt på øvelsen og mellem øvelserne, til der er gået ti minutter uden et tryk */
let laas=null,beder=false,rort=Date.now();
const traener=()=>{const h=location.hash.slice(1),t=st.days?.[today()]?.t1;return!A.RO()&&(h==='saet'||(h==='log'||!h)&&t>Date.now()-12e5)};
async function vaagen(){const vil=!document.hidden&&Date.now()-rort<6e5&&traener();if(!vil){laas?.release().catch(()=>{});laas=null;return}if(laas||beder||!navigator.wakeLock)return;beder=true;try{const l=await navigator.wakeLock.request('screen');laas=l;l.addEventListener('release',()=>{if(laas===l)laas=null})}catch{}beder=false}
document.addEventListener('pointerdown',()=>{rort=Date.now();vaagen()},{passive:true,capture:true});addEventListener('hashchange',vaagen);document.addEventListener('visibilitychange',()=>{if(!document.hidden)rort=Date.now();vaagen()});setInterval(vaagen,15000);vaagen();
/* kopien er én fil med alt i den åbne profil */
const LK=()=>'tl:kopi:'+A.pid(),antal=o=>Object.keys(o||{}).length,flertal=(n,a,b)=>`${nf(n,0)} ${n===1?a:b}`;
const indhold=d=>[[antal(d.days),'træningsdag','træningsdage'],[antal(d.exercises),'øvelse','øvelser'],[antal(d.runs),'løbetur','løbeture'],[antal(d.mad),'dag med mad','dage med mad'],[antal(d.varer),'madvare','madvarer'],[antal(d.body),'vejning','vejninger']].filter(x=>x[0]).map(x=>flertal(...x)).join(', ')||'ingen data';
function tegnK(){const v=localStorage.getItem(LK());$('kopw').hidden=A.RO();$('kopt').textContent=v?`Sidst gemt ${fd(v,{day:'numeric',month:'long',year:'numeric'})}. Tag en ny kopi en gang om måneden.`:'Gem alt i en fil, så du har det, hvis noget går galt.'}
const fil=(t,type)=>new File([t],`traening-${A.pid()}-${today()}.json`,{type});
$('kopg').onclick=async()=>{if(!A.ready())return toast('Vent, til dine data er hentet.');const data={};for(const[k,s]of Object.entries(KOL))data[k]=st[s]||{};const t=JSON.stringify({app:'traenings-app',v:1,profil:A.pid(),dato:today(),data});
 const f=[fil(t,'application/json'),fil(t,'text/plain')].find(f=>{try{return navigator.canShare?.({files:[f]})}catch{return false}}),faerdig=()=>{localStorage.setItem(LK(),today());tegnK();toast('Kopien er lavet')};
 if(f&&matchMedia('(pointer:coarse)').matches)try{await navigator.share({files:[f]});return faerdig()}catch(e){if(e?.name==='AbortError')return}
 const u=URL.createObjectURL(fil(t,'application/json')),a=document.createElement('a');a.href=u;a.download=fil('','').name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),6e4);faerdig()};
let kopi=null;const fejl=t=>{$('kopf').textContent=t;$('kopf').hidden=!t};
const ens=(a,b)=>{const s=x=>x&&typeof x==='object'?Array.isArray(x)?x.map(s):Object.fromEntries(Object.keys(x).sort().map(k=>[k,s(x[k])])):x;return JSON.stringify(s(a))===JSON.stringify(s(b))};
function laes(t){let j;try{j=JSON.parse(t)}catch{return'Filen er ikke en kopi fra appen.'}if(j?.app!=='traenings-app'||j.v!==1||!j.data||typeof j.data!=='object')return'Filen er ikke en kopi fra appen.';if(j.profil!==A.pid())return NAVN[j.profil]?`Kopien er fra ${NAVN[j.profil]}s profil. Skift til den profil først.`:'Filen er ikke en kopi fra appen.';
 const L=[];for(const[k,s]of Object.entries(KOL)){const o=j.data[k];if(o==null)continue;if(typeof o!=='object'||Array.isArray(o))return'Filen er beskadiget.';for(const[i,v]of Object.entries(o)){if(!/^[A-Za-z0-9_-]{1,80}$/.test(i)||i==='__proto__'||!v||typeof v!=='object'||Array.isArray(v))return'Filen er beskadiget.';L.push([s,i,v])}}
 kopi={dato:/^\d{4}-\d\d-\d\d$/.test(j.dato)?j.dato:'',data:j.data,ny:L.filter(([s,i])=>!st[s]?.[i]),anden:L.filter(([s,i,v])=>st[s]?.[i]&&!ens(st[s][i],v))};return''}
$('kopi').onclick=()=>{if(!A.ready())return toast('Vent, til dine data er hentet.');$('kopfil').value='';$('kopfil').click()};
$('kopfil').onchange=async e=>{const f=e.target.files[0];if(!f)return;kopi=null;const x=f.size>5e7?'Filen er for stor.':laes(await f.text().catch(()=>''));fejl(x);const n=kopi?.ny.length||0,m=kopi?.anden.length||0;
 $('kopd1').textContent=kopi?`Kopien er fra ${kopi.dato?fd(kopi.dato,{day:'numeric',month:'long',year:'numeric'}):'en ukendt dato'} og har ${indhold(kopi.data)}.`:'';$('kopd2').textContent=kopi?n||m?[n?`${flertal(n,'ting mangler','ting mangler')} i appen.`:'',m?`${flertal(m,'ting er anderledes','ting er anderledes')} i appen nu.`:''].filter(Boolean).join(' '):'Alt i kopien ligger allerede i appen.':'';
 $('kopm').hidden=!n;$('kopm').textContent='Hent det, der mangler';$('kopo').hidden=!m;$('kopo').textContent=n?'Hent alt, og erstat det, der er anderledes':'Erstat det, der er anderledes';$('kopdlg').showModal()};
async function ind(L){if(!navigator.onLine)return fejl('Du skal have net for at lægge kopien ind.');if(!A.ready())return;const p=A.pid(),B=['kopm','kopo','kopx'].map($);B.forEach(b=>b.disabled=true);const foer=L.map(([s,i])=>[s,i,st[s][i]]);
 const skriv=async(l,vis)=>{let m=0,n=0;for(const[s,i,v]of l){if(A.pid()!==p)return false;if(v)st[s][i]=v;else delete st[s][i];await A.write(s,i);n++;m+=v?JSON.stringify(v).length:0;if(m>4e5||n%40===0){m=0;if(vis)$('kopd2').textContent=`Henter ${n} af ${l.length} …`;for(let k=0;k<3&&SYNK.venter(p);k++)if(!await SYNK.synk(p))break}}A.draw();return true};
 const ok=await skriv(L,true);B.forEach(b=>b.disabled=false);$('kopdlg').close();if(ok)toast(`${flertal(L.length,'ting er lagt ind','ting er lagt ind')}`,()=>skriv(foer))}
$('kopm').onclick=()=>ind(kopi.ny);$('kopo').onclick=()=>ind([...kopi.ny,...kopi.anden]);$('kopx').onclick=()=>$('kopdlg').close();$('kopdlg').addEventListener('cancel',e=>{if($('kopx').disabled)e.preventDefault()});
window.EKSTRA={tegn:v=>{if(v==='historik')tegnK();vaagen()},vaagen:()=>!!laas};A.draw();
})();
