/* ===== tabbladen, module-editor, bron en presets (geen pop-ups) ===== */
var TAB;
function isTab(t){return TAB===t}
function setTab(t){const prev=TAB;TAB=t;document.documentElement.dataset.tab=t;
 $$('#tabbar [data-tab]').forEach(b=>b.setAttribute('aria-selected',b.dataset.tab===t));$$('#ws .page').forEach(p=>p.hidden=p.dataset.page!==t);
 if(t==='ana'){renderEd();addRender();preRender();srcRender()}
 if(t==='vid'){vMods();vUi();if(OV&&OV.A&&!OV.busy){OV.key='';ovPreview()}}
 if(t==='set'){openSettings();$('setDot').hidden=true}
 if(t==='out')$('outDot').hidden=true;
 if(t==='cam'){renderEd();camOpen()}else if(prev==='cam'&&!CAM.rec)camClose();
 if(prev!==t)$('ws').scrollTop=0}
$$('#tabbar [data-tab]').forEach(b=>b.onclick=()=>setTab(b.dataset.tab));
function goCard(id){setTab('ana');requestAnimationFrame(()=>{const c=$(id);if(c){c.scrollIntoView({behavior:'smooth',block:'start'});c.classList.remove('flash');void c.offsetWidth;c.classList.add('flash')}})}

