/* ===== Android-app (Capacitor): intern geluid, opslaan, gedeelde bestanden, updates ===== */
const NATIVE=!!(window.Capacitor&&Capacitor.isNativePlatform&&Capacitor.isNativePlatform());
const capPlug=n=>{try{return(Capacitor.Plugins&&Capacitor.Plugins[n])||(typeof Capacitor.registerPlugin==='function'?Capacitor.registerPlugin(n):null)}catch(e){return null}};
const NP=NATIVE?{get sa(){return capPlug('SystemAudio')},get fs(){return capPlug('Filesystem')},get sh(){return capPlug('Share')}}:null;
const FEED_SRC=`class PBFeed extends AudioWorkletProcessor{constructor(o){super();this.N=1<<17;this.L=new Float32Array(this.N);this.R=new Float32Array(this.N);this.w=0;this.rd=0;this.r=o.processorOptions.ratio;this.prime=true;
 this.port.onmessage=e=>{const d=e.data,N=this.N;for(let i=0;i+1<d.length;i+=2){const k=this.w%N;this.L[k]=d[i];this.R[k]=d[i+1];this.w++}}}
 process(_,outs){const o=outs[0],L=o[0],R=o[1]||o[0],n=L.length,r=this.r,N=this.N;let av=this.w-this.rd;
  if(this.prime){if(av<2400){L.fill(0);R.fill(0);return true}this.prime=false}
  if(av<n*r+2){L.fill(0);R.fill(0);this.prime=true;return true}
  if(av>14400)this.rd=this.w-2400;
  for(let k=0;k<n;k++){const p=this.rd+k*r,i=Math.floor(p),f=p-i,a=i%N,b=(i+1)%N;L[k]=this.L[a]+(this.L[b]-this.L[a])*f;R[k]=this.R[a]+(this.R[b]-this.R[a])*f}
  this.rd+=n*r;return true}}
registerProcessor('pbfeed',PBFeed);`;
/* zonder AudioWorklet (bijv. in een plugin-webview): dezelfde ringbuffer in een ScriptProcessor */
function feedSP(sr){const ctx=E.ctx,N=1<<17,Lb=new Float32Array(N),Rb=new Float32Array(N),r=sr/ctx.sampleRate;let w=0,rd=0,prime=true;const n=ctx.createScriptProcessor(1024,1,2);
 n.onaudioprocess=e=>{const L=e.outputBuffer.getChannelData(0),R=e.outputBuffer.getChannelData(1),k=L.length;let av=w-rd;if(prime){if(av<4800){L.fill(0);R.fill(0);return}prime=false}if(av<k*r+2){L.fill(0);R.fill(0);prime=true;return}if(av>24000)rd=w-4800;
  for(let j=0;j<k;j++){const p=rd+j*r,i=Math.floor(p),f=p-i,a=i%N,b=(i+1)%N;L[j]=Lb[a]+(Lb[b]-Lb[a])*f;R[j]=Rb[a]+(Rb[b]-Rb[a])*f}rd+=k*r};
 n.push=b64=>{const s=atob(b64),len=s.length>>2;let pk=0;for(let i=0,j=0;i<len;i++,j+=4){let a=s.charCodeAt(j)|s.charCodeAt(j+1)<<8,b=s.charCodeAt(j+2)|s.charCodeAt(j+3)<<8;if(a&32768)a-=65536;if(b&32768)b-=65536;const q=w%N;Lb[q]=a/32768;Rb[q]=b/32768;w++;const m=Math.max(a<0?-a:a,b<0?-b:b);if(m>pk)pk=m}return pk};
 const z=ctx.createGain();z.gain.value=0;const c=ctx.createConstantSource?ctx.createConstantSource():null;if(c){c.connect(n);c.start()}n.connect(z);z.connect(ctx.destination);n._keep=[z,c];return n}
