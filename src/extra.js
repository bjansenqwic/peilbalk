/* ===== extra modules: CDJ-golfvorm, RTA-31, buizen-VU ===== */

/* --- golfvormdata voor een hele track: energie in laag/midden/hoog per kolom --- */
async function computeWF(L,R,sr,cps=150){const n=L.length,cols=Math.ceil(n/sr*cps),hop=sr/cps,lo=new Float32Array(cols),mi=new Float32Array(cols),hi=new Float32Array(cols),pk=new Float32Array(cols);
 const k=(hp,f)=>{const w=2*Math.PI*f/sr,c=Math.cos(w),al=Math.sin(w)/(2*Math.SQRT1_2),a=1+al;return hp?[(1+c)/2/a,-(1+c)/a,(1+c)/2/a,-2*c/a,(1-al)/a]:[(1-c)/2/a,(1-c)/a,(1-c)/2/a,-2*c/a,(1-al)/a]};
 const F=[k(0,180),k(0,180),k(1,180),k(0,2500),k(1,2500),k(1,2500)],z=new Float64Array(12);const st=(i,x)=>{const c=F[i],o=c[0]*x+z[i*2];z[i*2]=c[1]*x-c[3]*o+z[i*2+1];z[i*2+1]=c[2]*x-c[4]*o;return o};
 let col=0,cnt=0,sl=0,sm=0,sh=0,p=0,next=hop;
 for(let i=0;i<n;i++){const x=(L[i]+(R?R[i]:L[i]))*.5,l=st(1,st(0,x)),m=st(3,st(2,x)),h=st(5,st(4,x));sl+=l*l;sm+=m*m;sh+=h*h;const a=x<0?-x:x;if(a>p)p=a;cnt++;
  if(i+1>=next||i===n-1){if(col<cols){lo[col]=Math.sqrt(sl/cnt);mi[col]=Math.sqrt(sm/cnt);hi[col]=Math.sqrt(sh/cnt);pk[col]=p}col++;next+=hop;sl=sm=sh=p=cnt=0}
  if((i&262143)===262143&&typeof sleep0==='function')await sleep0()}
 let ml=1e-6,mm=1e-6,mh=1e-6,mp=1e-6;for(let c=0;c<cols;c++){if(lo[c]>ml)ml=lo[c];if(mi[c]>mm)mm=mi[c];if(hi[c]>mh)mh=hi[c];if(pk[c]>mp)mp=pk[c]}
 return{cps,lo,mi,hi,pk,max:[ml,mm,mh,mp],cols}}
const CDJC={'3band':{lo:'#2a6bff',mi:'#ffa31a',hi:'#ffffff'},rgb:null,blauw:{lo:'#1f8bff',mi:'#5fb2ff',hi:'#d9ecff'}};
function cdjColumns(T,dt){/* live: nieuwe kolommen uit de bandgefilterde signalen */const cps=60;T.lc=T.lc||{lo:[],mi:[],hi:[],pk:[]};T.acc=(T.acc||0)+dt*cps;let n=Math.floor(T.acc);T.acc-=n;if(!E.active||n<=0)return;n=Math.min(n,8);
 const N=SC.m.length,span=Math.max(64,Math.round(E.sr/cps));for(let j=n-1;j>=0;j--){const e=N-j*span,s0=e-span;let a=0,b=0,c=0,p=0;for(let i=Math.max(0,s0);i<e;i++){a+=SC.lo[i]*SC.lo[i];b+=SC.mi[i]*SC.mi[i];c+=SC.hi[i]*SC.hi[i];const v=Math.abs(SC.m[i]);if(v>p)p=v}
  T.lc.lo.push(Math.sqrt(a/span));T.lc.mi.push(Math.sqrt(b/span));T.lc.hi.push(Math.sqrt(c/span));T.lc.pk.push(p)}
 for(const k in T.lc)if(T.lc[k].length>3600)T.lc[k].splice(0,T.lc[k].length-3000)}
