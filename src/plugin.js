/* ===== plugin-modus (VST3/AU in Ableton): audio van het spoor, tape-instellingen, geen bronkeuze ===== */
const PLUGIN=PB_PLUGIN;
const PL={node:null,sr:0,drag:false};
const TP=[['wow','Wow','Langzame toonhoogtezwaai, zoals een rekkende band'],['flutter','Flutter','Snelle, fijne zwaai'],['sat','Saturatie','Warme, licht asymmetrische vervorming'],['hiss','Ruis','Bandruis'],['age','Slijtage','Minder hoog, zoals een oude band'],['mix','Mix','Verhouding tussen droog en tape'],['out','Uitgang','Volume na de plugin']];
async function plFeed(sr){await ensureCtx();if(PL.node){try{PL.node.disconnect()}catch(e){}}const node=await feedNode(sr);PL.node=node;PL.sr=sr;E.tabNode=node;E.tabStream=null;node.connect(E.inp);E.kind='tab';E.active=true;setMon();resetMeters();
 if(E.ctx.state!=='running')$('plStart').hidden=false}
function plSet(id,v){try{window.__JUCE__.backend.emitEvent('pb',{type:'set',id,v})}catch(e){}}
function plParams(p){for(const[k] of TP){const el=$('pt_'+k);if(!el||PL.drag===k||p[k]==null)continue;el.value=p[k];plLabel(k,+p[k])}const on=$('pt_on');if(on&&p.on!=null)on.checked=p.on>.5;$('plTapeState').textContent=p.on>.5?'Tape staat aan':'Tape staat uit (geluid gaat ongewijzigd door)'}
function plLabel(k,v){const o=$('pv_'+k);if(o)o.textContent=k==='out'?(v>0?'+':'')+v.toFixed(1)+' dB':Math.round(v*100)+' %'}
function plInit(){document.documentElement.classList.add('plugin');
 const tb=$('tabbar'),b=document.createElement('button');b.setAttribute('role','tab');b.dataset.tab='tape';b.setAttribute('aria-selected','false');b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="7" cy="12" r="4"/><circle cx="17" cy="12" r="4"/><path d="M7 16h10"/></svg><span>Tape</span>';tb.insertBefore(b,tb.querySelector('[data-tab=set]'));b.onclick=()=>setTab('tape');
 const pg=document.createElement('section');pg.className='page';pg.dataset.page='tape';pg.hidden=true;
 pg.innerHTML=`<div class="card"><div class="ch"><h3>Tape-effect</h3><span class="small" id="plTapeState"></span></div>
  <label class="switch"><input type="checkbox" id="pt_on"><i></i><span>Tape aan</span></label>
  <div class="tgrid">${TP.map(([k,l,d])=>`<label class="tsl"><span class="tl">${l} <b id="pv_${k}"></b></span><input type="range" id="pt_${k}" min="${k==='out'?-24:0}" max="${k==='out'?12:1}" step="${k==='out'?.1:.01}"><small>${d}</small></label>`).join('')}</div>
  <p class="small">Alle knoppen zijn ook in Ableton te automatiseren. De analyzers laten zien wat er uit de plugin komt.</p></div>`;
 $('ws').append(pg);
 $('pt_on').onchange=e=>plSet('on',e.target.checked?1:0);
 for(const[k] of TP){const el=$('pt_'+k);el.onpointerdown=()=>PL.drag=k;el.onpointerup=el.onpointercancel=()=>PL.drag=false;el.oninput=()=>{plLabel(k,+el.value);plSet(k,+el.value)}}
 const st=document.createElement('button');st.id='plStart';st.className='chip big cur plstart';st.hidden=true;st.textContent='Klik om de meters te starten';st.onclick=async()=>{try{await E.ctx.resume()}catch(e){}st.hidden=E.ctx.state==='running'};document.body.append(st);
 document.addEventListener('pointerdown',()=>{if(E.ctx&&E.ctx.state!=='running')E.ctx.resume().then(()=>{st.hidden=E.ctx.state==='running'}).catch(()=>{})},{capture:true});
 const be=window.__JUCE__.backend;
 be.addEventListener('pcm',async e=>{if(!e||!e.d)return;if(!PL.node||Math.abs(e.sr-PL.sr)>1){if(PL.busy)return;PL.busy=true;try{await plFeed(e.sr||48000)}finally{PL.busy=false}}PL.node.push(e.d);if(!PL.diag){PL.diag=1;setTimeout(()=>{try{be.emitEvent('pb',{type:'diag',s:window.__pbState()})}catch(_){}} ,350)}});
 be.addEventListener('params',plParams);
 setTab('ana');setTimeout(()=>be.emitEvent('pb',{type:'ready'}),50)}
window.__pbState=()=>JSON.stringify({plugin:PLUGIN,mods:document.querySelectorAll('#row .mod').length,tabs:[...document.querySelectorAll('#tabbar button')].filter(b=>b.offsetParent).map(b=>b.dataset.tab),ctx:E.ctx?E.ctx.state:'geen',feed:!!PL.node,sr:PL.sr,active:E.active,kort:isFinite(LM.s)?+LM.s.toFixed(1):null,piek:isFinite(LM.tpMax)?+LM.tpMax.toFixed(1):null,worklet:E.feedOk===1});
if(PLUGIN)setTimeout(plInit,0);
