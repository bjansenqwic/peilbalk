/* ===== eigen video + balk: de analyzerbalk over een bestaande video zetten ===== */
var OV={file:null,last:null,vid:null,buf:null,A:null,cells:[],key:'',bar:null,drag:false,busy:false,cancel:false};
const OV_SZ={1:.17,2:.24,3:.33};
/* mp4/mov uitpakken zodat frames sneller dan afspeelsnelheid gedecodeerd kunnen worden */
async function ovDemux(ab){if(!window.MP4Box||!window.VideoDecoder)return null;try{const mf=MP4Box.createFile();let info=null;const samples=[];mf.onError=()=>{};mf.onReady=i=>{info=i;const vt=i.videoTracks[0];if(vt){mf.setExtractionOptions(vt.id,null,{nbSamples:1e9});mf.start()}};mf.onSamples=(id,u,ss)=>{for(const x of ss)samples.push(x)};
 const b=ab;b.fileStart=0;mf.appendBuffer(b);mf.flush();if(!info||!info.videoTracks[0]||!samples.length)return null;const vt=info.videoTracks[0],trak=mf.getTrackById(vt.id);let desc;
 for(const e of trak.mdia.minf.stbl.stsd.entries){const box=e.avcC||e.hvcC||e.vpcC||e.av1C;if(box){const st=new DataStream(undefined,0,DataStream.BIG_ENDIAN);box.write(st);desc=new Uint8Array(st.buffer,8);break}}
 const m=vt.matrix||[65536,0,0,0,65536,0,0,0,1073741824],rot=((Math.round(Math.atan2(m[1],m[0])*180/Math.PI)%360)+360)%360,cfg={codec:vt.codec.startsWith('vp08')?'vp8':vt.codec,codedWidth:vt.video.width,codedHeight:vt.video.height,description:desc,hardwareAcceleration:'prefer-hardware'};
 let ok=false;try{ok=(await VideoDecoder.isConfigSupported(cfg)).supported}catch(e){}if(!ok){delete cfg.hardwareAcceleration;try{ok=(await VideoDecoder.isConfigSupported(cfg)).supported}catch(e){}}if(!ok)return null;
 samples.sort((a,b)=>a.dts-b.dts);const t0=Math.min(...samples.slice(0,64).map(x=>x.cts));return{cfg,samples,rot:[0,90,180,270].includes(rot)?rot:0,t0,ts:vt.timescale}}catch(e){return null}}
function ovRemember(f){OV.last=f;const b=$('ovLast');if(b){b.innerHTML=`<button class="chip" id="ovUseLast">Gebruik ${escH(f.name)}</button>`;$('ovUseLast').onclick=()=>ovOpen(f)}}
/* overlay-indeling voor camera en eigen video */
function overlayLayout(W,H,mods,pos,prev){const port=H>W,col=S.vInd==='onder',U=Math.min(W,H)/1080,pad=Math.round(12*U),gap=Math.round(8*U),z=pos.sz||2;let r;
 if(!col){const f={1:.17,2:.24,3:.33}[z]*(port?.72:1),bh=Math.round(H*f);r={x:0,y:Math.round(clamp(pos.y??1,0,1)*(H-bh)),w:W,h:bh}}
 else{const cw=Math.round(W*({1:.26,2:.34,3:.44}[z])*(port?1.65:1)),ws=mods.map(m=>(WT[m.t]||1)*VSZ[m.vsz||2]),ch=ws.map(w=>Math.round((cw-2*pad)*.56*w));let bh=ch.reduce((a,b)=>a+b,0)+gap*Math.max(0,mods.length-1)+2*pad;if(bh>H){const k=(H-2*pad-gap*Math.max(0,mods.length-1))/(bh-2*pad-gap*Math.max(0,mods.length-1));for(let i=0;i<ch.length;i++)ch[i]=Math.round(ch[i]*k);bh=H}
  r={x:Math.round(clamp(pos.x??0,0,1)*(W-Math.min(cw,W))),y:Math.round(clamp(pos.y??1,0,1)*(H-bh)),w:Math.min(cw,W),h:bh,ch}}
 let cells;if(!col){const tot=r.w-2*pad-gap*Math.max(0,mods.length-1),sz=mods.reduce((s,m)=>s+(WT[m.t]||1)*VSZ[m.vsz||2],0)||1;let x=r.x+pad;
  cells=mods.map(m=>{const w=Math.round(tot*(WT[m.t]||1)*VSZ[m.vsz||2]/sz),old=prev.find(c=>c.m.id===m.id),c={m,x,y:r.y+pad,w,h:r.h-2*pad,ix:x,iy:r.y+pad,iw:w,ih:r.h-2*pad,T:old?old.T:{}};x+=w+gap;return c})}
 else{let y=r.y+pad;cells=mods.map((m,i)=>{const h=r.ch[i],old=prev.find(c=>c.m.id===m.id),c={m,x:r.x+pad,y,w:r.w-2*pad,h,ix:r.x+pad,iy:y,iw:r.w-2*pad,ih:h,T:old?old.T:{}};y+=h+gap;return c})}
 cells.need=needOf(mods);return{cells,bar:r}}
