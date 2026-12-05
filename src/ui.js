/* ===== bestanden opslaan (ook in de online versie) ===== */
let DLN=null;setTimeout(async()=>{try{if(window.claude&&claude.use)DLN=await claude.use('downloads')}catch(e){}},0);
async function dl(blob,name){if(NATIVE)return dlNative(blob,name);if(DLN){try{await DLN.save({filename:name,data:blob});toast('Opgeslagen: '+name)}catch(e){const c=e&&e.code;if(c==='declined')return;
  toast(c==='rejected_extension'?'WAV-bestanden kunnen in de online versie niet worden opgeslagen (video wel). Gebruik daarvoor Peilbalk.html op je computer.':c==='host_unavailable'?'Opslaan lukt niet in deze app. Open de link in je browser.':'Opslaan lukte niet ('+(c||'onbekend')+')',8000)}return}
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.append(a);a.click();a.remove()}
/* ===== recorder ===== */
function recChunk(l,r){const n=E.sr*RC.sec;if(!RC.ring||RC.ring[0].length!==n){RC.ring=[new Float32Array(n),new Float32Array(n)];RC.rp=0;RC.rf=0}
 if(!actv())return;const[A,B]=RC.ring;for(let i=0;i<l.length;i++){A[RC.rp]=l[i];B[RC.rp]=r[i];RC.rp=RC.rp+1===n?0:RC.rp+1}RC.rf=Math.min(n,RC.rf+l.length);{const E2=RC.env=RC.env||[],seg=Math.max(64,Math.round(E.sr*.01));for(let o=0;o<l.length;o+=seg){let p=0;for(let i=o,e=Math.min(l.length,o+seg);i<e;i++){const a=Math.abs(l[i]),b=Math.abs(r[i]);if(a>p)p=a;if(b>p)p=b}E2.push(p)}if(E2.length>8000)E2.splice(0,E2.length-6000)}
 if(RC.on){RC.L.push(l);RC.R.push(r);RC.len+=l.length}}
const recBits=()=>{const m=LAY.find(x=>x.t==='rec');return m?+m.s.bits:24};
async function recToggle(){if(RC.on){RC.on=false;setStream();if(RC.len<E.sr*.2){toast('Opname te kort');return}const cat=a=>{const o=new Float32Array(RC.len);let p=0;for(const c of a){o.set(c,p);p+=c.length}return o};addTake(cat(RC.L),cat(RC.R),E.sr,'Opname '+stamp());RC.L=[];RC.R=[];return}
 await ensureCtx();if(!actv())toast('Opname loopt. Start een bron (track, Intern of Extern) om geluid op te nemen.');RC.L=[];RC.R=[];RC.len=0;RC.on=true;setStream()}