function paintCdj(g,W,H,m,dt,T,u){g.fillStyle='#050608';g.fillRect(0,0,W,H);g.textAlign='left';g.textBaseline='alphabetic';const s=m.s,pal=CDJC[s.kl];
 const tr=E.kind==='track'&&E.track&&E.track.wf,ov=+s.ov&&tr,OH=ov?Math.max(18*u,H*.2):0,MH=H-OH-(ov?4*u:0),mid=MH/2,amp=MH*.47;
 const col=(lo,mi,hi,x,y0,hh,a,mx)=>{if(pal){const L=lo/mx[0],M=mi/mx[1],Hh=hi/mx[2];g.globalAlpha=a;g.fillStyle=pal.lo;let h=Math.min(1,Math.max(L,M*.85,Hh*.7))*hh;g.fillRect(x,y0-h,1,h*2);g.fillStyle=pal.mi;h=Math.min(1,Math.max(M,Hh*.8))*hh*.62;g.fillRect(x,y0-h,1,h*2);g.fillStyle=pal.hi;h=Math.min(1,Hh)*hh*.38;g.fillRect(x,y0-h,1,h*2);g.globalAlpha=1}
  else{const L=lo/mx[0],M=mi/mx[1],Hh=hi/mx[2],t=L+M+Hh+1e-9,h=Math.min(1,Math.max(L,M,Hh))*hh;g.globalAlpha=a;g.fillStyle=`rgb(${255*L/t*1.6|0},${255*M/t*1.6|0},${255*Hh/t*1.9|0})`;g.fillRect(x,y0-h,1,h*2);g.globalAlpha=1}};
 const step=Math.max(1,Math.round(u));
 if(tr){const wf=E.track.wf,d=E.track.buf.duration,pos=tpos(),span=+s.zoom,cpp=span*wf.cps/W,c0=pos*wf.cps-W/2*cpp;
  for(let x=0;x<W;x+=step){const a=Math.floor(c0+x*cpp),b=Math.max(a+1,Math.floor(c0+(x+step)*cpp));if(b<0||a>=wf.cols)continue;let lo=0,mi=0,hi=0;for(let i=Math.max(0,a);i<b&&i<wf.cols;i++){if(wf.lo[i]>lo)lo=wf.lo[i];if(wf.mi[i]>mi)mi=wf.mi[i];if(wf.hi[i]>hi)hi=wf.hi[i]}for(let k=0;k<step;k++)col(lo,mi,hi,x+k,mid,amp,1,wf.max)}
  g.font=mfnt(8.5*u);const sec=Math.max(1,Math.round(span/8));for(let t=Math.ceil((pos-span/2)/sec)*sec;t<pos+span/2;t+=sec){if(t<0||t>d)continue;const x=W/2+(t-pos)/span*W;g.fillStyle='rgba(255,255,255,.18)';g.fillRect(x,0,1,5*u);g.fillRect(x,MH-5*u,1,5*u);if(t%(sec*2)===0){g.fillStyle='rgba(255,255,255,.45)';g.fillText(fmtT(t),x+2*u,10*u)}}
  g.fillStyle='#ff2d2d';g.fillRect(W/2-u,0,2*u,MH);g.beginPath();g.moveTo(W/2-5*u,0);g.lineTo(W/2+5*u,0);g.lineTo(W/2,6*u);g.fill();
  if(ov){const oy=MH+4*u,om=oy+OH/2,cpp2=wf.cols/W;g.fillStyle='#0d0f13';g.fillRect(0,oy,W,OH);for(let x=0;x<W;x++){const a=Math.floor(x*cpp2),b=Math.max(a+1,Math.floor((x+1)*cpp2));let lo=0,mi=0,hi=0;for(let i=a;i<b&&i<wf.cols;i++){if(wf.lo[i]>lo)lo=wf.lo[i];if(wf.mi[i]>mi)mi=wf.mi[i];if(wf.hi[i]>hi)hi=wf.hi[i]}col(lo,mi,hi,x,om,OH*.46,x<pos/d*W?.45:1,wf.max)}
   const px=pos/d*W;g.fillStyle='#ff2d2d';g.fillRect(px-u,oy,2*u,OH);g.fillStyle='rgba(255,255,255,.12)';g.fillRect(px-W*span/d/2,oy,W*span/d,OH);g.font=mfnt(8.5*u);g.fillStyle='rgba(255,255,255,.55)';g.textAlign='right';g.fillText(fmtT(pos)+' / '+fmtT(d),W-4*u,oy-2*u);g.textAlign='left'}}
 else{if(!m.frz)cdjColumns(T,dt);const lc=T.lc;if(!lc||!lc.lo.length){msg(g,W,H,u,E.track?'Golfvorm wordt berekend…':'Open een track voor de golfvorm van het hele nummer, of luister live');return}
  const mx=[1e-6,1e-6,1e-6];for(let i=Math.max(0,lc.lo.length-900);i<lc.lo.length;i++){if(lc.lo[i]>mx[0])mx[0]=lc.lo[i];if(lc.mi[i]>mx[1])mx[1]=lc.mi[i];if(lc.hi[i]>mx[2])mx[2]=lc.hi[i]}
  const cps=60,cols=Math.min(lc.lo.length,Math.ceil(+s.zoom*cps)),xw=W/(+s.zoom*cps);for(let j=0;j<cols;j++){const i=lc.lo.length-1-j,x=W-(j+1)*xw;for(let k=0;k<Math.ceil(xw);k++)col(lc.lo[i],lc.mi[i],lc.hi[i],x+k,H/2,H*.47,1,mx)}
  g.fillStyle='#ff2d2d';g.fillRect(W-2*u,0,2*u,H)}
 if(s.kl!=='rgb'&&pal){g.font=fnt(8.5*u);[['laag',pal.lo],['midden',pal.mi],['hoog',pal.hi]].forEach(([t,c],i)=>{g.fillStyle=c;g.fillText(t,6*u+i*42*u,MH-5*u)})}}

/* --- RTA: 31 banden van 1/3 octaaf in LED-kolommen, als rack-apparaat --- */
const ISO31=[20,25,31.5,40,50,63,80,100,125,160,200,250,315,400,500,630,800,1000,1250,1600,2000,2500,3150,4000,5000,6300,8000,10000,12500,16000,20000];
const RTAC={turkoois:'#2be3b4',groen:'#3cf06a',amber:'#ffb030',blauw:'#38a8ff',klassiek:null};
const rtaLab=f=>f>=1000?(f/1000+'').replace('.',',')+'k':(''+f).replace('.',',');
function rtaPanel(W,H,u,col){const c=mkCanvas(W,H),x=c.getContext('2d');x.fillStyle='#141517';x.fillRect(0,0,W,H);
 let seed=3;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;for(let y=0;y<H;y++){x.fillStyle=`rgba(255,255,255,${.012+rnd()*.02})`;x.fillRect(0,y,W,1)}
 x.fillStyle='rgba(255,255,255,.06)';x.fillRect(0,0,W,1);x.fillStyle='rgba(0,0,0,.5)';x.fillRect(0,H-1,W,1);return c}
function knob(g,cx,cy,r,v01,lab,u,col){const gr=g.createRadialGradient(cx-r*.3,cy-r*.3,r*.1,cx,cy,r);gr.addColorStop(0,'#5a5d63');gr.addColorStop(1,'#1c1d20');g.fillStyle=gr;g.beginPath();g.arc(cx,cy,r,0,7);g.fill();g.strokeStyle='rgba(255,255,255,.15)';g.lineWidth=u;g.stroke();
 const a=-2.35+4.7*v01;g.strokeStyle=col;g.lineWidth=2*u;g.beginPath();g.moveTo(cx+Math.sin(a)*r*.25,cy-Math.cos(a)*r*.25);g.lineTo(cx+Math.sin(a)*r*.85,cy-Math.cos(a)*r*.85);g.stroke();
 g.fillStyle='rgba(230,230,230,.7)';g.font=fnt(7.5*u,'600');g.textAlign='center';g.fillText(lab,cx,cy-r-4*u);g.textAlign='left'}