function overlayPaint(g,W,H,cells,r,dt){const U=Math.min(W,H)/1080,op=+(S.vOp||1);g.fillStyle=`rgba(12,12,14,${(.55*op).toFixed(3)})`;g.beginPath();rrect(g,r.x,r.y,r.w,r.h,S.vInd==='onder'?14*U:0);g.fill();g.globalAlpha=op;
 for(const c of cells){g.save();g.beginPath();rrect(g,c.ix,c.iy,c.iw,c.ih,6*U);g.clip();cellPaint(c,dt,g);g.restore()}g.globalAlpha=1;vFilter(g,r.x,r.y,r.w,r.h)}
function ovSize(){const v=OV.vid;let W=v.videoWidth||1280,H=v.videoHeight||720;const k=Math.min(1,1920/Math.max(W,H));return[Math.round(W*k/2)*2,Math.round(H*k/2)*2]}
function ovBar(W,H){const port=H>W,f=OV_SZ[S.ovSz||2]*(port?.72:1),bh=Math.round(H*f),y=Math.round(clamp(S.ovY??1,0,1)*(H-bh));return{x:0,y,w:W,h:bh}}
function ovLayout(W,H){const mods=vSelMods(),key=W+'x'+H+'|'+S.ovY+'|'+S.ovX+'|'+S.ovSz+'|'+S.vInd+'|'+mods.map(m=>m.id+':'+m.vsz).join(',');if(key===OV.key)return;OV.key=key;const L=overlayLayout(W,H,mods,{y:S.ovY,x:S.ovX,sz:S.ovSz},OV.cells);OV.cells=L.cells;OV.bar=L.bar;return;
 const U=Math.min(W,H)/1080,pad=Math.round(14*U),gap=Math.round(8*U),tot=r.w-2*pad-gap*Math.max(0,mods.length-1),sz=mods.reduce((s,m)=>s+(WT[m.t]||1)*VSZ[m.vsz||2],0)||1;let x=pad;
 OV.cells=mods.map(m=>{const w=Math.round(tot*(WT[m.t]||1)*VSZ[m.vsz||2]/sz),old=OV.cells.find(c=>c.m.id===m.id),c={m,x,y:r.y+pad,w,h:r.h-2*pad,ix:x,iy:r.y+pad,iw:w,ih:r.h-2*pad,T:old?old.T:{}};x+=w+gap;return c});OV.cells.need=needOf(mods);OV.bar=r}