function recRetro(){if(!RC.rf){toast('De buffer is nog leeg: er is nog geen geluid binnengekomen');return}const n=RC.rf,N=RC.ring[0].length,L=new Float32Array(n),R=new Float32Array(n);let p=(RC.rp-n+N)%N;for(let i=0;i<n;i++){L[i]=RC.ring[0][p];R[i]=RC.ring[1][p];p=p+1===N?0:p+1}addTake(L,R,E.sr,'Laatste minuut '+stamp())}
function wav(L,R,sr,bits){const n=L.length,bps=bits/8,ab=new ArrayBuffer(44+n*2*bps),v=new DataView(ab),ws=(o,s)=>{for(let i=0;i<s.length;i++)v.setUint8(o+i,s.charCodeAt(i))};
 ws(0,'RIFF');v.setUint32(4,36+n*2*bps,true);ws(8,'WAVE');ws(12,'fmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,2,true);v.setUint32(24,sr,true);v.setUint32(28,sr*2*bps,true);v.setUint16(32,2*bps,true);v.setUint16(34,bits,true);ws(36,'data');v.setUint32(40,n*2*bps,true);
 let o=44;for(let i=0;i<n;i++)for(const x of [L[i],R[i]]){const s=clamp(x,-1,1);if(bits===24){const q=Math.round(s*8388607);v.setUint8(o,q&255);v.setUint8(o+1,(q>>8)&255);v.setUint8(o+2,(q>>16)&255);o+=3}else{v.setInt16(o,Math.round(s*32767),true);o+=2}}
 return new Blob([ab],{type:'audio/wav'})}
function addOut(blob,name,kind){$('outsS').hidden=false;const url=URL.createObjectURL(blob),d=document.createElement('div');d.className='oc';const el=document.createElement(kind==='video'?'video':'audio');el.src=url;el.controls=true;if(kind==='video')el.playsInline=true;
 const t=document.createElement('div');t.className='t';t.textContent=name+' · '+(blob.size/1048576).toFixed(1)+' MB';const a=document.createElement('button');a.className='b on';a.textContent='Download';a.onclick=()=>dl(blob,name);
 d.append(el,t,a);$('outs').prepend(d);if(kind==='video'){const o=$('vOut');o.hidden=false;o.innerHTML='';const v=document.createElement('video');v.src=url;v.controls=true;v.playsInline=true;const tt=document.createElement('div');tt.className='t';tt.textContent=name+' · '+(blob.size/1048576).toFixed(1)+' MB';const dlb=document.createElement('button');dlb.className='b on';dlb.textContent='⬇ Download video';dlb.onclick=()=>dl(blob,name);const nt=document.createElement('div');nt.className='t';nt.textContent='Ook bewaard onderaan de pagina.';o.append(v,tt,dlb,nt);if(!$('dVid').open){$('dVid').show();vMods();vUi()}}toast((kind==='video'?'Video klaar: '+name+($('dVid').open?'':' (onderaan de pagina)'):'Opname klaar: '+name+' (onderaan de pagina)'))}

/* ===== takes met tape-speler ===== */
const TPRE={uit:{wow:0,flutter:0,sat:0,hiss:0,age:0},licht:{wow:.2,flutter:.25,sat:.3,hiss:.15,age:.2},cassette:{wow:.45,flutter:.55,sat:.55,hiss:.45,age:.55},oud:{wow:.85,flutter:.8,sat:.75,hiss:.7,age:.85}};
const TPN={uit:'Uit',licht:'Licht',cassette:'Cassette',oud:'Oude tape',eigen:'Eigen'},TPK=[['wow','Wow (traag zweven)'],['flutter','Flutter (snel trillen)'],['sat','Saturatie'],['hiss','Ruis'],['age','Slijtage (dof)']];
const TK={cur:null,t0:0};
function takeStop(){const t=TK.cur;if(!t)return;if(E.takeSrc){E.takeSrc.onended=null;try{E.takeSrc.stop()}catch(e){}E.takeSrc.disconnect();E.takeSrc=null}if(E.tape)E.tape.port.postMessage({on:false});TK.cur=null;t.el.querySelector('[data-p]').textContent='▶';t.el.querySelector('[data-p]').classList.remove('on')}
function takeBuf(t){const k=t.rev?'bR':'bF';if(!t[k]){const b=E.ctx.createBuffer(2,t.L.length,t.sr);b.copyToChannel(t.rev?t.L.slice().reverse():t.L,0);b.copyToChannel(t.rev?t.R.slice().reverse():t.R,1);t[k]=b}return t[k]}
async function takePlay(t,from=0){await ensureCtx();const was=TK.cur===t;takeStop();if(was&&from===0)return;stopTrack(true);stopIn();stopTab();
 const s=E.ctx.createBufferSource();s.buffer=takeBuf(t);s.playbackRate.value=t.rate;s.loop=t.loop;s.connect(E.tape);E.tape.port.postMessage({on:true,p:t.p});
 s.start(0,from*t.L.length/t.sr);E.takeSrc=s;TK.cur=t;TK.t0=E.ctx.currentTime-from*t.L.length/t.sr/t.rate;E.kind='take';setMon();resetMeters();
 const b=t.el.querySelector('[data-p]');b.textContent='■';b.classList.add('on');s.onended=()=>{if(E.takeSrc===s){E.takeSrc=null;takeStop()}}}
function takePos(t){const d=t.L.length/t.sr;let p=((E.ctx.currentTime-TK.t0)*t.rate)/d;p=t.loop?p%1:Math.min(1,p);return p}
function takeDraw(t){const c=t.el.querySelector('canvas');fit(c);const g=c.getContext('2d'),W=c.width,H=c.height;g.fillStyle='#08090a';g.fillRect(0,0,W,H);
 const n=t.L.length,st=n/W;g.fillStyle=t.rev?'#9a7fd0':'#6c7078';for(let x=0;x<W;x++){const i0=Math.floor((t.rev?W-1-x:x)*st),i1=Math.min(n,i0+Math.max(1,Math.floor(st)));let mn=0,mx=0;for(let i=i0;i<i1;i+=Math.max(1,(i1-i0)>>7)){const v=(t.L[i]+t.R[i])/2;if(v<mn)mn=v;if(v>mx)mx=v}g.fillRect(x,H/2-mx*H/2,1,Math.max(1,(mx-mn)*H/2))}
 if(TK.cur===t){g.fillStyle=C.acc;g.fillRect(takePos(t)*W-1,0,2,H)}}
function takeTick(){if(TK.cur){takeDraw(TK.cur);RC.play=true;RC.pp=takePos(TK.cur)*TK.cur.L.length/TK.cur.sr}else RC.play=false}
function resamp(x,r){const n=Math.floor(x.length/r),o=new Float32Array(n);for(let i=0;i<n;i++){const p=i*r,k=p|0,f=p-k;o[i]=x[k]*(1-f)+(k+1<x.length?x[k+1]:0)*f}return o}
async function takeRender(t){let L=t.L,R=t.R;if(t.rev){L=L.slice().reverse();R=R.slice().reverse()}if(t.rate!==1){L=resamp(L,t.rate);R=resamp(R,t.rate)}
 const p=t.p;if(p.wow||p.flutter||p.sat||p.hiss||p.age){const pad=Math.round(t.sr*.01),n=L.length+pad,iL=new Float32Array(n),iR=new Float32Array(n);iL.set(L);iR.set(R);const oL=new Float32Array(n),oR=new Float32Array(n),c=new TapeCore(t.sr);Object.assign(c.p,p);
  const B=8192;for(let o=0;o<n;o+=B){const e=Math.min(n,o+B);c.process(iL.subarray(o,e),iR.subarray(o,e),oL.subarray(o,e),oR.subarray(o,e),e-o);if((o/B)%30===29)await sleep0()}L=oL.subarray(pad);R=oR.subarray(pad)}
 return wav(L,R,t.sr,recBits())}
function addTake(L,R,sr,name){$('outsS').hidden=false;const def=(LAY.find(m=>m.t==='rec')||{s:{tape:'uit'}}).s.tape||'uit';
 const t={L,R,sr,name,rev:false,loop:false,rate:1,pre:def,p:Object.assign({},TPRE[def])},d=document.createElement('div');d.className='oc tk';t.el=d;
 d.innerHTML=`<canvas class="tw" title="Klik om vanaf daar af te spelen"></canvas><div class="t"></div>
 <div class="tr"><button class="b" data-p aria-label="Afspelen">▶</button><button class="b" data-rev aria-pressed="false">Achteruit</button><button class="b" data-loop aria-pressed="false">Herhalen</button>
 <select class="b" data-rate aria-label="Snelheid"><option value="0.5">½×</option><option value="1" selected>1×</option><option value="2">2×</option></select></div>
 <label class="f">Tape-karakter<select data-pre>${Object.keys(TPN).map(k=>`<option value="${k}">${TPN[k]}</option>`).join('')}</select></label>
 <details><summary class="small">Tape fijnregelen</summary><div class="tsl">${TPK.map(([k,l])=>`<label class="f">${l}<input type="range" min="0" max="1" step="0.01" data-tp="${k}"></label>`).join('')}</div></details>
 <div class="tr"><button class="b" data-dl>Download origineel</button><button class="b on" data-ex>Download met effecten</button></div>`;
 d.querySelector('.t').textContent=name+' · '+fmtT(L.length/sr)+' · '+recBits()+'-bit WAV';
 const orig=wav(L,R,sr,recBits());d.querySelector('[data-dl]').onclick=()=>dl(orig,name+'.wav');
 const pre=d.querySelector('[data-pre]'),sl=$$('[data-tp]',d),syncSl=()=>sl.forEach(x=>x.value=t.p[x.dataset.tp]),push=()=>{if(TK.cur===t)E.tape.port.postMessage({p:t.p})};pre.value=def;syncSl();
 pre.onchange=()=>{t.pre=pre.value;if(TPRE[pre.value])Object.assign(t.p,TPRE[pre.value]);syncSl();push()};
 sl.forEach(x=>x.oninput=()=>{t.p[x.dataset.tp]=+x.value;pre.value='eigen';push()});
 const restart=()=>{if(TK.cur===t){const p=takePos(t);takeStop();takePlay(t,t.rev?Math.max(0,1-p):p)}};
 d.querySelector('[data-p]').onclick=()=>takePlay(t);
 d.querySelector('[data-rev]').onclick=e=>{const p=TK.cur===t?takePos(t):0;t.rev=!t.rev;e.currentTarget.classList.toggle('on',t.rev);e.currentTarget.setAttribute('aria-pressed',t.rev);if(TK.cur===t){takeStop();takePlay(t,Math.max(0,1-p))}takeDraw(t)};
 d.querySelector('[data-loop]').onclick=e=>{t.loop=!t.loop;e.currentTarget.classList.toggle('on',t.loop);e.currentTarget.setAttribute('aria-pressed',t.loop);if(E.takeSrc&&TK.cur===t)E.takeSrc.loop=t.loop};
 d.querySelector('[data-rate]').onchange=e=>{const p=TK.cur===t?takePos(t):0;t.rate=+e.target.value;if(TK.cur===t){takeStop();takePlay(t,p)}};
 d.querySelector('canvas').onclick=e=>{const r=e.currentTarget.getBoundingClientRect();if(TK.cur===t)takeStop();takePlay(t,clamp((e.clientX-r.left)/r.width,0,.999))};
 d.querySelector('[data-ex]').onclick=async e=>{const b=e.currentTarget;b.disabled=true;b.textContent='Bezig met renderen…';const blob=await takeRender(t);const sfx=[t.rev?'achteruit':'',t.rate!==1?(t.rate===.5?'halve snelheid':'dubbele snelheid'):'',t.pre!=='uit'?'tape '+TPN[t.pre].toLowerCase():''].filter(Boolean).join(', ');
  await dl(blob,name+(sfx?' ('+sfx+')':'')+'.wav');b.disabled=false;b.textContent='Download met effecten'};
 $('outs').prepend(d);requestAnimationFrame(()=>takeDraw(t));toast('Opname klaar: '+name+' (onderaan de pagina, met tape-speler)')}

/* ===== layout en modules (één gedokte balk) ===== */
const defS=t=>{const o={};for(const x of MT[t].sch)o[x.k]=x.o[0][0];return o};
const newMod=(t,s,w,name)=>({id:++uid,t,w:w||MT[t].w,s:Object.assign(defS(t),s||{}),T:{},frz:false,name:name||''});
const getV=(m,x)=>x.g?S[x.k]:m.s[x.k],setV=(m,x,v)=>{if(x.g)S[x.k]=v;else m.s[x.k]=v};
const optLab=(m,x)=>{const v=getV(m,x),o=x.o.find(o=>o[0]==v);return o?o[1]:String(v)};
const mName=m=>m.name||MT[m.t].n;
const SEC={Weergave:['ch','ax','sty','heat','or','mot','cm','st','kl','view','meas','bits','tape'],Schaal:['max','tilt','rng','secs','win','zoom','ref','tgt'],Overlays:['pk','avg','bron','amt']};
const secOf=(t,k)=>t==='spec'&&k==='ref'?'Overlays':Object.keys(SEC).find(s=>SEC[s].includes(k))||'Weergave';
const DESC={ch:'Welke kanalen je ziet: mono (som), links/rechts of mid/side.',ax:'Frequentie-as in hertz of als pianotoetsen met C-noten.',sty:'Lijn tekent een vloeiende curve, Strepen losse balkjes per frequentie.',heat:'Heat kleurt naar niveau: van paars via rood en oranje naar geel.',pk:'Houdt de hoogste waarden even vast als dunne lijn.',avg:'Gestippelde lijn met het gemiddelde van de laatste seconden.',tilt:'Kantelt de weergave; met 4,5 dB per octaaf oogt een gebalanceerde mix vlak.',
 'spec.ref':'Vergelijk met een referentietrack: op gelijk volume, werkelijk volume, of alleen het verschil met EQ-voorstel.',max:'Hoogste frequentie die je ziet.',bron:'Welke curve je eigen track voorstelt: de hele track of het live gemiddelde.',amt:'Hoe sterk het EQ-voorstel de verschillen wil rechttrekken.',or:'Liggend: tijd loopt naar links. Staand: nieuwe regels bovenaan.',mot:'Scrollen schuift het beeld, Sweep schrijft over het oude beeld heen.',secs:'Hoeveel seconden het spectrogram toont.',cm:'Kleurkaart, elk met een eigen achtergrond (Abrikoos is licht).',rng:'Dynamisch bereik: hoe zachte details nog zichtbaar zijn.',
 win:'Tijdvenster van de golfvorm.',kl:'Kleur naar laag, midden en hoog, of één kleur.',zoom:'Vergroot de golfvorm verticaal.',st:'Naald (VU) of K-System-balk.','vu.ref':'Welk digitaal niveau overeenkomt met 0 VU.',tgt:'Je luidheidsdoel; boven het doel kleurt alles rood.',view:'Vectorscoop, breedte per band, of beide.',meas:'Kort (3 s) of moment (0,4 s) luidheid in het verloop.',bits:'Bitdiepte van de WAV-opnames.',tape:'Tape-karakter waarmee nieuwe takes starten.',
 'hist.win':'Hoeveel minuten het live verloop toont.'};
const descOf=(t,k)=>DESC[t+'.'+k]||DESC[k]||'';
let dragM=null,SELM=null;
function renderRow(){const row=$('row');row.innerHTML='';row.className='row bar';for(const m of LAY)row.append(modEl(m));
 const add=document.createElement('button');add.className='add';add.textContent='+';add.title='Module of preset toevoegen';add.setAttribute('aria-label','Module toevoegen');add.onclick=e=>addMenu(e.currentTarget);row.append(add);if(SELM&&!LAY.includes(SELM))SELM=null;markSel();setStream();save();if($('dVid').open)vMods()}
function markSel(){for(const m of LAY)if(m.el)m.el.classList.toggle('sel',m===SELM)}
function selMod(m){SELM=m;markSel()}
function delMod(m){const i=LAY.indexOf(m);if(i<0)return;LAY.splice(i,1);SELM=LAY[Math.min(i,LAY.length-1)]||null;renderRow()}
function dupMod(m){const i=LAY.indexOf(m),c=newMod(m.t,JSON.parse(JSON.stringify(m.s)),m.w,m.name?m.name+' kopie':'');LAY.splice(i+1,0,c);SELM=c;renderRow()}
function renameMod(m){const b=m.el&&m.el.querySelector('.mh b');if(!b)return;selMod(m);b.contentEditable='true';b.focus();const r=document.createRange();r.selectNodeContents(b);const s=getSelection();s.removeAllRanges();s.addRange(r);
 const done=ok=>{b.contentEditable='false';if(ok){const v=b.textContent.trim();m.name=v&&v!==MT[m.t].n?v:''}b.textContent=mName(m);save();if($('dVid').open)vMods()};
 b.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();done(true);b.blur()}if(e.key==='Escape'){done(false);b.blur()}e.stopPropagation()};b.onblur=()=>{if(b.contentEditable==='true')done(true)}}