function paintRta(g,W,H,m,dt,T,u){const s=m.s,base=RTAC[s.kl],dim=+s.dim,sens=+s.gev,key=W+'x'+H;if(!T.pl||T.pk!==key){T.pl=rtaPanel(W,H,u);T.pk=key}g.drawImage(T.pl,0,0);g.textAlign='left';g.textBaseline='alphabetic';
 const showSide=W>420*u,LW=showSide?Math.min(70*u,W*.1):6*u,RW=showSide?Math.min(84*u,W*.13):6*u,X0=LW,X1=W-RW,top=8*u,labH=12*u,bot=H-labH-6*u,cw=(X1-X0)/31,gap=Math.max(1,Math.round(cw*.18)),segH=Math.max(2,Math.round(3.4*u)),sg=Math.max(1,Math.round(u)),nseg=Math.max(6,Math.floor((bot-top)/(segH+sg)));
 g.fillStyle='#050606';g.fillRect(X0-2*u,top-3*u,X1-X0+4*u,bot-top+labH+8*u);
 if(showSide){g.fillStyle='rgba(230,230,230,.75)';g.font=fnt(9*u,'700');g.fillText('RTA',8*u,top+12*u);g.font=fnt(6.5*u,'600');g.fillStyle='rgba(230,230,230,.45)';g.fillText('31 BAND · 1/3 OCT',8*u,top+22*u);
  g.fillStyle='#1a1b1d';g.fillRect(10*u,H*.55,16*u,22*u);g.fillStyle=E.active?'#d22':'#511';g.fillRect(13*u,H*.55+3*u,10*u,8*u);g.fillStyle='rgba(230,230,230,.45)';g.fillText('POWER',8*u,H*.55-3*u);
  const kc=base||'#2be3b4',kr=Math.min(11*u,RW*.17);knob(g,X1+RW*.3,H*.55,kr,(dim-.25)/.75,'DIMMER',u,kc);knob(g,X1+RW*.72,H*.55,kr,sens/24,'SENS',u,kc)}
 const bh=E.sr/8192;T.lv=T.lv||new Float32Array(31).fill(-120);T.pkv=T.pkv||new Float32Array(31).fill(-120);T.pkt=T.pkt||new Float32Array(31);const fall={snel:40,normaal:22,traag:12}[s.val]*dt;
 for(let i=0;i<31;i++){const fc=ISO31[i],f0=fc*Math.pow(2,-1/6),f1=fc*Math.pow(2,1/6);let p=0,c=0;const i0=Math.floor(f0/bh),i1=Math.ceil(f1/bh);if(i1-i0<2){p=Math.pow(10,colMax(FD.M,fc,fc,bh)/10);c=1}else for(let k=i0;k<=i1&&k<FD.M.length;k++){p+=Math.pow(10,FD.M[k]/10);c++}
  const lv=E.active?pdb(p)+sens:-120;T.lv[i]=Math.max(lv,T.lv[i]-fall);if(T.lv[i]>=T.pkv[i]){T.pkv[i]=T.lv[i];T.pkt[i]=1.2}else{T.pkt[i]-=dt;if(T.pkt[i]<0)T.pkv[i]-=fall*.6}}
 const lo=-62,hi=-8,seg01=v=>clamp((v-lo)/(hi-lo),0,1);
 for(let i=0;i<31;i++){const x=Math.round(X0+i*cw+gap/2),w=Math.max(1,Math.round(cw-gap)),on=Math.round(seg01(T.lv[i])*nseg),pk=+s.pk?Math.round(seg01(T.pkv[i])*nseg):0;
  for(let j=0;j<nseg;j++){const y=Math.round(bot-(j+1)*(segH+sg)),t=j/(nseg-1);let c=base||(t>.86?'#ff3b2f':t>.68?'#ffd23a':'#36e86a');const lit=j<on||(pk&&j===pk-1);
   if(lit){g.globalAlpha=dim*(j===on-1||j===pk-1?1:.88);g.fillStyle=c;g.fillRect(x,y,w,segH);g.globalAlpha=dim*.18;g.fillRect(x-1,y-1,w+2,segH+2)}else{g.globalAlpha=1;g.fillStyle=rgba(c,.07)}if(!lit)g.fillRect(x,y,w,segH)}g.globalAlpha=1}
 g.font=fnt(Math.min(7*u,cw*.42),'600');g.fillStyle='rgba(235,235,235,.75)';g.textAlign='center';const every=cw<14*u?3:cw<20*u?2:1;for(let i=0;i<31;i+=every)g.fillText(rtaLab(ISO31[i]),X0+(i+.5)*cw,bot+labH*.8);g.textAlign='left'}

/* --- buizen-VU: blauw paneel, amber verlichte VU's en gloeiende buizen --- */
const TVUC={blauw:['#1b5fc6','#2a7ee8','#174f9f'],zilver:['#a9adb3','#d4d7db','#8b8f95'],zwart:['#1a1b1e','#2b2d31','#111214']};
function tvuGeo(W,H){const PH=Math.min(H,W/2.7),y0=(H-PH)/2,e=W*.05,rs=W*.085,c1=[e+W*.008,W*.417],ct=[W*.425,W*.575],c2=[W*.583,W-e-rs-W*.008],mh=PH*.32,mw=mh*1.18,dx=mw/2+W*.02;
 return{PH,y0,e,rs,c1,ct,c2,rx:W-e-rs,mh,mw,m1:[c1[1]-dx,y0+PH*.07+mh/2],m2:[c2[0]+dx,y0+PH*.07+mh/2],ky:y0+PH*.68,kr:PH*.13}}
function tvuKnob(x,cx,cy,r,u){x.fillStyle='rgba(0,0,0,.35)';x.beginPath();x.arc(cx+r*.08,cy+r*.12,r*1.04,0,7);x.fill();
 for(let i=0;i<21;i++){const a=-2.36+4.72*i/20,big=i%5===0;x.fillStyle='rgba(255,255,255,.85)';x.beginPath();x.arc(cx+Math.sin(a)*r*1.38,cy-Math.cos(a)*r*1.38,Math.max(.6,(big?.075:.045)*r),0,7);x.fill()}
 const g1=x.createRadialGradient(cx-r*.3,cy-r*.35,r*.1,cx,cy,r);g1.addColorStop(0,'#3a3b3f');g1.addColorStop(1,'#060607');x.fillStyle=g1;x.beginPath();x.arc(cx,cy,r,0,7);x.fill();
 x.strokeStyle='rgba(255,255,255,.10)';x.lineWidth=Math.max(1,r*.05);for(let i=0;i<36;i++){const a=i/36*Math.PI*2;x.beginPath();x.moveTo(cx+Math.cos(a)*r*.86,cy+Math.sin(a)*r*.86);x.lineTo(cx+Math.cos(a)*r*.99,cy+Math.sin(a)*r*.99);x.stroke()}
 const g2=x.createRadialGradient(cx-r*.2,cy-r*.25,r*.05,cx,cy,r*.72);g2.addColorStop(0,'#2c2d31');g2.addColorStop(1,'#0b0b0d');x.fillStyle=g2;x.beginPath();x.arc(cx,cy,r*.72,0,7);x.fill();
 const a=-.75;x.strokeStyle='#f2f2f2';x.lineWidth=Math.max(1.2,r*.09);x.lineCap='round';x.beginPath();x.moveTo(cx+Math.sin(a)*r*.25,cy-Math.cos(a)*r*.25);x.lineTo(cx+Math.sin(a)*r*.68,cy-Math.cos(a)*r*.68);x.stroke();x.lineCap='butt'}
