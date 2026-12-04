/* ===== basis ===== */
const $=id=>document.getElementById(id),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
const pdb=p=>10*Math.log10(p+1e-20),adb=a=>20*Math.log10(a+1e-12),lufs=p=>-0.691+pdb(p);
const fmtT=s=>{s=Math.max(0,s||0);return Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0')};
const f1=(v,d=1)=>!isFinite(v)?'—':v.toFixed(d).replace('-','−');
const NOTES=['C','C♯','D','D♯','E','F','F♯','G','G♯','A','A♯','B'];
const midiOf=f=>12*Math.log2(f/440)+69,fOfMidi=m=>440*Math.pow(2,(m-69)/12),nName=m=>NOTES[(m%12+12)%12]+(Math.floor(m/12)-1);
const stamp=()=>{const d=new Date();return d.getHours()+'.'+String(d.getMinutes()).padStart(2,'0')+'.'+String(d.getSeconds()).padStart(2,'0')};
let toastT;const toast=(t,ms=3800)=>{const e=$('toast');e.textContent=t;e.classList.add('show');clearTimeout(toastT);toastT=setTimeout(()=>e.classList.remove('show'),ms)};
const sleep0=()=>new Promise(r=>setTimeout(r));

const DEF={th:'nacht',acc:'',z:1,fps:60,view:'rows',barH:300,sm:.6,tgt:-14,tp:-1,abm:1,lay:null};
let S=Object.assign({},DEF);try{Object.assign(S,JSON.parse(localStorage.getItem('pb.s')||'{}'))}catch(e){}
let UP={};try{UP=JSON.parse(localStorage.getItem('pb.p')||'{}')}catch(e){}
let LAY=[],uid=0,saveT;
const save=()=>{clearTimeout(saveT);saveT=setTimeout(()=>{try{S.lay=LAY.map(m=>({t:m.t,w:m.w,s:m.s}));localStorage.setItem('pb.s',JSON.stringify(S));localStorage.setItem('pb.p',JSON.stringify(UP))}catch(e){}},300)};

const TAPE_SRC=`
class TapeCore{constructor(sr){this.sr=sr;this.N=1<<Math.ceil(Math.log2(sr*.12));this.b=[new Float32Array(this.N),new Float32Array(this.N)];this.w=0;this.t=0;this.walk=0;this.lp=[0,0];this.hn=[0,0];this.p={wow:0,flutter:0,sat:0,hiss:0,age:0};this.seed=987654321}
rnd(){this.seed=(Math.imul(this.seed,1664525)+1013904223)>>>0;return this.seed/4294967296*2-1}
process(L,R,oL,oR,n){const p=this.p,sr=this.sr,N=this.N,m=N-1,bL=this.b[0],bR=this.b[1],TW=2*Math.PI;
 if(!(p.wow||p.flutter||p.sat||p.hiss||p.age)){for(let i=0;i<n;i++){oL[i]=L[i];oR[i]=R[i]}return}
 const base=sr*.008,wd=p.wow*sr*.0022,fd=p.flutter*sr*.00025,drive=1+p.sat*5,td=Math.tanh(drive),asym=.08*p.sat,dc=Math.tanh(asym)/td,comp=1/(1+p.sat*.3),
 fc=Math.min(19000-p.age*14000,sr*.45),lpk=1-Math.exp(-TW*fc/sr),hg=p.hiss>0?Math.pow(10,(-80+p.hiss*44)/20):0,dt=1/sr;
 for(let i=0;i<n;i++){const w=this.w;bL[w]=L[i];bR[w]=R[i];this.t+=dt;if((w&63)===0)this.walk=this.walk*.995+this.rnd()*.015;const t=this.t;
  const wow=Math.sin(TW*.55*t)*.7+Math.sin(TW*.23*t+1.3)*.3+this.walk,fl=Math.sin(TW*6.7*t)+.5*Math.sin(TW*11.3*t+.7);
  let rp=w-(base+wd*wow+fd*fl);while(rp<0)rp+=N;const i0=Math.floor(rp),fr=rp-i0,a=i0&m,b=(i0+1)&m;
  let l=bL[a]+(bL[b]-bL[a])*fr,r=bR[a]+(bR[b]-bR[a])*fr;
  if(p.sat>0){l=(Math.tanh(drive*l+asym)/td-dc)*comp;r=(Math.tanh(drive*r+asym)/td-dc)*comp}
  this.lp[0]+=(l-this.lp[0])*lpk;this.lp[1]+=(r-this.lp[1])*lpk;l=this.lp[0];r=this.lp[1];
  if(hg){const x=this.rnd(),y=this.rnd();l+=(x-this.hn[0]*.6)*hg;r+=(y-this.hn[1]*.6)*hg;this.hn[0]=x;this.hn[1]=y}
  oL[i]=l;oR[i]=r;this.w=(w+1)&m}}}
`;
const TapeCore=new Function(TAPE_SRC+';return TapeCore')();
/* ===== worklet: K-weighting, true peak, stereo per band, ruwe audio ===== */
const WK=`
class P extends AudioWorkletProcessor{
constructor(){super();const fs=sampleRate;this.N=Math.round(fs*.1);this.c=0;this.stream=false;
const F=(b0,b1,b2,a1,a2)=>({b0,b1,b2,a1,a2,z1:0,z2:0});
const kw=()=>{let K=Math.tan(Math.PI*1681.974450955533/fs),Vh=Math.pow(10,3.999843853973347/20),Vb=Math.pow(Vh,.4996667741545416),Q=.7071752369554196,a=1+K/Q+K*K;const s1=F((Vh+Vb*K/Q+K*K)/a,2*(K*K-Vh)/a,(Vh-Vb*K/Q+K*K)/a,2*(K*K-1)/a,(1-K/Q+K*K)/a);K=Math.tan(Math.PI*38.13547087602444/fs);Q=.5003270373238773;a=1+K/Q+K*K;return[s1,F(1,-2,1,2*(K*K-1)/a,(1-K/Q+K*K)/a)]};
const rb=(hp,f)=>{const w=2*Math.PI*Math.min(f,fs*.45)/fs,c=Math.cos(w),al=Math.sin(w)/(2*Math.SQRT1_2),a=1+al;return hp?F((1+c)/2/a,-(1+c)/a,(1+c)/2/a,-2*c/a,(1-al)/a):F((1-c)/2/a,(1-c)/a,(1-c)/2/a,-2*c/a,(1-al)/a)};
const bands=()=>[[rb(0,200)],[rb(1,200),rb(0,2000)],[rb(1,2000),rb(0,8000)],[rb(1,8000)]];
this.k=[kw(),kw()];this.b=[bands(),bands()];
this.t=[new Float32Array(128),new Float32Array(128),new Float32Array(128)];
this.ks=[0,0];this.rs=[0,0];this.pk=[0,0];this.tp=[0,0];this.bs=new Float64Array(15);
this.h=[new Float32Array(12),new Float32Array(12)];this.hp=[0,0];
const C=[];for(let p=1;p<4;p++){const f=p/4,r=[];let s=0;for(let j=0;j<12;j++){const d=6-j-f,x=Math.PI*d,v=(Math.abs(d)<1e-9?1:Math.sin(x)/x)*(.5+.5*Math.cos(Math.PI*d/6));r.push(v);s+=v}C.push(r.map(v=>v/s))}this.C=C;
this.rl=new Float32Array(this.N+256);this.rr=new Float32Array(this.N+256);this.rn=0;
this.port.onmessage=e=>{if('stream' in e.data)this.stream=!!e.data.stream}}
run(f,x,y,n){let z1=f.z1,z2=f.z2;const b0=f.b0,b1=f.b1,b2=f.b2,a1=f.a1,a2=f.a2;for(let i=0;i<n;i++){const v=x[i],o=b0*v+z1;z1=b1*v-a1*o+z2;z2=b2*v-a2*o;y[i]=o}f.z1=z1;f.z2=z2}
process(ins){const inp=ins[0];if(!inp||!inp.length)return true;const L=inp[0],R=inp[1]||inp[0],n=L.length,ch=[L,R],t=this.t,C=this.C;
for(let c=0;c<2;c++){const x=ch[c],y=t[0];this.run(this.k[c][0],x,y,n);this.run(this.k[c][1],y,y,n);let ks=0,rs=0,pk=this.pk[c],tp=this.tp[c],hp=this.hp[c];const h=this.h[c];
 for(let i=0;i<n;i++){const v=x[i];ks+=y[i]*y[i];rs+=v*v;const a=v<0?-v:v;if(a>pk)pk=a;hp=hp===11?0:hp+1;h[hp]=v;
  for(let p=0;p<3;p++){const cf=C[p];let s=0;for(let j=0;j<12;j++){let q=hp-j;if(q<0)q+=12;s+=cf[j]*h[q]}if(s<0)s=-s;if(s>tp)tp=s}if(a>tp)tp=a}
 this.ks[c]+=ks;this.rs[c]+=rs;this.pk[c]=pk;this.tp[c]=tp;this.hp[c]=hp}
const bs=this.bs,bl=t[1],br=t[2];
for(let i=0;i<4;i++){const cl=this.b[0][i],cr=this.b[1][i];this.run(cl[0],L,bl,n);if(cl[1])this.run(cl[1],bl,bl,n);this.run(cr[0],R,br,n);if(cr[1])this.run(cr[1],br,br,n);let ll=0,rr=0,lr=0;for(let j=0;j<n;j++){const a=bl[j],b=br[j];ll+=a*a;rr+=b*b;lr+=a*b}bs[i*3]+=ll;bs[i*3+1]+=rr;bs[i*3+2]+=lr}
{let ll=0,rr=0,lr=0;for(let j=0;j<n;j++){const a=L[j],b=R[j];ll+=a*a;rr+=b*b;lr+=a*b}bs[12]+=ll;bs[13]+=rr;bs[14]+=lr}
if(this.stream){this.rl.set(L,this.rn);this.rr.set(R,this.rn);this.rn+=n}
this.c+=n;
if(this.c>=this.N){const c=this.c,m={k:[this.ks[0]/c,this.ks[1]/c],r:[this.rs[0]/c,this.rs[1]/c],pk:this.pk.slice(),tp:this.tp.slice(),b:Array.from(bs)};
 if(this.rn){const a=this.rl.slice(0,this.rn),b=this.rr.slice(0,this.rn);m.rec=[a,b];this.rn=0;this.port.postMessage(m,[a.buffer,b.buffer])}else this.port.postMessage(m);
 this.c=0;this.ks=[0,0];this.rs=[0,0];this.pk=[0,0];this.tp=[0,0];bs.fill(0)}
return true}}
registerProcessor('pbm',P);`+TAPE_SRC+`
const ZZ=new Float32Array(128);
class TP extends AudioWorkletProcessor{constructor(){super();this.c=new TapeCore(sampleRate);this.on=false;this.port.onmessage=e=>{const d=e.data;if(d.p)Object.assign(this.c.p,d.p);if('on' in d)this.on=!!d.on}}
process(ins,outs){const o=outs[0];if(!o||!o.length)return true;const oL=o[0],oR=o[1]||o[0];if(!this.on){oL.fill(0);oR.fill(0);return true}const i=ins[0],L=i&&i[0]?i[0]:ZZ,R=i&&i[1]?i[1]:L;this.c.process(L,R,oL,oR,oL.length);return true}}
registerProcessor('pbtape',TP);`;

/* ===== engine ===== */
const actv=()=>!!(E.playing||E.inNode||E.tabNode||E.takeSrc||E.off);
const E={ctx:null,takeSrc:null,sr:48000,kind:'track',active:false,track:null,ref:null,src:null,playing:false,startT:0,offset:0,loop:false,ab:'A',inStream:null,inNode:null,tabStream:null,tabNode:null,mono:false};
const mk=()=>({M:new Float32Array(4096).fill(-140),S:new Float32Array(4096).fill(-140),L:new Float32Array(4096).fill(-140),R:new Float32Array(4096).fill(-140)});
const FD=mk(),PK=mk(),AVD=mk(),AV={M:new Float64Array(4096),S:new Float64Array(4096),L:new Float64Array(4096),R:new Float64Array(4096)};
const TD={L:new Float32Array(8192),R:new Float32Array(8192),M:new Float32Array(8192)},SC={m:new Float32Array(32768),lo:new Float32Array(32768),mi:new Float32Array(32768),hi:new Float32Array(32768)};
const VU={pl:1e-10,pr:1e-10,kl:-100,kr:-100};

let ctxP=null;
function ensureCtx(){if(!ctxP)ctxP=initCtx();return ctxP.then(()=>E.ctx.resume())}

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
 E.mon=G(1);mg.connect(E.mon);E.mon.connect(ctx.destination);
 E.recDest=ctx.createMediaStreamDestination();inp.connect(E.recDest);
 E.abG=G(1);E.abG.connect(inp);
 E.tape=mkNode('pbtape',{numberOfInputs:1,numberOfOutputs:1,outputChannelCount:[2],channelCount:2,channelCountMode:'explicit'});E.tape.connect(inp);
 setMono(E.mono);applySm();setStream();resetMeters()}