function modEl(m){const d=MT[m.t],el=document.createElement('section');el.className='mod'+(d.hw?' hw':'');el.style.setProperty('--w',m.w+'px');el.setAttribute('aria-label',mName(m));m.el=el;
 const pp=['scope','sgram','hist'].includes(m.t)?'<button class="ib" data-pp title="Pauze / doorgaan">❚❚</button>':'';
 el.innerHTML=`<div class="disp"><canvas></canvas><div class="help"></div></div><div class="mh" draggable="true"><b></b><span class="grow"></span>${pp}<button class="ib" data-g aria-label="Menu">⚙</button></div><div class="mf"></div><div class="rz" title="Sleep om breedte te wijzigen"></div>`;
 el.querySelector('.mh b').textContent=mName(m);el.querySelector('.help').innerHTML=d.help+'<p style="color:#8d929a;margin-bottom:0">Klik op ? om dit te sluiten.</p>';
 m.cv=el.querySelector('canvas');m.T={};const mf=el.querySelector('.mf'),hint=(b,t)=>{if(S.hints)b.title=t};
 const fz=document.createElement('button');fz.className='k';fz.textContent='❚❚';hint(fz,'Beeld vastzetten');fz.dataset.f='1';fz.onclick=()=>{m.frz=!m.frz;refreshKeys()};mf.append(fz);
 for(const x of d.sch.filter(x=>x.f)){const b=document.createElement('button');b.className='k';hint(b,x.l+': '+descOf(m.t,x.k));b.textContent=optLab(m,x);b.onclick=()=>{const i=x.o.findIndex(o=>o[0]==getV(m,x));setV(m,x,x.o[(i+1)%x.o.length][0]);refreshKeys();save()};b.dataset.k=x.k;mf.append(b)}
 for(const[a,l] of d.acts){const b=document.createElement('button');b.className='k';b.textContent=l;b.dataset.a=a;b.onclick=()=>act(m,a);mf.append(b)}
 const h=document.createElement('button');h.className='k';h.textContent='?';hint(h,'Uitleg bij deze module en zijn toetsen');h.onclick=()=>el.querySelector('.help').classList.toggle('show');mf.append(h);
 if(m.t==='rec'){const s=document.createElement('span');s.className='src';s.dataset.src='1';mf.append(s)}
 el.querySelector('.disp').addEventListener('click',()=>{if(matchMedia('(hover:none)').matches)selMod(SELM===m?null:m)});
 const mh=el.querySelector('.mh');mh.onclick=e=>{if(e.target.closest('button'))return;selMod(m)};mh.ondblclick=e=>{if(!e.target.closest('button'))renameMod(m)};
 el.querySelector('[data-g]').onclick=e=>{selMod(m);gearMenu(m,e.currentTarget)};
 const ppb=el.querySelector('[data-pp]');if(ppb)ppb.onclick=()=>{m.frz=!m.frz;refreshKeys()};
 mh.ondragstart=e=>{if(mh.querySelector('[contenteditable=true]')){e.preventDefault();return}dragM=m;el.classList.add('drag');e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/x-pb','1')};
 mh.ondragend=()=>{el.classList.remove('drag');dragM=null;LAY=$$('.mod',$('row')).map(x=>LAY.find(m=>m.el===x)).filter(Boolean);save()};
 const rz=el.querySelector('.rz');rz.onpointerdown=e=>{e.preventDefault();rz.setPointerCapture(e.pointerId);const x0=e.clientX,w0=el.getBoundingClientRect().width/S.z;rz.onpointermove=ev=>{m.w=Math.round(Math.max(140,w0+(ev.clientX-x0)/S.z));el.style.setProperty('--w',m.w+'px')};rz.onpointerup=()=>{rz.onpointermove=null;save()}};
 rz.ondblclick=()=>{m.w=d.w;el.style.setProperty('--w',m.w+'px');save()};
 if(m.t==='hist')m.cv.onclick=e=>{if(E.kind==='track'&&E.track){const r=m.cv.getBoundingClientRect();seek((e.clientX-r.left)/r.width*E.track.buf.duration)}};
 if(['spec','sgram'].includes(m.t)){m.cv.onpointermove=e=>{const r=m.cv.getBoundingClientRect();m.T.px=(e.clientX-r.left)/r.width;m.T.py=(e.clientY-r.top)/r.height};m.cv.onpointerleave=()=>{m.T.px=null}}
 if(m.t==='cdj')m.cv.onclick=e=>{if(E.kind!=='track'||!E.track||!E.track.wf)return;const r=m.cv.getBoundingClientRect(),x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height,d=E.track.buf.duration,ovH=+m.s.ov?Math.max(18,r.height*.2)/r.height:0;if(ovH&&y>1-ovH)seek(x*d);else seek(clamp(tpos()+(x-.5)*+m.s.zoom,0,d-.05))};
 if(m.t==='scope'){m.cv.onpointermove=e=>{const r=m.cv.getBoundingClientRect();m.T.py=(e.clientY-r.top)/r.height};m.cv.onpointerleave=()=>{m.T.py=null};m.cv.onclick=e=>{if(e.metaKey||e.ctrlKey){const r=m.cv.getBoundingClientRect(),y=(e.clientY-r.top)/r.height,a=Math.abs(.5-y)/(.44*+m.s.zoom);m.s.thr=m.s.thr!=null&&Math.abs(m.s.thr-20*Math.log10(Math.max(a,1e-4)))<1?null:Math.round(20*Math.log10(Math.max(a,1e-4))*10)/10;save()}}}
 return el}
/* titelbalk tonen als de muis bij de bovenrand van een module komt */
$('row').addEventListener('pointermove',e=>{const el=e.target.closest('.mod');for(const m of LAY)if(m.el&&m.el!==el)m.el.classList.remove('th');if(!el)return;const r=el.getBoundingClientRect();el.classList.toggle('th',e.clientY-r.top<34||!!e.target.closest('.mh'))});
$('row').addEventListener('pointerleave',()=>{for(const m of LAY)if(m.el)m.el.classList.remove('th')});
$('row').addEventListener('pointerdown',e=>{if(!e.target.closest('.mh'))selMod(null)});
$('row').addEventListener('contextmenu',e=>{if(e.target.closest('.mod')&&!e.target.closest('.add'))return;e.preventDefault();presetMenu({getBoundingClientRect:()=>({left:e.clientX,right:e.clientX,top:e.clientY,bottom:e.clientY})})});
function refreshKeys(){for(const m of LAY){if(!m.el)continue;for(const b of $$('[data-k]',m.el)){const x=MT[m.t].sch.find(x=>x.k===b.dataset.k);b.textContent=optLab(m,x)}
 for(const b of $$('[data-f],[data-pp]',m.el)){b.classList.toggle('on',m.frz);if(b.dataset.pp)b.textContent=m.frz?'▶':'❚❚'}
 const r=m.el.querySelector('[data-a=rec]');if(r){r.textContent=RC.on?'■ Stop':'● Opnemen';r.classList.toggle('red',RC.on)}const mo=m.el.querySelector('[data-a=mono]');if(mo)mo.classList.toggle('on',E.mono);
 for(const k of ['lo','mid','hi','air']){const b=m.el.querySelector('[data-a=solo-'+k+']');if(b)b.classList.toggle('on',E.solo===k)}
 const s=m.el.querySelector('[data-src]');if(s){const nm=E.kind==='tab'&&E.tabNode?'Intern':E.kind==='in'&&E.inNode?'Extern':E.kind==='track'&&E.playing?'Track':E.kind==='take'?'Take':'—';s.textContent='Bron: '+nm+' · '+(E.active?f1(LM.spk)+' dB':'stil')}}}
function act(m,a){if(a==='wis'){resetMeters();for(const x of LAY)if(x.t==='hist'||x.t==='spec')x.T={};toast('Metingen gewist')}
 else if(a==='mono'){setMono(!E.mono);refreshKeys()}
 else if(a.startsWith('solo-')){setSolo(E.solo===a.slice(5)?null:a.slice(5));refreshKeys()}
 else if(a==='rec'){recToggle().then(refreshKeys)}
 else if(a==='retro')recRetro();
 else if(a==='int'){(async()=>{selectTab('tab');await startTab();if(E.tabNode&&!RC.on){await recToggle();refreshKeys();toast('Neemt intern geluid op. Druk op Stop in de recorder om op te slaan.',6000)}})()}
 else if(a==='eq'){const eq=eqSug(m);if(!eq){toast('Laad eerst een referentietrack');return}const txt='EQ-voorstel (je track richting referentie, '+Math.round(+m.s.amt*100)+'%):\n'+eq.map(b=>`${b.f>=1000?b.f/1000+' kHz':b.f+' Hz'}  ${b.g>=0?'+':'−'}${Math.abs(b.g).toFixed(1)} dB  (Q 1,0)`).join('\n');
  (navigator.clipboard?navigator.clipboard.writeText(txt):Promise.reject()).then(()=>toast('EQ-voorstel gekopieerd: '+eq.map(b=>(b.f>=1000?b.f/1000+'k':b.f)+' '+(b.g>=0?'+':'−')+Math.abs(b.g).toFixed(1)).join(' · '),8000),()=>toast(txt.replace(/\n/g,' · '),10000))}}
function openMenu(anchor,html,bind){const mn=$('menu');mn.innerHTML=html;mn.hidden=false;const place=()=>{const r=anchor.getBoundingClientRect();mn.style.left=Math.max(8,Math.min(innerWidth-mn.offsetWidth-8,r.left))+'px';const below=r.bottom+6;mn.style.top=(below+mn.offsetHeight>innerHeight-8?Math.max(8,r.top-mn.offsetHeight-6):below)+'px'};place();mn._place=place;bind(mn);setTimeout(()=>document.addEventListener('pointerdown',closeMenu),0)}
function closeMenu(e){const mn=$('menu');if(e&&mn.contains(e.target))return;mn.hidden=true;document.removeEventListener('pointerdown',closeMenu)}
const escH=t=>String(t).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
function addMenu(btn){openMenu(btn,'<div class="sec">Module toevoegen</div>'+Object.entries(MT).map(([k,d])=>`<button data-t="${k}">${d.n}<small>${d.help.replace(/<[^>]+>/g,'').split('. ')[0]}.</small></button>`).join('')+'<div class="sec">Presets</div><button data-pre>Presets…</button>',
 mn=>{$$('[data-t]',mn).forEach(b=>b.onclick=()=>{const m=newMod(b.dataset.t);LAY.push(m);SELM=m;closeMenu();renderRow();m.el.scrollIntoView({behavior:'smooth',block:'nearest',inline:'nearest'})});mn.querySelector('[data-pre]').onclick=()=>{closeMenu();presetMenu(btn)}})}
/* modulemenu: Preset, Weergave, Schaal, Overlays, Bewerken; uitleg onderaan */
function gearMenu(m,btn){const d=MT[m.t],mp=(S.mp=S.mp||{})[m.t]=(S.mp[m.t]||{}),groups={};for(const x of d.sch)(groups[secOf(m.t,x.k)]=groups[secOf(m.t,x.k)]||[]).push(x);
 const mk=()=>`<div style="padding:.35rem .6rem;font-weight:600">${escH(mName(m))}</div>
 <div class="sec">Preset</div>${Object.keys(mp).map(n=>`<div class="pr"><button data-ap="${escH(n)}">${escH(n)}</button><button class="ib" data-rn="${escH(n)}" title="Hernoemen">✎</button><button class="ib" data-rm="${escH(n)}" title="Verwijderen">✕</button></div>`).join('')}<button data-sp>Huidige instellingen bewaren…</button>
 ${['Weergave','Schaal','Overlays'].map(s=>groups[s]?`<div class="sec">${s}</div>`+groups[s].map(x=>`<button class="it" data-k="${x.k}" data-d="${escH(descOf(m.t,x.k))}"><b style="font-weight:400">${x.l}</b><span>${escH(optLab(m,x))} ›</span></button><div class="opts" data-o="${x.k}" hidden>${x.o.map(o=>`<button data-v="${escH(o[0])}" class="${o[0]==getV(m,x)?'cur':''}">${escH(o[1])}</button>`).join('')}</div>`).join(''):`<div class="sec">${s}</div><button disabled>Geen instellingen</button>`).join('')}
 <div class="sec">Bewerken</div><button class="it" data-e="rn" data-d="Geef deze module een eigen naam, bijvoorbeeld als je er twee van hebt."><b style="font-weight:400">Hernoemen</b><kbd>Ctrl+R</kbd></button><button class="it" data-e="dup" data-d="Voeg een kopie toe met dezelfde instellingen."><b style="font-weight:400">Dupliceren</b><kbd>Ctrl+D</kbd></button><button class="it" data-e="w" data-d="Zet de breedte terug naar de standaard."><b style="font-weight:400">Breedte terugzetten</b><kbd>dubbelklik rand</kbd></button><button class="it" data-e="del" data-d="Haal de module uit de balk." style="color:var(--warn)"><b style="font-weight:400">Verwijderen</b><kbd>Delete</kbd></button>
 <div class="foot" data-foot>${escH(d.help.replace(/<[^>]+>/g,'').split('. ')[0])}.</div>`;
 const bind=mn=>{const foot=mn.querySelector('[data-foot]'),def=foot.textContent;$$('[data-d]',mn).forEach(b=>{b.onmouseenter=()=>foot.textContent=b.dataset.d||def;b.onfocus=b.onmouseenter});
  $$('[data-k]',mn).forEach(b=>b.onclick=()=>{const o=mn.querySelector(`[data-o="${b.dataset.k}"]`);const open=o.hidden;$$('.opts',mn).forEach(x=>x.hidden=true);o.hidden=!open;mn._place()});
  $$('.opts [data-v]',mn).forEach(b=>b.onclick=()=>{const k=b.parentElement.dataset.o,x=d.sch.find(x=>x.k===k),o=x.o.find(o=>String(o[0])===b.dataset.v);setV(m,x,o[0]);refreshKeys();save();mn.innerHTML=mk();bind(mn)});
  $$('[data-ap]',mn).forEach(b=>b.onclick=()=>{Object.assign(m.s,JSON.parse(JSON.stringify(mp[b.dataset.ap])));m.T={};refreshKeys();save();closeMenu();toast('Preset "'+b.dataset.ap+'" toegepast')});
  $$('[data-rm]',mn).forEach(b=>b.onclick=()=>{delete mp[b.dataset.rm];save();mn.innerHTML=mk();bind(mn)});
  const ask=(label,val,cb)=>{const box=document.createElement('div');box.innerHTML=`<input type="text" aria-label="${label}" placeholder="${label}" value="${escH(val)}">`;const i=box.firstChild;i.onkeydown=e=>{e.stopPropagation();if(e.key==='Enter'&&i.value.trim())cb(i.value.trim());if(e.key==='Escape'){mn.innerHTML=mk();bind(mn)}};return box};
  $$('[data-rn]',mn).forEach(b=>b.onclick=()=>{const old=b.dataset.rn;b.parentElement.replaceWith(ask('Nieuwe naam',old,n=>{mp[n]=mp[old];if(n!==old)delete mp[old];save();mn.innerHTML=mk();bind(mn)}));mn.querySelector('input').focus()});
  mn.querySelector('[data-sp]').onclick=e=>{e.currentTarget.replaceWith(ask('Naam van de preset','',n=>{mp[n]=JSON.parse(JSON.stringify(m.s));save();mn.innerHTML=mk();bind(mn);toast('Preset "'+n+'" bewaard')}));mn.querySelector('input').focus()};
  mn.querySelector('[data-e=rn]').onclick=()=>{closeMenu();renameMod(m)};mn.querySelector('[data-e=dup]').onclick=()=>{closeMenu();dupMod(m)};
  mn.querySelector('[data-e=w]').onclick=()=>{m.w=d.w;m.el.style.setProperty('--w',m.w+'px');closeMenu();save()};mn.querySelector('[data-e=del]').onclick=()=>{closeMenu();delMod(m)}};
 openMenu(btn,mk(),bind)}
/* balk-presets: ingebouwd, eigen, huidige bewaren */
function presetMenu(anchor){const mk=()=>'<div class="sec">Ingebouwde presets</div>'+Object.keys(PRE).map(k=>`<button data-b="${escH(k)}">${escH(k)}</button>`).join('')+(Object.keys(UP).length?'<div class="sec">Eigen presets</div>'+Object.keys(UP).map(k=>`<div class="pr"><button data-u="${escH(k)}">${escH(k)}</button><button class="ib" data-rm="${escH(k)}" title="Verwijderen">✕</button></div>`).join(''):'')+'<div class="sec">Bewaren</div><button data-sv>Huidige balk bewaren als preset…</button>';
 const bind=mn=>{$$('[data-b]',mn).forEach(b=>b.onclick=()=>{LAY=PRE[b.dataset.b].map(t=>newMod(t));SELM=null;closeMenu();renderRow()});
  $$('[data-u]',mn).forEach(b=>b.onclick=()=>{const p=UP[b.dataset.u];if(p){LAY=p.map(x=>newMod(x.t,x.s,x.w,x.n));SELM=null;closeMenu();renderRow()}});
  $$('[data-rm]',mn).forEach(b=>b.onclick=()=>{delete UP[b.dataset.rm];save();mn.innerHTML=mk();bind(mn)});
  mn.querySelector('[data-sv]').onclick=e=>{const box=document.createElement('div');box.innerHTML='<input type="text" aria-label="Naam" placeholder="Naam van de preset">';e.currentTarget.replaceWith(box);const i=box.firstChild;i.focus();i.onkeydown=ev=>{ev.stopPropagation();if(ev.key==='Enter'&&i.value.trim()){UP[i.value.trim()]=LAY.map(m=>({t:m.t,w:m.w,s:m.s,n:m.name}));save();mn.innerHTML=mk();bind(mn);toast('Preset bewaard')}}}};
 openMenu(anchor,mk(),bind)}
$('presetBtn').onclick=e=>presetMenu(e.currentTarget);
/* inklappen en hoogte slepen */
function setFold(f){S.fold=!!f;$('barwrap').classList.toggle('folded',S.fold);$('foldBtn').textContent=S.fold?'▾':'▴';$('foldBtn').setAttribute('aria-label',S.fold?'Balk uitklappen':'Balk inklappen');save()}
$('foldBtn').onclick=()=>setFold(!S.fold);$('edge').ondblclick=()=>setFold(!S.fold);
$('edge').onpointerdown=e=>{e.preventDefault();const ed=$('edge');ed.setPointerCapture(e.pointerId);const y0=e.clientY,h0=S.fold?0:S.barH,dir=S.pos==='onder'?-1:1;ed.onpointermove=ev=>{const h=h0+(ev.clientY-y0)*dir/S.z;if(h<70){if(!S.fold)setFold(true)}else{if(S.fold)setFold(false);S.barH=Math.round(clamp(h,120,900));document.documentElement.style.setProperty('--barH',S.barH+'px')}};ed.onpointerup=()=>{ed.onpointermove=null;save()}};
/* ===== bovenbalk ===== */
const CAN_INT=NATIVE||!!(navigator.mediaDevices&&navigator.mediaDevices.getDisplayMedia);
function setSide(side){S.side=side;const sw=$('srcSw');sw.dataset.side=side;$$('button',sw).forEach(b=>b.setAttribute('aria-pressed',b.dataset.side===side));save();uiLive()}
function selectTab(k){takeStop();if(k!=='track')stopTrack(true);if(k!=='in')stopIn();if(k!=='tab')stopTab();E.kind=k;if(k==='in'&&S.side!=='ext')setSide('ext');if(k==='tab'&&S.side!=='int')setSide('int');setMon();uiLive()}
function uiLive(){const on=S.side==='ext'?!!E.inNode:!!E.tabNode,g=$('liveGo'),i=$('liveInfo');if(!g)return;g.textContent=on?'■ Stop':'▶ Luisteren';g.classList.toggle('on',on);
 if(S.side==='ext'){const lab=E.inStream&&E.inStream.getAudioTracks()[0]?E.inStream.getAudioTracks()[0].label:'';i.textContent=on?'Luistert naar: '+(lab||'microfoon'):'Microfoon of gekoppeld apparaat';i.title=i.textContent}
 else{const lab=E.tabStream&&E.tabStream.getVideoTracks()[0]?E.tabStream.getVideoTracks()[0].label:'';i.textContent=on?'Luistert naar: '+(lab||'intern geluid'):CAN_INT?(NATIVE?'Geluid van andere apps':'Geluid van deze computer'):'Bestand of microfoon';i.title=i.textContent}}
const uiIn=uiLive,uiTab=uiLive;
/* bestand gedeeld vanuit een andere app (Android, geïnstalleerde app) */
(async()=>{if(!/[?&]shared=1/.test(location.search)||!('caches' in self))return;try{const c=await caches.open('pb-share'),r=await c.match('shared-file');if(!r)return;const name=decodeURIComponent(r.headers.get('x-name')||'Gedeeld bestand'),b=await r.blob();await c.delete('shared-file');history.replaceState(null,'',location.pathname);await loadFile(new File([b],name,{type:b.type}),false);toast('Gedeeld bestand geopend: '+name+'. Tik op ▶ om af te spelen.',7000)}catch(e){}})();
const IS_ANDROID=/Android/i.test(navigator.userAgent),IS_IOS=/iPhone|iPad|iPod/i.test(navigator.userAgent)||navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1,IS_STANDALONE=matchMedia('(display-mode: standalone)').matches||navigator.standalone;
function phoneIntMenu(){setSide('int');openMenu($('srcSw'),`<div style="padding:.35rem .6rem .1rem;font-weight:600">Intern geluid op je telefoon</div><div class="small" style="padding:0 .6rem .45rem;max-width:21rem">Telefoons laten een website het geluid van andere apps (Spotify, YouTube) niet opnemen. Dit kan wel:</div>
 <button data-pf><b style="font-weight:500">Muziek- of videobestand kiezen</b><small>Uit Bestanden, Downloads, opnames of je galerij: wordt meteen geanalyseerd</small></button>
 <button data-pm><b style="font-weight:500">Via de microfoon</b><small>Leg je telefoon bij de speaker; Peilbalk luistert mee</small></button>
 ${IS_ANDROID?`<div class="foot">${IS_STANDALONE?'Tip: tik in een andere app op <b>Delen</b> en kies <b>Peilbalk</b>, dan opent het bestand hier.':'Tip: installeer Peilbalk (menu ⋮ → <b>App installeren</b>). Daarna kun je in andere apps op <b>Delen</b> tikken en <b>Peilbalk</b> kiezen.'}</div>`:IS_IOS?`<div class="foot">Tip voor iPhone: sla een spraakmemo of audiobestand op in <b>Bestanden</b> en kies het hier. Muziek uit Apple Music of Spotify is beveiligd en kan geen enkele app analyseren.</div>`:''}`,
 mn=>{mn.querySelector('[data-pf]').onclick=()=>{closeMenu();$('fPhone').click()};mn.querySelector('[data-pm]').onclick=()=>{closeMenu();goExt()}})}
async function goInt(){if(!CAN_INT){phoneIntMenu();return}setSide('int');selectTab('tab');await startTab();uiLive()}
async function goExt(){setSide('ext');selectTab('in');await startIn();uiLive();extMenu()}
async function extMenu(){const devs=await listDevs(),cur=E.inStream&&E.inStream.getAudioTracks()[0]?E.inStream.getAudioTracks()[0].getSettings().deviceId:'';const esc=t=>String(t).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
 const items=[{id:'',l:'Standaard (systeeminstelling)'}].concat(devs.map((d,i)=>({id:d.deviceId,l:d.label||'Ingang '+(i+1)})));
 openMenu($('srcSw'),'<div style="padding:.35rem .6rem .1rem;font-weight:600">Extern geluid</div><div class="small" style="padding:0 .6rem .35rem">Kies een microfoon of gekoppeld apparaat (audio-interface, USB, Bluetooth)</div>'+items.map(d=>`<label class="dev"><input type="radio" name="dev" value="${esc(d.id)}"${(S.dev===d.id||(!S.dev&&!d.id))?' checked':''}> <span>${esc(d.l)}${cur&&d.id===cur?' <small style="color:var(--acc)">● actief</small>':''}</span></label>`).join('')+'<hr><label class="dev"><input type="checkbox" id="mMon"'+(S.monIn?' checked':'')+'> <span>Meeluisteren <small style="color:var(--mut)">(gebruik een koptelefoon tegen rondzingen)</small></span></label>',
 mn=>{$$('input[name=dev]',mn).forEach(r=>r.onchange=async()=>{S.dev=r.value;save();await startIn();uiLive();closeMenu()});mn.querySelector('#mMon').onchange=e=>{S.monIn=e.target.checked;save();setMon()}})}
$$('#srcSw button').forEach(b=>b.onclick=()=>{const s=b.dataset.side;if(s==='ext'){if(S.side==='ext'&&E.inNode)extMenu();else goExt()}else{if(S.side==='int'&&E.tabNode)return;goInt()}});
$('srcSw').addEventListener('keydown',e=>{if(e.key==='ArrowRight'&&S.side!=='ext')goExt();if(e.key==='ArrowLeft'&&S.side!=='int')goInt()});
$('liveGo').onclick=()=>{if(S.side==='ext')E.inNode?stopIn():goExt();else E.tabNode?stopTab():goInt()};
function uiTrack(){const has=!!E.track;$('play').disabled=!has;$('play').textContent=E.playing&&E.kind==='track'?'❚❚':'▶';$('play').setAttribute('aria-label',E.playing?'Pauzeren':'Afspelen');
 $('ab').disabled=!(E.ref&&E.track);$('ab').textContent=E.ab==='B'?'B · referentie':'A/B';$('ab').classList.toggle('on',E.ab==='B');$('loop').classList.toggle('on',E.loop);$('loop').setAttribute('aria-pressed',E.loop);
 $('refInfo').textContent=E.ref?'Ref: '+E.ref.name.slice(0,22)+(E.ref.an?' · '+f1(E.ref.an.lufs)+' LUFS':' · analyseren…'):'';ovCache=null;if($('dVid').open)vUi()}
$('play').onclick=togglePlay;$('loop').onclick=()=>{E.loop=!E.loop;if(E.playing&&E.kind==='track')playTrack(tpos());uiTrack()};$('ab').onclick=toggleAB;
$('fTrack').onchange=e=>{loadFile(e.target.files[0],false);e.target.value=''};
$('fPhone').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;await loadFile(f,false);if(E.track){playTrack(0).then(()=>{if(E.ctx.state!=='running')toast('Tik op ▶ om af te spelen en te analyseren',6000)})}};$('fRef').onchange=e=>{loadFile(e.target.files[0],true);e.target.value=''};
$('mono').onclick=()=>{setMono(!E.mono);refreshKeys()};
$('ovw').onclick=e=>{if(!E.track)return;const r=e.currentTarget.getBoundingClientRect();seek((e.clientX-r.left)/r.width*tdur())};
let ovCache=null;function drawOv(){const c=$('ovw');const rs=fit(c);const g=c.getContext('2d'),W=c.width,H=c.height;const b=E.ab==='B'&&E.ref?E.ref:E.track;
 if(!ovCache||rs){ovCache=document.createElement('canvas');ovCache.width=W;ovCache.height=H;const x=ovCache.getContext('2d');x.fillStyle='#08090a';x.fillRect(0,0,W,H);if(b){if(!b.ov)b.ov=overview(b.buf);const o=b.ov,n=o.length/2;x.fillStyle=E.ab==='B'?'#9a7fd0':'#6c7078';for(let i=0;i<W;i++){const k=Math.floor(i/W*n),mn=o[k*2],mx=o[k*2+1];x.fillRect(i,H/2-mx*H/2,1,Math.max(1,(mx-mn)*H/2))}}}
 g.drawImage(ovCache,0,0);if(b){const px=tpos()/tdur()*W;g.fillStyle=C.acc;g.fillRect(px-1,0,2,H)}}
