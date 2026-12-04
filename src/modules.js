/* ===== tekenhulp ===== */
const C={acc:'#ff5a1f',acc2:'#4cc3ff'};
function readTheme(){const cs=getComputedStyle(document.documentElement);C.acc=cs.getPropertyValue('--acc').trim()||'#ff5a1f';C.acc2=cs.getPropertyValue('--acc2').trim()||'#4cc3ff'}
const hex=h=>{h=(h||'#888').replace('#','');if(h.length===3)h=h.split('').map(x=>x+x).join('');const n=parseInt(h,16);return[n>>16&255,n>>8&255,n&255]};
const rgba=(h,a)=>{const[r,g,b]=hex(h);return`rgba(${r},${g},${b},${a})`};
const CM={gloed:[[8,9,11],[45,14,40],[150,25,30],[255,79,0],[255,190,90],[255,250,235]],magma:[[0,0,4],[40,11,84],[101,21,110],[159,42,99],[212,72,66],[245,125,21],[250,193,39],[252,255,164]],
 ijs:[[6,8,14],[10,25,70],[20,80,160],[57,198,255],[170,235,255],[250,254,255]],groen:[[5,8,5],[10,40,20],[20,110,50],[90,200,90],[200,250,170],[250,255,240]],
 regenboog:[[0,0,20],[0,0,150],[0,150,255],[0,240,140],[250,240,0],[255,60,0],[255,255,255]],grijs:[[6,6,6],[255,255,255]],
 abrikoos:[[252,246,238],[250,215,170],[240,150,90],[190,80,40],[90,30,20],[20,8,6]],heat:[[40,70,160],[40,170,200],[90,210,120],[250,220,60],[255,110,40],[255,40,60]]};
const mkLut=st=>{const o=new Uint8ClampedArray(768);for(let i=0;i<256;i++){const v=i/255*(st.length-1),k=Math.min(st.length-2,Math.floor(v)),f=v-k,a=st[k],b=st[k+1];for(let c=0;c<3;c++)o[i*3+c]=a[c]+(b[c]-a[c])*f}return o};
const LUT={};for(const k in CM)LUT[k]=mkLut(CM[k]);
const lutC=(l,v)=>{const i=clamp(Math.round(v*255),0,255)*3;return`rgb(${l[i]},${l[i+1]},${l[i+2]})`};
const DSP='#08090a',TX='rgba(232,234,238,.9)',TM='rgba(232,234,238,.55)',GL='rgba(255,255,255,.075)';
const fnt=(px,w)=>(w||'')+' '+Math.round(px)+'px Geist,system-ui,sans-serif',mfnt=px=>Math.round(px)+'px "Geist Mono",ui-monospace,monospace';
const FMIN=20,xOfF=(f,W,fm)=>W*Math.log(f/FMIN)/Math.log(fm/FMIN),fOfX=(x,W,fm)=>FMIN*Math.pow(fm/FMIN,x/W);
function bg(g,W,H){g.fillStyle=DSP;g.fillRect(0,0,W,H);g.textAlign='left';g.textBaseline='alphabetic'}
function msg(g,W,H,u,t){g.fillStyle=TM;g.font=fnt(12*u);g.textAlign='center';const words=t.split(' '),lines=[];let cur='';for(const w of words){if(g.measureText(cur+' '+w).width>W*.85&&cur){lines.push(cur);cur=w}else cur=cur?cur+' '+w:w}lines.push(cur);lines.forEach((l,i)=>g.fillText(l,W/2,H/2+(i-(lines.length-1)/2)*17*u));g.textAlign='left'}
function colMax(a,f0,f1,bh){const i0=Math.floor(f0/bh),i1=Math.floor(f1/bh);if(i1<=i0){const p=f0/bh,i=Math.floor(p),fr=p-i;return i+1<a.length?a[i]*(1-fr)+a[i+1]*fr:a[a.length-1]}let v=-200;for(let i=i0;i<=i1&&i<a.length;i++)if(a[i]>v)v=a[i];return v}
function curve(a,bh,W,step,fm,tilt,off=0){const n=Math.ceil(W/step)+1,o=new Float32Array(n);for(let k=0;k<n;k++){const x=k*step,f0=fOfX(x,W,fm),f2=fOfX(x+step,W,fm);o[k]=colMax(a,f0,f2,bh)+off+(tilt?tilt*Math.log2(Math.sqrt(f0*f2)/1000):0)}return o}
function smDb(a,bh,f,oct){const lo=f*Math.pow(2,-oct/2),hi=f*Math.pow(2,oct/2);let i0=Math.max(1,Math.floor(lo/bh)),i1=Math.min(a.length-1,Math.ceil(hi/bh));if(i1<i0)i1=i0;let s=0;for(let i=i0;i<=i1;i++)s+=Math.pow(10,a[i]/10);return pdb(s/(i1-i0+1))}
function meanDb(a,bh){let s=0,c=0;for(let i=Math.ceil(60/bh);i<a.length&&i*bh<10000;i++){s+=Math.pow(10,a[i]/10);c++}return pdb(s/Math.max(1,c))}
function fgrid(g,W,H,fm,u,ax){const sh=(ax==='keys'?15:16)*u,bot=H-sh;g.lineWidth=1;g.strokeStyle=GL;g.font=mfnt(10*u);
 if(ax==='keys'){for(let mm=21;mm<=108;mm++){const f=fOfMidi(mm);if(f>fm)break;const x0=xOfF(fOfMidi(mm-.5),W,fm),x1=xOfF(fOfMidi(mm+.5),W,fm);if(x1<0)continue;const blk=[1,3,6,8,10].includes(mm%12);g.fillStyle=blk?'#26282d':'#c9ccd2';g.fillRect(x0,bot+3*u,Math.max(1,x1-x0-1),sh-3*u);
   if(mm%12===0){g.beginPath();g.moveTo(x0,0);g.lineTo(x0,bot);g.stroke();if(x1-x0>1.2*u||mm%24===0){g.fillStyle=TM;g.fillText('C'+(mm/12-1),x0+2*u,bot-3*u)}}}}
 else{const small=W<380*u;g.fillStyle=TM;for(const f of [50,100,200,500,1000,2000,5000,10000]){if(f>=fm*.95)continue;if(small&&![100,1000,10000].includes(f))continue;const x=xOfF(f,W,fm);g.beginPath();g.moveTo(x,0);g.lineTo(x,bot);g.stroke();g.fillText(f>=1000?f/1000+'k':''+f,x+3*u,H-4*u)}}
 return bot}