function applySm(){if(!E.ctx)return;for(const a of [E.aL,E.aR,E.aM,E.aS])a.smoothingTimeConstant=S.sm}
function setMono(on){E.mono=on;if(E.mx){const v=on?[.5,.5,.5,.5]:[1,0,0,1];E.mx.forEach((x,i)=>x.gain.value=v[i])}const b=$('mono');b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)}
function setMon(){if(!E.mon)return;let v=E.kind==='track'||E.kind==='take'?1:E.kind==='in'?($('monIn').checked?1:0):0;if(V.on&&V.kind==='track'&&!$('vMon').checked)v=0;E.mon.gain.value=v}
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
const tdur=()=>{const b=curBuf();return b?b.duration:0};
function tpos(){if(E.off)return E.offT;if(!E.playing)return E.offset;const d=tdur();let t=E.ctx.currentTime-E.startT;if(t<0)return 0;return E.loop&&!E.once?t%d:Math.min(t,d)}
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
async function listDevs(){try{const d=await navigator.mediaDevices.enumerateDevices(),sel=$('dev'),cur=sel.value;sel.innerHTML='<option value="">Standaard ingang</option>';for(const x of d.filter(x=>x.kind==='audioinput'&&x.deviceId&&x.deviceId!=='default')){const o=document.createElement('option');o.value=x.deviceId;o.textContent=x.label||'Ingang';sel.append(o)}sel.value=cur}catch(e){}}
async function startIn(){await ensureCtx();takeStop();stopTrack(true);stopTab();stopIn();const id=$('dev').value;
 try{E.inStream=await navigator.mediaDevices.getUserMedia({audio:{deviceId:id?{exact:id}:undefined,echoCancellation:false,noiseSuppression:false,autoGainControl:false,channelCount:{ideal:2}}})}
 catch(e){toast(window.claude?'In de online versie op claude.ai is de microfoon geblokkeerd. Open Peilbalk.html op je computer of zet hem op een eigen https-site.':'Geen toegang tot de ingang. Sta microfoontoegang toe (slotje in de adresbalk).',8000);uiIn();return}
 E.inNode=E.ctx.createMediaStreamSource(E.inStream);E.inNode.connect(E.inp);E.kind='in';setMon();resetMeters();uiIn();listDevs()}
