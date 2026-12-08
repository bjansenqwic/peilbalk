/* ===== tekenhulp ===== */
const C={acc:'#ff5a1f',acc2:'#4cc3ff',warn:'#ff3b3b',b1:'#ff5a5a',b2:'#5ae07a',b3:'#5aa8ff',b4:'#d08cff',tgt:'#c79bff',src:'#e8ecf4'};
function readTheme(){if(!isWorker){const cs=getComputedStyle(document.documentElement);for(const k of ['acc','acc2','warn','b1','b2','b3','b4','tgt','src']){const v=cs.getPropertyValue('--'+k).trim();if(v)C[k]=v}}LED.ov=C.warn}
const hex=h=>{h=(h||'#888').replace('#','');if(h.length===3)h=h.split('').map(x=>x+x).join('');const n=parseInt(h,16);return[n>>16&255,n>>8&255,n&255]};
const rgba=(h,a)=>{const[r,g,b]=hex(h);return`rgba(${r},${g},${b},${a})`};
const mix=(h1,h2,t)=>{const a=hex(h1),b=hex(h2);return`rgb(${a.map((v,i)=>Math.round(v+(b[i]-v)*t)).join(',')})`};
const CM={vuur:[[28,10,48],[80,18,100],[160,28,100],[220,60,50],[250,130,30],[255,200,70],[255,245,190]],gloed:[[8,9,11],[45,14,40],[150,25,30],[255,79,0],[255,190,90],[255,250,235]],magma:[[0,0,4],[40,11,84],[101,21,110],[159,42,99],[212,72,66],[245,125,21],[250,193,39],[252,255,164]],
 ijs:[[6,8,14],[10,25,70],[20,80,160],[57,198,255],[170,235,255],[250,254,255]],groen:[[5,8,5],[10,40,20],[20,110,50],[90,200,90],[200,250,170],[250,255,240]],
 regenboog:[[0,0,20],[0,0,150],[0,150,255],[0,240,140],[250,240,0],[255,60,0],[255,255,255]],grijs:[[6,6,6],[255,255,255]],
 abrikoos:[[252,246,238],[250,215,170],[240,150,90],[190,80,40],[90,30,20],[20,8,6]],heat:[[55,20,110],[140,25,120],[215,40,70],[255,110,35],[255,200,50],[255,250,170]],
 nacht:[[3,5,14],[10,20,60],[20,70,150],[60,170,230],[190,240,255]],roos:[[12,4,10],[70,10,60],[170,30,120],[255,100,170],[255,220,235]],zon:[[14,8,2],[80,35,5],[180,90,10],[250,170,30],[255,240,180]]};
const mkLut=st=>{const o=new Uint8ClampedArray(768);for(let i=0;i<256;i++){const v=i/255*(st.length-1),k=Math.min(st.length-2,Math.floor(v)),f=v-k,a=st[k],b=st[k+1];for(let c=0;c<3;c++)o[i*3+c]=a[c]+(b[c]-a[c])*f}return o};
const LUT={};for(const k in CM)LUT[k]=mkLut(CM[k]);
const lutC=(l,v)=>{const i=clamp(Math.round(v*255),0,255)*3;return`rgb(${l[i]},${l[i+1]},${l[i+2]})`};
const TX='rgba(226,232,242,.92)',TM='rgba(160,174,196,.6)',GL='rgba(140,165,200,.075)',GL2='rgba(140,165,200,.14)';
const fnt=(px,w)=>(w||'')+' '+Math.round(px)+'px Geist,system-ui,sans-serif',mfnt=(px,w)=>(w||'')+' '+Math.round(px)+'px "Geist Mono",ui-monospace,monospace';
const FMIN=20,xOfF=(f,W,fm)=>W*Math.log(f/FMIN)/Math.log(fm/FMIN),fOfX=(x,W,fm)=>FMIN*Math.pow(fm/FMIN,x/W);
const LED={lo:'#2f8fe0',ok:'#36d68a',hi:'#f2c230',ov:'#ff3b3b'};
/* glazen achtergrond van een analyzer */
function bg(g,W,H){if(S.look!=='hw'){fbg(g,W,H);return}const gr=g.createLinearGradient(0,0,0,H);gr.addColorStop(0,'#0e131b');gr.addColorStop(1,'#06080c');g.fillStyle=gr;g.fillRect(0,0,W,H);g.textAlign='left';g.textBaseline='alphabetic';g.lineCap='butt';g.lineJoin='miter'}
function glass(g,W,H){if(S.look!=='hw')return;const gr=g.createLinearGradient(0,0,0,H*.45);gr.addColorStop(0,'rgba(255,255,255,.045)');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(0,0,W,H*.45)}
function msg(g,W,H,u,t){g.fillStyle=TM;g.font=fnt(12*u);g.textAlign='center';const words=t.split(' '),lines=[];let cur='';for(const w of words){if(g.measureText(cur+' '+w).width>W*.85&&cur){lines.push(cur);cur=w}else cur=cur?cur+' '+w:w}lines.push(cur);lines.forEach((l,i)=>g.fillText(l,W/2,H/2+(i-(lines.length-1)/2)*17*u));g.textAlign='left'}
function colMax(a,f0,f1,bh){const i0=Math.floor(f0/bh),i1=Math.floor(f1/bh);if(i1<=i0){const p=f0/bh,i=Math.floor(p),fr=p-i;return i+1<a.length?a[i]*(1-fr)+a[i+1]*fr:a[a.length-1]}let v=-200;for(let i=i0;i<=i1&&i<a.length;i++)if(a[i]>v)v=a[i];return v}
function curve(a,bh,W,step,fm,tilt,off=0){const n=Math.ceil(W/step)+1,o=new Float32Array(n);for(let k=0;k<n;k++){const x=k*step,f0=fOfX(x,W,fm),f2=fOfX(x+step,W,fm);o[k]=colMax(a,f0,f2,bh)+off+(tilt?tilt*Math.log2(Math.sqrt(f0*f2)/1000):0)}return o}
function smDb(a,bh,f,oct){const lo=f*Math.pow(2,-oct/2),hi=f*Math.pow(2,oct/2);let i0=Math.max(1,Math.floor(lo/bh)),i1=Math.min(a.length-1,Math.ceil(hi/bh));if(i1<i0)i1=i0;let s=0;for(let i=i0;i<=i1;i++)s+=Math.pow(10,a[i]/10);return pdb(s/(i1-i0+1))}
function meanDb(a,bh){let s=0,c=0;for(let i=Math.ceil(60/bh);i<a.length&&i*bh<10000;i++){s+=Math.pow(10,a[i]/10);c++}return pdb(s/Math.max(1,c))}
/* vloeiend pad door punten (kwadratische Bézier via middens) */
function smoothPath(g,xs,ys,start){const n=ys.length;if(!start)g.moveTo(xs(0),ys[0]);else g.lineTo(xs(0),ys[0]);for(let k=1;k<n-1;k++){const x=xs(k),y=ys[k];g.quadraticCurveTo(x,y,(x+xs(k+1))/2,(y+ys[k+1])/2)}g.lineTo(xs(n-1),ys[n-1])}
function glowStroke(g,col,w,u){g.lineJoin='round';g.strokeStyle=rgba(col,.18);g.lineWidth=w*3.2*u;g.stroke();g.strokeStyle=col;g.lineWidth=w*u;g.stroke()}
function fgrid(g,W,H,fm,u,ax){const sh=(ax==='keys'?15:16)*u,bot=H-sh;g.lineWidth=1;g.font=mfnt(9.5*u);
 if(ax==='keys'){for(let mm=21;mm<=108;mm++){const f=fOfMidi(mm);if(f>fm)break;const x0=xOfF(fOfMidi(mm-.5),W,fm),x1=xOfF(fOfMidi(mm+.5),W,fm);if(x1<0)continue;const blk=[1,3,6,8,10].includes(mm%12);g.fillStyle=blk?'#1d2129':'#b9c0cc';g.fillRect(x0,bot+3*u,Math.max(1,x1-x0-1),sh-3*u);
   if(mm%12===0){g.strokeStyle=GL;g.beginPath();g.moveTo(x0,0);g.lineTo(x0,bot);g.stroke();if(x1-x0>1.2*u||mm%24===0){g.fillStyle=TM;g.fillText('C'+(mm/12-1),x0+2*u,bot-3*u)}}}}
 else{const small=W<380*u;for(const f of [20,30,40,50,60,70,80,90,100,200,300,400,500,600,700,800,900,1000,2000,3000,4000,5000,6000,7000,8000,9000,10000,20000]){if(f>=fm*.98||f<=20)continue;const major=[100,1000,10000].includes(f),lab=[50,100,200,500,1000,2000,5000,10000].includes(f);const x=xOfF(f,W,fm);g.strokeStyle=major?GL2:GL;g.beginPath();g.moveTo(x,0);g.lineTo(x,bot);g.stroke();
  if(lab&&(!small||major)){g.fillStyle=TM;g.fillText(f>=1000?f/1000+'k':''+f,x+3*u,H-4*u)}}}
 g.fillStyle='rgba(0,0,0,.35)';g.fillRect(0,bot,W,1);return bot}