function ovDraw(g,W,H,src){const rot=src===OV.vid?0:(OV.dm?OV.dm.rot:0);if(!rot){g.drawImage(src,0,0,W,H);return}g.save();g.translate(W/2,H/2);g.rotate(rot*Math.PI/180);const sw=rot%180?H:W,sh=rot%180?W:H;g.drawImage(src,-sw/2,-sh/2,sw,sh);g.restore()}
function ovCompose(g,W,H,dt,src){ovDraw(g,W,H,src||OV.vid);ovLayout(W,H);overlayPaint(g,W,H,OV.cells,OV.bar,dt)}
function ovSeek(t){const v=OV.vid;return new Promise(res=>{let done=false;const fin=()=>{if(done)return;done=true;v.removeEventListener('seeked',fin);res()};v.addEventListener('seeked',fin);v.currentTime=Math.max(0,Math.min(t,(v.duration||0)-.01));setTimeout(fin,1500)})}
function ovAnaAt(t){/* meters even laten inlopen tot moment t */const A=OV.A,sr0=E.sr;E.sr=OV.buf.sampleRate;resetMeters();for(const c of OV.cells)c.T={};E.off=true;E.active=true;const fps=30,t0=Math.max(0,t-3);for(let q=t0;q<=t;q+=1/fps){E.offT=q;A.frame(q,1/fps,OV.cells.need)}E.sr=sr0;return 1/fps}
async function ovPreview(){if(!OV.vid||!OV.A||OV.busy)return;const v=OV.vid,t=(+$('ovT').value/1000)*(v.duration||0);await ovSeek(t);const[W,H]=ovSize(),cv=$('ovCv');if(cv.width!==W||cv.height!==H){cv.width=W;cv.height=H;OV.key=''}ovLayout(W,H);
 const dt=ovAnaAt(t),sr0=E.sr;E.sr=OV.buf.sampleRate;ovCompose(cv.getContext('2d'),W,H,dt);E.sr=sr0;E.off=false;E.active=false;ovClean();ovUi()}
function ovClean(){/* voorvertoning mag de live balk niet vervuilen */resetMeters();for(const k in FD)if(FD[k]&&FD[k].fill)FD[k].fill(-200);for(const k in SC)if(SC[k]&&SC[k].fill)SC[k].fill(0);for(const k in TD)if(TD[k]&&TD[k].fill)TD[k].fill(0)}
function ovUi(){$$('#ovPos button').forEach(b=>b.setAttribute('aria-pressed',Math.abs((S.ovY??1)-(+b.dataset.y))<.01));$$('#ovSz button').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.z===(S.ovSz||2)));
 $('ovGo').textContent=OV.busy?'Stoppen':'Video maken';$('ovGo').classList.toggle('rec',OV.busy);['ovPick','ovT'].forEach(id=>$(id).disabled=OV.busy)}
async function ovOpen(f){if(!f)return;if(OV.busy)return;OV.file=f;$('ovName').textContent=f.name;$('ovStat').textContent='Video en geluid inlezen…';await ensureCtx();
 if(OV.vid&&OV.vid.src)URL.revokeObjectURL(OV.vid.src);const v=OV.vid=document.createElement('video');v.muted=true;v.playsInline=true;v.preload='auto';v.src=URL.createObjectURL(f);
 try{await new Promise((res,rej)=>{v.onloadeddata=res;v.onerror=()=>rej(new Error('Deze video kan niet worden afgespeeld'));setTimeout(()=>rej(new Error('Video laden duurt te lang')),20000)})}catch(e){$('ovStat').textContent=e.message;return}
 let ab=null;try{ab=await f.arrayBuffer()}catch(e){}OV.dm=ab?await ovDemux(ab):null;try{OV.buf=ab?await E.ctx.decodeAudioData(ab.slice(0)):null}catch(e){OV.buf=null}
 if(!OV.buf){$('ovStat').textContent='Deze video heeft geen geluid dat Peilbalk kan lezen.';$('ovBox').hidden=true;return}
 const b=OV.buf;OV.A=offAna({L:b.getChannelData(0),R:b.numberOfChannels>1?b.getChannelData(1):b.getChannelData(0),sr:b.sampleRate});OV.key='';
 $('ovBox').hidden=false;$('ovStat').textContent=fmtT(v.duration)+' · '+v.videoWidth+'×'+v.videoHeight;await ovPreview()}
