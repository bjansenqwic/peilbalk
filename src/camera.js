/* ===== Cameramodus: filmen met de analyzerbalk in beeld ===== */
const CAM={open:false,stream:null,vid:null,cv:null,g:null,cells:[],key:'',rec:null,chunks:[],t0:0,drag:false,wake:null};
const CAM_SZ={1:.17,2:.24,3:.33};
function camMods(){if(!V.sel.size)vMods();return vSelMods()}
function camBarRect(W,H){const port=H>W,f=CAM_SZ[S.camSz||2]*(port?.72:1),bh=Math.round(H*f),y=Math.round(clamp(S.camY??1,0,1)*(H-bh));return{x:0,y,w:W,h:bh}}
function camLayout(W,H){const mods=camMods(),r=camBarRect(W,H),key=W+'x'+H+'|'+r.y+'|'+r.h+'|'+mods.map(m=>m.id+':'+m.vsz).join(',');if(key===CAM.key)return;CAM.key=key;
 const U=Math.min(W,H)/1080,pad=Math.round(14*U),gap=Math.round(8*U),tot=r.w-2*pad-gap*Math.max(0,mods.length-1),sz=mods.reduce((s,m)=>s+(WT[m.t]||1)*VSZ[m.vsz||2],0)||1;let x=pad;
 CAM.cells=mods.map(m=>{const w=Math.round(tot*(WT[m.t]||1)*VSZ[m.vsz||2]/sz),old=CAM.cells.find(c=>c.m.id===m.id),c={m,x,y:r.y+pad,w,h:r.h-2*pad,ix:x,iy:r.y+pad,iw:w,ih:r.h-2*pad,T:old?old.T:{}};x+=w+gap;return c});CAM.bar=r}
function camDraw(dt){const v=CAM.vid,cv=CAM.cv;if(!v||!v.videoWidth)return;let W=v.videoWidth,H=v.videoHeight;const k=Math.min(1,1920/Math.max(W,H));W=Math.round(W*k/2)*2;H=Math.round(H*k/2)*2;
 if(cv.width!==W||cv.height!==H){cv.width=W;cv.height=H;CAM.key=''}const g=CAM.g;g.drawImage(v,0,0,W,H);camLayout(W,H);
 const r=CAM.bar,U=Math.min(W,H)/1080;g.fillStyle='rgba(12,12,14,.55)';g.fillRect(r.x,r.y,r.w,r.h);
 for(const c of CAM.cells){g.save();g.beginPath();rrect(g,c.ix,c.iy,c.iw,c.ih,6*U);g.clip();cellPaint(c,dt,g);g.restore()}
 if(CAM.drag){g.strokeStyle='rgba(255,255,255,.8)';g.setLineDash([10*U,8*U]);g.lineWidth=2*U;g.strokeRect(r.x+1,r.y+1,r.w-2,r.h-2);g.setLineDash([])}
 if(CAM.rec)$('camTime').textContent='● '+fmtT((performance.now()-CAM.t0)/1000)}
async function camStart(){const face=S.camFace||'environment';if(CAM.stream)CAM.stream.getTracks().forEach(t=>t.stop());
 try{CAM.stream=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:face},width:{ideal:1920},height:{ideal:1080},frameRate:{ideal:30}}})}
 catch(e){toast('Geen toegang tot de camera. Sta cameratoegang toe en probeer opnieuw.',7000);camClose();return false}
 CAM.vid.srcObject=CAM.stream;try{await CAM.vid.play()}catch(e){}$('camFlip').hidden=false;return true}
async function camAudio(){if(!E.inNode||E.kind!=='in'){selectTab('in');await startIn();uiLive()}camDevs()}
async function camDevs(){const sel=$('camIn'),ds=await listDevs();sel.innerHTML='';const o0=document.createElement('option');o0.value='';o0.textContent='Standaard ingang';sel.append(o0);
 ds.forEach((d,i)=>{const o=document.createElement('option');o.value=d.deviceId;o.textContent=d.label||('Ingang '+(i+1));sel.append(o)});sel.value=S.dev||''}
async function camOpen(){if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia){toast('Deze browser geeft geen toegang tot de camera');return}
 if($('dVid').open)$('dVid').close();CAM.open=true;$('cam').hidden=false;document.documentElement.classList.add('camon');camUi();
 await ensureCtx();if(!(await camStart()))return;await camAudio();
 if(!E.inNode)toast('Kies onderin je geluidskaart als ingang',6000)}