const srcAvg=s=>s.bron==='file'&&E.track&&E.track.an&&E.kind==='track'?{a:E.track.an.avg,bh:E.track.an.bh,n:'Track'}:{a:AVD.M,bh:E.sr/8192,n:'Gem.'};
const refOff=src=>meanDb(src.a,src.bh)-meanDb(E.ref.an.avg,E.ref.an.bh);
const EQF=[60,120,250,500,1000,2000,4000,8000];
function eqSug(m){if(!(E.ref&&E.ref.an))return null;const src=srcAvg(m.s),ra=E.ref.an,off=refOff(src),amt=+m.s.amt;return EQF.filter(f=>f<E.sr/2).map(f=>{const d=smDb(src.a,src.bh,f,1)-(smDb(ra.avg,ra.bh,f,1)+off);return{f,g:clamp(-d*amt,-9,9)}})}
function legend(g,W,u,items){g.font=fnt(10.5*u);let x=W-8*u;g.textAlign='right';for(let i=items.length-1;i>=0;i--){const[t,c]=items[i];g.fillStyle=TX;g.fillText(t,x,16*u);x-=g.measureText(t).width+6*u;g.fillStyle=c;g.fillRect(x-9*u,11*u,9*u,2*u);x-=17*u}g.textAlign='left'}
/* LED-ladder: segmenten met verlichte en gedoofde kleur */
function ledLadder(g,x,y,w,h,v01,colorAt,u,pk01,vertical=true){const seg=Math.max(3,Math.round(3.2*u)),gap=Math.max(1,Math.round(u)),len=vertical?h:w,n=Math.max(4,Math.floor(len/(seg+gap)));g.fillStyle='#07090c';g.fillRect(x-gap,y-gap,w+2*gap,h+2*gap);
 for(let i=0;i<n;i++){const t=(i+.5)/n,on=t<=v01,c=colorAt(t);g.fillStyle=on?c:rgba(c.startsWith('#')?c:'#444444',.12);if(vertical)g.fillRect(x,y+h-(i+1)*(seg+gap)+gap,w,seg);else g.fillRect(x+i*(seg+gap),y,seg,h)}
 if(pk01>0){const i=Math.min(n-1,Math.floor(pk01*n));g.fillStyle=colorAt(pk01);if(vertical)g.fillRect(x,y+h-(i+1)*(seg+gap)+gap,w,seg);else g.fillRect(x+i*(seg+gap),y,seg,h)}}
/* hardware-schroefje */
function screw(g,x,y,r){const gr=g.createRadialGradient(x-r*.3,y-r*.3,r*.1,x,y,r);gr.addColorStop(0,'#f4f5f7');gr.addColorStop(1,'#7c8087');g.fillStyle=gr;g.beginPath();g.arc(x,y,r,0,7);g.fill();g.strokeStyle='rgba(0,0,0,.45)';g.lineWidth=Math.max(1,r*.28);g.beginPath();g.moveTo(x-r*.65,y-r*.2);g.lineTo(x+r*.65,y+r*.2);g.stroke()}
function rrect(g,x,y,w,h,r){g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath()}

/* ===== modules: tekenen ===== */
function paintSpec(g,W,H,m,dt,T,u){bg(g,W,H);const s=m.s,fm=Math.min(+s.max,E.sr/2),tilt=+s.tilt,top=4*u,bot=fgrid(g,W,H,fm,u,s.ax);
 const dT=tilt?5:-10,dB=dT-100,yOf=v=>top+(bot-top)*clamp((dT-v)/(dT-dB),0,1);
 g.font=mfnt(9.5*u);for(let d=dT-10;d>dB;d-=10){const y=yOf(d),lab=(d-dT)%20===0;g.strokeStyle=lab?GL2:GL;g.beginPath();g.moveTo(0,y);g.lineTo(W,y);g.stroke();if(lab){g.fillStyle=TM;g.fillText(d,3*u,y-3*u)}}
 if(s.ref==='verschil'){paintDiff(g,W,H,m,u,fm,top,bot);glass(g,W,H);return}
 const strp=s.sty==='strepen',step=Math.max(1,Math.round((strp?6:2)*u)),bh=E.sr/8192,heat=+s.heat;
 const chs=s.ch==='lr'?[['R',C.acc2],['L',C.acc]]:s.ch==='ms'?[['S',C.acc2],['M',C.acc]]:[['M',C.acc]],xs=k=>Math.min(W,k*step);
 chs.forEach(([c,col],ci)=>{const main=ci===chs.length-1,ys=curve(FD[c],bh,W,step,fm,tilt).map(yOf);
  if(strp||heat){g.globalAlpha=main?.92:.55;for(let k=0;k<ys.length;k++){const y=ys[k];g.fillStyle=heat?lutC(LUT.heat,1-(y-top)/(bot-top)):col;g.fillRect(k*step,y,strp?step-Math.max(1,u):step,bot-y)}g.globalAlpha=1}
  else{const gr=g.createLinearGradient(0,top,0,bot);gr.addColorStop(0,rgba(col,main?.55:.28));gr.addColorStop(.6,rgba(col,main?.16:.08));gr.addColorStop(1,rgba(col,0));g.beginPath();g.moveTo(0,bot);smoothPath(g,xs,ys,true);g.lineTo(W,bot);g.closePath();g.fillStyle=gr;g.fill()}
  if(!strp){g.beginPath();smoothPath(g,xs,ys);glowStroke(g,heat?'#ffffff':mix(col,'#ffffff',.25),main?1.5:1.2,u)}
  if(+s.pk){const p=curve(PK[c],bh,W,step,fm,tilt).map(yOf);g.beginPath();smoothPath(g,xs,p);g.strokeStyle=rgba(heat?'#ffffff':col,.45);g.lineWidth=u;g.stroke()}});
 const leg=[];if(s.ch!=='m')leg.push([s.ch==='lr'?'L':'M',C.acc],[s.ch==='lr'?'R':'S',C.acc2]);
 const showRef=s.ref!=='uit'&&E.ref&&E.ref.an,src=srcAvg(s);
 if(+s.avg||showRef){const a=curve(src.a,src.bh,W,step,fm,tilt).map(yOf);g.setLineDash([5*u,4*u]);g.beginPath();smoothPath(g,xs,a);g.strokeStyle=rgba(C.src,.75);g.lineWidth=1.2*u;g.stroke();g.setLineDash([]);leg.push([showRef?'Bron':src.n,C.src])}
 if(showRef){const r=curve(E.ref.an.avg,E.ref.an.bh,W,step,fm,tilt,s.ref==='gelijk'?refOff(src):0).map(yOf);g.beginPath();smoothPath(g,xs,r);glowStroke(g,C.tgt,1.5,u);leg.push(['Referentie'+(s.ref==='gelijk'?' (gelijk vol.)':''),C.tgt])}
 legend(g,W,u,leg);if(s.ref!=='uit'&&!(E.ref&&E.ref.an))msg(g,W,H*.5,u,'Laad een referentietrack met de knop Referentie');
 if(!E.active&&!T.seen)msg(g,W,H,u,'Wacht op geluid: open een track of kies Intern of Extern');else T.seen=1;glass(g,W,H)}
function paintDiff(g,W,H,m,u,fm,top,bot){if(!(E.ref&&E.ref.an)){msg(g,W,H,u,'Laad een referentietrack (knop Referentie) om het verschil met je track te zien');return}
 const s=m.s,src=srcAvg(s),ra=E.ref.an,off=refOff(src),mid=(top+bot)/2,R=15,yOf=d=>mid-(bot-top)/2*clamp(d/R,-1,1),step=Math.max(2,Math.round(3*u));
 bg(g,W,H);fgrid(g,W,H,fm,u,s.ax);g.font=mfnt(9.5*u);for(const d of [-12,-6,6,12]){const y=yOf(d);g.strokeStyle=GL;g.beginPath();g.moveTo(0,y);g.lineTo(W,y);g.stroke();if(Math.abs(d)<12){g.fillStyle=TM;g.textAlign='right';g.fillText((d>0?'+':'−')+Math.abs(d),W-4*u,y-3*u);g.textAlign='left'}}
 g.strokeStyle='rgba(220,230,245,.3)';g.beginPath();g.moveTo(0,mid);g.lineTo(W,mid);g.stroke();
 const ys=[];for(let x=0;x<=W+step;x+=step){const f=fOfX(x,W,fm);ys.push(smDb(src.a,src.bh,f,1/3)-(smDb(ra.avg,ra.bh,f,1/3)+off))}
 const yy=ys.map(yOf),xs=k=>k*step;for(const [sgn,col] of [[1,C.acc],[-1,C.acc2]]){const gr=g.createLinearGradient(0,sgn>0?top:bot,0,mid);gr.addColorStop(0,rgba(col,.55));gr.addColorStop(1,rgba(col,.05));g.save();g.beginPath();g.rect(0,sgn>0?top:mid,W,(bot-top)/2);g.clip();g.beginPath();g.moveTo(0,mid);smoothPath(g,xs,yy,true);g.lineTo(W,mid);g.closePath();g.fillStyle=gr;g.fill();g.restore()}
 g.beginPath();smoothPath(g,xs,yy);glowStroke(g,C.src,1.3,u);
 const eq=eqSug(m);g.font=mfnt(9.5*u);g.textAlign='center';for(const b of eq){if(b.f>fm)continue;const x=xOfF(b.f,W,fm),y=yOf(b.g);g.fillStyle=C.tgt;g.beginPath();g.arc(x,y,4*u,0,7);g.fill();g.fillText(Math.abs(b.g)<.05?'0.0':(b.g>=0?'+':'−')+Math.abs(b.g).toFixed(1),x,y+(b.g>=0?-8:16)*u)}g.textAlign='left';
 g.font=fnt(10.5*u);g.fillStyle=TX;g.fillText(W>620*u?'Bron − referentie · boven = meer dan de referentie · paarse punten = EQ-voorstel ('+Math.round(+s.amt*100)+'%)':'Bron − referentie · paars = EQ-voorstel',8*u,16*u)}