/* --- module-editor (ook gebruikt in de camera-tab) --- */
var ZL={1:'Klein',2:'Normaal',3:'Groot'};
function edRender(box,scope){if(!box)return;const m=SELM&&LAY.includes(SELM)?SELM:LAY[0]||null,cam=scope==='cam',sz=S.vSz||{};
 if(cam&&!V.sel.size)vMods();
 let h='<div class="chips modchips">'+LAY.map(x=>`<button class="chip${x===m?' cur':''}${cam&&!V.sel.has(x.id)?' off':''}" data-sel="${x.id}">${cam?`<i class="tick">${V.sel.has(x.id)?'✓':''}</i>`:''}${escH(mName(x))}</button>`).join('')+'</div>';
 if(!m){box.innerHTML=h+'<p class="small">Er staan nog geen modules in de balk. Voeg er hieronder een toe.</p>';return}
 const d=MT[m.t],groups={};for(const x of d.sch)(groups[secOf(m.t,x.k)]=groups[secOf(m.t,x.k)]||[]).push(x);
 h+=`<div class="edhead"><input class="edname" data-rn value="${escH(mName(m))}" aria-label="Naam van de module"><span class="edtype">${escH(d.n)}</span></div>`;
 if(cam)h+=`<div class="edsec"><div class="opt"><span class="ol">In de camerabalk</span><div class="seg"><button data-in="1" class="${V.sel.has(m.id)?'cur':''}">Aan</button><button data-in="0" class="${V.sel.has(m.id)?'':'cur'}">Uit</button></div></div><div class="opt"><span class="ol">Breedte in de balk</span><div class="seg">${[1,2,3].map(z=>`<button data-z="${z}" class="${(sz[m.id]||2)===z?'cur':''}">${ZL[z]}</button>`).join('')}</div></div></div>`;
 for(const sec of ['Weergave','Schaal','Overlays'])if(groups[sec])h+=`<div class="edsec"><h4>${sec}</h4>`+groups[sec].map(x=>`<div class="opt"><span class="ol" title="${escH(descOf(m.t,x.k))}">${escH(x.l)}</span><div class="seg">${x.o.map(o=>`<button data-k="${x.k}" data-v="${escH(o[0])}" class="${String(o[0])===String(getV(m,x))?'cur':''}">${escH(o[1])}</button>`).join('')}</div></div>`).join('')+'</div>';
 if(d.acts&&d.acts.length)h+='<div class="edsec"><h4>Acties</h4><div class="chips">'+d.acts.map(([a,l])=>`<button class="chip" data-a="${a}">${escH(l)}</button>`).join('')+'</div></div>';
 const mp=(S.mp=S.mp||{})[m.t]=(S.mp[m.t]||{});
 h+='<div class="edsec"><h4>Eigen instellingen</h4><div class="chips">'+Object.keys(mp).map(n=>`<span class="chip pre"><button data-ap="${escH(n)}">${escH(n)}</button><button class="x" data-rm="${escH(n)}" aria-label="Verwijderen">✕</button></span>`).join('')+`<span class="inl"><input type="text" data-pn placeholder="Naam" aria-label="Naam van de instellingen"><button class="chip" data-sp>Bewaren</button></span></div></div>`;
 if(!cam)h+='<div class="edsec"><h4>Bewerken</h4><div class="chips"><button class="chip" data-e="dup">Dupliceren</button><button class="chip" data-e="w">Breedte terugzetten</button><button class="chip" data-e="left">← Naar links</button><button class="chip" data-e="right">Naar rechts →</button><button class="chip warn" data-e="del">Verwijderen</button></div></div>';
 h+=`<details class="edhelp"><summary>Uitleg</summary><div>${d.help}</div></details>`;
 box.innerHTML=h;
 $$('[data-sel]',box).forEach(b=>b.onclick=()=>{const x=LAY.find(x=>String(x.id)===b.dataset.sel);if(cam&&x===m){V.sel.has(x.id)?V.sel.delete(x.id):V.sel.add(x.id);CAM.key='';vMods()}selMod(x)});
 $$('[data-k]',box).forEach(b=>b.onclick=()=>{const x=d.sch.find(x=>x.k===b.dataset.k),o=x.o.find(o=>String(o[0])===b.dataset.v);setV(m,x,o[0]);if(x.k==='ref'||x.k==='ch')m.T={};refreshKeys();save();renderEd()});
 $$('[data-a]',box).forEach(b=>b.onclick=()=>{act(m,b.dataset.a);setTimeout(renderEd,60)});
 $$('[data-in]',box).forEach(b=>b.onclick=()=>{b.dataset.in==='1'?V.sel.add(m.id):V.sel.delete(m.id);CAM.key='';vMods();renderEd()});
 $$('[data-z]',box).forEach(b=>b.onclick=()=>{S.vSz=S.vSz||{};S.vSz[m.id]=+b.dataset.z;save();CAM.key='';vMods();renderEd()});
 const rn=box.querySelector('[data-rn]');rn.onkeydown=e=>{e.stopPropagation();if(e.key==='Enter')rn.blur()};rn.onchange=()=>{const v=rn.value.trim();m.name=v&&v!==d.n?v:'';if(m.el)m.el.querySelector('.mh b').textContent=mName(m);save();vMods();renderEd()};
 $$('[data-ap]',box).forEach(b=>b.onclick=()=>{Object.assign(m.s,JSON.parse(JSON.stringify(mp[b.dataset.ap])));m.T={};refreshKeys();save();renderEd();toast('"'+b.dataset.ap+'" toegepast')});
 $$('[data-rm]',box).forEach(b=>b.onclick=()=>{delete mp[b.dataset.rm];save();renderEd()});
 const pn=box.querySelector('[data-pn]'),sp=()=>{const n=pn.value.trim();if(!n){pn.focus();return}mp[n]=JSON.parse(JSON.stringify(m.s));save();renderEd();toast('Instellingen "'+n+'" bewaard')};pn.onkeydown=e=>{e.stopPropagation();if(e.key==='Enter')sp()};box.querySelector('[data-sp]').onclick=sp;
 $$('[data-e]',box).forEach(b=>b.onclick=()=>{const e=b.dataset.e,i=LAY.indexOf(m);
  if(e==='dup')dupMod(m);else if(e==='del')delMod(m);else if(e==='w'){m.w=d.w;m.el&&m.el.style.setProperty('--w',m.w+'px');save()}
  else if(e==='left'||e==='right'){const j=i+(e==='left'?-1:1);if(j<0||j>=LAY.length)return;[LAY[i],LAY[j]]=[LAY[j],LAY[i]];renderRow()}renderEd()})}