addEventListener('dragover',e=>{if(!dragM)e.preventDefault()});
addEventListener('drop',e=>{if(dragM)return;e.preventDefault();const f=e.dataTransfer.files[0];if(f)loadFile(f,!!e.target.closest('#fRef,label[title^=Laad]'))});
$('row').addEventListener('dragover',e=>{if(!dragM)return;e.preventDefault();const t=e.target.closest('.mod');if(!t||t===dragM.el)return;const r=t.getBoundingClientRect(),after=e.clientX>r.left+r.width/2;$('row').insertBefore(dragM.el,after?t.nextSibling:t)});
document.addEventListener('keydown',e=>{const mod=e.metaKey||e.ctrlKey;if(e.target.matches('input,select,textarea')||e.target.isContentEditable)return;
 if(mod&&e.key===','){e.preventDefault();openSettings();return}
 if(mod&&e.shiftKey&&(e.key==='F'||e.key==='f')||e.ctrlKey&&e.metaKey&&(e.key==='f'||e.key==='F')){e.preventDefault();$('fsBtn').click();return}
 if(SELM&&mod&&(e.key==='d'||e.key==='D')){e.preventDefault();dupMod(SELM);return}
 if(SELM&&mod&&(e.key==='r'||e.key==='R')){e.preventDefault();renameMod(SELM);return}
 if(SELM&&!mod&&(e.key==='Delete'||e.key==='Backspace')){e.preventDefault();delMod(SELM);return}
 if(mod)return;
 if(e.code==='Space'){e.preventDefault();togglePlay()}else if(e.key==='ArrowRight')seek(tpos()+5);else if(e.key==='ArrowLeft')seek(tpos()-5);else if(e.key==='b'||e.key==='B')toggleAB();else if(e.key==='m'||e.key==='M'){setMono(!E.mono);refreshKeys()}else if(e.key==='Escape')selMod(null)});

