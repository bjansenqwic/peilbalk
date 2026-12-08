let ctxP=null;
function ensureCtx(){if(!ctxP)ctxP=initCtx();return ctxP.then(()=>Promise.race([E.ctx.resume().catch(()=>{}),new Promise(r=>setTimeout(r,400))]))}

/* analyse-graaf: analysers + meter-worklet; ook gebruikt voor snel (offline) video maken */
function anaGraph(ctx,inp,sp,mkNode,pull){const N={};const G=(v=1)=>{const x=ctx.createGain();x.gain.value=v;return x};const z=G(0);z.connect(ctx.destination);
 const A=n=>{const a=ctx.createAnalyser();a.fftSize=n;a.minDecibels=-140;a.maxDecibels=0;a.smoothingTimeConstant=0;if(pull)a.connect(z);return a};
 N.aL=A(8192);N.aR=A(8192);N.aM=A(8192);N.aS=A(8192);N.aSc=A(32768);N.aLo=A(32768);N.aMi=A(32768);N.aHi=A(32768);
 for(const k of ['aL','aR','aM','aS'])N[k].smoothingTimeConstant=S.sm;
 sp.connect(N.aL,0);sp.connect(N.aR,1);
 const m1=()=>{const x=G();x.channelCount=1;x.channelCountMode='explicit';return x};
 const mid=m1(),side=m1(),a=G(.5),b=G(.5),c=G(.5),d=G(-.5);sp.connect(a,0);sp.connect(b,1);sp.connect(c,0);sp.connect(d,1);a.connect(mid);b.connect(mid);c.connect(side);d.connect(side);
 mid.connect(N.aM);side.connect(N.aS);mid.connect(N.aSc);
 const BQ=(t,f)=>{const q=ctx.createBiquadFilter();q.type=t;q.frequency.value=f;return q};
 const lo=BQ('lowpass',250),h1=BQ('highpass',250),l2=BQ('lowpass',4000),hi=BQ('highpass',4000);
 mid.connect(lo);lo.connect(N.aLo);mid.connect(h1);h1.connect(l2);l2.connect(N.aMi);mid.connect(hi);hi.connect(N.aHi);
 N.wk=mkNode('pbm',{numberOfInputs:1,numberOfOutputs:1,outputChannelCount:[1],channelCount:2,channelCountMode:'explicit'});inp.connect(N.wk);N.wk.connect(z);
 return N}
async function addWorklet(ctx){if(location.hash==='#noworklet'||!ctx.audioWorklet)return false;try{await ctx.audioWorklet.addModule(URL.createObjectURL(new Blob([WK],{type:'text/javascript'})));return true}catch(e){try{await ctx.audioWorklet.addModule('data:text/javascript;charset=utf-8,'+encodeURIComponent(WK));return true}catch(e2){return false}}}
async function initCtx(){const ctx=E.ctx=new (window.AudioContext||window.webkitAudioContext)({latencyHint:'interactive'});E.sr=ctx.sampleRate;
 let wkOK=await addWorklet(ctx);
 E.shim=!wkOK;const mkNode=(name,opts)=>wkOK?new AudioWorkletNode(ctx,name,opts):shimNode(ctx,name);
 const G=(v=1)=>{const x=ctx.createGain();x.gain.value=v;return x};
 const inp=E.inp=G();inp.channelCount=2;inp.channelCountMode='explicit';inp.channelInterpretation='speakers';
 const sp=ctx.createChannelSplitter(2);inp.connect(sp);
 Object.assign(E,anaGraph(ctx,inp,sp,mkNode,false));E.wk.port.onmessage=e=>onBlock(e.data);
 E.mx=[G(1),G(0),G(0),G(1)];const mg=ctx.createChannelMerger(2);sp.connect(E.mx[0],0);sp.connect(E.mx[1],1);sp.connect(E.mx[2],0);sp.connect(E.mx[3],1);
 E.mx[0].connect(mg,0,0);E.mx[1].connect(mg,0,0);E.mx[2].connect(mg,0,1);E.mx[3].connect(mg,0,1);
 E.mon=G(1);E.sHP=ctx.createBiquadFilter();E.sHP.type='highpass';E.sLP=ctx.createBiquadFilter();E.sLP.type='lowpass';mg.connect(E.sHP);E.sHP.connect(E.sLP);E.sLP.connect(E.mon);E.mon.connect(ctx.destination);setSolo(E.solo);
 E.recDest=ctx.createMediaStreamDestination();inp.connect(E.recDest);
 E.abG=G(1);E.abG.connect(inp);
 E.tape=mkNode('pbtape',{numberOfInputs:1,numberOfOutputs:1,outputChannelCount:[2],channelCount:2,channelCountMode:'explicit'});E.tape.connect(inp);
 setMono(E.mono);applySm();setStream();resetMeters()}