async function ovMake(){if(OV.busy){OV.cancel=true;return}if(!OV.vid||!OV.A)return;if(!vSelMods().length){toast('Kies minstens één module bij Modules in beeld');return}
 if(!FAST){toast('Deze browser kan hier geen video maken. Gebruik Chrome of de Android-app.',7000);return}
 const v=OV.vid,[W,H]=ovSize(),buf=OV.buf,sr=buf.sampleRate,vc=await pickVideo(W,H,W*H>1.5e6?9e6:5e6),ac=await pickAudio(sr);if(!vc||!ac){toast('Video maken wordt hier niet ondersteund',6000);return}
 const fps=30,cv=mkCanvas(W,H),g=cv.getContext('2d');OV.key='';ovLayout(W,H);OV.busy=true;OV.cancel=false;ovUi();takeStop();stopTrack(true);let err=null;
 const mux=new Mp4Muxer.Muxer({target:new Mp4Muxer.ArrayBufferTarget(),video:{codec:vc.m,width:W,height:H,frameRate:fps},audio:{codec:ac.m,numberOfChannels:2,sampleRate:ac.rate},fastStart:'in-memory',firstTimestampBehavior:'offset'});
 const venc=new VideoEncoder({output:(c,m)=>mux.addVideoChunk(c,m),error:e=>err=e});venc.configure(vc.c);
 try{for(const[d,type,ts,dur,meta] of await encAudio(buf,ac))mux.addAudioChunk(new EncodedAudioChunk({type,timestamp:ts,duration:dur,data:d}),meta)}catch(e){err=e}
 const sr0=E.sr;E.sr=sr;resetMeters();for(const c of OV.cells)c.T={};E.off=true;E.active=true;E.offT=0;
 const n=Math.max(1,Math.floor(v.duration*fps)),t0=performance.now();let tick=t0,lastT=-1;
 const dm=OV.dm;let dec=null,q=[],si=0,flushed=false,done=false,cur=null;
 if(dm){try{dec=new VideoDecoder({output:f=>q.push(f),error:e=>{err=e}});dec.configure(dm.cfg)}catch(e){dec=null}}
 const feed=()=>{if(!dec)return;const S=dm.samples;while(si<S.length&&dec.decodeQueueSize<12&&q.length<8){const x=S[si++];dec.decode(new EncodedVideoChunk({type:x.is_sync?'key':'delta',timestamp:Math.round((x.cts-dm.t0)*1e6/dm.ts),duration:Math.round(x.duration*1e6/dm.ts),data:x.data}))}if(si>=S.length&&!flushed){flushed=true;dec.flush().then(()=>done=true,()=>done=true)}};
 const nextFrame=async tUs=>{for(let guard=0;guard<4000;guard++){feed();while(q.length&&q[0].timestamp<=tUs+500){if(cur)cur.close();cur=q.shift()}if(q.length||done||err)break;if(cur&&cur.timestamp>=tUs-2e5&&dec.decodeQueueSize===0&&si>=dm.samples.length)break;await new Promise(r=>setTimeout(r,0))}if(!cur&&q.length)cur=q.shift();return cur};
 /* zonder decoder: met requestVideoFrameCallback stap voor stap afspelen, anders zoeken per frame */
 const step=!dec&&!!v.requestVideoFrameCallback;
 if(step){v.currentTime=0;await ovSeek(0)}
 for(let i=0;i<n&&!OV.cancel&&!err;i++){const t=i/fps;
  let src=v;if(dec){src=await nextFrame(Math.round(t*1e6));if(!src)break}
  else if(step){if(v.currentTime+1e-3<t||i===0){if(i>0){await new Promise(res=>{let ok=false;const cb=(now,md)=>{if(md.mediaTime+1e-3>=t||v.ended){ok=true;v.pause();res()}else v.requestVideoFrameCallback(cb)};v.requestVideoFrameCallback(cb);v.play().catch(()=>{});setTimeout(()=>{if(!ok){v.pause();res()}},3000)})}}}
  else await ovSeek(t);
  E.offT=t+1/fps;OV.A.frame(t+1/fps,1/fps,OV.cells.need);ovCompose(g,W,H,1/fps,src);
  const fr=new VideoFrame(cv,{timestamp:Math.round(i*1e6/fps),duration:Math.round(1e6/fps)});venc.encode(fr,{keyFrame:i%(fps*2)===0});fr.close();
  if(performance.now()-tick>250){tick=performance.now();const p=i/n,el=(tick-t0)/1000;$('ovStat').textContent=`Video maken… ${Math.round(p*100)}%`+(p>.03?` · nog ${fmtT(el/p-el)}`:'')}
  if(venc.encodeQueueSize>16)do{await new Promise(r=>setTimeout(r,0))}while(venc.encodeQueueSize>16)}
 v.pause();if(cur)cur.close();for(const f of q)f.close();q=[];if(dec)try{dec.close()}catch(e){}E.off=false;E.active=false;E.sr=sr0;
 if(OV.cancel||err){try{venc.close()}catch(e){}OV.busy=false;ovUi();$('ovStat').textContent=err?'Mislukt: '+(err.message||err):'Gestopt';return}
 try{await venc.flush();mux.finalize();const nm=(OV.file.name.replace(/\.[^.]+$/,'').replace(/[^\p{L}\p{N} ._-]/gu,'').trim()||'Video')+' - Peilbalk.mp4';
  $('ovStat').textContent='Klaar in '+Math.round((performance.now()-t0)/1000)+' s';addOut(new Blob([mux.target.buffer],{type:'video/mp4'}),nm,'video')}catch(e){$('ovStat').textContent='Mislukt: '+(e.message||e)}
 try{venc.close()}catch(e){}OV.busy=false;ovUi();ovPreview()}