/* ===== instellingen ===== */
const THEMES=['grijs','nacht','grafiet','oceaan','bos','aubergine','studio','zand'];
const CT_DEF={acc:'#f2a47c',acc2:'#8cc8f5',warn:'#ff3b3b',b1:'#ff5a5a',b2:'#5ae07a',b3:'#5aa8ff',b4:'#d08cff',ink:'#e9eaec',tgt:'#c79bff',src:'#e8ecf4'};
const CT_LAB={acc:'Hoofdkleur',acc2:'Tweede kleur',warn:'Waarschuwing',b1:'Band laag',b2:'Band midden',b3:'Band hoog',b4:'Band lucht',ink:'Inkt (tekst)',tgt:'Doel (referentie)',src:'Bron (je track)'};
const darkMQ=matchMedia('(prefers-color-scheme: dark)');darkMQ.addEventListener&&darkMQ.addEventListener('change',()=>{if(S.th==='systeem')applyS()});
function applyS(){const r=document.documentElement,th=S.th==='systeem'?(darkMQ.matches?'grijs':'studio'):S.th==='eigen'?'grijs':S.th;r.dataset.th=THEMES.includes(th)?th:'grijs';r.classList.toggle('flat',S.look!=='hw');
 for(const k of Object.keys(CT_DEF)){const v=S.th==='eigen'&&S.ct&&S.ct[k];if(v)r.style.setProperty('--'+k,v);else r.style.removeProperty('--'+k)}
 r.style.setProperty('--z',S.z);r.style.setProperty('--barH',S.barH+'px');readTheme();applySm();$('app').classList.toggle('onder',S.pos==='onder');
 $('zV').textContent=Math.round(S.z*100)+'%';$('hV').textContent=S.barH+' px';$('mV').textContent=S.sm.toFixed(2);$('ctBox').hidden=S.th!=='eigen';ovCache=null;for(const m of LAY)m.T={}}
