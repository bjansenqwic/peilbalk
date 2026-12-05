/* ===== wiebelmodus: ingedrukt houden om modules te verplaatsen of te verwijderen (zoals op de iPhone) ===== */
var JG={on:false,timer:0,p:null,drag:null,raf:0};
function jgBadges(){for(const m of LAY){if(!m.el||m.el.querySelector('.delb'))continue;const b=document.createElement('button');b.className='delb';b.type='button';b.textContent='✕';b.setAttribute('aria-label',mName(m)+' verwijderen');
 b.addEventListener('pointerdown',e=>e.stopPropagation());b.onclick=e=>{e.stopPropagation();const el=m.el;el.classList.add('bye');try{navigator.vibrate&&navigator.vibrate(8)}catch(_){}setTimeout(()=>{delMod(m);toast(mName(m)+' verwijderd')},230)};m.el.append(b)}}
function jgAfterRender(){if(JG&&JG.on)jgBadges()}
function jgEnter(){if(JG.on)return;JG.on=true;$('row').classList.add('jiggle');document.documentElement.classList.add('jg');selMod(null);jgBadges();$('jgDone').hidden=false;try{navigator.vibrate&&navigator.vibrate(14)}catch(e){}}
function jgExit(){if(!JG.on)return;if(JG.drag)jgDrop();JG.on=false;$('row').classList.remove('jiggle');document.documentElement.classList.remove('jg');$$('.delb',$('row')).forEach(b=>b.remove());$('jgDone').hidden=true;save()}
function jgStart(m,x){const el=m.el,r=el.getBoundingClientRect();JG.drag={m,el,x,grab:x-r.left};el.classList.add('lift');cancelAnimationFrame(JG.raf);JG.raf=requestAnimationFrame(jgTick)}
function jgPlace(){const d=JG.drag;if(!d)return;const row=$('row'),el=d.el;el.style.transform='none';const nat=el.getBoundingClientRect();
 const over=$$('.mod',row).find(o=>{if(o===el)return false;const r=o.getBoundingClientRect();return d.x>=r.left&&d.x<=r.right});
 if(over){const r=over.getBoundingClientRect(),after=d.x>r.left+r.width/2,ref=after?over.nextElementSibling:over;if(ref!==el&&ref!==el.nextElementSibling){
  const sibs=$$('.mod',row).filter(o=>o!==el),before=new Map(sibs.map(o=>[o,o.getBoundingClientRect().left]));row.insertBefore(el,ref);
  for(const o of sibs){const dx=before.get(o)-o.getBoundingClientRect().left;if(Math.abs(dx)>1)o.animate([{transform:`translateX(${dx}px)`},{transform:'none'}],{duration:220,easing:'cubic-bezier(.2,.8,.2,1)'})}
  try{navigator.vibrate&&navigator.vibrate(5)}catch(e){}}}
 const n2=el.getBoundingClientRect();el.style.transform=`translateX(${d.x-d.grab-n2.left}px) scale(1.035)`}
function jgTick(){const d=JG.drag;if(!d)return;const row=$('row'),r=row.getBoundingClientRect(),edge=56;let v=0;if(d.x<r.left+edge)v=-(r.left+edge-d.x)/4;else if(d.x>r.right-edge)v=(d.x-(r.right-edge))/4;if(v){row.scrollLeft+=v;jgPlace()}JG.raf=requestAnimationFrame(jgTick)}
function jgDrop(){const d=JG.drag;if(!d)return;JG.drag=null;cancelAnimationFrame(JG.raf);const el=d.el,cur=getComputedStyle(el).transform;el.style.transform='';el.classList.remove('lift');
 if(cur&&cur!=='none')el.animate([{transform:cur},{transform:'none'}],{duration:200,easing:'cubic-bezier(.2,.8,.2,1)'});
 LAY=$$('.mod',$('row')).map(x=>LAY.find(m=>m.el===x)).filter(Boolean);save();if(isTab('vid'))vMods();renderEd()}
(function(){const row=$('row');
 row.addEventListener('pointerdown',e=>{const el=e.target.closest('.mod');if(!el||e.button>0||e.target.closest('button,.rz,.mh,.mf,input,[contenteditable=true]'))return;const m=LAY.find(x=>x.el===el);if(!m)return;
  if(JG.on){e.preventDefault();jgStart(m,e.clientX);return}
  clearTimeout(JG.timer);JG.p={x0:e.clientX,y0:e.clientY,x:e.clientX,m};el.classList.add('press');
  JG.timer=setTimeout(()=>{const p=JG.p;if(!p)return;p.m.el.classList.remove('press');jgEnter();jgStart(p.m,p.x)},480)});
 addEventListener('pointermove',e=>{if(JG.p&&!JG.drag){JG.p.x=e.clientX;if(Math.hypot(e.clientX-JG.p.x0,e.clientY-JG.p.y0)>10){clearTimeout(JG.timer);JG.p.m.el&&JG.p.m.el.classList.remove('press');JG.p=null}}
  if(JG.drag){JG.drag.x=e.clientX;jgPlace()}},{passive:true});
 const up=()=>{clearTimeout(JG.timer);if(JG.p&&JG.p.m.el)JG.p.m.el.classList.remove('press');JG.p=null;if(JG.drag)jgDrop()};addEventListener('pointerup',up);addEventListener('pointercancel',up);
 row.addEventListener('touchmove',e=>{if(JG.drag||JG.on)e.preventDefault()},{passive:false});
 row.addEventListener('contextmenu',e=>{if(e.target.closest('.mod'))e.preventDefault()},true);
 document.addEventListener('pointerdown',e=>{if(JG.on&&!e.target.closest('.mod,.delb,#jgDone,.add'))jgExit()});
 document.addEventListener('keydown',e=>{if(JG.on&&e.key==='Escape')jgExit()});
 $('jgDone').onclick=jgExit})();