async function feedNode(sr){const ctx=E.ctx;if(!ctx.audioWorklet||E.feedOk===-1)return feedSP(sr);if(!E.feedOk){try{try{await ctx.audioWorklet.addModule(URL.createObjectURL(new Blob([FEED_SRC],{type:'text/javascript'})))}catch(e){await ctx.audioWorklet.addModule('data:text/javascript;base64,'+btoa(FEED_SRC))}E.feedOk=1}catch(e){E.feedOk=-1;return feedSP(sr)}}
 const n=new AudioWorkletNode(ctx,'pbfeed',{numberOfInputs:0,numberOfOutputs:1,outputChannelCount:[2],processorOptions:{ratio:sr/ctx.sampleRate}});
 n.push=b64=>{const s=atob(b64),len=s.length>>1,f=new Float32Array(len);let pk=0;for(let i=0,j=0;i<len;i++,j+=2){let v=s.charCodeAt(j)|s.charCodeAt(j+1)<<8;if(v&32768)v-=65536;f[i]=v/32768;if(v>pk)pk=v;else if(-v>pk)pk=-v}n.port.postMessage(f,[f.buffer]);return pk};return n}
async function startNative(){await ensureCtx();let r;
 try{r=await NP.sa.start()}catch(e){const c=e&&e.code;toast(c==='UNSUPPORTED'?'Intern geluid opnemen kan vanaf Android 10.':c==='DENIED'?'Geen toestemming gegeven. Tik nogmaals op Intern en kies Starten (hele scherm).':'Intern geluid starten lukte niet: '+(e&&e.message||e),7000);return}
 takeStop();stopTrack(true);stopIn();stopTab();
 let node;try{node=await feedNode(r.sampleRate||48000)}catch(e){NP.sa.stop().catch(()=>{});toast('Audioverwerking starten lukte niet: '+(e&&e.message||e),7000);return}E.tabNode=node;E.tabStream=null;node.connect(E.inp);E.kind='tab';setMon();resetMeters();
 E.natT0=E.natLast=performance.now();E.natWarned=false;clearInterval(E.natTimer);E.natTimer=setInterval(silenceCheck,1000);
 E.nat=[await NP.sa.addListener('pcm',e=>{if(node.push(e.d)>3)E.natLast=performance.now()}),await NP.sa.addListener('state',e=>{if(e.state==='stopped'&&E.tabNode===node)stopTab();else if(e.state==='error')toast('Intern geluid: '+(e.message||'fout'),6000)})];
 uiTab();toast('Peilbalk luistert nu mee met andere apps. Start je muziek in Spotify, YouTube of een andere app.',6000)}
function stopNative(){clearInterval(E.natTimer);if(!E.nat)return;E.nat.forEach(h=>h&&h.remove&&h.remove());E.nat=null;NP.sa.stop().catch(()=>{})}
function silenceCheck(){if(!E.nat)return;const quiet=performance.now()-E.natLast,i=$('liveInfo');
 if(quiet>6000){if(i)i.textContent='Stil: er komt geen geluid binnen';if(!E.natWarned){E.natWarned=true;srcRender();toast('Er komt geen geluid binnen. Kijk bij Analyse › Bron wat je kunt doen.',6000)}}
 else if(E.natWarned&&quiet<1000){E.natWarned=false;uiLive();srcRender()}}
