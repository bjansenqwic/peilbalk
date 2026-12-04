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
async function feedNode(sr){const ctx=E.ctx;if(!E.feedOk){try{await ctx.audioWorklet.addModule(URL.createObjectURL(new Blob([FEED_SRC],{type:'text/javascript'})))}catch(e){await ctx.audioWorklet.addModule('data:text/javascript;base64,'+btoa(FEED_SRC))}E.feedOk=1}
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
 if(quiet>6000){if(i)i.textContent='Stil: er komt geen geluid binnen';if(!E.natWarned){E.natWarned=true;openMenu($('srcSw'),`<div style="padding:.4rem .6rem;font-weight:600">Er komt geen geluid binnen</div><div class="small" style="padding:0 .6rem .5rem;max-width:21rem">Speelt de muziek? Sommige apps, zoals <b>SoundCloud</b> en veel betaalde streamingdiensten, blokkeren dat andere apps hun geluid opnemen. Android levert dan alleen stilte. Luister in dat geval mee via de microfoon, of open het bestand zelf.</div><button data-m>Via de microfoon meeluisteren</button><button data-f>Bestand kiezen</button><button data-x>Blijven wachten</button>`,mn=>{mn.querySelector('[data-m]').onclick=()=>{closeMenu();goExt()};mn.querySelector('[data-f]').onclick=()=>{closeMenu();$('fPhone').click()};mn.querySelector('[data-x]').onclick=closeMenu})}}
 else if(E.natWarned&&quiet<1000){E.natWarned=false;uiLive()}}
const b64of=b=>new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(String(r.result).split(',')[1]||'');r.onerror=rej;r.readAsDataURL(b)});
async function dlNative(blob,name){const CH=3<<20;let uri;toast('Opslaan: '+name+'…',20000);
 try{if(!blob.size)uri=(await NP.fs.writeFile({path:name,data:'',directory:'CACHE'})).uri;
  for(let o=0;o<blob.size;o+=CH){const d=await b64of(blob.slice(o,o+CH));if(!o)uri=(await NP.fs.writeFile({path:name,data:d,directory:'CACHE'})).uri;else await NP.fs.appendFile({path:name,data:d,directory:'CACHE'})}}
 catch(e){toast('Opslaan lukte niet: '+(e&&e.message||e),7000);return}
 try{const r=await NP.sa.saveDownload({uri,name,mime:blob.type||'application/octet-stream'});toast('Opgeslagen in Downloads › Peilbalk: '+name,6000);return}catch(e){}
 try{await NP.sh.share({title:name,url:uri,dialogTitle:'Bewaar of deel '+name})}catch(e){}}
async function openShared(r){if(!r||!r.path)return;try{const b=await(await fetch(Capacitor.convertFileSrc(r.path))).blob();await loadFile(new File([b],r.name||'Gedeeld bestand',{type:b.type}),false);toast('Geopend: '+(r.name||'gedeeld bestand')+'. Tik op ▶ om af te spelen.',6000)}catch(e){toast('Gedeeld bestand openen lukte niet',6000)}}
const GH_REPO='bjansenqwic/peilbalk';
async function checkUpdate(manual){if(!NATIVE)return;try{const me=await NP.sa.info(),r=await fetch('https://api.github.com/repos/'+GH_REPO+'/releases/latest',{headers:{Accept:'application/vnd.github+json'}});if(!r.ok)throw 0;const j=await r.json(),m=/(\d+)$/.exec(j.tag_name||''),latest=m?+m[1]:0;
  if(latest>(+me.versionCode||0)){const a=(j.assets||[]).find(a=>/\.apk$/.test(a.name));openMenu($('setBtn'),`<div style="padding:.4rem .6rem;font-weight:600">Nieuwe versie beschikbaar</div><div class="small" style="padding:0 .6rem .5rem;max-width:20rem">Je hebt versie ${me.versionName}, de nieuwste is ${j.tag_name}. Download de APK en tik erop om bij te werken; je instellingen blijven bewaard.</div><button data-u>Download update</button><button data-x>Later</button>`,mn=>{mn.querySelector('[data-u]').onclick=()=>{closeMenu();window.open(a?a.browser_download_url:j.html_url,'_system')};mn.querySelector('[data-x]').onclick=closeMenu})}
  else if(manual)toast('Je hebt de nieuwste versie ('+me.versionName+')')}catch(e){if(manual)toast('Kon niet op updates controleren')}}
if(NATIVE){document.documentElement.classList.add('native');document.addEventListener('pointerdown',e=>{if(e.target.closest('button,.b,.k,.srcsw')&&navigator.vibrate)try{navigator.vibrate(8)}catch(_){}},{passive:true});setTimeout(async()=>{try{openShared(await NP.sa.takeShared());NP.sa.addListener('shared',openShared)}catch(e){}checkUpdate(false)},900)}