const srcAvg=s=>s.bron==='file'&&E.track&&E.track.an&&E.kind==='track'?{a:E.track.an.avg,bh:E.track.an.bh,n:'Track'}:{a:AVD.M,bh:E.sr/8192,n:'Gem.'};
const refOff=src=>meanDb(src.a,src.bh)-meanDb(E.ref.an.avg,E.ref.an.bh);
const EQF=[60,120,250,500,1000,2000,4000,8000];
function eqSug(m){if(!(E.ref&&E.ref.an))return null;const src=srcAvg(m.s),ra=E.ref.an,off=refOff(src),amt=+m.s.amt;return EQF.filter(f=>f<E.sr/2).map(f=>{const d=smDb(src.a,src.bh,f,1)-(smDb(ra.avg,ra.bh,f,1)+off);return{f,g:clamp(-d*amt,-9,9)}})}

/* ===== modules: tekenen ===== */
function paintSpec(g,W,H,m,dt,T,u){bg(g,W,H);const s=m.s,fm=Math.min(+s.max,E.sr/2),tilt=+s.tilt,top=4*u,bot=fgrid(g,W,H,fm,u,s.ax);
 const dT=tilt?5:-10,dB=dT-100,yOf=v=>top+(bot-top)*clamp((dT-v)/(dT-dB),0,1);
 g.strokeStyle=GL;g.fillStyle=TM;g.font=mfnt(10*u);for(let d=dT-20;d>dB;d-=20){const y=yOf(d);g.beginPath();g.moveTo(0,y);g.lineTo(W,y);g.stroke();g.fillText(d,3*u,y-3*u)}
 if(s.ref==='verschil')return paintDiff(g,W,H,m,u,fm,top,bot);
 const strp=s.sty==='strepen',step=Math.max(1,Math.round((strp?6:2)*u)),bh=E.sr/8192,heat=+s.heat;
 const chs=s.ch==='lr'?[['R',C.acc2],['L',C.acc]]:s.ch==='ms'?[['S',C.acc2],['M',C.acc]]:[['M',C.acc]];
 chs.forEach(([c,col],ci)=>{const main=ci===chs.length-1,ys=curve(FD[c],bh,W,step,fm,tilt);
  if(strp||heat){g.globalAlpha=main?.9:.55;for(let k=0;k<ys.length;k++){const y=yOf(ys[k]);g.fillStyle=heat?lutC(LUT.heat,(ys[k]-dB)/(dT-dB)):col;g.fillRect(k*step,y,strp?step-Math.max(1,u):step,bot-y)}g.globalAlpha=1}
  else{const gr=g.createLinearGradient(0,top,0,bot);gr.addColorStop(0,rgba(col,main?.5:.25));gr.addColorStop(1,rgba(col,.02));g.beginPath();g.moveTo(0,bot);ys.forEach((v,k)=>g.lineTo(k*step,yOf(v)));g.lineTo(W,bot);g.closePath();g.fillStyle=gr;g.fill()}
  if(!strp){g.beginPath();ys.forEach((v,k)=>k?g.lineTo(k*step,yOf(v)):g.moveTo(0,yOf(v)));g.strokeStyle=heat?'rgba(255,255,255,.85)':col;g.lineWidth=1.5*u;g.stroke()}
  if(+s.pk){const p=curve(PK[c],bh,W,step,fm,tilt);g.beginPath();p.forEach((v,k)=>k?g.lineTo(k*step,yOf(v)):g.moveTo(0,yOf(v)));g.strokeStyle=rgba(heat?'#ffffff':col,.5);g.lineWidth=u;g.stroke()}});
 const leg=[];if(s.ch!=='m')leg.push([s.ch==='lr'?'L':'M',C.acc],[s.ch==='lr'?'R':'S',C.acc2]);
 const showRef=s.ref!=='uit'&&E.ref&&E.ref.an,src=srcAvg(s);
 if(+s.avg||showRef){const a=curve(src.a,src.bh,W,step,fm,tilt);g.setLineDash([5*u,4*u]);g.beginPath();a.forEach((v,k)=>k?g.lineTo(k*step,yOf(v)):g.moveTo(0,yOf(v)));g.strokeStyle='rgba(255,255,255,.75)';g.lineWidth=1.3*u;g.stroke();g.setLineDash([]);leg.push([showRef?'Bron':src.n,'#ffffff'])}
 if(showRef){const r=curve(E.ref.an.avg,E.ref.an.bh,W,step,fm,tilt,s.ref==='gelijk'?refOff(src):0);g.beginPath();r.forEach((v,k)=>k?g.lineTo(k*step,yOf(v)):g.moveTo(0,yOf(v)));g.strokeStyle='#c79bff';g.lineWidth=1.8*u;g.stroke();leg.push(['Referentie'+(s.ref==='gelijk'?' (gelijk vol.)':''),'#c79bff'])}
 legend(g,W,u,leg);if(s.ref!=='uit'&&!(E.ref&&E.ref.an))msg(g,W,H*.5,u,'Laad een referentietrack met de knop Referentie');
 if(!E.active&&!T.seen)msg(g,W,H,u,'Wacht op geluid: open een track of start een ingang');else T.seen=1}