function stopIn(){if(E.inNode){E.inNode.disconnect();E.inNode=null}if(E.inStream){E.inStream.getTracks().forEach(t=>t.stop());E.inStream=null}uiIn()}
async function startTab(){await ensureCtx();
 if(!navigator.mediaDevices||!navigator.mediaDevices.getDisplayMedia){toast('Intern geluid opnemen kan alleen in Chrome of Edge op een computer. Op telefoons staat de browser dit niet toe.',7000);return}
 let st;try{st=await navigator.mediaDevices.getDisplayMedia({video:true,audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false},systemAudio:'include',windowAudio:'system',restrictOwnAudio:true,selfBrowserSurface:'exclude'})}catch(e){return}
 if(!st.getAudioTracks().length){st.getTracks().forEach(t=>t.stop());toast('Er kwam geen geluid mee. Kies opnieuw en zet het delen van audio aan (tabaudio, vensteraudio of systeemaudio).',7000);return}
 takeStop();stopTrack(true);stopIn();stopTab();E.tabStream=st;E.tabNode=E.ctx.createMediaStreamSource(new MediaStream(st.getAudioTracks()));E.tabNode.connect(E.inp);E.kind='tab';setMon();resetMeters();
 st.getAudioTracks()[0].onended=()=>stopTab();uiTab()}
