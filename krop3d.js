/* Kroppen i 3D: figuren nu og ved målet. Modellen er MakeHumans kropsmodel (CC0) i mappen krop: en normal krop og fire yderformer pr. køn.
   Figurens rumfang passer med vægten: fedtprocenten bestemmer fedtet, og resten af vægten bliver til muskler eller en tyndere krop */
(()=>{
const A=window.APP,{st,$,nf,toast}=A,cl=(v,a,b)=>Math.min(b,Math.max(a,v)),tal=v=>parseFloat(String(v).replace(',','.'));
/* normal krops fedt pr. m² højde og den tunges */
const K={m:{n:'m',f0:3.9,f1:19.4,lo:6,hi:45,maal:10,h:180},k:{n:'k',f0:6.1,f1:19.6,lo:14,hi:50,maal:18,h:168}};
let x=null,del='nu',yaw=.45,pid='',net=null,G=null,krop={},fig={},tegner=0,fejl=false;
const hent=async n=>{const r=await fetch('krop/'+n+'.bin.gz');if(!r.ok)throw 0;return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()};
const vaegt=()=>st.body[Object.keys(st.body).sort().pop()]?.kg||0,imod=(s)=>(s/100)**2;
/* fedtprocent ud fra BMI, alder og køn (Deurenberg), når den ikke er kendt */
const skoen=(w,h,k,a)=>Math.round(cl(1.2*w/imod(h)+.23*a-(k==='m'?10.8:0)-5.4,k==='m'?10:20,40));
function start(){const p=A.pref(),b=p.ber||{},g=p.k3||{},k=g.k||b.mbk||'m',h=g.h||tal(b.mbh)||K[k].h,w=vaegt()||g.w||tal(b.mbw)||Math.round(23*imod(h)),alder=tal(b.mba)||25;
 const m=(p.goals||[]).find?.(o=>!o.ex)?.v;x={k,h:cl(h,140,215),w:cl(w,35,220),alder};x.fp=g.fp||tal(b.mbfp)||skoen(x.w,x.h,k,alder);x.kendt=!!(g.fp||tal(b.mbfp));x.mw=g.mw||m||x.w;x.mfp=g.mfp||x.fp;graens()}
const greb=()=>({wmin:Math.ceil((del==='nu'?14:18.5)*imod(x.h)*2)/2,wmax:Math.floor(48*imod(x.h)),fmin:del==='nu'?K[x.k].lo:K[x.k].maal,fmax:K[x.k].hi});
function graens(){const g=del;for(const d of['nu','mg']){del=d;const r=greb(),[a,b]=d==='nu'?['w','fp']:['mw','mfp'];x[a]=cl(x[a],r.wmin,r.wmax);x[b]=cl(Math.round(x[b]),r.fmin,r.fmax)}del=g}
/* form */
const rum=P=>{const N=net;let v=0;for(let i=0;i<N.length;i+=3){const a=N[i]*3,b=N[i+1]*3,c=N[i+2]*3;v+=P[a]*(P[b+1]*P[c+2]-P[b+2]*P[c+1])+P[a+1]*(P[b+2]*P[c]-P[b]*P[c+2])+P[a+2]*(P[b]*P[c+1]-P[b+1]*P[c])}return v/6};
function form(w,fp){const M=krop[x.k],o=K[x.k],h=x.h/100,n=M[0].length,P=new Float32Array(n),B=new Float32Array(n),f=w/h/h*fp/100,a=Math.max(0,(f-o.f0)/(o.f1-o.f0)),e=cl((o.f0-f)/o.f0,0,1)*.9,maal=w/(h**3*1000*4.95/(fp/100+4.5));
 for(let i=0;i<n;i++)B[i]=M[0][i]+Math.min(a,1.25)*M[1][i]+e*M[4][i];
 const saet=s=>{const D=s>0?M[2]:M[3],t=Math.abs(s);for(let i=0;i<n;i++)P[i]=B[i]+t*D[i];return rum(P)};
 let l=-1.1,u=1.35;if(saet(l)<maal&&saet(u)>maal)for(let i=0;i<14;i++){const m=(l+u)/2;saet(m)<maal?l=m:u=m}else l=u=saet(u)<=maal?1.35:-1.1;
 /* det sidste klares med lidt bredere eller smallere */
 const r=cl(Math.sqrt(maal/saet((l+u)/2)),.88,1.2);for(let i=0;i<n;i+=3){P[i]*=r;P[i+2]*=r}
 const N=new Float32Array(n),F=net;for(let i=0;i<F.length;i+=3){const p=F[i]*3,q=F[i+1]*3,s=F[i+2]*3,ax=P[q]-P[p],ay=P[q+1]-P[p+1],az=P[q+2]-P[p+2],bx=P[s]-P[p],by=P[s+1]-P[p+1],bz=P[s+2]-P[p+2],nx=ay*bz-az*by,ny=az*bx-ax*bz,nz=ax*by-ay*bx;for(const v of[p,q,s]){N[v]+=nx;N[v+1]+=ny;N[v+2]+=nz}}
 return{P,N}}
/* tegning */
const VS='attribute vec3 p,n,q;uniform vec4 u;uniform vec2 r;varying vec3 vn,vq,va;void main(){vec3 a=vec3(p.x*r.x+p.z*r.y,p.y,p.z*r.x-p.x*r.y);vn=vec3(n.x*r.x+n.z*r.y,n.y,n.z*r.x-n.x*r.y);vq=q;va=a;gl_Position=vec4(a.x*u.x+u.z,a.y*u.y+u.w,-a.z*.8,1.);}';
const FS='precision mediump float;varying vec3 vn,vq,va;uniform vec3 hud,toj;uniform float kv;void main(){vec3 n=normalize(vn);float s=smoothstep(.338,.342,vq.y)*(1.-smoothstep(.573,.577,vq.y))*(1.-smoothstep(.138,.142,abs(vq.x)+kv*.018));float t=kv*smoothstep(.650,.654,vq.y)*(1.-smoothstep(.798,.802,vq.y))*(1.-smoothstep(.104,.108,abs(vq.x)));s=max(s,t);n=normalize(mix(n,normalize(vec3(va.x,.02,va.z+.03)),t*.65));vec3 c=mix(hud,toj,s);float l=max(dot(n,normalize(vec3(-.55,.6,.75))),0.),f=max(dot(n,normalize(vec3(.8,.1,.45))),0.),k=pow(1.-max(n.z,0.),3.);gl_FragColor=vec4(c*(.34+.66*l+.2*f)+k*.13,1.);}';
const SV='attribute vec2 p;uniform vec4 u;varying vec2 v;void main(){v=p;gl_Position=vec4(p*u.xy+u.zw,.95,1.);}',SF='precision mediump float;varying vec2 v;void main(){float a=1.-smoothstep(.1,1.,length(v));gl_FragColor=vec4(0.,0.,0.,a*.32);}';
function gl0(){const c=$('k3c'),g=c.getContext('webgl',{alpha:true,antialias:true,premultipliedAlpha:false});if(!g)throw 0;const pr=(v,f)=>{const p=g.createProgram();for(const[t,s]of[[g.VERTEX_SHADER,v],[g.FRAGMENT_SHADER,f]]){const o=g.createShader(t);g.shaderSource(o,s);g.compileShader(o);g.attachShader(p,o)}g.linkProgram(p);const U={p};for(const n of['u','r','hud','toj','kv'])U[n]=g.getUniformLocation(p,n);for(const n of['p','n','q'])U['a'+n]=g.getAttribLocation(p,n);return U};
 G={g,k:pr(VS,FS),s:pr(SV,SF),i:g.createBuffer(),q:g.createBuffer(),sk:g.createBuffer(),nu:[g.createBuffer(),g.createBuffer()],mg:[g.createBuffer(),g.createBuffer()],qk:''};
 g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,G.i);g.bufferData(g.ELEMENT_ARRAY_BUFFER,net,g.STATIC_DRAW);g.bindBuffer(g.ARRAY_BUFFER,G.sk);g.bufferData(g.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),g.STATIC_DRAW)}