function tvuBtn(x,cx,cy,r,ring){const g=x.createRadialGradient(cx-r*.3,cy-r*.3,r*.1,cx,cy,r*1.25);g.addColorStop(0,'#e9edf2');g.addColorStop(1,'#7d838b');x.fillStyle=g;x.beginPath();x.arc(cx,cy,r*1.25,0,7);x.fill();
 x.fillStyle=ring||'#141416';x.beginPath();x.arc(cx,cy,r,0,7);x.fill();if(ring){x.fillStyle='rgba(0,0,0,.35)';x.beginPath();x.arc(cx,cy,r*.55,0,7);x.fill()}
 x.fillStyle='rgba(255,255,255,.18)';x.beginPath();x.arc(cx-r*.3,cy-r*.3,r*.3,0,7);x.fill()}
function tvuPanel(W,H,u,pc){const c=mkCanvas(W,H),x=c.getContext('2d'),G=tvuGeo(W,H),{PH,y0}=G;x.fillStyle='#0c0c0e';x.fillRect(0,0,W,H);
 if(y0>1){for(const yy of [0,y0+PH]){const gr=x.createLinearGradient(0,yy,0,yy+y0);gr.addColorStop(0,'#1a1b1e');gr.addColorStop(1,'#0e0f11');x.fillStyle=gr;x.fillRect(0,yy,W,y0)}}
 const gr=x.createLinearGradient(0,y0,0,y0+PH);gr.addColorStop(0,pc[1]);gr.addColorStop(.45,pc[0]);gr.addColorStop(1,pc[2]);x.fillStyle=gr;x.fillRect(0,y0,W,PH);
 let seed=11;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;for(let y=0;y<PH;y++){x.fillStyle=rnd()>.5?`rgba(255,255,255,${.02+rnd()*.06})`:`rgba(0,0,0,${.02+rnd()*.06})`;x.fillRect(0,y0+y,W,1)}
 x.fillStyle='rgba(255,255,255,.35)';x.fillRect(0,y0,W,1);x.fillStyle='rgba(0,0,0,.45)';x.fillRect(0,y0+PH-1,W,1);
 const hole=(cx,cy,rw,rh)=>{x.fillStyle='#0a0a0c';x.beginPath();x.ellipse(cx,cy,rw,rh,0,0,7);x.fill();x.strokeStyle='rgba(255,255,255,.25)';x.lineWidth=1;x.stroke()};
 for(const cx of [G.e*.32,W-G.e*.32])for(const cy of [y0+PH*.14,y0+PH*.86])hole(cx,cy,G.e*.16,PH*.035);
 for(const cx of [G.e*.78,W-G.e*.78])for(const cy of [y0+PH*.22,y0+PH*.78])hole(cx,cy,PH*.032,PH*.032);
 const box=(x0,x1)=>{x.strokeStyle='rgba(225,235,255,.55)';x.lineWidth=Math.max(1,PH*.006);rrect(x,x0,y0+PH*.05,x1-x0,PH*.9,PH*.025);x.stroke()};box(...G.c1);box(...G.ct);box(...G.c2);
 const T=(t,cx,cy,sz,w,al)=>{x.font=fnt(sz,w||'600');x.textAlign=al||'center';x.fillStyle='rgba(240,245,255,.88)';x.fillText(t,cx,cy)};
 x.save();x.font='italic 800 '+Math.round(PH*.11)+'px system-ui,sans-serif';x.textAlign='center';x.strokeStyle='rgba(240,245,255,.9)';x.lineWidth=Math.max(1,PH*.008);x.strokeText('PB',G.e*.78+PH*.02,y0+PH*.53);x.restore();
 const bs=W*.018,br=Math.min(PH*.03,bs*.36),lf=Math.max(4.5,Math.min(PH*.032,bs*.3)),by=y0+PH*.8,labs=['PAD','48V','LAAG','Ø','AIR'],rings=[null,null,'#e8c21c','#d8262a','#e9e9ee'];
 for(let i=0;i<5;i++){const cx=G.c1[0]+W*.018+i*bs;T(labs[i],cx,by-br*2.2,lf);tvuBtn(x,cx,by,br,null)}
 for(let i=0;i<5;i++){const cx=G.c2[1]-W*.018-(4-i)*bs;T(labs[i],cx,by-br*2.2,lf);tvuBtn(x,cx,by,br,rings[i])}
 T('1',(G.c1[0]+G.m1[0]-G.mw/2)/2+W*.01,y0+PH*.42,Math.max(8,PH*.085),'500');T('2',(G.c2[1]+G.m2[0]+G.mw/2)/2-W*.01,y0+PH*.42,Math.max(8,PH*.085),'500');
 tvuKnob(x,G.m1[0],G.ky,G.kr,u);tvuKnob(x,G.m2[0],G.ky,G.kr,u);
 T('BUIZEN-VOORVERSTERKER',(G.ct[0]+G.ct[1])/2,y0+PH*.9,Math.max(5,PH*.04),'700');
 const rcx=G.rx+G.rs/2;x.save();x.font='800 '+Math.round(PH*.07)+'px system-ui,sans-serif';x.textAlign='center';x.strokeStyle='rgba(240,245,255,.92)';x.lineWidth=Math.max(.8,PH*.006);x.strokeText('PEILBALK',rcx,y0+PH*.5,G.rs*.92);x.restore();
 x.fillStyle='#8c9198';x.beginPath();x.arc(rcx,y0+PH*.24,PH*.075,0,7);x.fill();
 const ty=y0+PH*.7,tr=PH*.055;const tg=x.createRadialGradient(rcx-tr*.3,ty-tr*.3,1,rcx,ty,tr*1.3);tg.addColorStop(0,'#f4f6f8');tg.addColorStop(1,'#6b7078');x.fillStyle=tg;x.beginPath();for(let i=0;i<6;i++){const a=i/6*Math.PI*2;x.lineTo(rcx+Math.cos(a)*tr*1.3,ty+Math.sin(a)*tr*1.3)}x.fill();
 x.fillStyle='#2a2c30';x.beginPath();x.arc(rcx,ty,tr*.7,0,7);x.fill();x.strokeStyle='#e6e8ec';x.lineWidth=tr*.45;x.lineCap='round';x.beginPath();x.moveTo(rcx,ty);x.lineTo(rcx,ty-tr*1.6);x.stroke();x.lineCap='butt';
 T('POWER',rcx,y0+PH*.9,Math.max(5,PH*.04),'700');x.textAlign='left';return c}