function stopTab(){if(E.tabNode){E.tabNode.disconnect();E.tabNode=null}if(E.tabStream){E.tabStream.getTracks().forEach(t=>t.stop());E.tabStream=null}uiTab()}

/* ===== metingen ===== */
const LM={},HI={tr:null,trm:null,live:[],livem:[]},IM={w:[0,0,0,0,0],c:[1,1,1,1,1]};
const P70=Math.pow(10,(-70+0.691)/10);
function resetMeters(){Object.assign(LM,{bl:[],mom:[],st:[],tps:[],cnt:0,m:-Infinity,s:-Infinity,i:-Infinity,lra:NaN,tpMax:-Infinity,tpS:-Infinity,spk:-Infinity,sMax:-Infinity,clip:0});
 HI.live=[];HI.livem=[];if(E.track){const n=Math.ceil(E.track.buf.duration*10)+1;HI.tr=new Float32Array(n).fill(NaN);HI.trm=new Float32Array(n).fill(NaN)}
 for(const c of 'MSLR'){PK[c].fill(-140);AV[c].fill(0);AVD[c].fill(-140)}IM.w.fill(0);IM.c.fill(1)}
function gate(arr){const a=arr.filter(p=>p>P70);if(!a.length)return -Infinity;let s=0;for(const p of a)s+=p;const rel=s/a.length*.1;let t=0,c=0;for(const p of a)if(p>rel){t+=p;c++}return c?lufs(t/c):-Infinity}
function integr(){LM.i=gate(LM.mom);const st=LM.st.filter(p=>p>P70);if(st.length>2){let s=0;for(const p of st)s+=p;const rel=s/st.length*.01,v=st.filter(p=>p>rel).map(lufs).sort((x,y)=>x-y);if(v.length>1){const q=f=>v[Math.min(v.length-1,Math.round(f*(v.length-1)))];LM.lra=q(.95)-q(.1)}}}
function onBlock(d){if(d.rec)recChunk(d.rec[0],d.rec[1]);if(!d.k||!actv())return;
 const p=d.k[0]+d.k[1];LM.bl.push(p);if(LM.bl.length>30)LM.bl.shift();LM.cnt++;const n=LM.bl.length;
 if(n>=4){const m4=(LM.bl[n-1]+LM.bl[n-2]+LM.bl[n-3]+LM.bl[n-4])/4;LM.mom.push(m4);LM.m=lufs(m4)}
 let st=0;for(const v of LM.bl)st+=v;st/=n;LM.s=lufs(st);if(n>=30){LM.sMax=Math.max(LM.sMax,LM.s);if(LM.cnt%10===0)LM.st.push(st)}
 const tp=Math.max(d.tp[0],d.tp[1]);LM.tps.push(tp);if(LM.tps.length>30)LM.tps.shift();LM.tpMax=Math.max(LM.tpMax,adb(tp));LM.tpS=adb(Math.max(...LM.tps));
 LM.spk=adb(Math.max(d.pk[0],d.pk[1]));if(LM.spk>-0.3)LM.clip=performance.now();
 if(LM.cnt%5===0)integr();
 const b=d.b;for(let i=0;i<5;i++){const ll=b[i*3],rr=b[i*3+1],lr=b[i*3+2];if(ll+rr<1e-9)continue;const mm=(ll+rr+2*lr)/4,ss=(ll+rr-2*lr)/4,w=2*ss/(mm+ss+1e-20),c=lr/Math.sqrt(ll*rr+1e-30);IM.w[i]+=(w-IM.w[i])*.3;IM.c[i]+=(c-IM.c[i])*.3}
 if(E.kind==='track'&&(E.playing||E.off)&&E.ab==='A'&&HI.tr){const sl=Math.floor(tpos()*10);if(sl<HI.tr.length){HI.tr[sl]=LM.s;HI.trm[sl]=LM.m}}
 else if(E.kind!=='track'){HI.live.push(LM.s);HI.livem.push(LM.m);if(HI.live.length>36000){HI.live.shift();HI.livem.shift()}}}