$('k3c').addEventListener('webglcontextlost',e=>{e.preventDefault();G=null});$('k3c').addEventListener('webglcontextrestored',()=>{fig={};mal()});
function mal(){if(!tegner)tegner=requestAnimationFrame(()=>{tegner=0;if($('v-krop3d').hidden||!net||!krop[x?.k])return;try{if(!G)gl0()}catch{return galt()}const{g,k:p,s}=G,c=$('k3c'),d=Math.min(devicePixelRatio||1,2.5),W=c.clientWidth,H=c.clientHeight;if(!W)return;if(c.width!==Math.round(W*d)||c.height!==Math.round(H*d)){c.width=Math.round(W*d);c.height=Math.round(H*d)}
 for(const[n,w,fp]of[['nu',x.w,x.fp],['mg',x.mw,x.mfp]]){const id=[x.k,x.h,w,fp].join();if(fig[n]!==id){fig[n]=id;const o=form(w,fp);[o.P,o.N].forEach((b,i)=>{g.bindBuffer(g.ARRAY_BUFFER,G[n][i]);g.bufferData(g.ARRAY_BUFFER,b,g.DYNAMIC_DRAW)})}}
 if(G.qk!==x.k){G.qk=x.k;g.bindBuffer(g.ARRAY_BUFFER,G.q);g.bufferData(g.ARRAY_BUFFER,krop[x.k][0],g.STATIC_DRAW)}
 g.viewport(0,0,c.width,c.height);g.clearColor(0,0,0,0);g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT);
 const px=Math.min(H*.94,W/2/.47),sx=px/W*2,sy=px/H*2,y0=-1+.05*2,moerk=document.documentElement.dataset.theme==='dark';
 g.useProgram(s.p);g.enable(g.BLEND);g.blendFunc(g.SRC_ALPHA,g.ONE_MINUS_SRC_ALPHA);g.disable(g.DEPTH_TEST);g.bindBuffer(g.ARRAY_BUFFER,G.sk);g.enableVertexAttribArray(s.ap);g.vertexAttribPointer(s.ap,2,g.FLOAT,false,0,0);for(const cx of[-.5,.5]){g.uniform4f(s.u,.2*sx,.028*sy,cx,y0);g.drawArrays(g.TRIANGLE_STRIP,0,4)}
 g.disable(g.BLEND);g.enable(g.DEPTH_TEST);g.useProgram(p.p);g.uniform2f(p.r,Math.cos(yaw),Math.sin(yaw));g.uniform1f(p.kv,x.k==='k'?1:0);g.uniform3f(p.hud,...(moerk?[.74,.7,.67]:[.86,.79,.74]));g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,G.i);
 for(const[n,cx,t]of[['nu',-.5,[.36,.42,.52]],['mg',.5,[.15,.38,.85]]]){for(const[a,b]of[[p.ap,G[n][0]],[p.an,G[n][1]],[p.aq,G.q]]){g.bindBuffer(g.ARRAY_BUFFER,b);g.enableVertexAttribArray(a);g.vertexAttribPointer(a,3,g.FLOAT,false,0,0)}g.uniform3f(p.toj,...t);g.uniform4f(p.u,sx,sy,cx,y0);g.drawElements(g.TRIANGLES,net.length,g.UNSIGNED_SHORT,0)}})}