function applySm(){if(!E.ctx)return;for(const a of [E.aL,E.aR,E.aM,E.aS])a.smoothingTimeConstant=S.sm}
function setMono(on){E.mono=on;if(E.mx){const v=on?[.5,.5,.5,.5]:[1,0,0,1];E.mx.forEach((x,i)=>x.gain.value=v[i])}const b=$('mono');b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)}
function setMon(){if(!E.mon)return;let v=E.kind==='track'||E.kind==='take'?1:E.kind==='in'?(S.monIn?1:0):0;if(V.on&&V.kind==='track'&&!$('vMon').checked)v=0;E.mon.gain.value=v}
function setStream(){if(E.wk)E.wk.port.postMessage({stream:LAY.some(m=>m.t==='rec')||RC.on})}


/* reserve: zelfde verwerking via ScriptProcessor als AudioWorklet geblokkeerd is */
function shimNode(ctx,name){const reg={};let node;
 class AWP{constructor(){this.port={onmessage:null,postMessage:m=>{if(node.port.onmessage)node.port.onmessage({data:m})}}}}
 new Function('AudioWorkletProcessor','registerProcessor','sampleRate',WK)(AWP,(n,c)=>reg[n]=c,ctx.sampleRate);
 node=ctx.createScriptProcessor(1024,2,2);node.channelCount=2;node.channelCountMode='explicit';const proc=new reg[name]();
 node.port={onmessage:null,postMessage:m=>{if(proc.port.onmessage)proc.port.onmessage({data:m})}};
 node.onaudioprocess=e=>{const ib=e.inputBuffer,ob=e.outputBuffer,iL=ib.getChannelData(0),iR=ib.numberOfChannels>1?ib.getChannelData(1):iL,oL=ob.getChannelData(0),oR=ob.numberOfChannels>1?ob.getChannelData(1):oL;
  for(let o=0;o<iL.length;o+=128)proc.process([[iL.subarray(o,o+128),iR.subarray(o,o+128)]],[[oL.subarray(o,o+128),oR.subarray(o,o+128)]])};
 if(name==='pbm'){const z=ctx.createGain();z.gain.value=0;node.connect(z);z.connect(ctx.destination)}return node}
try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch(e){}
document.addEventListener('pointerdown',()=>{if(E.ctx&&E.ctx.state!=='running')E.ctx.resume()},true);
/* --- track --- */
const curBuf=()=>E.ab==='B'&&E.ref?E.ref.buf:E.track&&E.track.buf;
const _tdur=()=>{const b=curBuf();return b?b.duration:0};E.durFn=_tdur;
E.posFn=_tpos;function _tpos(){if(!E.playing)return E.offset;const d=tdur();let t=E.ctx.currentTime-E.startT;if(t<0)return 0;return E.loop&&!E.once?t%d:Math.min(t,d)}
function stopTrack(keep){if(E.src){if(keep&&E.playing)E.offset=tpos();E.src.onended=null;try{E.src.stop()}catch(e){}E.src.disconnect();E.src=null}E.playing=false;E.once=false;uiTrack()}
async function playTrack(from,onEnd){await ensureCtx();takeStop();stopTrack();stopIn();stopTab();const b=curBuf();if(!b)return;
 E.kind='track';from=clamp(from,0,Math.max(0,b.duration-.02));const s=E.ctx.createBufferSource();s.buffer=b;E.once=!!onEnd;s.loop=E.loop&&!onEnd;s.connect(E.abG);
 E.abG.gain.value=E.ab==='B'&&S.abm&&E.ref&&E.ref.an&&E.track&&E.track.an&&isFinite(E.ref.an.lufs)&&isFinite(E.track.an.lufs)?Math.pow(10,(E.track.an.lufs-E.ref.an.lufs)/20):1;
 const at=E.ctx.currentTime+.05;s.start(at,from);E.startT=at-from;E.src=s;E.playing=true;setMon();
 s.onended=()=>{if(E.src!==s)return;E.src=null;E.playing=false;E.once=false;E.offset=0;uiTrack();onEnd&&onEnd()};uiTrack()}
function togglePlay(){if(!E.track)return;if(E.playing&&E.kind==='track')stopTrack(true);else{selectTab('track');playTrack(E.offset>=tdur()-.05?0:E.offset)}}
function seek(t){if(!E.track)return;E.offset=clamp(t,0,tdur());if(E.playing)playTrack(E.offset);else uiTrack()}
function toggleAB(){if(!E.ref||!E.track)return;const p=E.playing?tpos():E.offset;E.ab=E.ab==='A'?'B':'A';E.offset=Math.min(p,tdur()-.05);if(E.playing)playTrack(E.offset);uiTrack()}