function grab(dt){const on=E.active=actv();if(!E.ctx||!on)return;
 E.aM.getFloatFrequencyData(FD.M);E.aS.getFloatFrequencyData(FD.S);E.aL.getFloatFrequencyData(FD.L);E.aR.getFloatFrequencyData(FD.R);
 E.aL.getFloatTimeDomainData(TD.L);E.aR.getFloatTimeDomainData(TD.R);E.aM.getFloatTimeDomainData(TD.M);
 E.aSc.getFloatTimeDomainData(SC.m);E.aLo.getFloatTimeDomainData(SC.lo);E.aMi.getFloatTimeDomainData(SC.mi);E.aHi.getFloatTimeDomainData(SC.hi);grabPost(dt)}
function grabPost(dt){const k=1-Math.exp(-dt/3),dec=dt*14;
 for(const c of 'MSLR'){const f=FD[c],p=PK[c],a=AV[c],ad=AVD[c];for(let i=0;i<f.length;i++){let v=f[i];if(!(v>-140))v=f[i]=-140;const q=p[i]-dec;p[i]=v>q?v:q;a[i]+=(Math.pow(10,v/10)-a[i])*k;ad[i]=pdb(a[i])}}
 let sl=0,sr=0,pl=0,pr=0;const N=TD.L.length;for(let i=N-2048;i<N;i++){const a=TD.L[i],b=TD.R[i];sl+=a*a;sr+=b*b;const x=Math.abs(a),y=Math.abs(b);if(x>pl)pl=x;if(y>pr)pr=y}
 const kv=1-Math.exp(-dt/.3);VU.pl+=(sl/2048-VU.pl)*kv;VU.pr+=(sr/2048-VU.pr)*kv;VU.kl=Math.max(adb(pl),VU.kl-dt*20);VU.kr=Math.max(adb(pr),VU.kr-dt*20)}