const galt=()=>{fejl=true;$('k3v').hidden=false;$('k3v').textContent='Figuren kan ikke hentes. Tjek nettet, og åbn siden igen.'};
async function hentKrop(){const k=x.k;try{net??=new Uint16Array(await hent('net'));if(!krop[k]){const a=new Int16Array(await hent(k)),n=a.length/5;krop[k]=[0,1,2,3,4].map(i=>Float32Array.from(a.subarray(i*n,i*n+n),v=>v/30000))}$('k3v').hidden=true;fejl=false;mal()}catch{galt()}}
/* tal og skydere */
function vis(){const f=x.w*x.fp/100,mf=x.mw*x.mfp/100,l=x.w-f,ml=x.mw-mf,df=mf-f,dl=ml-l,ro=A.RO(),kg=v=>nf(v,1)+' kg',r=greb();
 for(const[i,t,w,p]of[['k3n','Nu',x.w,x.fp],['k3m','Mål',x.mw,x.mfp]])$(i).innerHTML=`<b>${t}</b><span class="num">${kg(w)}</span><small>${p} % fedt</small>`;
 const X=[];if(Math.abs(df)>=.5)X.push(`${kg(Math.abs(df))} ${df<0?'mindre':'mere'} fedt`);if(Math.abs(dl)>=.5)X.push(`${kg(Math.abs(dl))} ${dl<0?'mindre':'mere'} muskler og væske`);$('k3x').innerHTML=`<tr><td></td><th>Nu</th><th>Mål</th></tr><tr><th>Fedt</th><td>${kg(f)}</td><td>${kg(mf)}</td></tr><tr><th>Muskler, knogler og væske</th><td>${kg(l)}</td><td>${kg(ml)}</td></tr>`;$('k3d').textContent=X.length?`Fra nu til målet: ${X.join(' og ')}.`:'Vælg Mål, og flyt skyderne for at se forskellen.';
 for(const b of $('k3s').children)b.setAttribute('aria-pressed',b.dataset.d===del);const w=del==='nu'?x.w:x.mw,p=del==='nu'?x.fp:x.mfp;
 Object.assign($('k3w'),{min:r.wmin,max:r.wmax,value:w});Object.assign($('k3f'),{min:r.fmin,max:r.fmax,value:p});$('k3wt').textContent=kg(w);$('k3ft').textContent=p+' %';$('k3h').value=x.h;$('k3ht').textContent=x.h+' cm';for(const b of $('k3k').children)b.setAttribute('aria-pressed',b.dataset.k===x.k);
 for(const i of['k3w','k3f','k3h']){const e=$(i);e.style.setProperty('--p',(e.value-e.min)/(e.max-e.min)*100+'%')}
 $('k3note').textContent=(x.kendt?'':'Din fedtprocent er et skøn ud fra højde, vægt og alder. Træner du meget styrke, er den nok lavere. ')+'Figuren er en gennemsnitlig krop med dine tal og viser ikke præcis, hvordan du ser ud.';$('k3c').setAttribute('aria-label',`To figurer. Nu: ${kg(x.w)} og ${x.fp} % fedt. Mål: ${kg(x.mw)} og ${x.mfp} % fedt.`)}