function tvuMeter(g,cx,cy,S0,v,T,k,dt,u,lit){const w=S0*1.18,h=S0,x0=cx-w/2,y0=cy-h/2;g.fillStyle='#0b0b0c';rrect(g,x0-3*u,y0-3*u,w+6*u,h+6*u,4*u);g.fill();
 const gr=g.createRadialGradient(cx,y0+h*.85,h*.05,cx,y0+h*.6,w*.8);gr.addColorStop(0,'#ffe1a0');gr.addColorStop(.45,'#ffb24a');gr.addColorStop(1,'#a8510f');g.fillStyle=gr;rrect(g,x0,y0,w,h,2*u);g.fill();
 const R=w*.4,pcx=cx,pcy=y0+h*.98,a0=-.82,a1=.82,lo=.1,hi=Math.pow(10,3/20),ang=db=>a0+(a1-a0)*clamp((Math.pow(10,db/20)-lo)/(hi-lo),0,1),P=(a,r)=>[pcx+Math.sin(a)*r,pcy-Math.cos(a)*r],Rs=R*1.18;
 g.strokeStyle='#2a1406';g.lineWidth=Math.max(1,u);g.beginPath();g.arc(pcx,pcy,Rs,-Math.PI/2+a0,-Math.PI/2+ang(0));g.stroke();g.strokeStyle='#c11c10';g.lineWidth=Math.max(2,3*u);g.beginPath();g.arc(pcx,pcy,Rs,-Math.PI/2+ang(0),-Math.PI/2+a1);g.stroke();
 g.font=fnt(Math.max(5.5,h*.085),'600');g.textAlign='center';for(const t of [-20,-10,-7,-5,-3,0,3]){const a=ang(t),[xa,ya]=P(a,Rs),[xb,yb]=P(a,Rs+h*.06),[xc,yc]=P(a,Rs+h*.13);g.strokeStyle=t>0?'#c11c10':'#2a1406';g.lineWidth=Math.max(1,.9*u);g.beginPath();g.moveTo(xa,ya);g.lineTo(xb,yb);g.stroke();if(h>40*u||t%10===0||t===0||t===3){g.fillStyle=t>0?'#b01a0e':'#2a1406';g.fillText(Math.abs(t),xc,yc+h*.03)}}
 g.fillStyle='#2a1406';g.font=fnt(Math.max(6,h*.12),'700');g.fillText('VU',cx,y0+h*.72);g.textAlign='left';
 const tgt=clamp(v,-26,4);let p=T[k+'p'],vel=T[k+'v']||0;if(p===undefined)p=-26;const kk=80,cc=2*Math.sqrt(kk)*.6,st=Math.max(1,Math.ceil(dt/.004)),h2=dt/st;for(let i=0;i<st;i++){vel+=(kk*(tgt-p)-cc*vel)*h2;p+=vel*h2}T[k+'p']=p;T[k+'v']=vel;
 const a=ang(clamp(p,-24,4.5)),[nx,ny]=P(a,Rs*1.05);g.save();rrect(g,x0,y0,w,h,2*u);g.clip();g.strokeStyle='rgba(0,0,0,.25)';g.lineWidth=1.6*u;g.beginPath();g.moveTo(pcx+2*u,pcy+2*u);g.lineTo(nx+2*u,ny+2*u);g.stroke();g.strokeStyle='#120a04';g.lineWidth=1.2*u;g.beginPath();g.moveTo(pcx,pcy);g.lineTo(nx,ny);g.stroke();
 const gl=g.createLinearGradient(0,y0,0,y0+h*.5);gl.addColorStop(0,'rgba(255,255,255,.28)');gl.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gl;g.fillRect(x0,y0,w,h*.5);g.restore();
 g.fillStyle=lit?'#ff3018':'#4a120a';g.beginPath();g.arc(x0+w+6*u,y0+4*u,2.6*u,0,7);g.fill()}
function tube(g,cx,top,w,h,glow,u,t){const r=w/2;g.fillStyle='rgba(0,0,0,.35)';rrect(g,cx-r+2*u,top+2*u,w,h,r);g.fill();
 const gr=g.createLinearGradient(cx-r,0,cx+r,0);gr.addColorStop(0,'rgba(200,205,212,.55)');gr.addColorStop(.25,'rgba(70,75,82,.55)');gr.addColorStop(.75,'rgba(55,58,64,.55)');gr.addColorStop(1,'rgba(200,205,212,.5)');g.fillStyle=gr;rrect(g,cx-r,top,w,h,r);g.fill();
 const fl=.85+.15*Math.sin(t*37)*Math.sin(t*13),gl=clamp(glow,0,1)*fl,ig=g.createRadialGradient(cx,top+h*.62,1,cx,top+h*.62,w*1.1);ig.addColorStop(0,`rgba(255,200,110,${Math.min(1,1.1*gl+.3)})`);ig.addColorStop(.45,`rgba(255,120,30,${.75*gl+.2})`);ig.addColorStop(1,'rgba(255,90,20,0)');g.fillStyle=ig;rrect(g,cx-r,top,w,h,r);g.fill();
 g.fillStyle='rgba(60,50,40,.8)';g.fillRect(cx-r*.55,top+h*.3,r*1.1,h*.5);g.fillStyle=`rgba(255,170,70,${.5+.5*gl})`;g.fillRect(cx-r*.12,top+h*.42,r*.24,h*.3);
 g.fillStyle='rgba(255,255,255,.35)';rrect(g,cx-r*.7,top+h*.06,r*.25,h*.8,r*.12);g.fill();g.fillStyle='#2b2c30';g.fillRect(cx-r*1.05,top+h-6*u,w+r*.1,8*u)}