/* zelfde analyse als de analysers en de meter-worklet, maar direct uit een buffer: voor snel video maken */
function offAna(buf){const sr=buf.sampleRate,L=buf.getChannelData(0),R=buf.numberOfChannels>1?buf.getChannelData(1):L,n=L.length,mid=new Float32Array(n),side=new Float32Array(n);for(let i=0;i<n;i++){mid[i]=(L[i]+R[i])*.5;side[i]=(L[i]-R[i])*.5}
 const bq=(x,hp,f)=>{const w=2*Math.PI*f/sr,c=Math.cos(w),al=Math.sin(w)/(2*Math.SQRT1_2),a=1+al,b0=(hp?(1+c)/2:(1-c)/2)/a,b1=(hp?-(1+c):(1-c))/a,a1=-2*c/a,a2=(1-al)/a,o=new Float32Array(x.length);let z1=0,z2=0;for(let i=0;i<x.length;i++){const v=x[i],y=b0*v+z1;z1=b1*v-a1*y+z2;z2=b0*v-a2*y;o[i]=y}return o};
 const lo=bq(mid,0,250),mi=bq(bq(mid,1,250),0,4000),hi=bq(mid,1,4000);
 const reg={};class AWP{constructor(){this.port={onmessage:null,postMessage:m=>onBlock(m)}}}new Function('AudioWorkletProcessor','registerProcessor','sampleRate',WK)(AWP,(k,c)=>reg[k]=c,sr);const proc=new reg.pbm();
 const NF=8192,win=new Float32Array(NF);for(let i=0;i<NF;i++)win[i]=.42-.5*Math.cos(2*Math.PI*i/NF)+.08*Math.cos(4*Math.PI*i/NF);
 const re=new Float64Array(NF),im=new Float64Array(NF),sm={M:new Float64Array(NF/2),S:new Float64Array(NF/2),L:new Float64Array(NF/2),R:new Float64Array(NF/2)},src={M:mid,S:side,L,R};let pos=0;
 const cp=(dst,x,end)=>{const m=dst.length,o=end-m;for(let i=0;i<m;i++){const j=o+i;dst[i]=j>=0&&j<n?x[j]:0}};
 return{frame(t,dt){const end=Math.min(n,Math.round(t*sr));while(pos+128<=end){proc.process([[L.subarray(pos,pos+128),R.subarray(pos,pos+128)]]);pos+=128}
  const tau=S.sm;for(const c of 'MSLR'){const x=src[c],s=sm[c],f=FD[c],o=end-NF;for(let i=0;i<NF;i++){const j=o+i;re[i]=j>=0?x[j]*win[i]:0;im[i]=0}fft(re,im);for(let k=0;k<NF/2;k++){const m=Math.sqrt(re[k]*re[k]+im[k]*im[k])/NF;s[k]=tau*s[k]+(1-tau)*m;f[k]=Math.max(-140,20*Math.log10(s[k]+1e-12))}}
  cp(TD.L,L,end);cp(TD.R,R,end);cp(TD.M,mid,end);cp(SC.m,mid,end);cp(SC.lo,lo,end);cp(SC.mi,mi,end);cp(SC.hi,hi,end);grabPost(dt)}}}