function paintSgram(g,W,H,m,dt,T,u){const s=m.s,key=s.cm+s.or+s.mot+W+'x'+H;
 if(!T.c||T.key!==key){T.c=mkCanvas(W,H);T.x=T.c.getContext('2d');T.x.fillStyle=lutC(LUT[s.cm],0);T.x.fillRect(0,0,W,H);T.key=key;T.acc=0;T.sw=0}
 const lie=s.or==='lig',len=lie?W:H,span=lie?H:W,fm=Math.min(+s.max,E.sr/2),lut=LUT[s.cm],fl=+s.rng,bh=E.sr/8192,x=T.x;
 if(E.active&&!m.frz&&dt>0){T.acc+=dt*len/(+s.secs);let n=Math.floor(T.acc);T.acc-=n;n=Math.min(n,len);
  if(n>0){const id=lie?x.createImageData(1,span):x.createImageData(span,1),px=id.data;
   for(let k=0;k<span;k++){const a=lie?span-k-1:k,v=colMax(FD.M,fOfX(a,span,fm),fOfX(a+1,span,fm),bh),ci=clamp(Math.round((v-fl)/(-15-fl)*255),0,255)*3,o=k*4;px[o]=lut[ci];px[o+1]=lut[ci+1];px[o+2]=lut[ci+2];px[o+3]=255}
   if(s.mot==='scroll'){if(lie){x.drawImage(T.c,n,0,W-n,H,0,0,W-n,H);for(let j=0;j<n;j++)x.putImageData(id,W-n+j,0)}else{x.drawImage(T.c,0,0,W,H-n,0,n,W,H-n);for(let j=0;j<n;j++)x.putImageData(id,0,j)}}
   else{for(let j=0;j<n;j++){const p=(T.sw+j)%len;lie?x.putImageData(id,p,0):x.putImageData(id,0,p)}T.sw=(T.sw+n)%len}}}
 g.drawImage(T.c,0,0);
 if(s.mot==='sweep'){g.fillStyle=C.acc;lie?g.fillRect(T.sw,0,2*u,H):g.fillRect(0,T.sw,W,2*u)}
 const light=s.cm==='abrikoos';g.font=mfnt(9.5*u);g.fillStyle=light?'rgba(20,10,5,.75)':'rgba(230,236,245,.8)';
 for(const f of [50,100,200,500,1000,2000,5000,10000]){if(f>=fm*.95)continue;const p=xOfF(f,span,fm),t=f>=1000?f/1000+'k':''+f,maj=[100,1000,10000].includes(f);if(lie){const y=H-p;g.fillRect(0,y,(maj?7:4)*u,1);if(maj||span>260*u)g.fillText(t,9*u,y+3.5*u)}else{g.fillRect(p,H-(maj?7:4)*u,1,(maj?7:4)*u);if(maj||span>420*u)g.fillText(t,p+3*u,H-8*u)}}
 g.fillStyle=light?'rgba(20,10,5,.6)':TM;g.textAlign='right';g.fillText(lie?'−'+s.secs+' s':'',W-6*u,H-5*u);g.textAlign='left';
 if(!E.active&&!T.seen)msg(g,W,H,u,'Spectrogram start zodra er geluid is');else T.seen=1;glass(g,W,H)}

function paintScope(g,W,H,m,dt,T,u){bg(g,W,H);const s=m.s,sr=E.sr,d=SC.m,N=d.length,win=Math.min(Math.round(+s.win/1000*sr),N-1),z=+s.zoom,mid=H/2,amp=H*.44*z;
 for(let i=1;i<10;i++){g.fillStyle=GL;g.fillRect(W*i/10,0,1,H)}g.fillStyle=GL2;g.fillRect(0,mid,W,1);g.font=mfnt(9*u);for(const db of [0,-6,-12,-18,-24]){const a=Math.pow(10,db/20)*amp;if(a>H*.5)continue;g.fillStyle=db===0?rgba(C.warn,.5):GL;g.fillRect(0,mid-a,W,1);g.fillRect(0,mid+a,W,1);g.fillStyle=TM;g.textAlign='right';g.fillText(db===0?'0 dB':db,W-4*u,mid-a-2*u);g.textAlign='left'}
 g.fillStyle=TM;g.font=mfnt(9.5*u);g.fillText((+s.win)+' ms'+(z>1?' · '+z+'×':''),6*u,14*u);
 if(!E.active&&!T.seen){msg(g,W,H,u,'Wacht op geluid');glass(g,W,H);return}T.seen=1;
 let st=N-win;if(+s.win<=50){const lim=Math.max(1,N-win-Math.min(Math.round(sr/25),N-win-1));for(let i=N-win;i>lim;i--)if(d[i-1]<0&&d[i]>=0){st=i;break}}
 const bands=s.kl==='banden',stp=Math.max(1,Math.round(u)),spp=win/W,B1=hex(C.b1),B2=hex(C.b2),B3=hex(C.b3),thrA=s.thr!=null?Math.pow(10,s.thr/20):0;let py=null;g.globalCompositeOperation='lighter';
 for(let x=0;x<W;x+=stp){const i0=st+Math.floor(x*spp),i1=Math.max(i0+1,st+Math.floor((x+stp)*spp));let mn=1e9,mx=-1e9,el=0,em=0,eh=0;
  for(let i=i0;i<i1&&i<N;i++){const v=d[i];if(v<mn)mn=v;if(v>mx)mx=v;if(bands){el+=SC.lo[i]*SC.lo[i];em+=SC.mi[i]*SC.mi[i];eh+=SC.hi[i]*SC.hi[i]}}
  let y0=mid-mx*amp,y1=mid-mn*amp;if(py!==null){y0=Math.min(y0,py);y1=Math.max(y1,py)}py=mid-((mn+mx)/2)*amp;y0=clamp(y0,0,H);y1=clamp(y1,0,H);
  let col;const over=mx>=1||mn<=-1||thrA&&(mx>=thrA||mn<=-thrA);if(over)col=C.warn;else if(bands){const a=el,b=em*3,c=eh*10,t=a+b+c+1e-12;col=`rgb(${(a*B1[0]+b*B2[0]+c*B3[0])/t|0},${(a*B1[1]+b*B2[1]+c*B3[1])/t|0},${(a*B1[2]+b*B2[2]+c*B3[2])/t|0})`}else col=C.acc;
  g.fillStyle=col;g.globalAlpha=.22;g.fillRect(x-u,y0-1.5*u,stp+2*u,Math.max(1.5*u,y1-y0)+3*u);g.globalAlpha=1;g.fillRect(x,y0,stp,Math.max(1.5*u,y1-y0))}
 g.globalCompositeOperation='source-over';
 if(bands){g.font=fnt(9.5*u);[['laag',C.b1],['midden',C.b2],['hoog',C.b3]].forEach(([t,c],i)=>{g.fillStyle=c;g.fillText(t,W-(190-i*46)*u,14*u)})}
 if(s.thr!=null){const a=thrA*amp;g.setLineDash([4*u,3*u]);g.strokeStyle=C.warn;g.lineWidth=u;g.beginPath();g.moveTo(0,mid-a);g.lineTo(W,mid-a);g.moveTo(0,mid+a);g.lineTo(W,mid+a);g.stroke();g.setLineDash([]);g.fillStyle=C.warn;g.font=mfnt(9.5*u);g.fillText('drempel '+f1(s.thr)+' dB',6*u,mid-a-3*u)}
 if(T.py!=null){const y=T.py*H,v=Math.abs(mid-y)/amp,db=20*Math.log10(Math.max(v,1e-5));g.strokeStyle='rgba(255,255,255,.55)';g.lineWidth=1;g.beginPath();g.moveTo(0,y);g.lineTo(W,y);g.stroke();g.fillStyle=TX;g.font=mfnt(10*u);g.fillText(f1(db)+' dB · Ctrl-klik vastzetten',6*u,y-4*u)}glass(g,W,H)}

/* --- hardware VU-meter: verlichte wijzerplaat, zwarte naald met veer --- */
function vuFace(w,h,lab,u){const c=mkCanvas(w,h),x=c.getContext('2d');
 const bz=Math.max(3,5*u);const gr0=x.createLinearGradient(0,0,0,h);gr0.addColorStop(0,'#3a3d44');gr0.addColorStop(.5,'#202227');gr0.addColorStop(1,'#111216');x.fillStyle=gr0;rrect(x,0,0,w,h,8*u);x.fill();
 const fw=w-2*bz,fh=h-2*bz,fx=bz,fy=bz,gr=x.createRadialGradient(fx+fw/2,fy+fh*.95,fh*.1,fx+fw/2,fy+fh*.7,Math.max(fw,fh)*.85);gr.addColorStop(0,'#fff3cf');gr.addColorStop(.55,'#f1dca2');gr.addColorStop(1,'#c9ab66');x.fillStyle=gr;rrect(x,fx,fy,fw,fh,5*u);x.fill();
 const cx=fx+fw/2,R=Math.min(fw*.46,fh*.78),cy=fy+fh*.5+R*.62,a0=-.82,a1=.82,lo=.1,hi=Math.pow(10,3/20),ang=db=>a0+(a1-a0)*clamp((Math.pow(10,db/20)-lo)/(hi-lo),0,1),P=(a,r)=>[cx+Math.sin(a)*r,cy-Math.cos(a)*r];
 x.strokeStyle='#1b1712';x.lineWidth=Math.max(1,1.3*u);x.beginPath();x.arc(cx,cy,R,-Math.PI/2+a0,-Math.PI/2+ang(0));x.stroke();x.strokeStyle='#c5281c';x.lineWidth=Math.max(2,4*u);x.beginPath();x.arc(cx,cy,R+1.6*u,-Math.PI/2+ang(0),-Math.PI/2+a1);x.stroke();
 x.textAlign='center';const fsz=clamp(R/9,7*u,13*u);x.font=fnt(fsz,'600');
 for(const t of [-20,-10,-7,-5,-3,-2,-1,0,1,2,3]){const a=ang(t),[x1,y1]=P(a,R),[x2,y2]=P(a,R-(t%5===0||t>-3?9:6)*u),[x3,y3]=P(a,R+12*u);x.strokeStyle=t>0?'#c5281c':'#1b1712';x.lineWidth=Math.max(1,1.2*u);x.beginPath();x.moveTo(x1,y1);x.lineTo(x2,y2);x.stroke();if(R>55*u||[-20,-10,-5,0,3].includes(t)){x.fillStyle=t>0?'#c5281c':'#1b1712';x.fillText(t>0?'+'+t:''+Math.abs(t),x3,y3+fsz*.35)}}
 for(let p=0;p<=100;p+=10){const a=a0+(a1-a0)*p/100,[x1,y1]=P(a,R*.8),[x2,y2]=P(a,R*.8-4*u);x.strokeStyle='rgba(27,23,18,.55)';x.lineWidth=1;x.beginPath();x.moveTo(x1,y1);x.lineTo(x2,y2);x.stroke()}
 x.fillStyle='#1b1712';x.font=fnt(clamp(R/4.2,12*u,30*u),'700');x.fillText('VU',cx,cy-R*.36);x.font=fnt(clamp(R/10,7*u,11*u),'500');x.fillText(lab,cx,cy-R*.36+clamp(R/7,10*u,18*u));
 x.fillStyle='rgba(27,23,18,.55)';x.font=fnt(clamp(R/12,7*u,10*u));x.textAlign='left';x.fillText('−',fx+8*u,cy-R*.15);x.textAlign='right';x.fillText('+',fx+fw-8*u,cy-R*.15);
 const gl=x.createLinearGradient(0,fy,0,fy+fh*.5);gl.addColorStop(0,'rgba(255,255,255,.35)');gl.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=gl;rrect(x,fx,fy,fw,fh*.5,5*u);x.fill();
 const sr=Math.max(2,2.6*u);screw(x,bz*.5+sr*.1+2*u,bz*.5+sr*.1+2*u,sr);screw(x,w-bz*.5-2*u,bz*.5+2*u,sr);screw(x,bz*.5+2*u,h-bz*.5-2*u,sr);screw(x,w-bz*.5-2*u,h-bz*.5-2*u,sr);
 return{c,cx,cy,R,ang,fx,fy,fw,fh}}