function showEd(){if(TAB!=='ana')return;const c=$('edAnaCard'),ws=$('ws');if(c&&ws&&ws.scrollTop>c.offsetTop-8)ws.scrollTo({top:Math.max(0,c.offsetTop-8),behavior:'smooth'})}
function renderEd(){if(TAB==='ana')edRender($('edAna'),'ana');else if(TAB==='cam')edRender($('edCam'),'cam')}

/* --- module toevoegen en balk-presets --- */
function addRender(){const g=$('addGrid');if(!g||g.dataset.done)return;g.dataset.done=1;g.innerHTML=Object.entries(MT).map(([k,d])=>`<button class="addc" data-t="${k}"><b>${escH(d.n)}</b><small>${escH(d.help.replace(/<[^>]+>/g,'').split('. ')[0])}.</small></button>`).join('');
 $$('[data-t]',g).forEach(b=>b.onclick=()=>{const m=newMod(b.dataset.t);LAY.push(m);SELM=m;renderRow();if(S.fold)setFold(false);m.el.scrollIntoView({behavior:'smooth',block:'nearest',inline:'nearest'});renderEd();$('edAnaCard').scrollIntoView({behavior:'smooth',block:'start'});toast(d0(b.dataset.t)+' toegevoegd')})}
function d0(t){return MT[t].n}
function preRender(){const box=$('preBox');if(!box)return;
 box.innerHTML='<div class="chips">'+Object.keys(PRE).map(k=>`<button class="chip" data-b="${escH(k)}">${escH(k)}</button>`).join('')+Object.keys(UP).map(k=>`<span class="chip pre"><button data-u="${escH(k)}">${escH(k)}</button><button class="x" data-rm="${escH(k)}" aria-label="Verwijderen">✕</button></span>`).join('')+'<span class="inl"><input type="text" data-pn placeholder="Naam" aria-label="Naam van de preset"><button class="chip" data-sv>Huidige balk bewaren</button></span></div>';
 $$('[data-b]',box).forEach(b=>b.onclick=()=>{LAY=PRE[b.dataset.b].map(t=>newMod(t));SELM=null;renderRow();renderEd();toast('Preset '+b.dataset.b)});
 $$('[data-u]',box).forEach(b=>b.onclick=()=>{const p=UP[b.dataset.u];if(p){LAY=p.map(x=>newMod(x.t,x.s,x.w,x.n));SELM=null;renderRow();renderEd()}});
 $$('[data-rm]',box).forEach(b=>b.onclick=()=>{delete UP[b.dataset.rm];save();preRender()});
 const pn=box.querySelector('[data-pn]'),sv=()=>{const n=pn.value.trim();if(!n){pn.focus();return}UP[n]=LAY.map(m=>({t:m.t,w:m.w,s:m.s,n:m.name}));save();preRender();toast('Preset bewaard')};pn.onkeydown=e=>{e.stopPropagation();if(e.key==='Enter')sv()};box.querySelector('[data-sv]').onclick=sv}