/* --- ingang / tab --- */
async function listDevs(){try{return(await navigator.mediaDevices.enumerateDevices()).filter(x=>x.kind==='audioinput'&&x.deviceId!=='default'&&x.deviceId!=='communications')}catch(x){return[]}}
async function startIn(){await ensureCtx();takeStop();stopTrack(true);stopTab();stopIn();const id=S.dev;
 try{E.inStream=await navigator.mediaDevices.getUserMedia({audio:{deviceId:id?{exact:id}:undefined,echoCancellation:false,noiseSuppression:false,autoGainControl:false,channelCount:{ideal:2}}})}
 catch(e){if(id){S.dev='';save();return startIn()}toast(window.claude?'In de online versie op claude.ai is de microfoon geblokkeerd. Open Peilbalk.html op je computer of zet hem op een eigen https-site.':'Geen toegang tot de microfoon of het apparaat. Sta microfoontoegang toe (slotje in de adresbalk).',8000);uiIn();return}
 E.inNode=E.ctx.createMediaStreamSource(E.inStream);E.inNode.connect(E.inp);E.kind='in';setMon();resetMeters();uiIn();E.inStream.getAudioTracks()[0].onended=()=>stopIn()}
function stopIn(){if(E.inNode){E.inNode.disconnect();E.inNode=null}if(E.inStream){E.inStream.getTracks().forEach(t=>t.stop());E.inStream=null}uiIn()}
async function startTab(){if(NATIVE)return startNative();await ensureCtx();
 if(!navigator.mediaDevices||!navigator.mediaDevices.getDisplayMedia){toast('Intern geluid opnemen kan alleen in Chrome of Edge op een computer. Op telefoons staat de browser dit niet toe.',7000);return}
 let st;try{st=await navigator.mediaDevices.getDisplayMedia({video:true,audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false},systemAudio:'include',windowAudio:'system',restrictOwnAudio:true,selfBrowserSurface:'exclude'})}catch(e){return}
 if(!st.getAudioTracks().length){st.getTracks().forEach(t=>t.stop());toast('Er kwam geen geluid mee. Kies opnieuw en zet het delen van audio aan (tabaudio, vensteraudio of systeemaudio).',7000);return}
 takeStop();stopTrack(true);stopIn();stopTab();E.tabStream=st;E.tabNode=E.ctx.createMediaStreamSource(new MediaStream(st.getAudioTracks()));E.tabNode.connect(E.inp);E.kind='tab';setMon();resetMeters();
 st.getAudioTracks()[0].onended=()=>stopTab();uiTab()}
function stopTab(){if(NATIVE)stopNative();if(E.tabNode){E.tabNode.disconnect();E.tabNode=null}if(E.tabStream){E.tabStream.getTracks().forEach(t=>t.stop());E.tabStream=null}uiTab()}

async function loadFile(f,isRef){if(!f)return;if(!isRef&&/^video\//.test(f.type||'')&&typeof ovRemember==='function')ovRemember(f);await ensureCtx();toast((isRef?'Referentie':'Track')+' inlezen: '+f.name,9000);let buf;
 try{buf=await E.ctx.decodeAudioData(await f.arrayBuffer())}catch(e){toast('Kon '+f.name+' niet lezen. Probeer wav, mp3, flac, ogg of m4a.');return}
 const o={buf,name:f.name.replace(/\.[^.]+$/,''),an:null};
 if(isRef){const wasB=E.ab==='B';E.ref=o;if(wasB&&E.playing){E.ab='A';toggleAB()}}
 else{stopTrack();E.track=o;E.offset=0;E.ab='A';o.ov=overview(buf);selectTab('track');resetMeters();if(!$('vTitle').value||$('vTitle').dataset.auto){$('vTitle').value=o.name;$('vTitle').dataset.auto='1'}}
 uiTrack();if(!isRef){const L=buf.getChannelData(0),R=buf.numberOfChannels>1?buf.getChannelData(1):L;o.wf=await computeWF(L,R,buf.sampleRate)}o.an=await analyze(buf,isRef);uiTrack();
 toast((isRef?'Referentie':'Track')+' geanalyseerd: '+f1(o.an.lufs)+' LUFS geïntegreerd, piek '+f1(o.an.pk)+' dBFS')}

function setSolo(b){E.solo=b||null;if(!E.sHP)return;const ny=E.ctx.sampleRate/2-100,R={lo:[10,200],mid:[200,2000],hi:[2000,8000],air:[8000,ny]}[E.solo]||[10,ny];E.sHP.frequency.value=R[0];E.sLP.frequency.value=Math.min(R[1],ny)}