function vuDial(g,x0,y0,w,h,v,lab,u,T,k,dt,peak){const key=w+'x'+h+lab;if(!T[k+'f']||T[k+'k']!==key){T[k+'f']=vuFace(w,h,lab,u);T[k+'k']=key}const F=T[k+'f'];g.drawImage(F.c,x0,y0);
 const tgt=clamp(v,-26,4);let p=T[k+'p'],vel=T[k+'v']||0;if(p===undefined)p=-26;const kk=90,cc=2*Math.sqrt(kk)*.62,st=Math.max(1,Math.ceil(dt/.004)),h2=dt/st;for(let i=0;i<st;i++){vel+=(kk*(tgt-p)-cc*vel)*h2;p+=vel*h2}T[k+'p']=p;T[k+'v']=vel;
 const a=F.ang(clamp(p,-24,4.5)),cx=x0+F.cx,cy=y0+F.cy,L=F.R*1.04;g.save();g.beginPath();rrect(g,x0+F.fx,y0+F.fy,F.fw,F.fh,5*u);g.clip();
 g.strokeStyle='rgba(0,0,0,.22)';g.lineWidth=2.4*u;g.beginPath();g.moveTo(cx+3*u,cy+3*u);g.lineTo(cx+Math.sin(a)*L+3*u,cy-Math.cos(a)*L+3*u);g.stroke();
 g.strokeStyle='#0d0c0b';g.lineWidth=1.6*u;g.beginPath();g.moveTo(cx,cy);g.lineTo(cx+Math.sin(a)*L,cy-Math.cos(a)*L);g.stroke();g.restore();
 const lx=x0+F.fx+F.fw-12*u,ly=y0+F.fy+12*u;g.fillStyle=peak?'#ff2a1a':'#5a1a14';g.beginPath();g.arc(lx,ly,4*u,0,7);g.fill();if(peak){g.fillStyle='rgba(255,60,40,.35)';g.beginPath();g.arc(lx,ly,9*u,0,7);g.fill()}}
function paintVU(g,W,H,m,dt,T,u){g.fillStyle='#15161a';g.fillRect(0,0,W,H);const s=m.s,ref=+s.ref,l=pdb(VU.pl)-ref,r=pdb(VU.pr)-ref,mo=pdb((VU.pl+VU.pr)/2)-ref,lit=nowT()-LM.clip<1200,p=6*u;
 if(s.st==='naald'){if(s.ch==='lr'&&W>H*1.25){let w=Math.floor((W-3*p)/2),h=Math.floor(Math.min(H-2*p,w*.78));w=Math.min(w,Math.floor(h*1.45));const x0=(W-2*w-p)/2,y=(H-h)/2;vuDial(g,x0,y,w,h,l,'LEFT · 0 VU = '+ref+' dBFS',u,T,'l',dt,lit);vuDial(g,x0+w+p,y,w,h,r,'RIGHT',u,T,'r',dt,lit)}
  else if(s.ch==='lr'){const h=Math.floor((H-3*p)/2),w=Math.floor(Math.min(W-2*p,h*1.5)),x=(W-w)/2;vuDial(g,x,p,w,h,l,'LEFT',u,T,'l',dt,lit);vuDial(g,x,2*p+h,w,h,r,'RIGHT',u,T,'r',dt,lit)}
  else{const h=Math.floor(Math.min(H-2*p,(W-2*p)*.75)),w=Math.floor(Math.min(W-2*p,h*1.45));vuDial(g,(W-w)/2,(H-h)/2,w,h,mo,'0 VU = '+ref+' dBFS',u,T,'m',dt,lit)}return}
 bg(g,W,H);const K=+s.st.slice(1),lo=-24,top=12*u,bot=H-16*u,v01=v=>clamp((v-lo)/(K-lo),0,1),col=t=>{const v=lo+t*(K-lo);return v>4?LED.ov:v>0?LED.hi:LED.ok};
 const chs=s.ch==='lr'?[[pdb(VU.pl),VU.kl,'L'],[pdb(VU.pr),VU.kr,'R']]:[[pdb((VU.pl+VU.pr)/2),Math.max(VU.kl,VU.kr),'M']];const bw=Math.min(30*u,(W-90*u)/chs.length-14*u),x0=W/2-(chs.length*(bw+14*u))/2+18*u;
 g.font=mfnt(9.5*u);g.textAlign='right';for(const t of [K,K-4,4,0,-4,-8,-12,-20].filter((v,i,a)=>a.indexOf(v)===i&&v<=K&&v>=lo)){const yy=bot-(bot-top)*v01(t);g.fillStyle=t>4?'#ff6b6b':t>0?'#f5c542':TM;g.fillText((t>0?'+':'')+t,x0-8*u,yy+3*u)}g.textAlign='left';
 chs.forEach(([rm,pk,lab],i)=>{const x=x0+i*(bw+14*u);ledLadder(g,x,top,bw,bot-top,v01(rm+K),col,u,v01(pk+K));g.fillStyle=TM;g.font=fnt(10*u);g.textAlign='center';g.fillText(lab,x+bw/2,H-3*u);g.textAlign='left'});
 g.fillStyle=TX;g.font=fnt(11*u,'600');g.fillText('K-'+K,8*u,16*u);g.fillStyle=lit?'#ff2a1a':'#3a1612';g.beginPath();g.arc(W-12*u,12*u,4*u,0,7);g.fill();glass(g,W,H)}

function paintLoud(g,W,H,m,dt,T,u){bg(g,W,H);const t=S.tgt,tp=S.tp,lo=-42,hi=0,top=12*u,bot=H-22*u,v01=v=>clamp((v-lo)/(hi-lo),0,1),bw=Math.min(20*u,W*.06);
 const col=q=>{const v=lo+q*(hi-lo);return v>t+1?LED.ov:v>t-1?LED.ok:v>t-6?'#7fd6a8':LED.lo};let x=10*u;g.font=mfnt(9*u);
 for(const[v,lab] of [[LM.m,'M'],[LM.s,'S']]){ledLadder(g,x,top,bw,bot-top,isFinite(v)?v01(v):0,col,u,0);g.fillStyle=TM;g.textAlign='center';g.fillText(lab,x+bw/2,H-8*u);g.textAlign='left';x+=bw+7*u}
 g.fillStyle=C.acc;const yt=bot-(bot-top)*v01(t);g.fillRect(6*u,yt-u,x-8*u,2*u);g.fillStyle=TM;for(const v of [-36,-24,-12,0])g.fillText(v,x,bot-(bot-top)*v01(v)+3*u);
 const X=x+26*u,AW=W-X-10*u,I=LM.i,ok=Math.abs(I-t)<=1,ov=I>t+1,big=clamp(Math.min(AW/5,H/5.4),14*u,50*u);
 g.fillStyle='#05070a';rrect(g,X-6*u,top-2*u,AW+8*u,big+30*u,6*u);g.fill();g.strokeStyle='rgba(140,165,200,.12)';g.lineWidth=1;g.stroke();
 g.fillStyle=TM;g.font=fnt(10*u);g.fillText('GEÏNTEGREERD',X,top+11*u);g.textAlign='right';g.fillText('LUFS',X+AW-4*u,top+11*u);g.textAlign='left';
 const ic=!isFinite(I)?'rgba(226,232,242,.35)':ok?LED.ok:ov?'#ff6b4d':'#e9eef6';g.font=mfnt(big,'500');g.fillStyle=rgba(ic.startsWith('#')?ic:'#e9eef6',.12);g.fillText(f1(I).replace(/[0-9]/g,'8'),X,top+14*u+big);g.fillStyle=ic;g.fillText(f1(I),X,top+14*u+big);
 {const sy=top+big+22*u,sw=AW-4*u,lo2=t-18,hi2=t+6,p=v=>clamp((v-lo2)/(hi2-lo2),0,1),gr=g.createLinearGradient(X,0,X+sw,0);gr.addColorStop(0,LED.ok);gr.addColorStop(p(t-1),LED.ok);gr.addColorStop(p(t+1),LED.hi);gr.addColorStop(p(t+2.5),C.warn);gr.addColorStop(1,C.warn);g.globalAlpha=.85;g.fillStyle=gr;g.fillRect(X,sy,sw,3*u);g.globalAlpha=1;if(isFinite(LM.s)){g.fillStyle='#fff';g.fillRect(X+sw*p(LM.s)-u,sy-3*u,2*u,9*u)}}
 const rows=[['Kort',f1(LM.s),'LUFS'],['Moment',f1(LM.m),'LUFS'],['True peak',f1(LM.tpMax),'dBTP',LM.tpMax>tp],['LRA',f1(LM.lra),'LU'],['PSR',f1(LM.tpS-LM.s),'dB'],['Max kort',f1(LM.sMax),'LUFS']];
 const y0=top+big+46*u,two=AW>280*u,rh=clamp((bot+14*u-y0)/(two?3:6),13*u,26*u),fs=Math.min(12.5*u,rh*.7);
 rows.forEach((r,i)=>{const c=two?i%2:0,rw=two?Math.floor(i/2):i,cw=two?AW/2:AW,cx=X+c*cw,cy=y0+rw*rh;if(cy>H-4*u)return;g.font=fnt(fs*.86);g.fillStyle=TM;g.fillText(r[0],cx,cy);g.textAlign='right';g.font=mfnt(fs,'500');g.fillStyle=r[3]?'#ff4d4d':TX;g.fillText(r[1],cx+cw-36*u,cy);g.font=fnt(fs*.72);g.fillStyle=TM;g.textAlign='left';g.fillText(r[2],cx+cw-32*u,cy)});
 g.fillStyle=TM;g.font=fnt(9.5*u);g.fillText('Doel '+f1(t,0)+' LUFS · TP ≤ '+f1(tp)+' dBTP',X,H-6*u);glass(g,W,H)}