function legend(g,W,u,items){g.font=fnt(11*u);let x=W-8*u;g.textAlign='right';for(let i=items.length-1;i>=0;i--){const[t,c]=items[i];g.fillStyle=TX;g.fillText(t,x,16*u);x-=g.measureText(t).width+6*u;g.fillStyle=c;g.fillRect(x-8*u,10*u,8*u,3*u);x-=16*u}g.textAlign='left'}
function paintDiff(g,W,H,m,u,fm,top,bot){if(!(E.ref&&E.ref.an)){msg(g,W,H,u,'Laad een referentietrack (knop Referentie) om het verschil met je track te zien');return}
 const s=m.s,src=srcAvg(s),ra=E.ref.an,off=refOff(src),mid=(top+bot)/2,R=15,yOf=d=>mid-(bot-top)/2*clamp(d/R,-1,1),step=Math.max(2,Math.round(3*u));
 g.fillStyle=DSP;g.fillRect(0,top,W,bot-top);g.font=mfnt(10*u);for(const d of [-12,-6,6,12]){const y=yOf(d);g.strokeStyle=GL;g.beginPath();g.moveTo(0,y);g.lineTo(W,y);g.stroke();if(Math.abs(d)<12){g.fillStyle=TM;g.textAlign='right';g.fillText((d>0?'+':'−')+Math.abs(d),W-4*u,y-3*u);g.textAlign='left'}}
 fgrid(g,W,H,fm,u,s.ax);g.strokeStyle='rgba(255,255,255,.3)';g.beginPath();g.moveTo(0,mid);g.lineTo(W,mid);g.stroke();
 const ys=[];for(let x=0;x<=W+step;x+=step){const f=fOfX(x,W,fm);ys.push(smDb(src.a,src.bh,f,1/3)-(smDb(ra.avg,ra.bh,f,1/3)+off))}
 ys.forEach((d,k)=>{const y=yOf(d);g.fillStyle=rgba(d>0?C.acc:C.acc2,.55);g.fillRect(k*step,Math.min(y,mid),step,Math.abs(y-mid))});
 g.beginPath();ys.forEach((d,k)=>k?g.lineTo(k*step,yOf(d)):g.moveTo(0,yOf(d)));g.strokeStyle='rgba(255,255,255,.85)';g.lineWidth=1.4*u;g.stroke();
 const eq=eqSug(m);g.font=mfnt(10*u);g.textAlign='center';for(const b of eq){if(b.f>fm)continue;const x=xOfF(b.f,W,fm),y=yOf(b.g);g.fillStyle='#c79bff';g.beginPath();g.arc(x,y,4*u,0,7);g.fill();g.fillText(Math.abs(b.g)<.05?'0.0':(b.g>=0?'+':'−')+Math.abs(b.g).toFixed(1),x,y+(b.g>=0?-8:16)*u)}g.textAlign='left';
 g.font=fnt(11*u);g.fillStyle=TX;g.fillText(W>620*u?'Bron − referentie · boven = meer dan de referentie · paarse punten = EQ-voorstel ('+Math.round(+s.amt*100)+'%)':'Bron − referentie · paars = EQ-voorstel',8*u,16*u)}

function paintSgram(g,W,H,m,dt,T,u){const s=m.s,key=s.cm+s.or+s.mot+W+'x'+H;
 if(!T.c||T.key!==key){T.c=T.c||document.createElement('canvas');T.c.width=W;T.c.height=H;T.x=T.c.getContext('2d');T.x.fillStyle=lutC(LUT[s.cm],0);T.x.fillRect(0,0,W,H);T.key=key;T.acc=0;T.sw=0}
 const lie=s.or==='lig',len=lie?W:H,span=lie?H:W,fm=Math.min(+s.max,E.sr/2),lut=LUT[s.cm],fl=+s.rng,bh=E.sr/8192,x=T.x;
 if(E.active&&!m.frz&&dt>0){T.acc+=dt*len/(+s.secs);let n=Math.floor(T.acc);T.acc-=n;n=Math.min(n,len);
  if(n>0){const id=lie?x.createImageData(1,span):x.createImageData(span,1),px=id.data;
   for(let k=0;k<span;k++){const a=lie?span-k-1:k,v=colMax(FD.M,fOfX(a,span,fm),fOfX(a+1,span,fm),bh),ci=clamp(Math.round((v-fl)/(-15-fl)*255),0,255)*3,o=k*4;px[o]=lut[ci];px[o+1]=lut[ci+1];px[o+2]=lut[ci+2];px[o+3]=255}
   if(s.mot==='scroll'){if(lie){x.drawImage(T.c,n,0,W-n,H,0,0,W-n,H);for(let j=0;j<n;j++)x.putImageData(id,W-n+j,0)}else{x.drawImage(T.c,0,0,W,H-n,0,n,W,H-n);for(let j=0;j<n;j++)x.putImageData(id,0,j)}}
   else{for(let j=0;j<n;j++){const p=(T.sw+j)%len;lie?x.putImageData(id,p,0):x.putImageData(id,0,p)}T.sw=(T.sw+n)%len}}}
 g.drawImage(T.c,0,0);
 if(s.mot==='sweep'){g.fillStyle=C.acc;lie?g.fillRect(T.sw,0,2*u,H):g.fillRect(0,T.sw,W,2*u)}
 g.font=mfnt(10*u);g.shadowColor='rgba(0,0,0,.8)';g.shadowBlur=3*u;g.fillStyle=TX;
 for(const f of [100,1000,10000]){if(f>=fm*.95)continue;const p=xOfF(f,span,fm),t=f>=1000?f/1000+'k':''+f;if(lie){const y=H-p;g.fillRect(0,y,6*u,1);g.fillText(t,8*u,y+4*u)}else{g.fillRect(p,H-6*u,1,6*u);g.fillText(t,p+3*u,H-8*u)}}
 g.shadowBlur=0;if(!E.active&&!T.seen)msg(g,W,H,u,'Spectrogram start zodra er geluid is');else T.seen=1}

