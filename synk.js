/* Gemmer først på telefonen og sender derefter til databasen. Virker uden net; ændringer venter i en kø. */
(()=>{
const K=window.KONF||{},P=['danial','hammar'],L=localStorage;
const rd=(k,d)=>{try{return JSON.parse(L.getItem(k))??d}catch{return d}},wr=(k,v)=>L.setItem(k,JSON.stringify(v));
const D=p=>rd('tl:d:'+p,{rev:0,hentet:false,docs:{}}),Q=p=>rd('tl:k:'+p,{}),tok=p=>L.getItem('tl:n:'+p);
const lyt=new Set,meld=new Set;let fejl='';
const vis=(p,c)=>{const m={...D(p).docs},q=Q(p);for(const k in q)q[k].v===null?delete m[k]:m[k]=q[k].v;
  return Object.keys(m).filter(k=>k.startsWith(c+'/')).sort().map(k=>{const v=m[k];return{id:k.slice(c.length+1),data:()=>JSON.parse(JSON.stringify(v))}})};
const send=(p,cs)=>{for(const l of[...lyt])if(l.p===p&&(!cs||cs.has(l.c)))l.f({docs:vis(p,l.c),metadata:{fromCache:!D(p).hentet}})};
const status=()=>meld.forEach(f=>f());
async function rpc(n,b){const c=new AbortController,t=setTimeout(()=>c.abort(),15000);
  try{const r=await fetch(K.url+'/rest/v1/rpc/'+n,{method:'POST',signal:c.signal,headers:{'content-type':'application/json',apikey:K.key},body:JSON.stringify(b)});if(!r.ok)throw{code:'server'};return await r.json()}finally{clearTimeout(t)}}
const smid=p=>{L.removeItem('tl:n:'+p)};
let nr=rd('tl:nr',0);
function laeg(p,k,v){const q=Q(p);q[k]={v,n:++nr};wr('tl:k:'+p,q);wr('tl:nr',nr)}
const igang={};
async function synk(p){if(igang[p])return igang[p].igen=true;const me=igang[p]={};let ok=true;
  try{do{me.igen=false;
    const t=tok(p);
    if(t)for(let q=Q(p),ks;(ks=Object.keys(q).slice(0,50)).length;q=Q(p)){
      const r=await rpc('gem',{n:t,a:ks.map(k=>{const i=k.indexOf('/');return[k.slice(0,i),k.slice(i+1),q[k].v]})});
      if(r.fejl==='noegle'){smid(p);throw{code:'noegle'}}if(r.fejl)throw{code:r.fejl};
      const d=D(p),q2=Q(p);for(const k of ks){q[k].v===null?delete d.docs[k]:d.docs[k]=q[k].v;if(q2[k]?.n===q[k].n)delete q2[k]}
      wr('tl:d:'+p,d);wr('tl:k:'+p,q2);status()}
    const hv=tok(p)?p:P.find(tok);if(!hv)throw{code:'noegle'};
    const d0=D(p),r=await rpc('hent',{n:tok(hv),p,siden:d0.rev});if(r.fejl){smid(hv);throw{code:'noegle'}}
    const d=D(p),cs=new Set;for(const[c,i,v]of r.docs){const k=c+'/'+i;if(JSON.stringify(d.docs[k]??null)!==JSON.stringify(v)){v===null?delete d.docs[k]:d.docs[k]=v;cs.add(c)}}
    const foerste=!d.hentet;d.rev=Math.max(d.rev,r.rev);d.hentet=true;if(r.docs.length||foerste)wr('tl:d:'+p,d);if(foerste||cs.size)send(p,foerste?null:cs);
  }while(me.igen)}catch(e){ok=false;fejl=e?.code||'net'}
  if(ok)fejl='';delete igang[p];status();return ok}
const aktive=()=>new Set([...[...lyt].map(l=>l.p),...P.filter(p=>tok(p)&&Object.keys(Q(p)).length)]);
const alle=()=>{if(K.url&&!document.hidden)aktive().forEach(synk)};
setInterval(alle,20000);addEventListener('online',alle);document.addEventListener('visibilitychange',alle);
/* en anden fane på samme telefon har gemt */
addEventListener('storage',e=>{const m=/^tl:[dk]:(.+)$/.exec(e.key||'');if(m)send(m[1])});
const vent={};
const db={collection:path=>{const[p,c]=path.split('/');return{
  onSnapshot(f){const l={p,c,f};lyt.add(l);setTimeout(()=>{if(lyt.has(l))f({docs:vis(p,c),metadata:{fromCache:!D(p).hentet}})},0);clearTimeout(vent[p]);vent[p]=setTimeout(()=>K.url&&synk(p),10);return()=>lyt.delete(l)},
  doc:id=>{const s=async v=>{if(!tok(p))throw{code:'invalid_argument'};laeg(p,c+'/'+id,v);status();if(K.url)synk(p)};return{set:v=>s(JSON.parse(JSON.stringify(v))),delete:()=>s(null)}}}}};
window.SYNK={klar:()=>!!K.url,kan:p=>!!tok(p),kig:()=>P.some(tok),venter:p=>Object.keys(Q(p)).length,fejl:()=>fejl,meld:f=>meld.add(f),synk,
  async kald(p,n,a={}){const t=tok(p);if(!t||!K.url)return null;try{const r=await rpc(n,{n:t,...a});return r?.fejl?null:r}catch{return null}},
  async logInd(p,k){let r;try{r=await rpc('log_ind',{p,k})}catch{return'net'}if(r.fejl)return r.fejl;L.setItem('tl:n:'+p,r.noegle);navigator.storage?.persist?.();return''}};
window.claude={use:async n=>n==='db'?db:n==='user'?{id:async()=>'lokal',isOwner:async()=>true}:null};
if('serviceWorker'in navigator&&(location.protocol==='https:'||location.hostname==='localhost'))navigator.serviceWorker.register('sw.js');
})();