function paintHist(g,W,H,m,dt,T,u){bg(g,W,H);const s=m.s,t=S.tgt,tr=E.kind==='track'&&E.track&&HI.tr,lo=-42,hi=0,top=8*u,bot=H-16*u,y=v=>bot-(bot-top)*clamp((v-lo)/(hi-lo),0,1);
 g.fillStyle='rgba(54,214,138,.07)';g.fillRect(0,y(t+1),W,y(t-1)-y(t+1));
 g.font=mfnt(9.5*u);for(const v of [-36,-30,-24,-18,-12,-6]){g.fillStyle=GL;g.fillRect(0,y(v),W,1);g.fillStyle=TM;g.fillText(v,W-22*u,y(v)-2*u)}
 let arr,n,off=0;if(tr){arr=s.meas==='moment'?HI.trm:HI.tr;n=arr.length}else{arr=s.meas==='moment'?HI.livem:HI.live;n=(+s.win)*600;off=arr.length-n}
 const step=Math.max(1,Math.round(u)),pts=[];for(let x=0;x<W;x+=step){const a=Math.floor(x/W*n)+off,b=Math.max(a+1,Math.floor((x+step)/W*n)+off);let v=-Infinity;for(let i=Math.max(0,a);i<b&&i<arr.length;i++){const q=arr[i];if(q>v)v=q}pts.push(isFinite(v)&&v>=lo?v:null)}
 const gr=g.createLinearGradient(0,top,0,bot);gr.addColorStop(0,rgba(C.acc,.55));gr.addColorStop(1,rgba(C.acc,.04));
 pts.forEach((v,i)=>{if(v===null)return;const yv=y(v),x=i*step;g.fillStyle=v>t+1?'rgba(255,59,59,.75)':gr;g.fillRect(x,yv,step,bot-yv)});
 g.beginPath();let pen=false;pts.forEach((v,i)=>{if(v===null){pen=false;return}const yy=y(v);if(!pen){g.moveTo(i*step,yy);pen=true}else g.lineTo(i*step,yy)});glowStroke(g,mix(C.acc,'#ffffff',.3),1.2,u);
 {const tpa=tr?HI.trp:HI.livep;if(tpa){for(let x=0;x<W;x+=step){const a=Math.floor(x/W*n)+off,b=Math.max(a+1,Math.floor((x+step)/W*n)+off);let v=-Infinity;for(let i=Math.max(0,a);i<b&&i<tpa.length;i++){const q=tpa[i];if(q>v)v=q}if(!isFinite(v))continue;g.fillStyle=v>S.tp?C.warn:v>S.tp-3?LED.hi:rgba(LED.ok,.6);g.fillRect(x,bot-3*u,step,3*u);if(v>S.tp){g.fillRect(x,top,step,4*u)}}}}
 g.setLineDash([4*u,4*u]);g.strokeStyle=LED.ok;g.lineWidth=1.2*u;g.beginPath();g.moveTo(0,y(t));g.lineTo(W,y(t));g.stroke();
 if(isFinite(LM.i)){g.strokeStyle='rgba(235,240,250,.8)';g.beginPath();g.moveTo(0,y(LM.i));g.lineTo(W,y(LM.i));g.stroke()}g.setLineDash([]);
 g.font=fnt(10.5*u);g.fillStyle=LED.ok;g.fillText('doel '+f1(t,0),6*u,y(t)-4*u);if(isFinite(LM.i)){g.fillStyle=TX;g.fillText('I '+f1(LM.i),6*u,y(LM.i)+13*u)}
 g.font=mfnt(9.5*u);g.fillStyle=TM;
 if(tr){const d=E.track.buf.duration;for(let i=0;i<=4;i++){const tt=d*i/4,x=W*i/4;g.textAlign=i===0?'left':i===4?'right':'center';g.fillText(fmtT(tt),x,H-3*u)}g.textAlign='left';if(E.ab==='A'){const px=tpos()/d*W;g.fillStyle='rgba(255,255,255,.9)';g.fillRect(px,top,1.5*u,bot-top)}}
 else{g.fillText('−'+s.win+' min',4*u,H-3*u);g.textAlign='right';g.fillText('nu',W-4*u,H-3*u);g.textAlign='left'}
 if(!E.active&&!(tr&&HI.tr.some(v=>v===v))&&!HI.live.length)msg(g,W,H,u,'Het verloop over het hele nummer verschijnt hier tijdens het afspelen');glass(g,W,H)}

function paintImg(g,W,H,m,dt,T,u){bg(g,W,H);const v=m.s.view;let gw=0;
 if(v!=='banden'){gw=v==='vector'?W:Math.min(H,W*.48);const sz=Math.min(gw,H)-14*u,cx=gw/2,cy=H/2,r=sz/2;
  const key=Math.round(gw)+'x'+H;if(!T.ph||T.pk!==key){T.ph=mkCanvas(Math.ceil(gw),H);T.px=T.ph.getContext('2d');T.pk=key}
  const px=T.px;px.globalCompositeOperation='source-over';px.fillStyle=`rgba(6,8,12,${E.active?clamp(dt*9,.12,.6):.08})`;px.fillRect(0,0,gw,H);
  let pk=0;const N=TD.L.length;for(let i=N-2048;i<N;i++){const a=Math.abs(TD.L[i]),b=Math.abs(TD.R[i]);if(a>pk)pk=a;if(b>pk)pk=b}T.ag=Math.max(pk,(T.ag||.1)*.97,.02);const sc=r*.95/T.ag/1.42;
  if(E.active){px.globalCompositeOperation='lighter';px.fillStyle=rgba(C.acc,.28);const ps=1.5*u;for(let i=N-2048;i<N;i+=2){const l=TD.L[i],rr=TD.R[i];px.fillRect(cx+(rr-l)*sc-ps/2,cy-(l+rr)*sc-ps/2,ps,ps)}px.globalCompositeOperation='source-over'}
  g.drawImage(T.ph,0,0);g.strokeStyle=GL2;g.lineWidth=1;g.beginPath();g.moveTo(cx,cy-r);g.lineTo(cx,cy+r);g.moveTo(cx-r*.707,cy-r*.707);g.lineTo(cx+r*.707,cy+r*.707);g.moveTo(cx+r*.707,cy-r*.707);g.lineTo(cx-r*.707,cy+r*.707);g.stroke();g.strokeStyle=GL;g.beginPath();g.arc(cx,cy,r,0,7);g.stroke();g.beginPath();g.arc(cx,cy,r*.5,0,7);g.stroke();
  {const bal=pdb(VU.pl)-pdb(VU.pr),bw=Math.min(gw*.7,sz),bx=cx-bw/2,by=H-8*u,p=clamp(bal/6,-1,1);g.fillStyle=GL2;g.fillRect(bx,by,bw,1);g.fillRect(cx,by-3*u,1,7*u);const red=Math.abs(bal)>=1.5&&E.active;g.fillStyle=red?C.warn:C.acc;g.fillRect(cx+p*bw/2-1.5*u,by-4*u,3*u,9*u);g.font=mfnt(8.5*u);g.fillStyle=red?C.warn:TM;g.textAlign='center';g.fillText(E.active?'balans '+(bal>=0?'L +':'R +')+Math.abs(bal).toFixed(1)+' dB':'balans',cx,by-6*u);g.textAlign='left'}
  g.fillStyle=TM;g.font=fnt(9.5*u);g.fillText('M',cx+3*u,cy-r+10*u);g.fillText('L',cx-r*.707-10*u,cy-r*.707+4*u);g.fillText('R',cx+r*.707+3*u,cy-r*.707+4*u);g.fillText('S',cx+r-8*u,cy-3*u)}
 if(v!=='vector'){const X=gw+10*u,AW=W-X-8*u,names=[['Laag','<200'],['Midden','200–2k'],['Hoog','2k–8k'],['Lucht','>8k']],top=8*u,cmh=30*u,rh=(H-top-cmh-6*u)/4,lw=Math.min(66*u,AW*.28),cw=Math.min(46*u,AW*.2),bx=X+lw,bwid=AW-lw-cw,cxm=bx+bwid/2,ref=E.ref&&E.ref.an&&E.ref.an.w;
  names.forEach(([n,hz],i)=>{const yy=top+i*rh,bh=Math.min(rh*.42,13*u),by=yy+(rh-bh)/2,w=clamp(IM.w[i]/2,0,1),c=IM.c[i],half=bwid/2*w;
   g.fillStyle=TX;g.font=fnt(Math.min(11.5*u,rh*.36));g.fillText(n,X,by+bh*.45);g.fillStyle=TM;g.font=mfnt(Math.min(8.5*u,rh*.26));g.fillText(hz,X,by+bh*.45+10*u);
   g.fillStyle='#05070a';g.fillRect(bx,by,bwid,bh);const col=c<0?LED.ov:c<.3?LED.hi:C.acc,gr=g.createLinearGradient(cxm-half,0,cxm+half,0);gr.addColorStop(0,rgba(col,.35));gr.addColorStop(.5,col);gr.addColorStop(1,rgba(col,.35));g.fillStyle=gr;g.fillRect(cxm-half,by,half*2,bh);
   g.fillStyle='rgba(255,255,255,.35)';g.fillRect(cxm,by-2*u,1,bh+4*u);if(ref){const rw=bwid/2*clamp(ref[i]/2,0,1);g.strokeStyle=C.tgt;g.lineWidth=1.4*u;g.strokeRect(cxm-rw,by-2*u,rw*2,bh+4*u)}
   g.fillStyle=c<0?'#ff6b6b':TX;g.font=mfnt(Math.min(10.5*u,rh*.34));g.textAlign='right';g.fillText((c>=0?'+':'−')+Math.abs(c).toFixed(2),X+AW,by+bh*.75);g.textAlign='left'});
  const cy=H-cmh+4*u,c=IM.c[4];g.fillStyle=TM;g.font=fnt(9.5*u);g.fillText('Correlatie',X,cy+8*u);const cx0=bx,cw2=bwid+cw;ledLadder(g,cx0,cy,cw2,9*u,0,()=>'#2a3240',u,0,false);
  const segs=Math.max(4,Math.floor(cw2/(Math.max(3,Math.round(3.2*u))+Math.max(1,Math.round(u)))));const pos=clamp((c+1)/2,0,1);g.fillStyle=c<0?LED.ov:c<.3?LED.hi:LED.ok;const sw=cw2/segs;g.fillRect(cx0+Math.min(segs-1,Math.floor(pos*segs))*sw,cy-2*u,Math.max(3*u,sw*1.6),13*u);
  g.fillStyle=TM;g.font=mfnt(8.5*u);g.fillText('−1',cx0,cy+21*u);g.textAlign='center';g.fillText('0',cx0+cw2/2,cy+21*u);g.textAlign='right';g.fillText('+1',cx0+cw2,cy+21*u);g.textAlign='left';
  if(E.mono){g.fillStyle=C.acc;g.font=fnt(9.5*u,'600');g.fillText('MONO',X,top+6*u)}}
 if(E.solo){g.fillStyle=C.acc;g.font=fnt(9.5*u,'600');g.textAlign='right';g.fillText('SOLO '+E.solo.toUpperCase(),W-6*u,12*u);g.textAlign='left'}
 if(nowT()-LM.clip<400){g.strokeStyle=C.warn;g.lineWidth=3*u;g.strokeRect(1.5*u,1.5*u,W-3*u,H-3*u)}glass(g,W,H)}