function paintTvu(g,W,H,m,dt,T,u){const s=m.s,pc=TVUC[s.pc]||TVUC.blauw,key=W+'x'+H+s.pc;if(!T.pl||T.pk!==key){T.pl=tvuPanel(W,H,u,pc);T.pk=key}g.drawImage(T.pl,0,0);const G=tvuGeo(W,H),{PH,y0}=G;T.t=(T.t||0)+dt;
 const ref=+s.ref,l=pdb(VU.pl)-ref,r=pdb(VU.pr)-ref,mo=pdb((VU.pl+VU.pr)/2)-ref,lit=nowT()-LM.clip<1200,su=Math.max(.5,PH/260);
 if(s.ch==='m'){tvuMeter(g,...G.m1,G.mh,mo,T,'a',dt,su,lit);tvuMeter(g,...G.m2,G.mh,mo,T,'b',dt,su,lit)}else{tvuMeter(g,...G.m1,G.mh,l,T,'a',dt,su,lit);tvuMeter(g,...G.m2,G.mh,r,T,'b',dt,su,lit)}
 const cw=G.ct[1]-G.ct[0],tw=Math.min(cw*.2,PH*.17),th=PH*.6,tt=y0+PH*.1,cx=(G.ct[0]+G.ct[1])/2,glow=E.active?clamp((pdb((VU.pl+VU.pr)/2)+40)/36,.15,1):.1;
 const hg=g.createRadialGradient(cx,tt+th*.62,2,cx,tt+th*.62,cw*.6);hg.addColorStop(0,`rgba(255,140,40,${.3*glow})`);hg.addColorStop(1,'rgba(255,140,40,0)');g.fillStyle=hg;g.fillRect(G.ct[0],y0,cw,PH);
 tube(g,cx-cw*.22,tt,tw,th,glow,su,T.t);tube(g,cx+cw*.22,tt,tw,th,glow*.92,su,T.t+.7);
 const lx=G.rx+G.rs/2,ly=y0+PH*.24,lr=PH*.055,on=E.active;const lg=g.createRadialGradient(lx-lr*.3,ly-lr*.3,1,lx,ly,lr);lg.addColorStop(0,on?'#ffd27a':'#7a3a12');lg.addColorStop(1,on?'#ff6a00':'#3a1606');g.fillStyle=lg;g.beginPath();g.arc(lx,ly,lr,0,7);g.fill();
 if(on){g.fillStyle='rgba(255,120,20,.28)';g.beginPath();g.arc(lx,ly,lr*2.1,0,7);g.fill()}
 if(lit){const bs=W*.018,bx=G.c2[1]-W*.018-bs,by=y0+PH*.8;g.fillStyle='rgba(255,40,30,.55)';g.beginPath();g.arc(bx,by,Math.min(PH*.032,bs*.38)*1.8,0,7);g.fill()}}

/* registratie */
Object.assign(MT,{
 cdj:{n:'CDJ-golfvorm',w:620,p:paintCdj,help:'Golfvorm zoals op een DJ-speler. Boven de ingezoomde golfvorm rond de afspeelkop (rode lijn), onder het overzicht van het hele nummer (al gespeeld is gedimd; klik om te spoelen). <b>3 banden</b>: laag blauw, midden oranje, hoog wit. <b>RGB</b>: rood laag, groen midden, blauw hoog. Bij live geluid schuift de golfvorm van rechts naar links.',
  sch:[{k:'kl',l:'Kleuren',f:1,o:[['3band','3 banden'],['rgb','RGB'],['blauw','Blauw']]},{k:'zoom',l:'Zoom',f:1,o:[[8,'8 s'],[4,'4 s'],[16,'16 s'],[2,'2 s'],[32,'32 s']]},{k:'ov',l:'Overzicht',f:1,o:[[1,'Overzicht'],[0,'Geen overzicht']]}],acts:[]},
 rta:{n:'RTA-31',w:640,hw:1,p:paintRta,help:'Real-time analyzer met 31 banden van 1/3 octaaf (20 Hz – 20 kHz) in LED-kolommen, zoals een rack-apparaat. <b>Gevoeligheid</b> verhoogt alle kolommen, <b>Dimmer</b> regelt de helderheid. De bovenste LED houdt de piek even vast.',
  sch:[{k:'kl',l:'LED-kleur',f:1,o:[['turkoois','Turkoois'],['klassiek','Groen-geel-rood'],['groen','Groen'],['amber','Amber'],['blauw','Blauw']]},{k:'gev',l:'Gevoeligheid',f:1,o:[[12,'Sens +12'],[18,'Sens +18'],[24,'Sens +24'],[0,'Sens 0'],[6,'Sens +6']]},{k:'dim',l:'Dimmer',f:1,o:[[1,'Dimmer 100%'],[.7,'Dimmer 70%'],[.45,'Dimmer 45%']]},{k:'val',l:'Valsnelheid',o:[['normaal','Normaal'],['snel','Snel'],['traag','Traag']]},{k:'pk',l:'Piek',o:[[1,'Piek vasthouden'],[0,'Geen piek']]}],acts:[]},
 tvu:{n:'Buizen-VU',w:760,hw:1,p:paintTvu,help:'Een 2U buizen-voorversterker in rack-uitvoering: per kanaal een amberkleurig verlichte VU-meter met een grote gain-knop, in het midden twee buizen die meegloeien met het niveau. Het lampje rechts brandt als er geluid is, de rode knop licht op bij clippen.',
  sch:[{k:'pc',l:'Paneel',f:1,o:[['blauw','Blauw'],['zilver','Zilver'],['zwart','Zwart']]},{k:'ref',l:'0 VU =',f:1,o:[[-14,'0 VU = −14'],[-18,'0 VU = −18'],[-20,'0 VU = −20'],[-10,'0 VU = −10']]},{k:'ch',l:'Kanalen',f:1,o:[['lr','L/R'],['m','Mono']]}],acts:[]}});
Object.assign(MODN,{cdj:'CDJ-golfvorm',rta:'RTA-31',tvu:'Buizen-VU'});Object.assign(WT,{cdj:.9,rta:.9,tvu:.9});
PRE['DJ']=['cdj','rta','tvu','loud'];