/* ===== offline analyse (track en referentie) ===== */
function kwF(fs){const F=(b0,b1,b2,a1,a2)=>({b0,b1,b2,a1,a2,z1:0,z2:0});let K=Math.tan(Math.PI*1681.974450955533/fs),Vh=Math.pow(10,3.999843853973347/20),Vb=Math.pow(Vh,.4996667741545416),Q=.7071752369554196,a=1+K/Q+K*K;const s1=F((Vh+Vb*K/Q+K*K)/a,2*(K*K-Vh)/a,(Vh-Vb*K/Q+K*K)/a,2*(K*K-1)/a,(1-K/Q+K*K)/a);K=Math.tan(Math.PI*38.13547087602444/fs);Q=.5003270373238773;a=1+K/Q+K*K;return[s1,F(1,-2,1,2*(K*K-1)/a,(1-K/Q+K*K)/a)]}
function bandF(fs){const F=(b0,b1,b2,a1,a2)=>({b0,b1,b2,a1,a2,z1:0,z2:0});const rb=(hp,f)=>{const w=2*Math.PI*Math.min(f,fs*.45)/fs,c=Math.cos(w),al=Math.sin(w)/(2*Math.SQRT1_2),a=1+al;return hp?F((1+c)/2/a,-(1+c)/a,(1+c)/2/a,-2*c/a,(1-al)/a):F((1-c)/2/a,(1-c)/a,(1-c)/2/a,-2*c/a,(1-al)/a)};return[[rb(0,200)],[rb(1,200),rb(0,2000)],[rb(1,2000),rb(0,8000)],[rb(1,8000)]]}
function fft(re,im){const n=re.length;for(let i=1,j=0;i<n;i++){let bit=n>>1;for(;j&bit;bit>>=1)j^=bit;j^=bit;if(i<j){let t=re[i];re[i]=re[j];re[j]=t;t=im[i];im[i]=im[j];im[j]=t}}
 for(let len=2;len<=n;len<<=1){const ang=-2*Math.PI/len,wr=Math.cos(ang),wi=Math.sin(ang),h=len>>1;for(let i=0;i<n;i+=len){let cr=1,ci=0;for(let j=0;j<h;j++){const a=i+j,b=a+h,xr=re[b]*cr-im[b]*ci,xi=re[b]*ci+im[b]*cr;re[b]=re[a]-xr;im[b]=im[a]-xi;re[a]+=xr;im[a]+=xi;const t=cr*wr-ci*wi;ci=cr*wi+ci*wr;cr=t}}}}
async function analyze(buf,full){const fs=buf.sampleRate,L=buf.getChannelData(0),R=buf.numberOfChannels>1?buf.getChannelData(1):L,n=L.length,N=Math.round(fs*.1);
 const fk=[kwF(fs),kwF(fs)],fb=full?[bandF(fs),bandF(fs)]:null,bs=new Float64Array(12),blocks=[];let ks=0,c=0,pk=0;
 const st=(f,x)=>{const o=f.b0*x+f.z1;f.z1=f.b1*x-f.a1*o+f.z2;f.z2=f.b2*x-f.a2*o;return o};
 for(let i=0;i<n;i++){const l=L[i],r=R[i],a=st(fk[0][1],st(fk[0][0],l)),b=st(fk[1][1],st(fk[1][0],r));ks+=a*a+b*b;const al=l<0?-l:l,ar=r<0?-r:r;if(al>pk)pk=al;if(ar>pk)pk=ar;
  if(fb)for(let j=0;j<4;j++){const cl=fb[0][j],cr=fb[1][j];let x=st(cl[0],l),y=st(cr[0],r);if(cl[1]){x=st(cl[1],x);y=st(cr[1],y)}bs[j*3]+=x*x;bs[j*3+1]+=y*y;bs[j*3+2]+=x*y}
  if(++c===N){blocks.push(ks/N);ks=0;c=0}if((i&262143)===262143)await sleep0()}
 const mom=[];for(let i=3;i<blocks.length;i++)mom.push((blocks[i]+blocks[i-1]+blocks[i-2]+blocks[i-3])/4);
 const NF=8192,win=new Float32Array(NF);for(let i=0;i<NF;i++)win[i]=.42-.5*Math.cos(2*Math.PI*i/NF)+.08*Math.cos(4*Math.PI*i/NF);
 const re=new Float64Array(NF),im=new Float64Array(NF),acc=new Float64Array(NF/2+1);let fr=0;
 for(let o=0;o+NF<=n;o+=NF){let e=0;for(let i=0;i<NF;i++){const v=(L[o+i]+R[o+i])/2;e+=v*v;re[i]=v*win[i];im[i]=0}if(e/NF<1e-6)continue;fft(re,im);for(let k=0;k<=NF/2;k++)acc[k]+=(re[k]*re[k]+im[k]*im[k])/(NF*NF);if(++fr%40===0)await sleep0()}
 const avg=new Float32Array(NF/2+1);for(let k=0;k<avg.length;k++)avg[k]=fr?Math.max(-140,pdb(acc[k]/fr)):-140;
 let w=null,cc=null;if(fb){w=[];cc=[];for(let j=0;j<4;j++){const ll=bs[j*3],rr=bs[j*3+1],lr=bs[j*3+2],mm=(ll+rr+2*lr)/4,ss=(ll+rr-2*lr)/4;w.push(2*ss/(mm+ss+1e-20));cc.push(lr/Math.sqrt(ll*rr+1e-30))}}
 return{lufs:gate(mom),pk:adb(pk),avg,bh:fs/NF,w,cc}}