function paintTuner(g,W,H,m,dt,T,u){bg(g,W,H);if(E.active&&!m.frz&&(T.n=(T.n||0)+1)%3===0){const f=pitch(TD.M,E.sr);if(f)T.p={f,t:nowT()}}
 const has=T.p&&nowT()-T.p.t<400,cx=W/2,R=Math.min(W*.42,H*.62),cy=H*.18+R,big=Math.min(W/4.2,H/3.4);
 const n=21;let ct=0,good=false;if(has){const mm=midiOf(T.p.f),r=Math.round(mm);ct=(mm-r)*100;good=Math.abs(ct)<5;T.nm=nName(r)}
 for(let i=0;i<n;i++){const c=-50+i*5,a=(-50+i*5)/50*.95,x=cx+Math.sin(a)*R,y=cy-Math.cos(a)*R,on=has&&Math.abs(ct-c)<2.6,center=i===10;const col=center?LED.ok:Math.abs(c)<=15?LED.hi:LED.ov;
  g.fillStyle=on?col:rgba(col,.12);g.beginPath();g.arc(x,y,(center?5:3.6)*u,0,7);g.fill();if(on){g.fillStyle=rgba(col,.25);g.beginPath();g.arc(x,y,9*u,0,7);g.fill()}}
 g.textAlign='center';g.font=fnt(big,'600');g.fillStyle=!has?'rgba(226,232,242,.25)':good?LED.ok:TX;g.fillText(has?T.nm:'—',cx,cy-R*.18);
 g.font=mfnt(11.5*u);g.fillStyle=TM;g.fillText(has?T.p.f.toFixed(1)+' Hz · '+(ct>=0?'+':'−')+Math.abs(ct).toFixed(0)+' cent':'Geen duidelijke toon',cx,cy-R*.18+20*u);g.textAlign='left';glass(g,W,H)}

/* --- bandrecorder met spoelen --- */
function recPlate(W,H,u){const c=mkCanvas(W,H),x=c.getContext('2d');const gr=x.createLinearGradient(0,0,W,H);gr.addColorStop(0,'#d7dade');gr.addColorStop(.5,'#b8bcc2');gr.addColorStop(1,'#cdd0d5');x.fillStyle=gr;x.fillRect(0,0,W,H);
 let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;for(let y=0;y<H;y+=1){x.fillStyle=rnd()>.5?`rgba(255,255,255,${.05+rnd()*.08})`:`rgba(0,0,0,${.03+rnd()*.05})`;x.fillRect(0,y,W,1)}
 const pb=H*.74;const pg=x.createLinearGradient(0,pb,0,H);pg.addColorStop(0,'#1c1d21');pg.addColorStop(1,'#0e0f12');x.fillStyle=pg;x.fillRect(0,pb,W,H-pb);x.fillStyle='rgba(255,255,255,.18)';x.fillRect(0,pb,W,1);
 const hx=W/2,hy=H*.6,hw=Math.min(W*.18,H*.24),hh=H*.08;x.fillStyle='#2a2c31';rrect(x,hx-hw/2,hy-hh*.2,hw,hh,3*u);x.fill();x.fillStyle='#8c9097';for(let i=0;i<3;i++){const px=hx-hw/2+hw*(i+1)/4;x.fillRect(px-3*u,hy-hh*.35,6*u,hh*.35)}
 x.fillStyle='rgba(20,22,26,.7)';x.font=fnt(Math.max(8,7.5*u),'600');x.textAlign='center';x.fillText('WIS   OPNAME   WEERGAVE',hx,hy+hh+9*u);
 x.font=fnt(Math.max(9,10*u),'700');x.textAlign='left';x.fillStyle='#24262b';x.fillText('PEILBALK',10*u,pb-8*u);x.font=fnt(Math.max(8,8*u),'500');x.fillStyle='rgba(36,38,43,.7)';x.fillText('RT-15 · 38 cm/s',10*u+x.measureText('PEILBALK').width+40*u,pb-8*u);
 const sr=Math.max(2,2.6*u);for(const[a,b] of [[6*u,6*u],[W-6*u,6*u],[6*u,pb-6*u],[W-6*u,pb-6*u]])screw(x,a,b,sr);return c}
function reel(g,cx,cy,R,rp,ang,u){g.fillStyle='rgba(0,0,0,.25)';g.beginPath();g.arc(cx+2*u,cy+3*u,R,0,7);g.fill();
 const tg=g.createRadialGradient(cx,cy,R*.2,cx,cy,rp);tg.addColorStop(0,'#3a2a1d');tg.addColorStop(.92,'#5a4230');tg.addColorStop(1,'#2a1d14');g.fillStyle=tg;g.beginPath();g.arc(cx,cy,rp,0,7);g.fill();
 g.strokeStyle='rgba(255,220,180,.06)';g.lineWidth=1;for(let r=R*.25;r<rp;r+=3*u){g.beginPath();g.arc(cx,cy,r,0,7);g.stroke()}
 g.beginPath();g.arc(cx,cy,R,0,7);for(let k=0;k<3;k++){const a0=ang+k*2*Math.PI/3+.35,a1=a0+1.15;g.moveTo(cx+Math.cos(a0)*R*.3,cy+Math.sin(a0)*R*.3);g.arc(cx,cy,R*.3,a0,a1);g.arc(cx,cy,R*.86,a1,a0,true);g.closePath()}
 const mg=g.createLinearGradient(cx-R,cy-R,cx+R,cy+R);mg.addColorStop(0,'rgba(235,238,242,.92)');mg.addColorStop(.5,'rgba(160,166,174,.9)');mg.addColorStop(1,'rgba(225,228,233,.92)');g.fillStyle=mg;g.fill('evenodd');
 g.strokeStyle='rgba(60,64,70,.6)';g.lineWidth=1.2*u;g.beginPath();g.arc(cx,cy,R,0,7);g.stroke();
 g.fillStyle='#2b2d32';g.beginPath();g.arc(cx,cy,R*.2,0,7);g.fill();g.fillStyle='#c9ccd1';for(let k=0;k<3;k++){const a=ang+k*2*Math.PI/3;g.beginPath();g.arc(cx+Math.cos(a)*R*.12,cy+Math.sin(a)*R*.12,R*.035+u,0,7);g.fill()}g.fillStyle='#9ea2a9';g.beginPath();g.arc(cx,cy,R*.05,0,7);g.fill()}