/* --- detail-overlays: aanwijzer met Hz/noot/dB, piekmarkering, tijdschaal --- */
function noteOf(f){if(!(f>0))return'';const n=12*Math.log2(f/440)+69,r=Math.round(n),c=Math.round((n-r)*100);return NOTES[((r%12)+12)%12]+(Math.floor(r/12)-1)+(c?(c>0?' +':' −')+Math.abs(c)+'c':'')}
const fmtHz=f=>f>=1000?(f/1000).toFixed(f>=10000?1:2).replace('.',',')+' kHz':Math.round(f)+' Hz';
function readout(g,W,H,u,lines,x,y){g.font=mfnt(9.5*u);const w=Math.max(...lines.map(l=>g.measureText(l).width))+12*u,h=lines.length*12*u+6*u;let bx=x+10*u,by=y-h-6*u;if(bx+w>W-2*u)bx=x-w-10*u;if(by<2*u)by=y+10*u;if(by+h>H-2*u)by=H-h-2*u;
 g.fillStyle='rgba(10,10,12,.82)';rrect(g,bx,by,w,h,4*u);g.fill();g.strokeStyle='rgba(255,255,255,.14)';g.lineWidth=u;g.stroke();g.fillStyle='#eee';lines.forEach((l,i)=>{g.fillStyle=i?'rgba(230,230,230,.7)':'#fff';g.fillText(l,bx+6*u,by+(i+1)*12*u)})}
function cross(g,W,H,u,x,y){g.fillStyle='rgba(255,255,255,.35)';if(x!=null)g.fillRect(Math.round(x),0,1,H);if(y!=null)g.fillRect(0,Math.round(y),W,1)}
function peakOf(a,bh,f0,f1){let v=-200,k=0;for(let i=Math.max(1,Math.floor(f0/bh));i<=Math.min(a.length-2,Math.ceil(f1/bh));i++)if(a[i]>v){v=a[i];k=i}
 const y0=a[k-1],y1=a[k],y2=a[k+1],d=(y0-y2)/(2*(y0-2*y1+y2)||1);return{f:(k+clamp(d,-.5,.5))*bh,v}}
{const sp=MT.spec.p;MT.spec.p=(g,W,H,m,dt,T,u)=>{sp(g,W,H,m,dt,T,u);const s=m.s;if(s.ref==='verschil')return;const fm=Math.min(+s.max,E.sr/2),bh=E.sr/8192;
  if(E.active&&+s.pkm!==0){const p=peakOf(FD.M,bh,25,fm*.95);if(p.v>-100){T.pf=T.pf?T.pf+(p.f-T.pf)*(Math.abs(p.f-T.pf)/p.f>.06?1:.25):p.f;const x=xOfF(T.pf,W,fm);g.fillStyle=C.acc2||'#fff';g.beginPath();g.moveTo(x-4*u,2*u);g.lineTo(x+4*u,2*u);g.lineTo(x,8*u);g.fill();g.font=mfnt(9*u);g.fillStyle='rgba(240,240,240,.85)';const t=fmtHz(T.pf)+' · '+noteOf(T.pf).split(' ')[0];g.textAlign=x>W-90*u?'right':'left';g.fillText(t,x+(x>W-90*u?-7:7)*u,9*u);g.textAlign='left'}}
  if(T.px!=null){const x=T.px*W,f=fOfX(x,W,fm),v=colMax(FD.M,f,f,bh)+(+s.tilt?+s.tilt*Math.log2(f/1000):0);cross(g,W,H,u,x,T.py*H);readout(g,W,H,u,[fmtHz(f),noteOf(f),(E.active?f1(v):'—')+' dB'],x,T.py*H)}}}
{const sp=MT.sgram.p;MT.sgram.p=(g,W,H,m,dt,T,u)=>{sp(g,W,H,m,dt,T,u);const s=m.s,lie=s.or==='lig',fm=Math.min(+s.max,E.sr/2),light=s.cm==='abrikoos';
  if(s.mot==='scroll'){const secs=+s.secs,len=lie?W:H,st=secs>12?5:secs>5?2:1;g.font=mfnt(8.5*u);for(let t=st;t<secs;t+=st){const p=len-t/secs*len;g.fillStyle=light?'rgba(20,10,5,.45)':'rgba(255,255,255,.4)';if(lie){g.fillRect(p,0,1,5*u);g.fillText('−'+t+'s',p+2*u,11*u)}else{g.fillRect(W-5*u,H-p,5*u,1)}}}
  if(T.px!=null){const x=T.px*W,y=T.py*H,f=lie?fOfX(H-y,H,fm):fOfX(x,W,fm);cross(g,W,H,u,lie?null:x,lie?y:null);readout(g,W,H,u,[fmtHz(f),noteOf(f)],x,y)}}}
MT.spec.sch.push({k:'pkm',l:'Piekmarkering',o:[[1,'Piek aanwijzen'],[0,'Geen piekmarkering']]});