function paintScope(g,W,H,m,dt,T,u){bg(g,W,H);const s=m.s,sr=E.sr,d=SC.m,N=d.length,win=Math.min(Math.round(+s.win/1000*sr),N-1),z=+s.zoom,mid=H/2,amp=H*.45*z;
 g.strokeStyle=GL;g.beginPath();g.moveTo(0,mid);g.lineTo(W,mid);g.moveTo(0,mid-H*.45);g.lineTo(W,mid-H*.45);g.moveTo(0,mid+H*.45);g.lineTo(W,mid+H*.45);g.stroke();
 g.fillStyle=TM;g.font=mfnt(10*u);g.fillText((+s.win)+' ms'+(z>1?' · '+z+'×':''),6*u,14*u);
 if(!E.active&&!T.seen){msg(g,W,H,u,'Wacht op geluid');return}T.seen=1;
 let st=N-win;if(+s.win<=50){const lim=Math.max(1,N-win-Math.min(Math.round(sr/25),N-win-1));for(let i=N-win;i>lim;i--)if(d[i-1]<0&&d[i]>=0){st=i;break}}
 const bands=s.kl==='banden',stp=Math.max(1,Math.round(u)),spp=win/W;let py=null;
 for(let x=0;x<W;x+=stp){const i0=st+Math.floor(x*spp),i1=Math.max(i0+1,st+Math.floor((x+stp)*spp));let mn=1e9,mx=-1e9,el=0,em=0,eh=0;
  for(let i=i0;i<i1&&i<N;i++){const v=d[i];if(v<mn)mn=v;if(v>mx)mx=v;if(bands){el+=SC.lo[i]*SC.lo[i];em+=SC.mi[i]*SC.mi[i];eh+=SC.hi[i]*SC.hi[i]}}
  let y0=mid-mx*amp,y1=mid-mn*amp;if(py!==null){y0=Math.min(y0,py);y1=Math.max(y1,py)}py=mid-((mn+mx)/2)*amp;y0=clamp(y0,0,H);y1=clamp(y1,0,H);
  if(bands){const a=el,b=em*3,c=eh*10,t=a+b+c+1e-12;g.fillStyle=`rgb(${(a*255+b*90+c*80)/t|0},${(a*77+b*224+c*163)/t|0},${(a*77+b*122+c*255)/t|0})`}else g.fillStyle=C.acc;
  g.fillRect(x,y0,stp,Math.max(1.5*u,y1-y0))}
 if(bands){g.font=fnt(10*u);[['laag','#ff4d4d'],['midden','#5ae07a'],['hoog','#50a3ff']].forEach(([t,c],i)=>{g.fillStyle=c;g.fillText(t,W-(150-i*50)*u,14*u)})}}

function dial(g,x0,y0,w,h,v,lab,u,col){const cx=x0+w/2,R=Math.min(w*.44,h*.72),cy=y0+h*.5+R*.55,a0=-.85,a1=.85,lo=.1,hi=Math.pow(10,3/20);
 const ang=db=>a0+(a1-a0)*clamp((Math.pow(10,db/20)-lo)/(hi-lo),0,1),P=(a,r)=>[cx+Math.sin(a)*r,cy-Math.cos(a)*r];
 g.lineWidth=2*u;g.strokeStyle='rgba(255,255,255,.5)';g.beginPath();g.arc(cx,cy,R,-Math.PI/2+a0,-Math.PI/2+ang(0));g.stroke();g.strokeStyle='#ff4d4d';g.lineWidth=5*u;g.beginPath();g.arc(cx,cy,R,-Math.PI/2+ang(0),-Math.PI/2+a1);g.stroke();
 g.font=mfnt(Math.max(9,9*u*Math.min(1.4,R/(80*u))));g.textAlign='center';g.lineWidth=1.2*u;
 for(const t of [-20,-10,-7,-5,-3,-2,-1,0,1,2,3]){const a=ang(t),[x1,y1]=P(a,R),[x2,y2]=P(a,R-7*u),[x3,y3]=P(a,R+11*u);g.strokeStyle=t>0?'#ff4d4d':'rgba(255,255,255,.7)';g.beginPath();g.moveTo(x1,y1);g.lineTo(x2,y2);g.stroke();if(R>60*u||[-20,-10,-5,0,3].includes(t)){g.fillStyle=t>0?'#ff6b6b':TM;g.fillText(t>0?'+'+t:''+t,x3,y3+3*u)}}
 const a=ang(clamp(v,-26,4)),[nx,ny]=P(a,R*1.02);g.strokeStyle=col;g.lineWidth=2.2*u;g.beginPath();g.moveTo(cx,cy);g.lineTo(nx,ny);g.stroke();g.fillStyle='#2a2c31';g.beginPath();g.arc(cx,cy,6*u,0,7);g.fill();
 g.fillStyle=TX;g.font=fnt(12*u,'500');g.fillText(lab,cx,cy-R*.35);g.textAlign='left'}
function paintVU(g,W,H,m,dt,T,u){bg(g,W,H);const s=m.s,ref=+s.ref,l=pdb(VU.pl)-ref,r=pdb(VU.pr)-ref,mo=pdb((VU.pl+VU.pr)/2)-ref;
 if(s.st==='naald'){if(s.ch==='lr'&&W>H*1.25){dial(g,0,0,W/2,H,l,'VU L',u,C.acc);dial(g,W/2,0,W/2,H,r,'VU R',u,C.acc2)}else if(s.ch==='lr'){dial(g,0,0,W,H/2,l,'VU L',u,C.acc);dial(g,0,H/2,W,H/2,r,'VU R',u,C.acc2)}else dial(g,0,0,W,H,mo,'VU',u,C.acc)}
 else{const K=+s.st.slice(1),lo=-24,top=10*u,bot=H-12*u,y=v=>bot-(bot-top)*clamp((v-lo)/(K-lo),0,1),chs=s.ch==='lr'?[[pdb(VU.pl),VU.kl,'L'],[pdb(VU.pr),VU.kr,'R']]:[[pdb((VU.pl+VU.pr)/2),Math.max(VU.kl,VU.kr),'M']];
  const bw=Math.min(46*u,(W-70*u)/chs.length-10*u),x0=W/2-(chs.length*(bw+10*u))/2+20*u;g.font=mfnt(10*u);g.textAlign='right';
  for(const t of [K,K-4,K>12?8:4,4,0,-4,-8,-12,-20].filter((v,i,a)=>a.indexOf(v)===i&&v<=K&&v>=lo)){const yy=y(t);g.fillStyle=t>4?'#ff6b6b':t>0?'#f5c542':TM;g.fillText((t>0?'+':'')+t,x0-8*u,yy+3*u);g.fillStyle=GL;g.fillRect(x0-4*u,yy,chs.length*(bw+10*u),1)}g.textAlign='left';
  chs.forEach(([rm,pk,lab],i)=>{const x=x0+i*(bw+10*u),v=rm+K,yv=y(v);g.fillStyle='#16181b';g.fillRect(x,top,bw,bot-top);
   const seg=(a,b,c)=>{if(v<=a)return;const y1=y(Math.min(v,b)),y2=y(a);g.fillStyle=c;g.fillRect(x,y1,bw,y2-y1)};seg(lo,0,'#4fd38a');seg(0,4,'#f5c542');seg(4,K,'#ff4d4d');
   g.fillStyle='#fff';g.fillRect(x,y(pk+K)-1*u,bw,2*u);g.fillStyle=TM;g.font=fnt(11*u);g.fillText(lab,x+bw/2-4*u,H-2*u)});
  g.fillStyle=TX;g.font=fnt(12*u,'500');g.fillText('K-'+K,8*u,16*u)}
 const lit=performance.now()-LM.clip<1200;g.fillStyle=lit?'#ff2d2d':'#2a2c31';g.beginPath();g.arc(W-14*u,14*u,6*u,0,7);g.fill();g.fillStyle=lit?'#ff6b6b':TM;g.font=fnt(10*u);g.textAlign='right';g.fillText('PIEK',W-24*u,18*u);g.textAlign='left';
 if(s.st==='naald'){g.fillStyle=TM;g.font=mfnt(10*u);g.fillText('0 VU = '+ref+' dBFS',8*u,16*u)}}