function paintRec(g,W,H,m,dt,T,u){if(!T.pl||T.pk!==W+'x'+H){T.pl=recPlate(W,H,u);T.pk=W+'x'+H;T.a1=T.a1||0;T.a2=T.a2||0}g.drawImage(T.pl,0,0);
 const run=RC.on||RC.play,tl=1800,el=RC.on?RC.len/E.sr:RC.play?RC.pp:T.last||0;if(RC.on||RC.play)T.last=el;const p=clamp(el/tl,0,1);
 const R=Math.min(W*.2,H*.3),cyR=H*.33,cl=W*.27,cr=W*.73,hub=R*.24,rl=hub+(R*.84-hub)*Math.sqrt(1-p*.97),rr=hub+(R*.84-hub)*Math.sqrt(p*.97+.03);
 if(run&&!m.frz){const v=2.4*R;T.a1-=dt*v/rl;T.a2-=dt*v/rr}
 const hx=W/2,hy=H*.6,rlx=W*.4,rrx=W*.6,ry=H*.57,cap=[W*.63,H*.66];
 g.strokeStyle='#3b2a1c';g.lineWidth=2*u;g.beginPath();g.moveTo(cl-rl*.35,cyR+rl*.94);g.lineTo(rlx,ry+5*u);g.lineTo(hx-W*.09,hy-1*u);g.lineTo(hx+W*.09,hy-1*u);g.lineTo(cap[0],cap[1]-6*u);g.lineTo(rrx+W*.02,ry+5*u);g.lineTo(cr+rr*.35,cyR+rr*.94);g.stroke();
 for(const[x,y,r] of [[rlx,ry,6*u],[rrx+W*.02,ry,6*u],[cap[0],cap[1],5*u]]){const gr=g.createRadialGradient(x-r*.3,y-r*.3,1,x,y,r);gr.addColorStop(0,'#f5f6f8');gr.addColorStop(1,'#6f737a');g.fillStyle=gr;g.beginPath();g.arc(x,y,r,0,7);g.fill()}
 g.fillStyle='#1a1b1f';g.beginPath();g.arc(cap[0]+10*u,cap[1]+6*u,7*u,0,7);g.fill();
 reel(g,cl,cyR,R,rl,T.a1,u);reel(g,cr,cyR,R,rr,T.a2,u);
 const pb=H*.74,ph=H-pb;const t=RC.on?RC.len/E.sr:RC.play?RC.pp:0;const digs=(fmtT(t).padStart(5,'0')+'.'+Math.floor(t*10%10)).split('');const dh=Math.min(ph*.56,26*u),dw=dh*.62,dx=10*u,dy=pb+(ph-dh)/2;
 digs.forEach((d,i)=>{const x=dx+i*(dw+2*u);if(d===':'||d==='.'){g.fillStyle='#d9dce2';g.font=mfnt(dh*.7,'600');g.fillText(d,x+dw*.25,dy+dh*.78);return}const gr=g.createLinearGradient(0,dy,0,dy+dh);gr.addColorStop(0,'#2a2c31');gr.addColorStop(.5,'#0c0d10');gr.addColorStop(1,'#2a2c31');g.fillStyle=gr;g.fillRect(x,dy,dw,dh);g.fillStyle='#eef0f3';g.font=mfnt(dh*.72,'600');g.textAlign='center';g.fillText(d,x+dw/2,dy+dh*.78);g.textAlign='left';g.fillStyle='rgba(0,0,0,.35)';g.fillRect(x,dy+dh/2,dw,1)});
 const lx=dx+digs.length*(dw+2*u)+14*u,ly=pb+ph/2;const lamp=(on,c,lab,x)=>{g.fillStyle=on?c:rgba(c,.18);g.beginPath();g.arc(x,ly-4*u,5*u,0,7);g.fill();if(on){g.fillStyle=rgba(c,.3);g.beginPath();g.arc(x,ly-4*u,10*u,0,7);g.fill()}g.fillStyle=TM;g.font=fnt(8*u,'600');g.textAlign='center';g.fillText(lab,x,ly+12*u);g.textAlign='left'};
 if(lx+60*u<W){lamp(RC.on&&(nowT()/500|0)%2===0,'#ff2a1a','REC',lx);lamp(RC.play||RC.on,'#36d68a',RC.on?'LOOPT':'SPEELT',lx+40*u)}
 const mx=lx+80*u,mw=W-mx-12*u;if(mw>40*u){const lv=E.active?clamp((LM.spk+48)/48,0,1):0;ledLadder(g,mx,ly-8*u,mw,7*u,lv,q=>q>.94?LED.ov:q>.8?LED.hi:LED.ok,u,0,false);g.fillStyle=TM;g.font=fnt(8*u,'600');g.fillText('NIVEAU',mx,ly+12*u);g.textAlign='right';g.fillText(m.s.bits+'-BIT WAV · BUFFER '+fmtT(RC.rf/E.sr),W-12*u,ly+12*u);g.textAlign='left'}}

/* ===== compositie voor video (ook in workers) ===== */
const MODN={loud:'Luidheid',vu:'VU-meter',spec:'Spectrum',sgram:'Spectrogram',scope:'Oscilloscoop',img:'Stereobeeld',hist:'Luidheidsverloop',tuner:'Stemapparaat',rec:'Recorder'};
const WT={sgram:1.3,spec:1,scope:.6,loud:.75,vu:.8,img:.9,hist:.8,tuner:.6,rec:.9};
const VSZ=[0,.6,1,1.65];
function vCells(W,H,mods,title){const U=Math.min(W,H)/1080,pad=Math.round(34*U),head=Math.round((title?112:64)*U),fm=!!S.vFrame,gap=Math.round((fm?18:12)*U),land=W>H*1.2,ind=S.vInd||'auto',cols=ind==='naast'?Math.max(1,mods.length):ind==='onder'?1:mods.length>=3&&land?2:mods.length>=4&&W===H?2:1,rows=[];
 let cur=[];for(const m of mods){const z=m.vsz||2;if(cols>1&&z===3&&ind!=='naast'){if(cur.length)rows.push(cur);rows.push([m]);cur=[];continue}cur.push(m);if(cur.length>=cols){rows.push(cur);cur=[]}}if(cur.length)rows.push(cur);
 const rw=r=>Math.max(...r.map(m=>(WT[m.t]||1)*VSZ[m.vsz||2])),tw=rows.reduce((s,r)=>s+rw(r),0),avail=H-head-pad*2-gap*Math.max(0,rows.length-1);let y=pad+head;const cells=[],lab=fm?Math.round(24*U):0,fr=fm?Math.round(8*U):0;
 for(const r of rows){const h=Math.round(avail*rw(r)/tw),tot=W-2*pad-gap*(r.length-1),sz=r.reduce((s,m)=>s+VSZ[m.vsz||2],0);let x=pad;r.forEach(m=>{const w=Math.round(tot*VSZ[m.vsz||2]/sz),iw=w-2*fr,ih=h-lab-fr;cells.push({m,x:Math.round(x),y,w,h,ix:Math.round(x)+fr,iy:y+lab,iw,ih,T:{}});x+=w+gap});y+=h+gap}
 cells.need=needOf(mods);cells.frame=fm;return cells}
/* welke kanalen moeten geanalyseerd worden voor deze modules */
function needOf(mods){const n={M:1};for(const m of mods)if(m.t==='spec'){if(m.s.ch==='lr'){n.L=1;n.R=1}if(m.s.ch==='ms')n.S=1}return Object.keys(n).join('')}
function cellPaint(c,dt,g){const u=clamp(Math.min(c.ih/230,c.iw/360),.9,4);if(g){g.save();g.translate(c.ix,c.iy);g.beginPath();g.rect(0,0,c.iw,c.ih);g.clip();MT[c.m.t].p(g,c.iw,c.ih,c.m,dt,c.T,u);g.restore()}else{if(!c.c){c.c=mkCanvas(c.iw,c.ih);c.g=c.c.getContext('2d')}MT[c.m.t].p(c.g,c.iw,c.ih,c.m,dt,c.T,u)}}
/* vaste lagen (achtergrond, titel, frontplaten) één keer tekenen */
function vStatic(W,H,cells,title){const c=mkCanvas(W,H),g=c.getContext('2d'),U=Math.min(W,H)/1080,pad=Math.round(34*U);const bgr=g.createRadialGradient(W/2,H*.4,Math.min(W,H)*.1,W/2,H/2,Math.max(W,H)*.75);bgr.addColorStop(0,S.look==='hw'?'#14171d':'#1e1e1e');bgr.addColorStop(1,S.look==='hw'?'#050608':'#1a1a1a');g.fillStyle=bgr;g.fillRect(0,0,W,H);
 if(title){g.fillStyle='#f2f4f8';g.font=fnt(44*U,'600');let t=title;while(g.measureText(t).width>W*.6&&t.length>3)t=t.slice(0,-2);if(t!==title)t+='…';g.fillText(t,pad,pad+42*U)}
 if(cells.frame)for(const k of cells){const fg=g.createLinearGradient(0,k.y,0,k.y+k.h);fg.addColorStop(0,S.look==='hw'?'#24262c':'#2d2d2d');fg.addColorStop(1,S.look==='hw'?'#16171b':'#2d2d2d');g.fillStyle=fg;rrect(g,k.x,k.y,k.w,k.h,10*U);g.fill();g.fillStyle='rgba(255,255,255,.07)';g.fillRect(k.x+10*U,k.y,k.w-20*U,1);g.fillStyle='rgba(220,228,240,.75)';g.font=fnt(15*U,'600');g.fillText(MODN[k.m.t]||'',k.x+12*U,k.y+17*U)}
 if(!cells.length){g.fillStyle='rgba(255,255,255,.5)';g.font=fnt(28*U);g.textAlign='center';g.fillText('Kies welke modules in beeld komen',W/2,H/2);g.textAlign='left'}return c}
const VFLT={geen:'',warm:'sepia(.28) saturate(1.4) hue-rotate(-10deg) brightness(1.04)',ijs:'saturate(1.2) hue-rotate(190deg) brightness(1.05)',neon:'saturate(2) contrast(1.18) brightness(1.08)',synth:'hue-rotate(-62deg) saturate(1.6) contrast(1.05)',zw:'grayscale(1) contrast(1.2)',vintage:'sepia(.6) saturate(1.25) contrast(.92) brightness(.98)'};
function vFilter(g,x,y,w,h){const f=VFLT[S.vFlt||'geen'];if(!f||!('filter' in g))return;g.save();g.filter=f;g.drawImage(g.canvas,x,y,w,h,x,y,w,h);g.restore()}
function vCompose(g,W,H,cells,title,sub,dt){const U=Math.min(W,H)/1080,pad=Math.round(34*U),key=W+'x'+H+'|'+title;if(!cells.st||cells.stk!==key){cells.st=vStatic(W,H,cells,title);cells.stk=key}
 g.drawImage(cells.st,0,0);g.textAlign='left';g.textBaseline='alphabetic';g.fillStyle='rgba(220,228,240,.6)';g.font=mfnt(24*U);if(sub)g.fillText(sub,pad,pad+(title?84:30)*U);
 g.textAlign='right';g.fillStyle=C.acc;g.font=mfnt(40*U,'600');g.fillText(f1(LM.s)+' LUFS',W-pad,pad+40*U);g.fillStyle='rgba(220,228,240,.6)';g.font=mfnt(20*U);g.fillText('kort · I '+f1(LM.i)+' · TP '+f1(LM.tpMax),W-pad,pad+(title?80:64)*U);g.textAlign='left';
 for(const c of cells)cellPaint(c,dt,g);vFilter(g,0,0,W,H)}