const gem=()=>{if(A.RO()||!A.ready())return;A.setPref({k3:{k:x.k,h:x.h,...(x.kendt?{fp:x.fp}:{}),w:x.w,mw:x.mw,mfp:x.mfp}})};
$('k3w').oninput=e=>{x[del==='nu'?'w':'mw']=+e.target.value;vis();mal()};$('k3f').oninput=e=>{if(del==='nu'){x.fp=+e.target.value;x.kendt=true}else x.mfp=+e.target.value;vis();mal()};
$('k3h').oninput=e=>{x.h=+e.target.value;graens();vis();mal()};for(const i of['k3w','k3f','k3h'])$(i).onchange=gem;
$('k3s').onclick=e=>{const d=e.target.dataset.d;if(d){del=d;vis()}};$('k3k').onclick=e=>{const k=e.target.dataset.k;if(!k||k===x.k)return;x.k=k;if(!x.kendt)x.fp=skoen(x.w,x.h,k,x.alder);graens();vis();hentKrop();gem()};
$('k3r').onclick=e=>{const v=e.target.dataset.v;if(v==null)return;const a=yaw,til=+v,t0=performance.now(),d=((til-a+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI,f=t=>{const s=Math.min(1,(t-t0)/350);yaw=a+d*(1-(1-s)**3);mal();if(s<1)requestAnimationFrame(f)};requestAnimationFrame(f)};
{let fx=null;const c=$('k3c');c.onpointerdown=e=>{fx=e.clientX;c.setPointerCapture(e.pointerId)};c.onpointermove=e=>{if(fx===null)return;yaw+=(e.clientX-fx)*.011;fx=e.clientX;mal()};c.onpointerup=c.onpointercancel=()=>{fx=null}}
new ResizeObserver(()=>{if(x&&!$('v-krop3d').hidden)mal()}).observe($('k3c'));new MutationObserver(()=>{if(x)mal()}).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
let sidst='';window.KROP3D={tegn(v){if(v!=='krop3d'){sidst='';return}if(!A.loaded())return;if(sidst!==A.pid()){if(pid!==A.pid())del='nu';pid=sidst=A.pid();start()}vis();hentKrop()}};A.draw()
})();