/* --- bron: ingangen, meeluisteren, intern geluid op telefoons --- */
async function srcRender(){const box=$('srcPanel');if(!box)return;const st=$('srcState');
 if(S.side==='ext'){const devs=await listDevs(),cur=E.inStream&&E.inStream.getAudioTracks()[0]?E.inStream.getAudioTracks()[0].getSettings().deviceId:'';
  const items=[{id:'',l:'Standaard (systeeminstelling)'}].concat(devs.map((d,i)=>({id:d.deviceId,l:d.label||'Ingang '+(i+1)})));
  st.textContent=E.inNode?'Extern · luistert':'Extern';
  box.innerHTML='<div class="radios">'+items.map(d=>`<label class="radio${(S.dev===d.id||(!S.dev&&!d.id))?' cur':''}"><input type="radio" name="dev" value="${escH(d.id)}"${(S.dev===d.id||(!S.dev&&!d.id))?' checked':''}><span>${escH(d.l)}</span>${cur&&d.id===cur?'<em>actief</em>':''}</label>`).join('')+'</div>'+
   `<label class="switch"><input type="checkbox" id="mMon"${S.monIn?' checked':''}><i></i><span>Meeluisteren <small>(gebruik een koptelefoon tegen rondzingen)</small></span></label>`;
  $$('input[name=dev]',box).forEach(r=>r.onchange=async()=>{S.dev=r.value;save();await startIn();uiLive();srcRender()});$('mMon').onchange=e=>{S.monIn=e.target.checked;save();setMon()};return}
 st.textContent=E.tabNode?'Intern · luistert':'Intern';
 if(!CAN_INT){box.innerHTML=`<p class="small">Telefoons laten een website het geluid van andere apps niet opnemen. Dit kan wel:</p><div class="chips"><button class="chip big" data-pf>Muziek- of videobestand kiezen</button><button class="chip big" data-pm>Via de microfoon</button></div>`+(IS_ANDROID?`<p class="small">${IS_STANDALONE?'Tip: tik in een andere app op <b>Delen</b> en kies <b>Peilbalk</b>.':'Tip: met de Android-app (zie Instellingen) analyseer je ook het geluid van andere apps.'}</p>`:IS_IOS?'<p class="small">Tip voor iPhone: sla een audiobestand op in <b>Bestanden</b> en kies het hier.</p>':'');
  box.querySelector('[data-pf]').onclick=()=>$('fPhone').click();box.querySelector('[data-pm]').onclick=goExt;return}
 const warn=NATIVE&&E.natWarned;
 box.innerHTML=(warn?`<div class="banner"><b>Er komt geen geluid binnen.</b> Speelt de muziek? Sommige apps, zoals SoundCloud, blokkeren dat andere apps hun geluid opnemen. Luister dan mee via de microfoon of open het bestand.<div class="chips"><button class="chip big" data-pm>Via de microfoon</button><button class="chip big" data-pf>Bestand kiezen</button></div></div>`:'')+
  `<p class="small">${E.tabNode?(NATIVE?'Peilbalk luistert mee met het geluid van andere apps.':'Peilbalk analyseert het geluid van het gekozen tabblad of scherm.'):(NATIVE?'Tik op Luisteren om het geluid van andere apps (Spotify, YouTube) te analyseren.':'Tik op Luisteren en kies een tabblad of scherm met geluid aan.')}</p>`;
 const pm=box.querySelector('[data-pm]');if(pm)pm.onclick=goExt;const pf=box.querySelector('[data-pf]');if(pf)pf.onclick=()=>$('fPhone').click()}

setTab('ana');

/* --- opmaak van modules in video's: indeling, kleurfilter, doorzichtigheid --- */
var OPM=[{k:'vInd',l:'Indeling',o:[['auto','Automatisch'],['naast','Naast elkaar'],['onder','Onder elkaar']],d:'auto'},
 {k:'vFlt',l:'Kleurfilter',o:[['geen','Geen'],['warm','Warm'],['ijs','IJs'],['neon','Neon'],['synth','Synth'],['vintage','Vintage'],['zw','Zwart-wit']],d:'geen'},
 {k:'vOp',l:'Doorzichtig (over beeld)',o:[['1','Nee'],['0.85','Iets'],['0.7','Meer']],d:'1'}];
function opmRender(){$$('[data-opm] .opmbox').forEach(box=>{box.innerHTML=OPM.map(x=>`<div class="opt"><span class="ol">${x.l}</span><div class="seg">${x.o.map(o=>`<button data-ok="${x.k}" data-ov="${o[0]}" class="${String(S[x.k]??x.d)===o[0]?'cur':''}">${o[1]}</button>`).join('')}</div></div>`).join('')+'<p class="small">Bij <b>Onder elkaar</b> over een video of camerabeeld sleep je het blok naar elke plek, ook naar links of rechts.</p>';
 $$('[data-ok]',box).forEach(b=>b.onclick=()=>{const k=b.dataset.ok;S[k]=k==='vOp'?+b.dataset.ov:b.dataset.ov;save();opmRender();if(typeof vLayout==='function')vLayout();OV.key='';CAM.key='';if(OV.A&&!OV.busy)ovPreview()})})}
opmRender();