/* ===== moduletypes ===== */
const MAXO=[[20000,'20 kHz'],[16000,'16 kHz'],[10000,'10 kHz'],[5000,'5 kHz']];
const MT={
 loud:{n:'Luidheid',w:320,p:paintLoud,help:'Luidheid volgens ITU-R BS.1770 / EBU R128. <b>Geïntegreerd</b>: hele meting sinds start of Wis (met gating). <b>Kort</b>: laatste 3 s. <b>Moment</b>: laatste 0,4 s. <b>True peak</b>: geschatte echte piek tussen samples (4× oversampling), rood boven je limiet. <b>LRA</b>: verschil tussen zachte en luide delen. <b>PSR</b>: true peak min kort-luidheid; onder ongeveer 8 dB is een master erg dichtgedrukt. De balken tonen moment (M) en kort (S); de oranje streep is je doel.',
  sch:[{k:'tgt',g:1,l:'Doel',f:1,o:[[-14,'Doel −14'],[-16,'Doel −16'],[-11,'Doel −11'],[-9,'Doel −9'],[-23,'Doel −23']]}],acts:[['wis','Wis']]},
 vu:{n:'VU-meter',w:400,hw:1,p:paintVU,help:'Klassieke VU-meter met traag gemiddelde (300 ms), of een K-System-balk (K-12, K-14, K-20) waarbij 0 overeenkomt met −12, −14 of −20 dBFS RMS. Groen = goed, geel = luid, rood = te luid. Het piek-lampje gaat aan bij samples boven −0,3 dBFS.',
  sch:[{k:'st',l:'Stijl',f:1,o:[['naald','Naald'],['k20','K-20'],['k14','K-14'],['k12','K-12']]},{k:'ref',l:'0 VU =',f:1,o:[[-18,'0 VU = −18'],[-14,'0 VU = −14'],[-20,'0 VU = −20'],[-12,'0 VU = −12']]},{k:'ch',l:'Kanalen',f:1,o:[['lr','L/R'],['m','Mono']]}],acts:[]},
 spec:{n:'Spectrum',w:620,p:paintSpec,help:'Frequenties van 20 Hz tot de bovengrens, in Hz of als pianotoetsen. <b>Piek</b> houdt de hoogste waarden even vast, <b>Gem.</b> toont het gemiddelde van de laatste seconden (gestippeld). <b>Helling</b> kantelt de weergave zodat een gebalanceerde mix vlakker oogt (4,5 dB/oct is gebruikelijk). <b>Referentie</b>: laad bovenin een referentietrack en vergelijk curves op gelijk of werkelijk volume, of bekijk alleen het <b>Verschil</b> met een EQ-voorstel. De knop <b>EQ</b> kopieert dat voorstel.',
  sch:[{k:'ch',l:'Kanalen',f:1,o:[['m','Mono'],['lr','L/R'],['ms','M/S']]},{k:'ax',l:'As',f:1,o:[['hz','Hz'],['keys','Toetsen']]},{k:'sty',l:'Stijl',f:1,o:[['lijn','Lijn'],['strepen','Strepen']]},{k:'heat',l:'Kleur',f:1,o:[[0,'Effen'],[1,'Heat']]},{k:'pk',l:'Piek',f:1,o:[[1,'Piek'],[0,'Geen piek']]},{k:'avg',l:'Gemiddelde',f:1,o:[[1,'Gem.'],[0,'Geen gem.']]},{k:'tilt',l:'Helling',f:1,o:[[0,'0 dB/oct'],[3,'3 dB/oct'],[4.5,'4,5 dB/oct']]},{k:'ref',l:'Referentie',f:1,o:[['uit','Ref uit'],['gelijk','Ref gelijk'],['echt','Ref werkelijk'],['verschil','Verschil']]},{k:'max',l:'Bovengrens',o:MAXO},{k:'bron',l:'Bron-curve',o:[['file','Hele track (als geladen)'],['live','Live gemiddelde']]},{k:'amt',l:'EQ-sterkte',o:[[.5,'50%'],[.75,'75%'],[1,'100%'],[.25,'25%']]}],acts:[['eq','EQ'],['wis','Wis']]},
 sgram:{n:'Spectrogram',w:500,p:paintSgram,help:'Frequentie over tijd: helderder is luider. <b>Liggend</b>: tijd loopt van rechts naar links. <b>Staand</b>: nieuwe regels bovenaan. <b>Sweep</b> schrijft over het oude beeld heen in plaats van te scrollen. Het venster bepaalt hoeveel seconden je ziet.',
  sch:[{k:'or',l:'Richting',f:1,o:[['lig','Liggend'],['staan','Staand']]},{k:'mot',l:'Beweging',f:1,o:[['scroll','Scrollen'],['sweep','Sweep']]},{k:'secs',l:'Venster',f:1,o:[[10,'10 s'],[20,'20 s'],[5,'5 s'],[2,'2 s'],[60,'60 s']]},{k:'cm',l:'Kleuren',f:1,o:[['vuur','Vuur'],['gloed','Gloed'],['magma','Magma'],['ijs','IJs'],['groen','Groen'],['grijs','Grijs'],['nacht','Nacht'],['roos','Roos'],['zon','Zon'],['abrikoos','Abrikoos']]},{k:'rng',l:'Bereik',o:[[-100,'100 dB'],[-80,'80 dB'],[-120,'120 dB'],[-60,'60 dB']]},{k:'max',l:'Bovengrens',o:MAXO}],acts:[]},
 scope:{n:'Oscilloscoop',w:420,p:paintScope,help:'De golfvorm zelf. Korte vensters (≤ 50 ms) staan stil op een nuldoorgang zodat je tonen ziet; lange vensters tonen de omhullende. Een dB-lijn volgt je muis; <b>Ctrl-klik</b> (Mac: Cmd-klik) zet die vast als drempel: alles erboven kleurt rood, net als alles boven 0 dB. <b>Laag/mid/hoog</b> kleurt naar welk frequentiegebied overheerst: rood = laag, groen = midden, blauw = hoog.',
  sch:[{k:'win',l:'Venster',f:1,o:[[20,'20 ms'],[5,'5 ms'],[10,'10 ms'],[50,'50 ms'],[100,'100 ms'],[250,'250 ms'],[600,'600 ms']]},{k:'kl',l:'Kleur',f:1,o:[['banden','Laag/mid/hoog'],['effen','Effen']]},{k:'zoom',l:'Zoom',f:1,o:[[1,'1×'],[2,'2×'],[4,'4×'],[8,'8×']]}],acts:[]},
 img:{n:'Stereobeeld',w:400,p:paintImg,help:'Links de <b>vectorscoop</b>: een verticale streep is mono, een brede wolk is breed stereo, een horizontale lijn is uit fase. Rechts de <b>breedte per band</b> (bas hoort meestal smal) met de <b>correlatie</b>: +1 is mono, 0 is breed, onder 0 (rood) geeft problemen in mono. Paarse kaders tonen de referentie. <b>Lo, Mid, Hi, Air</b> laten je alleen die band horen (nogmaals klikken zet het uit). Onder de vectorscoop staat de <b>balans</b> tussen links en rechts; rood vanaf 1,5 dB verschil. De rand kleurt rood als een sample 0 dBFS raakt. <b>Mono</b> zet je monitoring in mono.',
  sch:[{k:'view',l:'Weergave',f:1,o:[['beide','Beide'],['banden','Banden'],['vector','Vectorscoop']]}],acts:[['solo-lo','Lo'],['solo-mid','Mid'],['solo-hi','Hi'],['solo-air','Air'],['mono','Mono']]},
 hist:{n:'Luidheidsverloop',w:560,p:paintHist,help:'Luidheid over tijd. Bij een track zie je het hele nummer (klik om te spoelen); bij live geluid (intern of extern) scrolt het venster mee. Kleur: rood = boven je doel, oranje = rond je doel. De gestippelde lijnen zijn je doel en de geïntegreerde luidheid.',
  sch:[{k:'meas',l:'Meting',f:1,o:[['kort','Kort (3 s)'],['moment','Moment']]},{k:'win',l:'Venster (live)',f:1,o:[[5,'5 min'],[1,'1 min'],[10,'10 min'],[30,'30 min'],[60,'60 min']]}],acts:[['wis','Wis']]},
 tuner:{n:'Stemapparaat',w:280,p:paintTuner,help:'Herkent de toonhoogte van een enkele noot (zang, gitaar, bas, synth) en toont hoeveel cent hij ernaast zit. Groen = binnen 5 cent. Bij akkoorden of drums is er geen duidelijke toon.',sch:[],acts:[]},
 rec:{n:'Recorder',w:460,hw:1,p:paintRec,help:'Neemt op wat er binnenkomt (track, intern of extern geluid) als WAV. <b>Intern geluid</b> vraagt welk tabblad, venster of scherm je wilt delen en begint meteen met opnemen; vink in dat venster het delen van audio aan (alleen in Chrome of Edge op een computer). Zolang deze module bestaat, bewaart hij altijd de laatste minuut: met <b>Bewaar laatste minuut</b> leg je achteraf een goede take vast. Opnames verschijnen onderaan de pagina. Daar speel je ze af met <b>tape-karakter</b> (wow, flutter, saturatie, ruis en slijtage), <b>achteruit</b>, <b>herhalen</b> en op <b>½× of 2× snelheid</b>, en download je het origineel of de versie met effecten. <b>Tape</b> kiest de standaardinstelling voor nieuwe takes.',
  sch:[{k:'bits',l:'Formaat',f:1,o:[[24,'24-bit'],[16,'16-bit']]},{k:'tape',l:'Tape voor nieuwe takes',f:1,o:[['uit','Tape uit'],['licht','Tape licht'],['cassette','Cassette'],['oud','Oude tape']]}],acts:[['rec','● Opnemen'],['int','Intern geluid'],['retro','Laatste minuut']]}};
const PRE={Masteren:['loud','spec','hist','img','sgram','vu'],Mixen:['spec','sgram','scope','img','vu'],Minimaal:['loud','spec'],'Muziek en video':['sgram','spec','scope','tuner'],Opnemen:['rec','loud','sgram','vu']};