function camClose(){if(CAM.rec){CAM.cancel=true;camStopRec()}CAM.open=false;$('cam').hidden=true;document.documentElement.classList.remove('camon');if(CAM.stream){CAM.stream.getTracks().forEach(t=>t.stop());CAM.stream=null}CAM.key=''}
function camRec(){if(CAM.rec){camStopRec();return}if(!vMime){toast('Deze browser kan geen video opnemen');return}if(!E.inNode)toast('Let op: er is geen ingang actief, de video krijgt geen geluid.',5000);
 const cv=CAM.cv,st=new MediaStream([...cv.captureStream(30).getVideoTracks(),...E.recDest.stream.getAudioTracks()]),px=cv.width*cv.height;CAM.chunks=[];CAM.cancel=false;
 CAM.rec=new MediaRecorder(st,{mimeType:vMime,videoBitsPerSecond:px>1.5e6?12e6:7e6,audioBitsPerSecond:256000});CAM.rec.ondataavailable=e=>{if(e.data&&e.data.size)CAM.chunks.push(e.data)};
 CAM.rec.onstop=()=>{st.getVideoTracks().forEach(t=>t.stop());const ok=!CAM.cancel&&CAM.chunks.length;if(ok){const b=new Blob(CAM.chunks,{type:vMime.split(';')[0]}),nm='Peilbalk camera '+stamp()+'.'+vExt;addOut(b,nm,'video');dl(b,nm)}CAM.rec=null;camUi();if(CAM.wake){CAM.wake.release().catch(()=>{});CAM.wake=null}};
 CAM.rec.start(1000);CAM.t0=performance.now();camUi();try{navigator.wakeLock&&navigator.wakeLock.request('screen').then(w=>CAM.wake=w).catch(()=>{})}catch(e){}}
function camStopRec(){if(CAM.rec&&CAM.rec.state!=='inactive')CAM.rec.stop()}
function camUi(){const r=!!CAM.rec;$('cam').classList.toggle('rec',r);$('camRec').classList.toggle('on',r);$('camRec').title=r?'Stoppen':'Opnemen';$('camTime').textContent=r?'● 0:00':'';
 $$('#camPos button').forEach(b=>b.setAttribute('aria-pressed',Math.abs((S.camY??1)-(+b.dataset.y))<.01));$$('#camSz button').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.z===(S.camSz||2)));
 ['camIn','camFlip','camModsBtn','camX'].forEach(id=>{const e=$(id);if(e)e.disabled=r})}
function camModsMenu(){const ms=LAY;openMenu($('camModsBtn'),'<div style="padding:.35rem .6rem;font-weight:600">Modules in de balk</div>'+ms.map(m=>`<label class="dev"><input type="checkbox" data-id="${m.id}" ${V.sel.has(m.id)?'checked':''}> ${mName(m)}</label>`).join('')+'<div class="small" style="padding:.3rem .6rem;max-width:18rem">Volgorde en grootte stel je in bij Video maken.</div>',mn=>{mn.querySelectorAll('input').forEach(c=>c.onchange=()=>{const id=+c.dataset.id||c.dataset.id;const m=LAY.find(x=>String(x.id)===String(c.dataset.id));if(!m)return;c.checked?V.sel.add(m.id):V.sel.delete(m.id);CAM.key='';vMods()})})}
function camPointer(e){const cv=CAM.cv,rc=cv.getBoundingClientRect(),s=Math.min(rc.width/cv.width,rc.height/cv.height),oy=rc.top+(rc.height-cv.height*s)/2,y=(e.clientY-oy)/s,b=CAM.bar;if(!b)return null;return{y,b}}
(function camInit(){CAM.vid=document.createElement('video');CAM.vid.muted=true;CAM.vid.playsInline=true;CAM.vid.setAttribute('playsinline','');CAM.cv=$('camCv');CAM.g=CAM.cv.getContext('2d');
 $('camBtn').onclick=camOpen;$('vCam').onclick=camOpen;$('camX').onclick=camClose;$('camRec').onclick=camRec;$('camModsBtn').onclick=camModsMenu;
 $('camFlip').onclick=async()=>{S.camFace=(S.camFace||'environment')==='environment'?'user':'environment';save();await camStart()};
 $('camIn').onchange=async e=>{S.dev=e.target.value;save();await startIn();uiLive()};
 $$('#camPos button').forEach(b=>b.onclick=()=>{S.camY=+b.dataset.y;save();CAM.key='';camUi()});$$('#camSz button').forEach(b=>b.onclick=()=>{S.camSz=+b.dataset.z;save();CAM.key='';camUi()});
 const cv=CAM.cv;cv.onpointerdown=e=>{const p=camPointer(e);if(!p)return;if(p.y>=p.b.y-30&&p.y<=p.b.y+p.b.h+30){CAM.drag=true;CAM.off=p.y-p.b.y;cv.setPointerCapture(e.pointerId)}};
 cv.onpointermove=e=>{if(!CAM.drag)return;const p=camPointer(e),H=cv.height;if(!p)return;S.camY=clamp((p.y-CAM.off)/Math.max(1,H-p.b.h),0,1);CAM.key='';camUi()};
 cv.onpointerup=cv.onpointercancel=()=>{if(CAM.drag){CAM.drag=false;save()}};
 document.addEventListener('keydown',e=>{if(CAM.open&&e.key==='Escape'&&!CAM.rec)camClose()})})();