const b64of=b=>new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(String(r.result).split(',')[1]||'');r.onerror=rej;r.readAsDataURL(b)});
async function dlNative(blob,name){if(/^(video|audio)\//.test(blob.type||'')||/\.(mp4|webm|wav|m4a)$/i.test(name))return saveGallery(blob,name);const CH=3<<20;let uri;toast('Opslaan: '+name+'…',20000);
 try{if(!blob.size)uri=(await NP.fs.writeFile({path:name,data:'',directory:'CACHE'})).uri;
  for(let o=0;o<blob.size;o+=CH){const d=await b64of(blob.slice(o,o+CH));if(!o)uri=(await NP.fs.writeFile({path:name,data:d,directory:'CACHE'})).uri;else await NP.fs.appendFile({path:name,data:d,directory:'CACHE'})}}
 catch(e){toast('Opslaan lukte niet: '+(e&&e.message||e),7000);return}
 try{const r=await NP.sa.saveDownload({uri,name,mime:blob.type||'application/octet-stream'});toast('Opgeslagen in Downloads › Peilbalk: '+name,6000);return}catch(e){}
 try{await NP.sh.share({title:name,url:uri,dialogTitle:'Bewaar of deel '+name})}catch(e){}}
async function nativeFile(blob,name){const CH=3<<20;let uri;if(!blob.size)uri=(await NP.fs.writeFile({path:name,data:'',directory:'CACHE'})).uri;
 for(let o=0;o<blob.size;o+=CH){const d=await b64of(blob.slice(o,o+CH));if(!o)uri=(await NP.fs.writeFile({path:name,data:d,directory:'CACHE'})).uri;else await NP.fs.appendFile({path:name,data:d,directory:'CACHE'})}return uri}
/* video's en opnames direct in de galerij (Films/Peilbalk) of Muziek/Peilbalk */
async function saveGallery(blob,name){toast('Opslaan in je galerij…',20000);try{const uri=await nativeFile(blob,name);await NP.sa.saveMedia({uri,name,mime:blob.type||'video/mp4'});toast((/^audio|\.wav$/i.test(blob.type+name)?'Opgeslagen in Muziek › Peilbalk: ':'Opgeslagen in je galerij: ')+name,5000)}catch(e){toast('Opslaan in de galerij lukte niet, kies zelf een plek',5000);try{const uri=await nativeFile(blob,name);await NP.sh.share({title:name,url:uri})}catch(_){}}}
async function openShared(r){if(!r||!r.path)return;try{const b=await(await fetch(Capacitor.convertFileSrc(r.path))).blob();await loadFile(new File([b],r.name||'Gedeeld bestand',{type:b.type}),false);toast('Geopend: '+(r.name||'gedeeld bestand')+'. Tik op ▶ om af te spelen.',6000)}catch(e){toast('Gedeeld bestand openen lukte niet',6000)}}
const GH_REPO='bjansenqwic/peilbalk';
async function checkUpdate(manual){if(!NATIVE)return;try{const me=await NP.sa.info(),r=await fetch('https://api.github.com/repos/'+GH_REPO+'/releases/latest',{headers:{Accept:'application/vnd.github+json'}});if(!r.ok)throw 0;const j=await r.json(),m=/(\d+)$/.exec(j.tag_name||''),latest=m?+m[1]:0;
  if(latest>(+me.versionCode||0)){const a=(j.assets||[]).find(a=>/\.apk$/.test(a.name)),u=$('updBox');u.hidden=false;u.innerHTML=`<div class="banner"><b>Nieuwe versie beschikbaar</b> · je hebt ${me.versionName}, de nieuwste is ${j.tag_name}. Download de APK en tik erop om bij te werken; je instellingen blijven bewaard.<div class="chips"><button class="chip big" data-u>Download update</button></div></div>`;u.querySelector('[data-u]').onclick=()=>window.open(a?a.browser_download_url:j.html_url,'_system');if(!isTab('set'))$('setDot').hidden=false;if(manual)setTab('set')}
  else if(manual)toast('Je hebt de nieuwste versie ('+me.versionName+')')}catch(e){if(manual)toast('Kon niet op updates controleren')}}
if(NATIVE){document.documentElement.classList.add('native');document.addEventListener('pointerdown',e=>{if(e.target.closest('button,.b,.k,.srcsw')&&navigator.vibrate)try{navigator.vibrate(8)}catch(_){}},{passive:true});setTimeout(async()=>{try{openShared(await NP.sa.takeShared());NP.sa.addListener('shared',openShared)}catch(e){}checkUpdate(false)},900)}

if(window.pbDesktop){document.documentElement.classList.add('desktop');pbDesktop.onSaved(i=>toast(i.state==='completed'?'Opgeslagen in '+i.folder+': '+i.path.split('/').pop():'Opslaan lukte niet',6000))}
