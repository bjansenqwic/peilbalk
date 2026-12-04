/* ===== render-worker: één segment van de video analyseren, tekenen en coderen ===== */
const WSTATE={};
self.onmessage=async ev=>{const d=ev.data;try{
 if(d.cmd==='init'){Object.assign(WSTATE,d);Object.assign(S,d.S);Object.assign(C,d.C);LED.ov=C.warn;E.sr=d.sr;E.kind='track';E.ab='A';E.mono=false;E.trackDur=d.dur;E.track={buf:{duration:d.dur},an:d.tan,name:d.title,wf:d.wf};E.ref=d.ran?{an:d.ran}:null;
  if(d.fonts&&self.fonts&&typeof FontFace!=='undefined')await Promise.all(d.fonts.map(f=>{try{const ff=new FontFace(f.family,'url('+f.url+')',{weight:f.weight});self.fonts.add(ff);return ff.load().catch(()=>{})}catch(e){return null}}));
  const Q=d.Q,reg={},got=[];class AWP{constructor(){this.port={onmessage:null,postMessage:m=>got.push(m)}}}new Function('AudioWorkletProcessor','registerProcessor','sampleRate',WK)(AWP,(k,c)=>reg[k]=c,d.sr);const P=new reg.pbm();
  const b0=d.b0,b1=d.b1,pre=Math.max(d.off,(b0-10)*Q),end=Math.min(d.off+d.L.length,b1*Q),L=d.L,R=d.R,out=[];
  for(let p=pre;p+128<=end;p+=128)P.process([[L.subarray(p-d.off,p-d.off+128),R.subarray(p-d.off,p-d.off+128)]]);
  got.forEach((m,i)=>{const idx=pre/Q+i;if(idx>=b0&&idx<b1)out.push([idx,{k:m.k,pk:m.pk,tp:m.tp,b:m.b}])});
  postMessage({cmd:'blocks',list:out});return}
 if(d.cmd==='go'){const J=WSTATE,sr=J.sr,fps=J.fps,Q=J.Q,blocks=d.blocks,W=J.W,H=J.H,dt=1/fps;
  const A=offAna({L:J.L,R:J.R,sr,off:J.off,meter:false}),cells=vCells(W,H,J.mods,J.title),cv=new OffscreenCanvas(W,H),cg=cv.getContext('2d');
  let desc=null,err=null;const chunks=[];const enc=new VideoEncoder({output:(ch,meta)=>{const b=new ArrayBuffer(ch.byteLength);ch.copyTo(b);chunks.push([ch.type,ch.timestamp,ch.duration,b]);if(meta&&meta.decoderConfig&&!desc)desc=meta.decoderConfig},error:e=>err=e});enc.configure(J.vc);
  E.off=true;E.active=true;E.offT=0;resetMeters();let nb=0;const feed=t=>{const lim=Math.min(blocks.length,Math.floor(t*sr/Q));while(nb<lim){const b=blocks[nb];if(b){E.offT=(nb+1)*Q/sr;onBlock(b)}nb++}};
  const t0=J.f0/fps,sgs=Math.max(4,...cells.filter(c=>c.m.t==='sgram').map(c=>+c.m.s.secs||10)),wl=Math.min(t0,sgs),ws=Math.min(t0,4);
  for(let f=Math.max(0,Math.round((t0-wl)*fps));f<J.f0;f++){const t=(f+1)/fps;feed(t);E.offT=t;if(t<t0-ws){A.frameM(t);for(const c of cells)if(c.m.t==='sgram')cellPaint(c,dt)}else{A.frame(t,dt,cells.need);for(const c of cells)cellPaint(c,dt)}}
  let last=performance.now();
  for(let f=J.f0;f<J.f1;f++){if(err)throw err;const t=(f+1)/fps;feed(t);E.offT=t;A.frame(t,dt,cells.need);vCompose(cg,W,H,cells,J.title,fmtT(t)+' / '+fmtT(J.dur),dt);
   const fr=new VideoFrame(cv,{timestamp:Math.round(f*1e6/fps),duration:Math.round(1e6/fps)});enc.encode(fr,{keyFrame:f===J.f0||(f-J.f0)%(fps*2)===0});fr.close();
   if(enc.encodeQueueSize>16)await new Promise(r=>{const w=()=>enc.encodeQueueSize>8?setTimeout(w,1):r();w()});
   if(performance.now()-last>250){last=performance.now();const msg={cmd:'prog',done:f-J.f0+1};if(J.preview){msg.bmp=cv.transferToImageBitmap?await createImageBitmap(cv):null}postMessage(msg,msg.bmp?[msg.bmp]:[])}}
  await enc.flush();enc.close();if(err)throw err;
  const d2=desc?{codec:desc.codec,codedWidth:desc.codedWidth,codedHeight:desc.codedHeight,description:desc.description?(desc.description instanceof ArrayBuffer?new Uint8Array(desc.description.slice(0)):new Uint8Array(desc.description.buffer,desc.description.byteOffset,desc.description.byteLength).slice()):null}:null;
  postMessage({cmd:'done',chunks,desc:d2,LM:{i:LM.i,s:LM.s,m:LM.m,tpMax:LM.tpMax,lra:LM.lra,sMax:LM.sMax}},chunks.map(c=>c[3]));self.close()}
}catch(e){postMessage({cmd:'error',msg:String(e&&e.message||e)})}};