function paintLoud(g,W,H,m,dt,T,u){bg(g,W,H);const t=S.tgt,tp=S.tp,lo=-42,hi=0,bw=Math.min(22*u,W*.07),top=12*u,bot=H-24*u,y=v=>bot-(bot-top)*clamp((v-lo)/(hi-lo),0,1);
 const bars=[[LM.m,'M'],[LM.s,'S']];let x=10*u;g.font=mfnt(10*u);
 for(const[v,lab] of bars){g.fillStyle='#16181b';g.fillRect(x,top,bw,bot-top);if(isFinite(v)){const yv=y(v),gr=g.createLinearGradient(0,bot,0,top);gr.addColorStop(0,'#2f6f9f');gr.addColorStop(clamp((t-6-lo)/(hi-lo),0,1),'#4fd38a');gr.addColorStop(clamp((t-lo)/(hi-lo),0,1),C.acc);gr.addColorStop(clamp((t+3-lo)/(hi-lo),0,1),'#ff3b3b');g.fillStyle=gr;g.fillRect(x,yv,bw,bot-yv)}
  g.fillStyle=TM;g.fillText(lab,x+bw/2-3*u,H-8*u);x+=bw+6*u}
 g.fillStyle=C.acc;g.fillRect(8*u,y(t)-1,x-10*u,2*u);
 for(const v of [-36,-24,-12,0]){g.fillStyle=TM;g.fillText(v,x,y(v)+4*u)}
 const X=x+26*u,AW=W-X-10*u,I=LM.i,ok=Math.abs(I-t)<=1,ov=I>t+1;
 const big=clamp(Math.min(AW/5.2,H/6),14*u,46*u);g.fillStyle=TM;g.font=fnt(11*u);g.fillText('Geïntegreerd',X,top+12*u);
 g.fillStyle=!isFinite(I)?TX:ok?'#4fd38a':ov?'#ff6b4d':TX;g.font=fnt(big,'600');g.fillText(f1(I),X,top+12*u+big);const iw=g.measureText(f1(I)).width;g.font=fnt(big*.36);g.fillStyle=TM;g.fillText('LUFS',X+iw+6*u,top+12*u+big);
 const rows=[['Kort',f1(LM.s),'LUFS'],['Moment',f1(LM.m),'LUFS'],['True peak',f1(LM.tpMax),'dBTP',LM.tpMax>tp],['LRA',f1(LM.lra),'LU'],['PSR',f1(LM.tpS-LM.s),'dB'],['Max kort',f1(LM.sMax),'LUFS']];
 const y0=top+big+30*u,rh=clamp((bot+16*u-y0)/rows.length,13*u,24*u),fs=Math.min(13*u,rh*.72),two=AW>300*u;
 rows.forEach((r,i)=>{const col=two?i%2:0,row=two?Math.floor(i/2):i,cw=two?AW/2:AW,cx=X+col*cw,cy=y0+row*(two?rh*1.6:rh);if(cy>H-4*u)return;g.font=fnt(fs);g.fillStyle=TM;g.fillText(r[0],cx,cy);g.textAlign='right';g.font=mfnt(fs);g.fillStyle=r[3]?'#ff4d4d':TX;g.fillText(r[1]+' '+r[2],cx+cw-8*u,cy);g.textAlign='left'});
 g.fillStyle=TM;g.font=fnt(10*u);g.fillText('Doel '+f1(t,0)+' LUFS · TP ≤ '+f1(tp)+' dBTP',X,H-6*u)}