function ctUI(){const g=$('ctg');S.ct=Object.assign({},CT_DEF,S.ct||{});g.innerHTML=Object.keys(CT_DEF).map(k=>`<label><input type="color" data-c="${k}" value="${S.ct[k]}"> ${CT_LAB[k]}</label>`).join('')+'<button class="b" id="ctRst" type="button">Terug naar standaard</button>';
 $$('[data-c]',g).forEach(i=>i.oninput=()=>{S.ct[i.dataset.c]=i.value;applyS();save()});$('ctRst').onclick=()=>{S.ct=Object.assign({},CT_DEF);ctUI();applyS();save()}}
function openSettings(){$('sTh').value=S.th;$('sZ').value=S.z;$('sH').value=S.barH;$('sSm').value=S.sm;$('sFps').value=S.fps;$('sTp').value=S.tp;$('sAbm').value=S.abm;$('sPos').value=S.pos||'boven';$('sHints').value=S.hints?'1':'0';$('sLook').value=S.look||'plat';ctUI();applyS();if(!$('dSet').open)$('dSet').showModal()}
$('setBtn').onclick=openSettings;
$$('#dSet [data-tab]').forEach(b=>b.onclick=()=>{$$('#dSet [data-tab]').forEach(x=>x.setAttribute('aria-selected',x===b));$$('#dSet [data-pane]').forEach(p=>p.hidden=p.dataset.pane!==b.dataset.tab)});
const bindS=(id,k,num,ev='change')=>$(id).addEventListener(ev,e=>{S[k]=num?+e.target.value:e.target.value;applyS();save()});
bindS('sTh','th');bindS('sZ','z',1,'input');bindS('sH','barH',1,'input');bindS('sSm','sm',1,'input');bindS('sFps','fps',1);bindS('sTp','tp',1);bindS('sAbm','abm',1);bindS('sPos','pos');
$('sLook').onchange=e=>{S.look=e.target.value;save();applyS()};
$('sHints').onchange=e=>{S.hints=e.target.value==='1';save();renderRow()};
$('mRst').onclick=()=>{LAY=PRE.Masteren.map(t=>newMod(t));SELM=null;renderRow();toast('Standaardlayout hersteld')};
$('mPre').onclick=()=>{UP={};S.mp={};save();toast('Eigen presets gewist')};
$('mAll').onclick=()=>{try{localStorage.removeItem('pb.s');localStorage.removeItem('pb.p')}catch(e){}location.reload()};
$('fsBtn').onclick=()=>{document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen&&document.documentElement.requestFullscreen().catch(()=>toast('Volledig scherm is hier niet beschikbaar'))};
$$('[data-close]').forEach(b=>b.onclick=()=>b.closest('dialog').close());

/* ===== video ===== */
const V={on:false,kind:'',rec:null,chunks:[],cells:[],sel:new Set(),t0:0,cancel:false};
const VMIMES=['video/mp4;codecs=avc1.640028,mp4a.40.2','video/mp4;codecs=avc1,mp4a.40.2','video/mp4','video/webm;codecs=vp9,opus','video/webm;codecs=vp8,opus','video/webm'];
const vMime=window.MediaRecorder?VMIMES.find(m=>MediaRecorder.isTypeSupported(m))||'':'',vExt=vMime.includes('mp4')?'mp4':'webm';
const vcv=$('vcv'),vg=vcv.getContext('2d');
function vSelMods(){const ids=LAY.map(m=>m.id);V.ord=(V.ord||[]).filter(id=>ids.includes(id));for(const id of ids)if(!V.ord.includes(id))V.ord.push(id);const sz=S.vSz||{};return V.ord.filter(id=>V.sel.has(id)).map(id=>{const m=LAY.find(m=>m.id===id);m.vsz=sz[id]||2;return m})}
function vMods(){const box=$('vMods'),ms=LAY;if(!V.sel.size||![...V.sel].some(id=>ms.some(m=>m.id===id))){V.sel=new Set(ms.filter(m=>m.t==='sgram'||m.t==='spec').map(m=>m.id));if(!V.sel.size)ms.slice(0,2).forEach(m=>V.sel.add(m.id))}
 vSelMods();box.innerHTML='';const byId=id=>ms.find(m=>m.id===id),mv=(id,d)=>{const i=V.ord.indexOf(id),j=i+d;if(j<0||j>=V.ord.length)return;[V.ord[i],V.ord[j]]=[V.ord[j],V.ord[i]];vMods()};
 V.ord.forEach((id,i)=>{const m=byId(id),r=document.createElement('div');r.className='vm'+(V.sel.has(id)?' on':'');r.draggable=!V.on;r.dataset.id=id;
  const l=document.createElement('label'),c=document.createElement('input');c.type='checkbox';c.checked=V.sel.has(id);c.disabled=V.on;c.onchange=()=>{c.checked?V.sel.add(id):V.sel.delete(id);r.classList.toggle('on',c.checked);vLayout()};
  const n=document.createElement('span');n.textContent=mName?mName(m):MT[m.t].n;l.append(c,n);
  const up=document.createElement('button'),dn=document.createElement('button');up.className=dn.className='b mini';up.textContent='▲';dn.textContent='▼';up.title='Eerder in beeld';dn.title='Later in beeld';up.disabled=V.on||i===0;dn.disabled=V.on||i===V.ord.length-1;up.onclick=()=>mv(id,-1);dn.onclick=()=>mv(id,1);
  const h=document.createElement('span');h.className='grip';h.textContent='⋮⋮';h.title='Sleep om de volgorde te wijzigen';
  r.ondragstart=e=>{e.dataTransfer.setData('text/plain',id);r.classList.add('drag')};r.ondragend=()=>r.classList.remove('drag');r.ondragover=e=>e.preventDefault();
  r.ondrop=e=>{e.preventDefault();const from=e.dataTransfer.getData('text/plain');if(!from||from===id)return;V.ord.splice(V.ord.indexOf(from),1);V.ord.splice(V.ord.indexOf(id),0,from);vMods()};
  const zb=document.createElement('button'),ZL=['','Klein','Normaal','Groot'],cz=()=>(S.vSz||{})[id]||2;zb.className='b mini sz';zb.textContent=ZL[cz()];zb.title='Grootte in de video';zb.disabled=V.on;zb.onclick=()=>{S.vSz=S.vSz||{};S.vSz[id]=cz()%3+1;save();zb.textContent=ZL[cz()];vLayout()};
  r.append(h,l,zb,up,dn);box.append(r)});
 if(!ms.length)box.textContent='Voeg eerst modules toe aan je balk';vLayout()}
const vSize=()=>{const[a,b]=$('vFmt').value.split(':').map(Number),sc=+$('vRes').value;let W,H;if(a>=b){H=1080;W=Math.round(1080*a/b)}else{W=1080;H=Math.round(1080*b/a)}return[Math.round(W*sc/2)*2,Math.round(H*sc/2)*2]};
function vLayout(){const[W,H]=vSize();vcv.width=W;vcv.height=H;V.cells=vCells(W,H,vSelMods(),$('vTitle').value.trim())}
function vDraw(dt){let sub='';if(E.kind==='track'&&E.track&&(E.playing||E.off||V.on))sub=fmtT(tpos())+' / '+fmtT(tdur());else if(V.on)sub=fmtT((performance.now()-V.t0)/1000);vCompose(vg,vcv.width,vcv.height,V.cells,$('vTitle').value.trim(),sub,dt)}
function vUi(){const tr=V.on&&(V.kind==='track'||V.kind==='fast'),lv=V.on&&V.kind==='live';
 $('vTrack').textContent=tr?'■ Annuleren':FAST?'⚡ Video maken van hele track':'▶ Hele track opnemen';$('vTrack').disabled=!E.track||lv||!(FAST||vMime);$('vLive').textContent=lv?'■ Stoppen en opslaan':'● Live opnemen';$('vLive').disabled=tr||!vMime;
 ['vFmt','vRes'].forEach(id=>$(id).disabled=V.on);$$('#vMods input,#vMods button').forEach(c=>c.disabled=V.on);$('vFrame').disabled=V.on;$('vMon').parentElement.hidden=FAST;
 $('vNote').textContent=(E.track?(FAST?'Hele track: de video wordt sneller dan realtime berekend, je hoeft niets af te spelen. ':'Hele track: deze browser kan niet snel renderen, dus de track wordt in realtime afgespeeld en opgenomen. '):'Open een track om er direct een video van te maken. ')+'Live opnemen: kies eerst Intern of Extern bovenin.';
 $('vidBtn').innerHTML=V.on?'<span class="recdot"></span> Video '+(V.kind==='live'?'opnemen…':'maken…'):'Video maken'}