(function(){$('ovPick').onclick=()=>$('fOwn').click();$('fOwn').onchange=e=>{const f=e.target.files[0];e.target.value='';ovOpen(f)};$('ovGo').onclick=ovMake;
 let tq=0;$('ovT').oninput=()=>{clearTimeout(tq);tq=setTimeout(ovPreview,60)};
 $$('#ovPos button').forEach(b=>b.onclick=()=>{S.ovY=+b.dataset.y;save();OV.key='';ovPreview()});$$('#ovSz button').forEach(b=>b.onclick=()=>{S.ovSz=+b.dataset.z;save();OV.key='';ovPreview()});
 const cv=$('ovCv'),pos=e=>{const rc=cv.getBoundingClientRect(),s=Math.min(rc.width/cv.width,rc.height/cv.height),oy=rc.top+(rc.height-cv.height*s)/2;return(e.clientY-oy)/s};
 const posX=e=>{const rc=cv.getBoundingClientRect(),s=Math.min(rc.width/cv.width,rc.height/cv.height),ox=rc.left+(rc.width-cv.width*s)/2;return(e.clientX-ox)/s};
 cv.onpointerdown=e=>{if(!OV.bar||OV.busy)return;const y=pos(e),x=posX(e),b=OV.bar;if(y>=b.y-30&&y<=b.y+b.h+30&&x>=b.x-30&&x<=b.x+b.w+30){OV.drag=true;OV.off=y-b.y;OV.offX=x-b.x;cv.setPointerCapture(e.pointerId)}};
 let mq=0;cv.onpointermove=e=>{if(!OV.drag)return;const y=pos(e);S.ovY=clamp((y-OV.off)/Math.max(1,cv.height-OV.bar.h),0,1);if(S.vInd==='onder')S.ovX=clamp((posX(e)-OV.offX)/Math.max(1,cv.width-OV.bar.w),0,1);OV.key='';const g=cv.getContext('2d');ovLayout(cv.width,cv.height);
  if(!mq)mq=requestAnimationFrame(()=>{mq=0;const sr0=E.sr;E.sr=OV.buf.sampleRate;E.off=true;E.active=true;g.drawImage(OV.vid,0,0,cv.width,cv.height);overlayPaint(g,cv.width,cv.height,OV.cells,OV.bar,0);E.off=false;E.active=false;E.sr=sr0})};
 cv.onpointerup=cv.onpointercancel=()=>{if(OV.drag){OV.drag=false;save();ovPreview()}}})();