function paintHist(g,W,H,m,dt,T,u){bg(g,W,H);const s=m.s,t=S.tgt,tr=E.kind==='track'&&E.track&&HI.tr,lo=-42,hi=0,top=8*u,bot=H-16*u,y=v=>bot-(bot-top)*clamp((v-lo)/(hi-lo),0,1);
 g.font=mfnt(10*u);for(const v of [-36,-30,-24,-18,-12,-6]){g.fillStyle=GL;g.fillRect(0,y(v),W,1);g.fillStyle=TM;g.fillText(v,W-24*u,y(v)-2*u)}
 let arr,n,off=0;if(tr){arr=s.meas==='moment'?HI.trm:HI.tr;n=arr.length}else{arr=s.meas==='moment'?HI.livem:HI.live;n=(+s.win)*600;off=arr.length-n}
 const col=v=>v>t+1?'#ff3b3b':v>=t-3?C.acc:lutC(LUT.heat,clamp((v-lo)/(t-3-lo),0,1)*.55),step=Math.max(1,Math.round(u));
 for(let x=0;x<W;x+=step){const a=Math.floor(x/W*n)+off,b=Math.max(a+1,Math.floor((x+step)/W*n)+off);let v=-Infinity;for(let i=Math.max(0,a);i<b&&i<arr.length;i++){const q=arr[i];if(q>v)v=q}if(!isFinite(v)||v<lo)continue;const yv=y(v);g.fillStyle=col(v);g.fillRect(x,yv,step,bot-yv)}
 g.setLineDash([4*u,4*u]);g.strokeStyle=C.acc;g.lineWidth=1.2*u;g.beginPath();g.moveTo(0,y(t));g.lineTo(W,y(t));g.stroke();
 if(isFinite(LM.i)){g.strokeStyle='rgba(255,255,255,.8)';g.beginPath();g.moveTo(0,y(LM.i));g.lineTo(W,y(LM.i));g.stroke()}g.setLineDash([]);
 g.font=fnt(11*u);g.fillStyle=C.acc;g.fillText('doel '+f1(t,0),6*u,y(t)-4*u);if(isFinite(LM.i)){g.fillStyle=TX;g.fillText('I '+f1(LM.i),6*u,y(LM.i)+13*u)}
 g.font=mfnt(10*u);g.fillStyle=TM;
 if(tr){const d=E.track.buf.duration;for(let i=0;i<=4;i++){const tt=d*i/4,x=W*i/4;g.textAlign=i===0?'left':i===4?'right':'center';g.fillText(fmtT(tt),x,H-3*u)}g.textAlign='left';if(E.ab==='A'){const px=tpos()/d*W;g.fillStyle='#fff';g.fillRect(px,top,1.5*u,bot-top)}}
 else{g.fillText('−'+s.win+' min',4*u,H-3*u);g.textAlign='right';g.fillText('nu',W-4*u,H-3*u);g.textAlign='left'}
 if(!E.active&&!(tr&&HI.tr.some(v=>v===v))&&!HI.live.length)msg(g,W,H,u,'Het verloop over het hele nummer verschijnt hier tijdens het afspelen')}

function paintImg(g,W,H,m,dt,T,u){bg(g,W,H);const v=m.s.view;let gw=0;
 if(v!=='banden'){gw=v==='vector'?W:Math.min(H,W*.48);const sz=Math.min(gw,H)-14*u,cx=gw/2,cy=H/2,r=sz/2;
  g.strokeStyle=GL;g.lineWidth=1;g.beginPath();g.moveTo(cx,cy-r);g.lineTo(cx,cy+r);g.moveTo(cx-r*.707,cy-r*.707);g.lineTo(cx+r*.707,cy+r*.707);g.moveTo(cx+r*.707,cy-r*.707);g.lineTo(cx-r*.707,cy+r*.707);g.stroke();g.beginPath();g.arc(cx,cy,r,0,7);g.stroke();
  g.fillStyle=TM;g.font=fnt(10*u);g.fillText('M',cx+3*u,cy-r+10*u);g.fillText('L',cx-r*.707-10*u,cy-r*.707+4*u);g.fillText('R',cx+r*.707+3*u,cy-r*.707+4*u);
  let pk=0;const N=TD.L.length;for(let i=N-2048;i<N;i++){const a=Math.abs(TD.L[i]),b=Math.abs(TD.R[i]);if(a>pk)pk=a;if(b>pk)pk=b}T.ag=Math.max(pk,(T.ag||.1)*.97,.02);const sc=r*.95/T.ag/1.42;
  if(E.active){g.fillStyle=rgba(C.acc,.35);const ps=1.6*u;for(let i=N-2048;i<N;i+=2){const l=TD.L[i],rr=TD.R[i];g.fillRect(cx+(rr-l)*sc-ps/2,cy-(l+rr)*sc-ps/2,ps,ps)}}}
 if(v!=='vector'){const X=gw+10*u,AW=W-X-8*u,names=[['Laag','<200'],['Midden','200–2k'],['Hoog','2k–8k'],['Lucht','>8k'],['Totaal','']],rh=(H-16*u)/5,lw=Math.min(70*u,AW*.3),cw=Math.min(48*u,AW*.2),bx=X+lw,bwid=AW-lw-cw,cxm=bx+bwid/2,ref=E.ref&&E.ref.an&&E.ref.an.w;
  g.strokeStyle='rgba(255,255,255,.2)';g.beginPath();g.moveTo(cxm,8*u);g.lineTo(cxm,H-8*u);g.stroke();
  names.forEach(([n,hz],i)=>{const yy=8*u+i*rh,bh=Math.min(rh*.5,16*u),by=yy+(rh-bh)/2,w=clamp(IM.w[i]/2,0,1),c=IM.c[i],half=bwid/2*w;
   g.fillStyle=TX;g.font=fnt(Math.min(12*u,rh*.36),i===4?'600':'');g.fillText(n,X,by+bh*.55);if(hz){g.fillStyle=TM;g.font=mfnt(Math.min(9*u,rh*.28));g.fillText(hz,X,by+bh*.55+11*u)}
   g.fillStyle='#16181b';g.fillRect(bx,by,bwid,bh);g.fillStyle=c<0?'#ff4d4d':c<.3?'#f5c542':C.acc;g.fillRect(cxm-half,by,half*2,bh);
   if(ref&&i<4){const rw=bwid/2*clamp(ref[i]/2,0,1);g.strokeStyle='#c79bff';g.lineWidth=1.5*u;g.strokeRect(cxm-rw,by-2*u,rw*2,bh+4*u)}
   g.fillStyle=c<0?'#ff6b6b':TX;g.font=mfnt(Math.min(11*u,rh*.34));g.textAlign='right';g.fillText((c>=0?'+':'−')+Math.abs(c).toFixed(2),X+AW,by+bh*.7);g.textAlign='left'});
  if(E.mono){g.fillStyle=C.acc;g.font=fnt(10*u,'600');g.fillText('MONO-CHECK AAN',X,H-2*u)}}}