function vStart(kind){if(!vMime){toast('Deze browser kan geen video opnemen');return false}if(!V.cells.length){toast('Kies minstens één module voor in beeld');return false}
 const st=new MediaStream([...vcv.captureStream(30).getVideoTracks(),...E.recDest.stream.getAudioTracks()]);V.chunks=[];V.cancel=false;V.kind=kind;
 V.rec=new MediaRecorder(st,{mimeType:vMime,videoBitsPerSecond:vcv.width*vcv.height>1.5e6?10e6:6e6,audioBitsPerSecond:256000});
 V.rec.ondataavailable=e=>{if(e.data&&e.data.size)V.chunks.push(e.data)};
 V.rec.onstop=()=>{st.getVideoTracks().forEach(t=>t.stop());V.on=false;setMon();if(!V.cancel&&V.chunks.length){const nm=(($('vTitle').value.trim()||'Peilbalk').replace(/[^\p{L}\p{N} ._-]/gu,'').trim()||'Peilbalk')+(V.kind==='live'?' live '+stamp():'')+' - video.'+vExt;addOut(new Blob(V.chunks,{type:vMime.split(';')[0]}),nm,'video')}vUi()};
 V.rec.start(1000);V.on=true;V.t0=performance.now();vUi();return true}

/* ===== snel video maken: offline analyse + WebCodecs, zonder af te spelen ===== */
const FAST=!!(window.VideoEncoder&&window.AudioEncoder&&window.VideoFrame&&window.AudioData&&window.OfflineAudioContext&&window.Mp4Muxer);
async function pickVideo(W,H){const br=W*H>1.5e6?5e6:3e6;for(const[codec,m] of [['avc1.640028','avc'],['avc1.4d0028','avc'],['avc1.420028','avc'],['vp09.00.40.08','vp9'],['vp09.00.31.08','vp9']]){const c={codec,width:W,height:H,bitrate:br,framerate:30};if(m==='avc')c.avc={format:'avc'};try{if((await VideoEncoder.isConfigSupported(c)).supported)return{c,m}}catch(e){}}return null}
async function pickAudio(sr){for(const[codec,m] of [['mp4a.40.2','aac'],['opus','opus']])for(const rate of [sr,48000]){const c={codec,sampleRate:rate,numberOfChannels:2,bitrate:192000};try{if((await AudioEncoder.isConfigSupported(c)).supported)return{c,m,rate}}catch(e){}}return null}
async function vFast(){const tr=E.track;await ensureCtx();takeStop();stopTrack(true);selectTab('track');if(E.ab==='B'){E.ab='A';uiTrack()}vLayout();if(!V.cells.length){toast('Kies minstens één module voor in beeld');return}
 const W=vcv.width,H=vcv.height,buf=tr.buf,sr=buf.sampleRate,fps=30,vc=await pickVideo(W,H),ac=await pickAudio(sr);
 if(!vc||!ac)return vRealtime();
 V.on=true;V.kind='fast';V.cancel=false;V.prog=0;vUi();let err=null;
 const mux=new Mp4Muxer.Muxer({target:new Mp4Muxer.ArrayBufferTarget(),video:{codec:vc.m,width:W,height:H,frameRate:fps},audio:{codec:ac.m,numberOfChannels:2,sampleRate:ac.rate},fastStart:'in-memory',firstTimestampBehavior:'offset'});
 const venc=new VideoEncoder({output:(c,m)=>mux.addVideoChunk(c,m),error:e=>err=e});venc.configure(vc.c);
 const aenc=new AudioEncoder({output:(c,m)=>mux.addAudioChunk(c,m),error:e=>err=e});aenc.configure(ac.c);
 let ab=buf;if(ac.rate!==sr){const rc=new OfflineAudioContext(2,Math.ceil(buf.duration*ac.rate),ac.rate),s=rc.createBufferSource();s.buffer=buf;s.connect(rc.destination);s.start();ab=await rc.startRendering()}
 {const L=ab.getChannelData(0),R=ab.numberOfChannels>1?ab.getChannelData(1):L;for(let o=0;o<L.length;o+=4096){const n=Math.min(4096,L.length-o),d=new Float32Array(n*2);d.set(L.subarray(o,o+n),0);d.set(R.subarray(o,o+n),n);const ad=new AudioData({format:'f32-planar',sampleRate:ac.rate,numberOfFrames:n,numberOfChannels:2,timestamp:Math.round(o/ac.rate*1e6),data:d});aenc.encode(ad);ad.close();if(aenc.encodeQueueSize>64)await new Promise(r=>setTimeout(r,0))}}
 const A=offAna({L:buf.getChannelData(0),R:buf.numberOfChannels>1?buf.getChannelData(1):buf.getChannelData(0),sr}),sr0=E.sr;E.sr=sr;resetMeters();for(const c of V.cells)c.T={};E.off=true;E.active=true;E.offT=0;
 const n=Math.max(1,Math.floor(buf.duration*fps));let tick=performance.now();
 for(let i=0;i<n&&!V.cancel&&!err;i++){const t=(i+1)/fps;E.offT=t;A.frame(t,1/fps,V.cells.need);vDraw(1/fps);
  const fr=new VideoFrame(vcv,{timestamp:Math.round(i*1e6/fps),duration:Math.round(1e6/fps)});venc.encode(fr,{keyFrame:i%(fps*2)===0});fr.close();V.prog=i/n;
  if(venc.encodeQueueSize>24||performance.now()-tick>40){do{await new Promise(r=>setTimeout(r,0))}while(venc.encodeQueueSize>24);tick=performance.now()}}
 E.off=false;E.active=false;E.sr=sr0;
 if(V.cancel||err){try{venc.close();aenc.close()}catch(e){}V.on=false;vUi();if(err)toast('Video maken mislukt: '+(err.message||err),8000);return}
 try{await venc.flush();await aenc.flush();mux.finalize();const nm=(($('vTitle').value.trim()||tr.name||'Peilbalk').replace(/[^\p{L}\p{N} ._-]/gu,'').trim()||'Peilbalk')+' - video.mp4';addOut(new Blob([mux.target.buffer],{type:'video/mp4'}),nm,'video')}catch(e){toast('Video maken mislukt: '+(e.message||e),8000)}
 try{venc.close();aenc.close()}catch(e){}V.on=false;vUi()}