/* --- oscilloscoop: L/R-banen, kleur naar frequentie, drie tekenstijlen en een statusregel --- */
const SPECTRAAL=[[255,52,24],[255,176,32],[157,255,58]];
function fScope2(g,W,H,m,dt,T,u){fbg(g,W,H);const s=m.s,sr=E.sr,z=+s.zoom,kan=s.kan||'lr',tek=s.tek||'zacht',thrA=s.thr!=null?Math.pow(10,s.thr/20):0;
 const lanes=kan==='lr'?[['L',TD.L],['R',TD.R]]:kan==='l'?[['L',TD.L]]:kan==='r'?[['R',TD.R]]:[['M',SC.m]],statH=14*u,LH=(H-statH)/lanes.length;
 if(!E.active&&!T.seen){msg(g,W,H,u,'Wacht op geluid');return}T.seen=1;
 const NL=lanes[0][1].length,win=Math.min(Math.round(+s.win/1000*sr),NL-2),Ns=SC.m.length;
 let back=win;if(+s.win<=50){const d=SC.m,lim=Math.min(Math.round(sr/25),NL-win-2);for(let k=0;k<lim;k++){const i=Ns-win-k;if(d[i-1]<0&&d[i]>=0){back=win+k;break}}}
 const pal=s.kl==='effen'?null:s.kl==='banden'?[hex(C.b1),hex(C.b2),hex(C.b3)]:SPECTRAAL,A=hex(C.acc),stp=Math.max(1,Math.round(u)),spp=win/W,stats=[];
 lanes.forEach(([lab,d],li)=>{const N=d.length,top=li*LH,mid=top+LH/2,amp=LH*.46*z,st=N-back;
  g.fillStyle='rgba(255,255,255,.035)';for(let x=0;x<W;x+=Math.max(8*u,W/16|0))g.fillRect(x,top,1,LH);
  for(const db of [0,-6,-12]){const a=Math.pow(10,db/20)*amp;if(a>LH*.5)continue;g.fillStyle=db===0?rgba(FL.red,.35):'rgba(255,255,255,.05)';g.fillRect(0,mid-a,W,1);g.fillRect(0,mid+a,W,1)}
  g.fillStyle='rgba(255,255,255,.12)';g.fillRect(0,mid,W,1);if(li)g.fillStyle='rgba(255,255,255,.1)',g.fillRect(0,top,W,1);
  const ys0=[],ys1=[],cols=[];let pk=0,ss=0;
  for(let x=0;x<W;x+=stp){const i0=st+Math.floor(x*spp),i1=Math.max(i0+1,st+Math.floor((x+stp)*spp));let mn=0,mx=0,el=0,em=0,eh=0;
   for(let i=i0;i<i1&&i<N;i++){const v=d[i];if(v<mn)mn=v;if(v>mx)mx=v;ss+=v*v;const a=v<0?-v:v;if(a>pk)pk=a;if(pal){const j=Ns-(N-i);el+=SC.lo[j]*SC.lo[j];em+=SC.mi[j]*SC.mi[j];eh+=SC.hi[j]*SC.hi[j]}}
   if(i1-i0<=1){const v=d[i0]||0;mn=Math.min(0,v);mx=Math.max(0,v)}
   let c=A;if(pal){const a=el,b=em*3,cc=eh*10,t=a+b+cc+1e-12;c=[0,1,2].map(j=>(a*pal[0][j]+b*pal[1][j]+cc*pal[2][j])/t|0)}
   if(mx>=1||mn<=-1||thrA&&(mx>=thrA||mn<=-thrA))c=hex(FL.red);ys0.push(clamp(mid-mx*amp,top,top+LH));ys1.push(clamp(mid-mn*amp,top,top+LH));cols.push(c)}
  stats.push([lab,20*Math.log10(pk||1e-9),10*Math.log10(ss/win||1e-12)]);
  const n=ys0.length;
  for(let k=0;k<n;k++){const x=k*stp,c=cols[k],y0=ys0[k],y1=ys1[k];
   if(tek==='zacht'){g.fillStyle=`rgba(${c[0]},${c[1]},${c[2]},.13)`;g.fillRect(x,y0-5*u,stp,y1-y0+10*u)}
   g.fillStyle=`rgba(${c[0]},${c[1]},${c[2]},${tek==='scherp'?.14:tek==='glad'?.55:.48})`;g.fillRect(x,y0,stp,y1-y0||1)}
  const edge=(arr)=>{g.beginPath();for(let k=0;k<n;k++)k?g.lineTo(k*stp,arr[k]):g.moveTo(0,arr[k])};
  const lw=tek==='scherp'?1.1*u:tek==='glad'?1.4*u:1.6*u;g.lineJoin='round';
  for(const arr of [ys0,ys1]){const seg=Math.max(2,(4*u/stp)|0);
   for(let k=0;k<n-1;k+=seg){const c=cols[k],e=Math.min(n-1,k+seg);g.beginPath();g.moveTo(k*stp,arr[k]);for(let j=k+1;j<=e;j++)g.lineTo(j*stp,arr[j]);
    if(tek==='zacht'){g.strokeStyle=`rgba(${c[0]},${c[1]},${c[2]},.3)`;g.lineWidth=5*u;g.stroke()}g.strokeStyle=`rgb(${Math.min(255,c[0]+50)},${Math.min(255,c[1]+50)},${Math.min(255,c[2]+50)})`;g.lineWidth=lw;g.stroke()}}
  g.font=fnt(9*u,'600');g.fillStyle='rgba(235,235,235,.6)';g.fillText(lab,6*u,top+13*u);
  if(s.thr!=null){const a=thrA*amp;g.setLineDash([4*u,3*u]);g.strokeStyle=FL.red;g.lineWidth=u;g.beginPath();g.moveTo(0,mid-a);g.lineTo(W,mid-a);g.moveTo(0,mid+a);g.lineTo(W,mid+a);g.stroke();g.setLineDash([])}
  if(T.py!=null){const y=T.py*H;if(y>=top&&y<top+LH){const v=Math.abs(mid-y)/amp,db=20*Math.log10(Math.max(v,1e-5));g.fillStyle='rgba(255,255,255,.5)';g.fillRect(0,y,W,1);g.fillStyle=FL.val;g.font=mfnt(9.5*u);g.fillText(f1(db)+' dB',W-60*u,y-4*u)}}});
 const sy=H-4*u;g.fillStyle='rgba(0,0,0,.35)';g.fillRect(0,H-statH,W,statH);g.font=mfnt(8.5*u);g.fillStyle='rgba(225,225,225,.6)';
 let bal='';if(stats.length===2){const d=stats[0][2]-stats[1][2];bal=Math.abs(d)<.5?'IN BALANS':(d>0?'L':'R')+' +'+f1(Math.abs(d))+' dB'}
 const txt=`${s.win} ms · ×${z}${bal?' · '+bal:''}`+stats.map(([l,p,r])=>`   ${l} ${p>-90?f1(p):'—'} / ${r>-90?f1(r):'—'}`).join('');g.fillText(txt,6*u,sy);
 g.textAlign='right';g.fillStyle='rgba(225,225,225,.4)';g.fillText('piek / rms',W-6*u,sy);g.textAlign='left'}
{const prev=MT.scope.p;MT.scope.p=(g,W,H,m,dt,T,u)=>isFlat()?fScope2(g,W,H,m,dt,T,u):prev(g,W,H,m,dt,T,u)}
MT.scope.sch.splice(1,1,{k:'kl',l:'Kleur',f:1,o:[['spectraal','Naar frequentie'],['banden','Themakleuren'],['effen','Effen']]});
MT.scope.sch.push({k:'kan',l:'Kanalen',f:1,o:[['lr','L+R'],['m','Mono'],['l','L'],['r','R']]},{k:'tek',l:'Tekenstijl',f:1,o:[['zacht','Zacht'],['glad','Glad'],['scherp','Scherp']]});
MT.scope.help+=' <b>Kanalen</b>: L en R onder elkaar, mono, of één kant. <b>Tekenstijl</b>: Zacht (met gloed), Glad of Scherp. Onderin zie je per kanaal piek en rms over het venster, en of links en rechts in balans zijn. <b>Naar frequentie</b>: rood is laag, oranje midden, groen hoog.';