function paintTuner(g,W,H,m,dt,T,u){bg(g,W,H);if(E.active&&!m.frz&&(T.n=(T.n||0)+1)%3===0){const f=pitch(TD.M,E.sr);if(f)T.p={f,t:performance.now()}}
 const has=T.p&&performance.now()-T.p.t<400,big=Math.min(W/3.2,H/2.8);g.textAlign='center';
 if(!has){g.fillStyle=TM;g.font=fnt(big,'600');g.fillText('—',W/2,H*.5);g.font=fnt(12*u);g.fillText('Geen duidelijke toon',W/2,H*.5+22*u);g.textAlign='left';return}
 const mm=midiOf(T.p.f),r=Math.round(mm),ct=(mm-r)*100,good=Math.abs(ct)<5;
 g.fillStyle=good?'#4fd38a':TX;g.font=fnt(big,'600');g.fillText(nName(r),W/2,H*.46);g.fillStyle=TM;g.font=mfnt(13*u);g.fillText(T.p.f.toFixed(1)+' Hz · '+(ct>=0?'+':'−')+Math.abs(ct).toFixed(0)+' cent',W/2,H*.46+20*u);
 const bw=W*.8,bx=W*.1,by=H*.8;g.fillStyle='#16181b';g.fillRect(bx,by,bw,6*u);for(let c=-50;c<=50;c+=10){g.fillStyle=c===0?'#fff':TM;g.fillRect(bx+bw*(c+50)/100,by-(c===0?6:3)*u,1,(c===0?18:12)*u)}
 g.fillStyle=good?'#4fd38a':C.acc;g.fillRect(bx+bw*(ct+50)/100-2*u,by-6*u,4*u,18*u);g.textAlign='left'}

function paintRec(g,W,H,m,dt,T,u){bg(g,W,H);const t=RC.on?RC.len/E.sr:0,big=Math.min(W/6.5,H/3.4);g.textAlign='center';
 g.font=mfnt(big);g.fillStyle=RC.on?'#ff4d4d':TX;g.fillText(fmtT(t)+'.'+Math.floor(t*10%10),W/2,H*.44);
 g.font=fnt(12*u);g.fillStyle=TM;g.fillText(RC.on?'● Bezig met opnemen · '+m.s.bits+'-bit WAV':'Klaar · '+m.s.bits+'-bit WAV',W/2,H*.44+22*u);
 g.fillText('Buffer: laatste '+fmtT(RC.rf/E.sr)+' beschikbaar',W/2,H*.44+40*u);
 const lv=clamp((LM.spk+60)/60,0,1);g.fillStyle='#16181b';g.fillRect(W*.1,H-22*u,W*.8,6*u);g.fillStyle=LM.spk>-1?'#ff4d4d':C.acc;if(E.active)g.fillRect(W*.1,H-22*u,W*.8*lv,6*u);g.textAlign='left';
 if(RC.on){g.strokeStyle='#e5262b';g.lineWidth=3*u;g.strokeRect(1.5*u,1.5*u,W-3*u,H-3*u)}}