/* ===== parallel renderen: track in segmenten over meerdere workers ===== */
const PAR=FAST&&!!(window.Worker&&window.OffscreenCanvas);
const FONT_CSS='https://fonts.googleapis.com/css2?family=Geist:wght@400;500;600;700&family=Geist+Mono:wght@400;500;600&display=swap';
let fontList=null;async function getFonts(){if(fontList)return fontList;try{const css=await(await fetch(FONT_CSS)).text(),out=[];for(const m of css.matchAll(/@font-face\s*{([^}]*)}/g)){const b=m[1],fam=(b.match(/font-family:\s*'([^']+)'/)||[])[1],w=(b.match(/font-weight:\s*(\d+)/)||[])[1],url=(b.match(/url\(([^)]+)\)/)||[])[1],ur=(b.match(/unicode-range:\s*([^;]+)/)||[])[1]||'';if(fam&&url&&(!ur||ur.includes('U+0000-00FF')))out.push({family:fam,weight:w||'400',url})}fontList=out}catch(e){fontList=[]}return fontList}
let wsrcURL=null;const wURL=()=>wsrcURL||(wsrcURL=URL.createObjectURL(new Blob([$('wsrc').textContent],{type:'text/javascript'})));
async function encAudio(buf,ac){const out=[];let err=null;const aenc=new AudioEncoder({output:(c,m)=>{const d=new Uint8Array(c.byteLength);c.copyTo(d);out.push([d,c.type,c.timestamp,c.duration,m])},error:e=>err=e});aenc.configure(ac.c);
 let ab=buf;if(ac.rate!==buf.sampleRate){const rc=new OfflineAudioContext(2,Math.ceil(buf.duration*ac.rate),ac.rate),s=rc.createBufferSource();s.buffer=buf;s.connect(rc.destination);s.start();ab=await rc.startRendering()}
 const L=ab.getChannelData(0),R=ab.numberOfChannels>1?ab.getChannelData(1):L;for(let o=0;o<L.length;o+=4096){const n=Math.min(4096,L.length-o),d=new Float32Array(n*2);d.set(L.subarray(o,o+n),0);d.set(R.subarray(o,o+n),n);const a=new AudioData({format:'f32-planar',sampleRate:ac.rate,numberOfFrames:n,numberOfChannels:2,timestamp:Math.round(o/ac.rate*1e6),data:d});aenc.encode(a);a.close();if(aenc.encodeQueueSize>64)await new Promise(r=>setTimeout(r,0))}
 await aenc.flush();aenc.close();if(err)throw err;return out}
const sameDesc=(a,b)=>{if(!a||!b)return a===b;if(a.codec!==b.codec)return false;const x=a.description,y=b.description;if(!x||!y)return !x&&!y;if(x.length!==y.length)return false;for(let i=0;i<x.length;i++)if(x[i]!==y[i])return false;return true};
async function vFastPar(){const tr=E.track;await ensureCtx();takeStop();stopTrack(true);selectTab('track');if(E.ab==='B'){E.ab='A';uiTrack()}vLayout();if(!V.cells.length){toast('Kies minstens één module voor in beeld');return}
 const W=vcv.width,H=vcv.height,buf=tr.buf,sr=buf.sampleRate,fps=30,n=buf.length,nF=Math.max(1,Math.floor(buf.duration*fps)),cores=navigator.hardwareConcurrency||4;
 let nW=Math.max(1,Math.min(clamp(cores-1,1,8),Math.floor(nF/(fps*8))));if(nW<2)return vFast();
 const vc=await pickVideo(W,H),ac=await pickAudio(sr);if(!vc||!ac)return vRealtime();
 V.on=true;V.kind='fast';V.cancel=false;V.prog=0;V.workers=nW;vUi();const t0=performance.now();
 const Q=Math.ceil(Math.round(sr*.1)/128)*128,L=buf.getChannelData(0),R=buf.numberOfChannels>1?buf.getChannelData(1):L,fonts=await getFonts(),title=$('vTitle').value.trim();
 const mods=vSelMods().map(m=>({vsz:m.vsz,t:m.t,s:JSON.parse(JSON.stringify(m.s)),id:m.id,frz:false})),sgs=Math.max(4,...mods.filter(m=>m.t==='sgram').map(m=>+m.s.secs||10));
 const tan=tr.an?{avg:tr.an.avg,bh:tr.an.bh}:null,ran=E.ref&&E.ref.an?{avg:E.ref.an.avg,bh:E.ref.an.bh,w:E.ref.an.w}:null,seg=Math.ceil(nF/nW),ws=[];
 const audioP=encAudio(buf,ac);let failed=null;const prog=[];
 const pv=vcv.getContext('2d');
 const results=await new Promise(res=>{const blocks=new Array(Math.ceil(n/Q)+1).fill(null);let waitB=0,waitD=0;const out=[];
  const fail=m=>{if(failed)return;failed=m;ws.forEach(x=>x.w.terminate());res(null)};V.abort=()=>fail('cancel');
  for(let i=0;i<nW;i++){const f0=i*seg,f1=Math.min(nF,(i+1)*seg);if(f0>=f1)break;const segS=Math.floor(f0/fps*sr),segE=Math.min(n,Math.ceil(f1/fps*sr)),b0=Math.floor(segS/Q),b1=Math.ceil(segE/Q),warm=Math.min(f0/fps,sgs),off=Math.max(0,Math.floor((segS-warm*sr-40000-12*Q)/Q)*Q),endS=Math.min(n,b1*Q+Q);
   const w=new Worker(wURL()),me={w,f0,f1};ws.push(me);prog.push(0);waitB++;waitD++;
   w.onmessage=e=>{const d=e.data;if(failed)return;if(d.cmd==='blocks'){for(const[idx,b] of d.list)blocks[idx]=b;if(--waitB===0)ws.forEach(x=>x.w.postMessage({cmd:'go',blocks}))}
    else if(d.cmd==='prog'){prog[i]=d.done;V.prog=prog.reduce((a,b)=>a+b,0)/nF;if(d.bmp){pv.drawImage(d.bmp,0,0,W,H);d.bmp.close()}}
    else if(d.cmd==='done'){prog[i]=f1-f0;V.prog=prog.reduce((a,b)=>a+b,0)/nF;out[i]=d;if(--waitD===0){ws.forEach(x=>x.w.terminate());res(out)}}
    else if(d.cmd==='error')fail(d.msg)};
   w.onerror=e=>{e.preventDefault&&e.preventDefault();fail(e.message||'worker')};
   const Ls=L.slice(off,endS),Rs=R.slice(off,endS);
   w.postMessage({cmd:'init',S:Object.assign({},S),C:Object.assign({},C),sr,dur:buf.duration,tan,ran,wf:E.track&&E.track.wf,title,fps,Q,b0,b1,off,L:Ls,R:Rs,f0,f1,W,H,mods,vc:vc.c,fonts,preview:i===0},[Ls.buffer,Rs.buffer])}});
 V.abort=null;
 if(!results){V.on=false;vUi();if(failed!=='cancel'){toast('Parallel renderen lukte niet ('+failed+'). Ik probeer het nu op één kern.',7000);return vFast()}return}
 if(!results.every(r=>sameDesc(r.desc,results[0].desc))){V.on=false;vUi();toast('De encoder gaf per kern verschillende instellingen. Ik render nu op één kern.',7000);return vFast()}
 let achunks;try{achunks=await audioP}catch(e){V.on=false;vUi();toast('Audio coderen mislukt: '+(e.message||e),8000);return}
 try{const mux=new Mp4Muxer.Muxer({target:new Mp4Muxer.ArrayBufferTarget(),video:{codec:vc.m,width:W,height:H,frameRate:fps},audio:{codec:ac.m,numberOfChannels:2,sampleRate:ac.rate},fastStart:'in-memory',firstTimestampBehavior:'offset'});
  results.forEach((r,i)=>r.chunks.forEach((c,j)=>mux.addVideoChunkRaw(new Uint8Array(c[3]),c[0],c[1],c[2],i===0&&j===0&&r.desc?{decoderConfig:r.desc}:undefined)));
  achunks.forEach(c=>mux.addAudioChunkRaw(c[0],c[1],c[2],c[3],c[4]));mux.finalize();
  Object.assign(LM,results[results.length-1].LM);const secs=((performance.now()-t0)/1000).toFixed(1);
  const nm=((title||tr.name||'Peilbalk').replace(/[^\p{L}\p{N} ._-]/gu,'').trim()||'Peilbalk')+' - video.mp4';addOut(new Blob([mux.target.buffer],{type:'video/mp4'}),nm,'video');toast('Video klaar in '+secs+' s ('+results.length+' kernen): '+nm,8000);V.last=secs}
 catch(e){toast('Video samenvoegen mislukt: '+(e.message||e),8000)}V.on=false;vUi()}
async function vRealtime(){await ensureCtx();selectTab('track');if(E.ab==='B'){E.ab='A';uiTrack()}resetMeters();vLayout();if(!vStart('track'))return;await playTrack(0,()=>setTimeout(vStop,600));setMon()}
function vStop(){if(V.rec&&V.rec.state!=='inactive')V.rec.stop()}
$('vFrame').checked=!!S.vFrame;$('vFrame').onchange=e=>{S.vFrame=e.target.checked;save();vLayout()};
if(NATIVE){$('apkLink').hidden=true;$('updBtn').hidden=false;$('updBtn').onclick=()=>checkUpdate(true);$('appNote').textContent='Nieuwe versies verschijnen automatisch als melding. Je instellingen blijven bewaard bij bijwerken.'}
$('vidBtn').onclick=()=>{if(!$('dVid').open){$('dVid').show();vMods();vUi()}else $('dVid').close()};
$('vTrack').onclick=async()=>{if(!V.on)$('vOut').hidden=true;if(V.on){V.cancel=true;if(V.abort)V.abort();if(V.kind==='track'){stopTrack();vStop()}return}if(!E.track)return;PAR?vFastPar():FAST?vFast():vRealtime()};
$('vLive').onclick=async()=>{if(V.on){vStop();return}$('vOut').hidden=true;await ensureCtx();if(!E.active)toast('De opname loopt. Start een bron (track, Intern of Extern) om geluid en beeld te krijgen.',6000);vLayout();vStart('live')};
['vFmt','vRes'].forEach(id=>$(id).onchange=vLayout);$('vTitle').oninput=()=>{delete $('vTitle').dataset.auto;vLayout()};$('vMon').onchange=setMon;

/* ===== hoofdlus ===== */
function fit(c){const r=c.getBoundingClientRect(),d=devicePixelRatio||1,w=Math.max(1,Math.round(r.width*d)),h=Math.max(1,Math.round(r.height*d));if(c.width!==w||c.height!==h){c.width=w;c.height=h;return true}return false}
let last=0;
function frame(ts){requestAnimationFrame(frame);const raw=last?(ts-last)/1000:0;if(!V.on&&!(CAM.open)&&last&&raw<1/S.fps-.003)return;last=ts;const dt=Math.min(.1,raw);
 if(!E.off)grab(dt);const u=(devicePixelRatio||1)*S.z;
 if(CAM.open){camDraw(dt);return}
 for(const m of LAY){if(!m.cv||m.frz||m.cv.clientHeight<24||m.cv.clientWidth<24)continue;fit(m.cv);const g=m.cv.getContext('2d');MT[m.t].p(g,m.cv.width,m.cv.height,m,dt,m.T,u)}
 takeTick();if(E.track){$('tTime').textContent=fmtT(tpos())+' / '+fmtT(tdur())}drawOv();
 if($('dVid').open){if(!E.off&&!(V.on&&V.kind==='fast'))vDraw(dt);if(V.on){$('vStat').textContent='● '+(V.kind==='fast'?'Video maken '+Math.round(V.prog*100)+'%'+(V.workers>1?' · '+V.workers+' kernen tegelijk':''):V.kind==='track'?'Video maken '+fmtT(tpos())+' / '+fmtT(tdur()):'Opnemen '+fmtT((performance.now()-V.t0)/1000))}else $('vStat').textContent=''}
 if(frame.n=(frame.n||0)+1,frame.n%15===0)refreshKeys()}
document.addEventListener('visibilitychange',()=>{document.title=document.hidden&&(V.on||RC.on)?'● Houd dit tabblad open':'Peilbalk'});

/* ===== start ===== */
applyS();
if((S.ver||0)<2){S.th='systeem';S.look='plat';if(Array.isArray(S.lay))for(const x of S.lay)if(x.t==='sgram'&&x.s)x.s.cm='vuur';S.ver=2}
if(Array.isArray(S.lay)&&S.lay.length)LAY=S.lay.filter(x=>MT[x.t]).map(x=>newMod(x.t,x.s,x.w,x.n));else LAY=PRE.Masteren.map(t=>newMod(t));
resetMeters();renderRow();setFold(!!S.fold);uiTrack();setMono(false);setSide(S.side);
(async()=>{try{if(S.side==='ext'&&navigator.permissions){const p=await navigator.permissions.query({name:'microphone'});if(p.state==='granted'){selectTab('in');await startIn();uiLive();if(E.ctx&&E.ctx.state!=='running')toast('Peilbalk luistert naar extern geluid. Klik ergens op de pagina als de meters nog stilstaan.',6000)}}}catch(e){}})();
document.fonts&&document.fonts.ready.then(()=>{ovCache=null});
requestAnimationFrame(frame);