function overview(buf,cols=1200){const d=buf.getChannelData(0),d2=buf.numberOfChannels>1?buf.getChannelData(1):d,o=new Float32Array(cols*2),st=d.length/cols;
 for(let x=0;x<cols;x++){let mn=0,mx=0;const a=Math.floor(x*st),b=Math.min(d.length,Math.floor((x+1)*st)),s=Math.max(1,Math.floor((b-a)/400));for(let i=a;i<b;i+=s){const v=(d[i]+d2[i])/2;if(v<mn)mn=v;if(v>mx)mx=v}o[x*2]=mn;o[x*2+1]=mx}return o}
async function loadFile(f,isRef){if(!f)return;await ensureCtx();toast((isRef?'Referentie':'Track')+' inlezen: '+f.name,9000);let buf;
 try{buf=await E.ctx.decodeAudioData(await f.arrayBuffer())}catch(e){toast('Kon '+f.name+' niet lezen. Probeer wav, mp3, flac, ogg of m4a.');return}
 const o={buf,name:f.name.replace(/\.[^.]+$/,''),an:null};
 if(isRef){const wasB=E.ab==='B';E.ref=o;if(wasB&&E.playing){E.ab='A';toggleAB()}}
 else{stopTrack();E.track=o;E.offset=0;E.ab='A';o.ov=overview(buf);selectTab('track');resetMeters();if(!$('vTitle').value||$('vTitle').dataset.auto){$('vTitle').value=o.name;$('vTitle').dataset.auto='1'}}
 uiTrack();o.an=await analyze(buf,isRef);uiTrack();
 toast((isRef?'Referentie':'Track')+' geanalyseerd: '+f1(o.an.lufs)+' LUFS geïntegreerd, piek '+f1(o.an.pk)+' dBFS')}
function pitch(t,sr){const n=Math.min(2048,t.length),o=t.length-n;let e=0;for(let i=0;i<n;i++)e+=t[o+i]*t[o+i];if(Math.sqrt(e/n)<.01)return null;
 const mn=Math.floor(sr/1500),mx=Math.min(n>>1,Math.floor(sr/50)),c=new Float32Array(mx+2);
 for(let l=mn-1;l<=mx+1;l++){let s=0,a=0,b=0;for(let i=0;i<n-l;i++){const x=t[o+i],y=t[o+i+l];s+=x*y;a+=x*x;b+=y*y}c[l]=s/Math.sqrt(a*b+1e-12)}
 let best=0;for(let l=mn;l<=mx;l++)best=Math.max(best,c[l]);if(best<.85)return null;
 for(let l=mn;l<=mx;l++)if(c[l]>=best*.92&&c[l]>=c[l-1]&&c[l]>=c[l+1]){const a=c[l-1],b=c[l],d=c[l+1],den=a-2*b+d;return sr/(l+(den?.5*(a-d)/den:0))}return null}