/* ===== moduletypes ===== */
const MAXO=[[20000,'20 kHz'],[16000,'16 kHz'],[10000,'10 kHz'],[5000,'5 kHz']];
const MT={
 loud:{n:'Luidheid',w:320,p:paintLoud,help:'Luidheid volgens ITU-R BS.1770 / EBU R128. <b>Geïntegreerd</b>: hele meting sinds start of Wis (met gating). <b>Kort</b>: laatste 3 s. <b>Moment</b>: laatste 0,4 s. <b>True peak</b>: geschatte echte piek tussen samples (4× oversampling), rood boven je limiet. <b>LRA</b>: verschil tussen zachte en luide delen. <b>PSR</b>: true peak min kort-luidheid; onder ongeveer 8 dB is een master erg dichtgedrukt. De balken tonen moment (M) en kort (S); de oranje streep is je doel.',
  sch:[{k:'tgt',g:1,l:'Doel',f:1,o:[[-14,'Doel −14'],[-16,'Doel −16'],[-11,'Doel −11'],[-9,'Doel −9'],[-23,'Doel −23']]}],acts:[['wis','Wis']]},
 vu:{n:'VU-meter',w:300,p:paintVU,help:'Klassieke VU-meter met traag gemiddelde (300 ms), of een K-System-balk (K-12, K-14, K-20) waarbij 0 overeenkomt met −12, −14 of −20 dBFS RMS. Groen = goed, geel = luid, rood = te luid. Het piek-lampje gaat aan bij samples boven −0,3 dBFS.',
  sch:[{k:'st',l:'Stijl',f:1,o:[['naald','Naald'],['k20','K-20'],['k14','K-14'],['k12','K-12']]},{k:'ref',l:'0 VU =',f:1,o:[[-18,'0 VU = −18'],[-14,'0 VU = −14'],[-20,'0 VU = −20'],[-12,'0 VU = −12']]},{k:'ch',l:'Kanalen',f:1,o:[['lr','L/R'],['m','Mono']]}],acts:[]},
 spec:{n:'Spectrum',w:620,p:paintSpec,help:'Frequenties van 20 Hz tot de bovengrens, in Hz of als pianotoetsen. <b>Piek</b> houdt de hoogste waarden even vast, <b>Gem.</b> toont het gemiddelde van de laatste seconden (gestippeld). <b>Helling</b> kantelt de weergave zodat een gebalanceerde mix vlakker oogt (4,5 dB/oct is gebruikelijk). <b>Referentie</b>: laad bovenin een referentietrack en vergelijk curves op gelijk of werkelijk volume, of bekijk alleen het <b>Verschil</b> met een EQ-voorstel. De knop <b>EQ</b> kopieert dat voorstel.',
  sch:[{k:'ch',l:'Kanalen',f:1,o:[['m','Mono'],['lr','L/R'],['ms','M/S']]},{k:'ax',l:'As',f:1,o:[['hz','Hz'],['keys','Toetsen']]},{k:'sty',l:'Stijl',f:1,o:[['lijn','Lijn'],['strepen','Strepen']]},{k:'heat',l:'Kleur',f:1,o:[[0,'Effen'],[1,'Heat']]},{k:'pk',l:'Piek',f:1,o:[[1,'Piek'],[0,'Geen piek']]},{k:'avg',l:'Gemiddelde',f:1,o:[[1,'Gem.'],[0,'Geen gem.']]},{k:'tilt',l:'Helling',f:1,o:[[0,'0 dB/oct'],[3,'3 dB/oct'],[4.5,'4,5 dB/oct']]},{k:'ref',l:'Referentie',f:1,o:[['uit','Ref uit'],['gelijk','Ref gelijk'],['echt','Ref werkelijk'],['verschil','Verschil']]},{k:'max',l:'Bovengrens',o:MAXO},{k:'bron',l:'Bron-curve',o:[['file','Hele track (als geladen)'],['live','Live gemiddelde']]},{k:'amt',l:'EQ-sterkte',o:[[.5,'50%'],[.75,'75%'],[1,'100%'],[.25,'25%']]}],acts:[['eq','EQ'],['wis','Wis']]},
 sgram:{n:'Spectrogram',w:500,p:paintSgram,help:'Frequentie over tijd: helderder is luider. <b>Liggend</b>: tijd loopt van rechts naar links. <b>Staand</b>: nieuwe regels bovenaan. <b>Sweep</b> schrijft over het oude beeld heen in plaats van te scrollen. Het venster bepaalt hoeveel seconden je ziet.',
  sch:[{k:'or',l:'Richting',f:1,o:[['lig','Liggend'],['staan','Staand']]},{k:'mot',l:'Beweging',f:1,o:[['scroll','Scrollen'],['sweep','Sweep']]},{k:'secs',l:'Venster',f:1,o:[[10,'10 s'],[20,'20 s'],[5,'5 s'],[2,'2 s'],[60,'60 s']]},{k:'cm',l:'Kleuren',f:1,o:[['gloed','Gloed'],['magma','Magma'],['ijs','IJs'],['groen','Groen'],['regenboog','Regenboog'],['grijs','Grijs'],['abrikoos','Abrikoos']]},{k:'rng',l:'Bereik',o:[[-100,'100 dB'],[-80,'80 dB'],[-120,'120 dB'],[-60,'60 dB']]},{k:'max',l:'Bovengrens',o:MAXO}],acts:[]},
 scope:{n:'Oscilloscoop',w:420,p:paintScope,help:'De golfvorm zelf. Korte vensters (≤ 50 ms) staan stil op een nuldoorgang zodat je tonen ziet; lange vensters tonen de omhullende. <b>Laag/mid/hoog</b> kleurt naar welk frequentiegebied overheerst: rood = laag, groen = midden, blauw = hoog.',
  sch:[{k:'win',l:'Venster',f:1,o:[[20,'20 ms'],[5,'5 ms'],[10,'10 ms'],[50,'50 ms'],[100,'100 ms'],[250,'250 ms'],[600,'600 ms']]},{k:'kl',l:'Kleur',f:1,o:[['banden','Laag/mid/hoog'],['effen','Effen']]},{k:'zoom',l:'Zoom',f:1,o:[[1,'1×'],[2,'2×'],[4,'4×'],[8,'8×']]}],acts:[]},
 img:{n:'Stereobeeld',w:400,p:paintImg,help:'Links de <b>vectorscoop</b>: een verticale streep is mono, een brede wolk is breed stereo, een horizontale lijn is uit fase. Rechts de <b>breedte per band</b> (bas hoort meestal smal) met de <b>correlatie</b>: +1 is mono, 0 is breed, onder 0 (rood) geeft problemen in mono. Paarse kaders tonen de referentie. <b>Mono-check</b> zet je monitoring in mono.',
  sch:[{k:'view',l:'Weergave',f:1,o:[['beide','Beide'],['banden','Banden'],['vector','Vectorscoop']]}],acts:[['mono','Mono-check']]},
 hist:{n:'Luidheidsverloop',w:560,p:paintHist,help:'Luidheid over tijd. Bij een track zie je het hele nummer (klik om te spoelen); bij een ingang of tab scrolt het venster mee. Kleur: rood = boven je doel, oranje = rond je doel. De gestippelde lijnen zijn je doel en de geïntegreerde luidheid.',
  sch:[{k:'meas',l:'Meting',f:1,o:[['kort','Kort (3 s)'],['moment','Moment']]},{k:'win',l:'Venster (live)',f:1,o:[[5,'5 min'],[1,'1 min'],[10,'10 min'],[30,'30 min'],[60,'60 min']]}],acts:[['wis','Wis']]},
 tuner:{n:'Stemapparaat',w:280,p:paintTuner,help:'Herkent de toonhoogte van een enkele noot (zang, gitaar, bas, synth) en toont hoeveel cent hij ernaast zit. Groen = binnen 5 cent. Bij akkoorden of drums is er geen duidelijke toon.',sch:[],acts:[]},
 rec:{n:'Recorder',w:300,p:paintRec,help:'Neemt op wat er binnenkomt (track, ingang of intern geluid) als WAV. <b>Intern geluid</b> vraagt welk tabblad, venster of scherm je wilt delen en begint meteen met opnemen; vink in dat venster het delen van audio aan (alleen in Chrome of Edge op een computer). Zolang deze module bestaat, bewaart hij altijd de laatste minuut: met <b>Bewaar laatste minuut</b> leg je achteraf een goede take vast. Opnames verschijnen onderaan de pagina. Daar speel je ze af met <b>tape-karakter</b> (wow, flutter, saturatie, ruis en slijtage), <b>achteruit</b>, <b>herhalen</b> en op <b>½× of 2× snelheid</b>, en download je het origineel of de versie met effecten. <b>Tape</b> kiest de standaardinstelling voor nieuwe takes.',
  sch:[{k:'bits',l:'Formaat',f:1,o:[[24,'24-bit'],[16,'16-bit']]},{k:'tape',l:'Tape voor nieuwe takes',f:1,o:[['uit','Tape uit'],['licht','Tape licht'],['cassette','Cassette'],['oud','Oude tape']]}],acts:[['rec','● Opnemen'],['int','Intern geluid'],['retro','Laatste minuut']]}};
const PRE={Masteren:['loud','spec','hist','img','sgram','vu'],Mixen:['spec','sgram','scope','img','vu'],Minimaal:['loud','spec'],'Muziek en video':['sgram','spec','scope','tuner'],Opnemen:['rec','loud','sgram','vu']};
