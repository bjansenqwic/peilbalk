/* ===== platte stijl (standaard): grijze displays, één zachte hoofdkleur ===== */
const FL={bg:'#262626',grid:'rgba(255,255,255,.055)',grid2:'rgba(255,255,255,.11)',lab:'rgba(205,205,205,.55)',val:'#e9e9e9',track:'#3a3a3a',green:'#2fe34f',yellow:'#e4e322',orange:'#f0a020',red:'#e8251f'};
const isFlat=()=>S.look!=='hw';
const shade=(hc,f)=>{const[r,g2,b]=hex(hc);return`rgb(${Math.min(255,r*f)|0},${Math.min(255,g2*f)|0},${Math.min(255,b*f)|0})`};
/* vloeiende spectrumlijn: licht uitsmeren over naburige kolommen en vloeiend stijgen/dalen in de tijd */
function smoothYs(a,T,dt,strp){const n=a.length;let b=T.sb;if(!b||b.length!==n){b=T.sb=new Float32Array(n);b.set(a)}
 const up=Math.min(1,dt*(strp?40:28)),dn=Math.min(1,dt*(strp?10:7.5)),o=T.so&&T.so.length===n?T.so:(T.so=new Float32Array(n));
 for(let k=0;k<n;k++){const v=strp?a[k]:(a[Math.max(0,k-1)]+2*a[k]+a[Math.min(n-1,k+1)])/4,p=b[k];b[k]=p+(v-p)*(v>p?up:dn);o[k]=b[k]}return o}
function curveTo(g,ys,step,yOf){for(let k=1;k<ys.length;k++){const x0=(k-1)*step,x1=k*step,y0=yOf(ys[k-1]),y1=yOf(ys[k]);g.quadraticCurveTo(x0,y0,(x0+x1)/2,(y0+y1)/2)}const n=ys.length-1;g.lineTo(n*step,yOf(ys[n]))}
function fbg(g,W,H){g.globalAlpha=1;g.globalCompositeOperation='source-over';const k=W+'x'+H;if(fbg.k!==k||!fbg.c){fbg.k=k;const c=fbg.c=mkCanvas(W,H),x=c.getContext('2d'),gr=x.createLinearGradient(0,0,0,H);gr.addColorStop(0,'#202126');gr.addColorStop(1,'#141518');x.fillStyle=gr;x.fillRect(0,0,W,H);const rg=x.createRadialGradient(W/2,-H*.2,0,W/2,-H*.2,Math.max(W,H)*.9);rg.addColorStop(0,'rgba(255,255,255,.05)');rg.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=rg;x.fillRect(0,0,W,H)}g.drawImage(fbg.c,0,0);g.textAlign='left';g.textBaseline='alphabetic';g.lineCap='butt';g.lineJoin='miter';g.setLineDash([])}
function fCorner(g,W,u,t){g.font=fnt(9.5*u);g.fillStyle=FL.lab;g.textAlign='right';g.fillText(t,W-6*u,12*u);g.textAlign='left'}
function fFreqGrid(g,W,H,fm,u,ax,bot){if(ax==='keys')return fgrid(g,W,H,fm,u,ax);g.font=mfnt(9*u);
 for(const f of [20,30,40,50,60,70,80,90,100,200,300,400,500,600,700,800,900,1000,2000,3000,4000,5000,6000,7000,8000,9000,10000,20000]){if(f>=fm*.98||f<=20)continue;const x=xOfF(f,W,fm),maj=[50,100,500,1000,5000,10000].includes(f);g.fillStyle=maj?FL.grid2:FL.grid;g.fillRect(x,0,1,bot);
  if(maj&&(W>360*u||[100,1000,10000].includes(f))){g.fillStyle=FL.lab;g.fillText(f>=1000?f/1000+'k':''+f,x+3*u,H-3*u)}}return bot}

/* spectrum: gevulde vorm in de hoofdkleur, lichter waar het luider is */
function fSpec(g,W,H,m,dt,T,u){const s=m.s;if(s.ref==='verschil')return paintSpec(g,W,H,m,dt,T,u);fbg(g,W,H);
 const fm=Math.min(+s.max,E.sr/2),tilt=+s.tilt,top=4*u,bot=H-(s.ax==='keys'?15:13)*u,dT=tilt?5:-10,dB=dT-90,yOf=v=>top+(bot-top)*clamp((dT-v)/(dT-dB),0,1);
 fFreqGrid(g,W,H,fm,u,s.ax,bot);g.font=mfnt(8.5*u);for(let d=Math.floor(dT/6)*6;d>dB;d-=6){const y=Math.round(yOf(d)),maj=d%12===0;g.fillStyle=maj?FL.grid2:FL.grid;g.fillRect(0,y,W,1);if(maj&&y>22*u&&y<bot-8*u&&(bot-top>150*u||d%24===0)){g.fillStyle=FL.lab;g.textAlign='right';g.fillText(d===0?'0':'−'+Math.abs(d),W-3*u,y-2*u);g.textAlign='left'}}
 const bh=E.sr/8192,strp=s.sty==='strepen',heat=+s.heat,step=Math.max(1,Math.round((strp?5:1)*u)),main=s.ch==='lr'?'L':'M',sec=s.ch==='lr'?'R':s.ch==='ms'?'S':null;
 const ys0=curve(FD[main],bh,W,step,fm,tilt),ys=smoothYs(ys0,T,dt,strp);
 if(heat||strp){for(let k=0;k<ys.length;k++){const y=yOf(ys[k]),t=1-(y-top)/(bot-top);g.fillStyle=heat?lutC(LUT.heat,t):shade(C.acc,.7+.42*t);g.fillRect(k*step,y,strp?step-Math.max(1,u):step,bot-y)}}
 if(!strp){const hg=g.createLinearGradient(0,0,W,0);hg.addColorStop(0,shade(C.acc,1.1));hg.addColorStop(.45,shade(C.acc,1.25));hg.addColorStop(.8,C.acc2);hg.addColorStop(1,shade(C.acc2,1.2));
  const path=()=>{g.beginPath();g.moveTo(0,bot);g.lineTo(0,yOf(ys[0]));curveTo(g,ys,step,yOf);g.lineTo(W,bot);g.closePath()};
  if(!heat){path();g.globalAlpha=.85;g.fillStyle=hg;g.fill();g.globalAlpha=1;const vg=g.createLinearGradient(0,top,0,bot);vg.addColorStop(0,'rgba(18,19,22,0)');vg.addColorStop(.6,'rgba(18,19,22,.25)');vg.addColorStop(1,'rgba(18,19,22,.7)');g.fillStyle=vg;g.fill()}
  g.beginPath();g.moveTo(0,yOf(ys[0]));curveTo(g,ys,step,yOf);g.lineJoin='round';g.lineCap='round';
  g.strokeStyle=heat?'rgba(255,255,255,.55)':hg;g.globalAlpha=.22;g.lineWidth=6*u;g.stroke();g.globalAlpha=.5;g.lineWidth=3*u;g.stroke();g.globalAlpha=1;g.strokeStyle=heat?'rgba(255,255,255,.8)':'rgba(255,255,255,.62)';g.lineWidth=Math.max(1,.9*u);g.stroke();g.lineCap='butt'}
 if(sec){const y2=curve(FD[sec],bh,W,2*u,fm,tilt);g.beginPath();y2.forEach((v,k)=>k?g.lineTo(k*2*u,yOf(v)):g.moveTo(0,yOf(v)));g.strokeStyle=C.acc2;g.lineWidth=1.3*u;g.stroke()}
 if(+s.pk){const p=curve(PK[main],bh,W,2*u,fm,tilt);g.beginPath();p.forEach((v,k)=>k?g.lineTo(k*2*u,yOf(v)):g.moveTo(0,yOf(v)));g.strokeStyle='rgba(255,255,255,.32)';g.lineWidth=u;g.stroke()}
 const showRef=s.ref!=='uit'&&E.ref&&E.ref.an,src=srcAvg(s);
 if(+s.avg||showRef){const a=curve(src.a,src.bh,W,2*u,fm,tilt);g.setLineDash([4*u,3*u]);g.beginPath();a.forEach((v,k)=>k?g.lineTo(k*2*u,yOf(v)):g.moveTo(0,yOf(v)));g.strokeStyle=rgba(C.src,.8);g.lineWidth=1.1*u;g.stroke();g.setLineDash([])}
 if(showRef){const r=curve(E.ref.an.avg,E.ref.an.bh,W,2*u,fm,tilt,s.ref==='gelijk'?refOff(src):0);g.beginPath();r.forEach((v,k)=>k?g.lineTo(k*2*u,yOf(v)):g.moveTo(0,yOf(v)));g.strokeStyle=C.tgt;g.lineWidth=1.6*u;g.stroke()}
 fCorner(g,W,u,(s.ch==='lr'?'Links/rechts':s.ch==='ms'?'Mid/side':'Mono')+(showRef?' · referentie':''));
 if(s.ref!=='uit'&&!(E.ref&&E.ref.an))msg(g,W,H*.5,u,'Laad een referentietrack met + Ref');if(!E.active&&!T.seen)msg(g,W,H,u,'Wacht op geluid: open een track of kies Intern of Extern');else T.seen=1}

/* scoop: gevulde golfvorm vanaf de nullijn */
function fScope(g,W,H,m,dt,T,u){fbg(g,W,H);const s=m.s,sr=E.sr,d=SC.m,N=d.length,win=Math.min(Math.round(+s.win/1000*sr),N-1),z=+s.zoom,mid=H/2,amp=H*.44*z,thrA=s.thr!=null?Math.pow(10,s.thr/20):0;
 g.font=mfnt(9*u);for(const db of [0,-6,-12,-24]){const a=Math.pow(10,db/20)*amp;if(a>H*.5)continue;g.fillStyle=db===0?rgba(FL.red,.45):FL.grid;g.fillRect(0,mid-a,W,1);g.fillRect(0,mid+a,W,1);g.fillStyle=FL.lab;g.fillText(db===0?'0 dB':''+db,4*u,mid-a-2*u)}
 g.fillStyle=FL.grid2;g.fillRect(0,mid,W,1);fCorner(g,W,u,(+s.win)+' ms'+(z>1?' · '+z+'×':''));
 if(!E.active&&!T.seen){msg(g,W,H,u,'Wacht op geluid');return}T.seen=1;
 let st=N-win;if(+s.win<=50){const lim=Math.max(1,N-win-Math.min(Math.round(sr/25),N-win-1));for(let i=N-win;i>lim;i--)if(d[i-1]<0&&d[i]>=0){st=i;break}}
 const bands=s.kl==='banden',stp=Math.max(1,Math.round(u)),spp=win/W,B1=hex(C.b1),B2=hex(C.b2),B3=hex(C.b3),A=hex(C.acc);
 for(let x=0;x<W;x+=stp){const i0=st+Math.floor(x*spp),i1=Math.max(i0+1,st+Math.floor((x+stp)*spp));let mn=0,mx=0,el=0,em=0,eh=0;
  for(let i=i0;i<i1&&i<N;i++){const v=d[i];if(v<mn)mn=v;if(v>mx)mx=v;if(bands){el+=SC.lo[i]*SC.lo[i];em+=SC.mi[i]*SC.mi[i];eh+=SC.hi[i]*SC.hi[i]}}
  if(i1-i0<=1){const v=d[i0]||0;mn=Math.min(0,v);mx=Math.max(0,v)}
  let c=A;if(bands){const a=el,b=em*3,cc=eh*10,t=a+b+cc+1e-12;c=[0,1,2].map(j=>(a*B1[j]+b*B2[j]+cc*B3[j])/t|0)}
  const over=mx>=1||mn<=-1||thrA&&(mx>=thrA||mn<=-thrA),col=over?hex(FL.red):c,y0=clamp(mid-mx*amp,0,H),y1=clamp(mid-mn*amp,0,H);
  g.fillStyle=`rgba(${col[0]},${col[1]},${col[2]},.16)`;g.fillRect(x,y0-3*u,stp,6*u);g.fillRect(x,y1-3*u,stp,6*u);g.fillStyle=`rgba(${col[0]},${col[1]},${col[2]},.42)`;g.fillRect(x,y0,stp,mid-y0);g.fillRect(x,mid,stp,y1-mid);g.fillStyle=`rgb(${Math.min(255,col[0]+40)},${Math.min(255,col[1]+40)},${Math.min(255,col[2]+40)})`;g.fillRect(x,y0,stp,1.4*u);g.fillRect(x,y1-1.4*u,stp,1.4*u)}
 if(s.thr!=null){const a=thrA*amp;g.setLineDash([4*u,3*u]);g.strokeStyle=FL.red;g.lineWidth=u;g.beginPath();g.moveTo(0,mid-a);g.lineTo(W,mid-a);g.moveTo(0,mid+a);g.lineTo(W,mid+a);g.stroke();g.setLineDash([]);g.fillStyle=FL.red;g.fillText('drempel '+f1(s.thr)+' dB',6*u,mid-a-3*u)}
 if(T.py!=null){const y=T.py*H,v=Math.abs(mid-y)/amp,db=20*Math.log10(Math.max(v,1e-5));g.fillStyle='rgba(255,255,255,.5)';g.fillRect(0,y,W,1);g.fillStyle=FL.val;g.font=mfnt(9.5*u);g.fillText(f1(db)+' dB · Ctrl-klik vastzetten',6*u,y-4*u)}}

/* VU: platte wijzer met witte schaal, rode zone en een dunne naald in de hoofdkleur */
function fDial(g,x0,y0,w,h,v,lab,u,T,k,dt,peak){const cx=x0+w/2,R=Math.min(w*.42,h*.62),cy=y0+h*.24+R,a0=-.88,a1=.88,lo=.1,hi=Math.pow(10,3/20),ang=db=>a0+(a1-a0)*clamp((Math.pow(10,db/20)-lo)/(hi-lo),0,1),P=(a,r)=>[cx+Math.sin(a)*r,cy-Math.cos(a)*r];
 g.strokeStyle='rgba(255,255,255,.08)';g.lineWidth=10*u;g.beginPath();g.arc(cx,cy,R+3*u,-Math.PI/2+a0,-Math.PI/2+a1);g.stroke();g.strokeStyle='rgba(235,235,235,.75)';g.lineWidth=Math.max(1,1.1*u);g.beginPath();g.arc(cx,cy,R,-Math.PI/2+a0,-Math.PI/2+ang(0));g.stroke();{const rz=g.createLinearGradient(...P(ang(0),R),...P(a1,R));rz.addColorStop(0,'#ff7a3a');rz.addColorStop(1,'#ff2a3a');g.strokeStyle=rz;g.lineWidth=Math.max(3,6*u);g.lineCap='round';g.beginPath();g.arc(cx,cy,R+3*u,-Math.PI/2+ang(0),-Math.PI/2+a1);g.stroke();g.lineCap='butt'}
 const fs=clamp(R/9,7.5*u,12*u);g.textAlign='center';g.font=fnt(fs);
 for(const t of [-20,-10,-7,-5,-3,-2,-1,0,1,2,3]){const a=ang(t),[x1,y1]=P(a,R),[x2,y2]=P(a,R+(t%5===0||t>-3?8:5)*u),[x3,y3]=P(a,R+15*u);g.strokeStyle=t>0?'#c41d17':'#d9d9d9';g.lineWidth=Math.max(1,1.1*u);g.beginPath();g.moveTo(x1,y1);g.lineTo(x2,y2);g.stroke();if(R>50*u||[-20,-10,-5,0,3].includes(t)){g.fillStyle=t>0?'#e2352b':'#e6e6e6';g.fillText(t>0?''+t:''+Math.abs(t),x3,y3+fs*.35)}}
 g.font=fnt(fs*.72);g.fillStyle='rgba(220,220,220,.5)';for(const p of [20,40,60,80,100]){const[x,y]=P(ang(20*Math.log10(p/100)),R-11*u);g.fillText(p,x,y+3*u)}
 g.fillStyle='#d6d6d6';g.font=fnt(clamp(R/3.3,14*u,40*u),'700');g.fillText('VU',cx,cy-R*.28);g.textAlign='left';
 
 const tgt=clamp(v,-26,4);let p=T[k+'p'],vel=T[k+'v']||0;if(p===undefined)p=-26;const kk=90,cc=2*Math.sqrt(kk)*.62,st=Math.max(1,Math.ceil(dt/.004)),h2=dt/st;for(let i=0;i<st;i++){vel+=(kk*(tgt-p)-cc*vel)*h2;p+=vel*h2}T[k+'p']=p;T[k+'v']=vel;
 const a=ang(clamp(p,-24,4.5)),[tx,ty]=P(a,R*1.07),[bx,by]=P(a,R*.12);{const lit2=p>0;if(p>-12){g.strokeStyle=rgba(lit2?'#ff4a3a':C.acc,.5);g.lineWidth=5*u;g.lineCap='round';g.beginPath();g.arc(cx,cy,R+3*u,-Math.PI/2+a0,-Math.PI/2+a);g.globalAlpha=.25;g.stroke();g.globalAlpha=1;g.lineCap='butt'}g.lineCap='round';g.strokeStyle=rgba(C.acc,.3);g.lineWidth=5*u;g.beginPath();g.moveTo(bx,by);g.lineTo(tx,ty);g.stroke();g.strokeStyle=shade(C.acc,1.25);g.lineWidth=Math.max(1,1.6*u);g.beginPath();g.moveTo(bx,by);g.lineTo(tx,ty);g.stroke();g.lineCap='butt';const pg=g.createRadialGradient(cx-2*u,cy-2*u,0,cx,cy,9*u);pg.addColorStop(0,'#5a5c62');pg.addColorStop(1,'#1a1b1f');g.fillStyle=pg;g.beginPath();g.arc(cx,cy,Math.min(9*u,R*.12),0,7);g.fill();g.fillStyle=C.acc;g.beginPath();g.arc(cx,cy,Math.min(2.5*u,R*.04),0,7);g.fill()}
 g.font=fnt(9*u,'600');g.fillStyle=FL.lab;g.fillText(lab,x0+6*u,y0+h-6*u);g.fillStyle=peak?FL.red:'#444';g.beginPath();g.arc(x0+w-9*u,y0+h-9*u,3.2*u,0,7);g.fill()}
function fVU(g,W,H,m,dt,T,u){const s=m.s;if(s.st!=='naald'){paintVU(g,W,H,m,dt,T,u);return}fbg(g,W,H);const ref=+s.ref,l=pdb(VU.pl)-ref,r=pdb(VU.pr)-ref,mo=pdb((VU.pl+VU.pr)/2)-ref,lit=nowT()-LM.clip<1200;
 if(s.ch==='lr'&&W>H*1.1){const w=W/2;fDial(g,0,0,w,H,l,'L',u,T,'l',dt,lit);fDial(g,w,0,w,H,r,'R',u,T,'r',dt,lit);g.fillStyle='#000';g.fillRect(w-.5,0,1,H)}
 else if(s.ch==='lr'){fDial(g,0,0,W,H/2,l,'L',u,T,'l',dt,lit);fDial(g,0,H/2,W,H/2,r,'R',u,T,'r',dt,lit)}else fDial(g,0,0,W,H,mo,'M',u,T,'m',dt,lit);
 fCorner(g,W,u,'0 VU = '+ref+' dBFS')}

/* luidheid: groot getal links, horizontale balken rechts */
function fLoud(g,W,H,m,dt,T,u){fbg(g,W,H);const t=S.tgt,tp=S.tp,I=LM.i,over=isFinite(I)&&I>t+.05;
 const LW=Math.min(W*.3,190*u),narrow=W<330*u;
 g.font=fnt(10*u);g.fillStyle=FL.lab;g.fillText('Geïntegreerd',8*u,16*u);const big=clamp(Math.min(LW/3.6,H/4.8),16*u,44*u);g.font=fnt(big,'600');g.save();g.shadowColor=over?FL.red:rgba(C.acc,.55);g.shadowBlur=14*u;g.fillStyle=over?FL.red:FL.val;g.fillText(f1(I),8*u,16*u+big*1.02);g.restore();
 const vw=g.measureText(f1(I)).width;g.font=fnt(9*u);g.fillStyle=over?FL.red:FL.lab;g.fillText('LUFS',12*u+vw,16*u+big);
 if(isFinite(I)){g.font=fnt(9*u);g.fillStyle=over?FL.red:FL.lab;const dlu=I-t;g.fillText((Math.abs(dlu)<.05?'precies op':f1(Math.abs(dlu))+' LU '+(dlu>0?'boven':'onder'))+' je doel van '+f1(t,0),8*u,16*u+big+15*u)}
 const kv=(lab,val,red,yy)=>{g.font=fnt(10*u);g.fillStyle=FL.lab;g.fillText(lab,8*u,yy);g.font=mfnt(11*u,'500');g.fillStyle=red?FL.red:FL.val;g.fillText(val,8*u+42*u,yy)};
 if(!narrow){kv('LRA',f1(LM.lra),false,H*.66);kv('PSR',f1(LM.tpS-LM.s),isFinite(LM.tpS-LM.s)&&LM.tpS-LM.s<6,H*.66+22*u)}
 const X0=narrow?34*u:LW+34*u,X1=W-44*u,BW=X1-X0,lo=-36,hi=6,xs=v=>X0+BW*clamp((v-lo)/(hi-lo),0,1),top=narrow?16*u+big+26*u:10*u,bot=H-16*u;
 g.font=mfnt(9*u);for(let v=lo;v<=hi;v+=6){const x=xs(v);g.fillStyle=v===0?'rgba(255,255,255,.35)':FL.grid;g.fillRect(x,top-4*u,1,bot-top+6*u);g.fillStyle=FL.lab;g.textAlign='center';g.fillText(v>0?'+'+v:''+Math.abs(v),x,H-3*u)}g.textAlign='left';
 const peakL=VU.kl,peakR=VU.kr,rows=[['M',LM.m,'lufs'],['S',LM.s,'lufs'],['I',I,'int'],null,['TP',LM.tpS,'tp'],['Peak',[peakL,peakR],'pk']];const n=rows.length,rh=(bot-top)/n,bh=Math.max(4*u,Math.min(rh*.42,12*u));
 const grad=(x0,x1)=>{const gr=g.createLinearGradient(xs(lo),0,xs(hi),0);gr.addColorStop(0,FL.green);gr.addColorStop(clamp((-12-lo)/(hi-lo),0,1),FL.green);gr.addColorStop(clamp((-4-lo)/(hi-lo),0,1),FL.yellow);gr.addColorStop(clamp((0-lo)/(hi-lo),0,1),FL.orange);gr.addColorStop(1,FL.red);return gr};
 rows.forEach((r,i)=>{const y=top+i*rh+(rh-bh)/2;if(!r){g.fillStyle=FL.grid2;g.fillRect(X0-30*u,top+i*rh+rh/2,BW+30*u,1);return}
  g.font=fnt(10*u);g.fillStyle=FL.lab;g.textAlign='right';g.fillText(r[0],X0-8*u,y+bh*.8);g.textAlign='left';
  const seg=(yy,hh,x0,x1)=>{g.fillStyle='rgba(16,17,20,.55)';for(let sx=X0+3*u;sx<x1;sx+=3*u)if(sx>x0)g.fillRect(sx,yy,Math.max(1,.7*u),hh)};const bar=(v,yy,hh)=>{g.fillStyle='rgba(255,255,255,.06)';rrect(g,X0,yy,BW,hh,Math.min(hh/2,3*u));g.fill();if(!isFinite(v)){T['b'+(yy|0)]=null;return}{const kk='b'+(yy|0),p=T[kk];v=p==null?v:p+(v-p)*Math.min(1,dt*16);T[kk]=v}const x=xs(v);g.save();rrect(g,X0,yy,BW,hh,Math.min(hh/2,3*u));g.clip();if(r[2]==='int'){const xt=xs(t);g.fillStyle=FL.green;g.fillRect(X0,yy,Math.min(x,xt)-X0,hh);if(x>xt){g.fillStyle=FL.red;g.fillRect(xt,yy,x-xt,hh)}}else{g.fillStyle=grad();g.fillRect(X0,yy,x-X0,hh)}seg(yy,hh,X0,x);g.restore();const gc=x>xs(0)?FL.red:x>xs(-4)?FL.yellow:FL.green;g.fillStyle=rgba(gc,.35);g.fillRect(x-3*u,yy-2*u,4*u,hh+4*u);g.fillStyle='#fff';g.fillRect(x-u,yy,1.5*u,hh);if(r[2]==='int'){const xt=xs(t);g.fillStyle='#fff';g.fillRect(xt-u,yy-3*u,2*u,hh+6*u)}};
  let val;if(r[2]==='pk'){const h2=bh*.45;bar(r[1][0],y,h2);bar(r[1][1],y+bh-h2,h2);val=Math.max(r[1][0],r[1][1]);for(const[pv,yy] of [[r[1][0],y],[r[1][1],y+bh-h2]])if(isFinite(pv)){g.fillStyle='#fff';g.fillRect(xs(pv),yy-u,1.5*u,h2+2*u)}}else{bar(r[1],y,bh);val=r[1]}
  const red=r[2]==='int'?over:r[2]==='tp'?val>tp:r[2]==='pk'?val>-.3:val>t+1;g.font=mfnt(10.5*u,'500');g.fillStyle=red?FL.red:FL.val;g.textAlign='right';g.fillText(val>-90?f1(val):'—',W-6*u,y+bh*.85);g.textAlign='left'})}

/* verloop: gevulde vorm, van groen (zacht) via geel en oranje naar rood (luid) */
function fHist(g,W,H,m,dt,T,u){fbg(g,W,H);const s=m.s,t=S.tgt,tr=E.kind==='track'&&E.track&&HI.tr,lo=-42,hi=0,top=6*u,bot=H-14*u,y=v=>bot-(bot-top)*clamp((v-lo)/(hi-lo),0,1);
 g.font=mfnt(9*u);for(const v of [-36,-24,-12]){g.fillStyle=FL.grid;g.fillRect(0,y(v),W,1);g.fillStyle=FL.lab;g.textAlign='right';g.fillText(v,W-3*u,y(v)-2*u);g.textAlign='left'}
 let arr,n,off=0;if(tr){arr=s.meas==='moment'?HI.trm:HI.tr;n=arr.length}else{arr=s.meas==='moment'?HI.livem:HI.live;n=(+s.win)*600;off=arr.length-n}
 const step=Math.max(1,Math.round(u)),pts=[];for(let x=0;x<W;x+=step){const a=Math.floor(x/W*n)+off,b=Math.max(a+1,Math.floor((x+step)/W*n)+off);let v=-Infinity;for(let i=Math.max(0,a);i<b&&i<arr.length;i++){const q=arr[i];if(q>v)v=q}pts.push(isFinite(v)&&v>=lo?v:null)}
 const gr=g.createLinearGradient(0,bot,0,top),st=v=>clamp((v-lo)/(hi-lo),0,1);gr.addColorStop(0,'#174a3c');gr.addColorStop(st(t-16),'#228b5b');gr.addColorStop(st(t-8),'#7fbd3e');gr.addColorStop(st(t-3),'#e2b52a');gr.addColorStop(st(t),'#ef6a2a');gr.addColorStop(st(t+2),FL.red);gr.addColorStop(1,FL.red);
 g.fillStyle=gr;g.beginPath();let pen=false,lx=0;pts.forEach((v,i)=>{const x=i*step;if(v===null){if(pen){g.lineTo(lx,bot);g.closePath();pen=false}return}if(!pen){g.moveTo(x,bot);pen=true}g.lineTo(x,y(v));lx=x+step});if(pen){g.lineTo(lx,bot);g.closePath()}g.globalAlpha=.9;g.fill();g.globalAlpha=1;{g.beginPath();let pn=false;pts.forEach((v,i)=>{const x=i*step;if(v===null){pn=false;return}pn?g.lineTo(x,y(v)):g.moveTo(x,y(v));pn=true});g.strokeStyle=gr;g.lineJoin='round';g.globalAlpha=.3;g.lineWidth=5*u;g.stroke();g.globalAlpha=1;g.strokeStyle='rgba(255,255,255,.75)';g.lineWidth=Math.max(1,u);g.stroke()}
 {const tpa=tr?HI.trp:HI.livep;if(tpa)for(let x=0;x<W;x+=step){const a=Math.floor(x/W*n)+off,b=Math.max(a+1,Math.floor((x+step)/W*n)+off);let v=-Infinity;for(let i=Math.max(0,a);i<b&&i<tpa.length;i++){const q=tpa[i];if(q>v)v=q}if(!isFinite(v))continue;if(v>S.tp){g.fillStyle=FL.red;g.fillRect(x,top,step,3*u)}g.fillStyle=v>S.tp?FL.red:v>S.tp-3?FL.yellow:'rgba(255,255,255,.18)';g.fillRect(x,bot+1*u,step,2.5*u)}}
 if(isFinite(LM.i)){g.fillStyle='rgba(255,255,255,.85)';g.fillRect(0,y(LM.i),W,1.2*u);g.font=fnt(9.5*u);g.fillText('I '+f1(LM.i),5*u,y(LM.i)-3*u)}
 g.setLineDash([3*u,3*u]);g.strokeStyle='rgba(255,255,255,.35)';g.lineWidth=u;g.beginPath();g.moveTo(0,y(t));g.lineTo(W,y(t));g.stroke();g.setLineDash([]);
 g.font=mfnt(9*u);g.fillStyle=FL.lab;if(tr){const d=E.track.buf.duration;g.textAlign='right';g.fillText(fmtT(d),W-3*u,H-2*u);g.textAlign='left';g.fillText('0:00',3*u,H-2*u);if(E.ab==='A'){g.fillStyle='rgba(255,255,255,.9)';g.fillRect(tpos()/d*W,top,1.5*u,bot-top)}}
 fCorner(g,W,u,(s.meas==='moment'?'Moment':'Kort')+(tr?' · hele track':' · '+s.win+' min'));if(!E.active&&!(tr&&HI.tr.some(v=>v===v))&&!HI.live.length)msg(g,W,H,u,'Het verloop verschijnt hier tijdens het afspelen')}

/* stereobeeld: halve cirkel met gekleurde stippen per band (laag, midden, hoog, lucht) */
function bandSplit(x,sr,lo,hi){const N=x.length,o=new Float32Array(N),rb=(hp,f)=>{const w=2*Math.PI*Math.min(f,sr*.45)/sr,c=Math.cos(w),al=Math.sin(w)/(2*Math.SQRT1_2),a=1+al;return hp?[(1+c)/2/a,-(1+c)/a,(1+c)/2/a,-2*c/a,(1-al)/a]:[(1-c)/2/a,(1-c)/a,(1-c)/2/a,-2*c/a,(1-al)/a]};
 const run=(inp,out,k)=>{let z1=0,z2=0;for(let i=0;i<N;i++){const v=inp[i],y=k[0]*v+z1;z1=k[1]*v-k[3]*y+z2;z2=k[2]*v-k[4]*y;out[i]=y}};let src=x;if(lo){run(src,o,rb(1,lo));src=o}if(hi){run(src,o,rb(0,hi))}return o}
function fImg(g,W,H,m,dt,T,u){fbg(g,W,H);const v=m.s.view,PW=v==='vector'?W:v==='banden'?0:Math.max(W-110*u,W*.62);
 if(PW>0){const cx=PW/2,base=H-12*u,R=Math.min(PW*.48,H-22*u);if(!T.ph||T.pk!==Math.round(PW)+'x'+H){T.ph=mkCanvas(Math.ceil(PW),H);T.px=T.ph.getContext('2d');T.pk=Math.round(PW)+'x'+H}
  const px=T.px;px.globalCompositeOperation='destination-out';px.fillStyle=`rgba(0,0,0,${E.active?clamp(dt*6,.08,.5):.05})`;px.fillRect(0,0,PW,H);px.globalCompositeOperation='lighter';
  if(E.active){const n=1536,L=TD.L.subarray(TD.L.length-n),Rr=TD.R.subarray(TD.R.length-n),sr=E.sr,bands=[[0,200,C.b1],[200,2000,C.b2],[2000,8000,C.b3],[8000,0,C.b4]];
   let pk=0;for(let i=0;i<n;i++){const a=Math.abs(L[i])+Math.abs(Rr[i]);if(a>pk)pk=a}T.ag=Math.max(pk*.75,(T.ag||.1)*.985,.02);const sc=R/T.ag;
   for(const[lo,hi,col] of bands){const bl=bandSplit(L,sr,lo,hi),br=bandSplit(Rr,sr,lo,hi);const cc=hex(col),ds=1.5*u;for(let i=0;i<n;i+=5){const M=(bl[i]+br[i])*.7071,Sd=(br[i]-bl[i])*.7071,r=Math.min(R,Math.hypot(M,Sd)*sc*1.6),a=Math.atan2(Sd,Math.abs(M));const qx=cx+Math.sin(a)*r,qy=base-Math.cos(a)*r;px.fillStyle=`rgba(${cc[0]},${cc[1]},${cc[2]},.035)`;px.beginPath();px.arc(qx,qy,ds*3,0,7);px.fill();px.fillStyle=`rgba(${cc[0]},${cc[1]},${cc[2]},.32)`;px.beginPath();px.arc(qx,qy,ds,0,7);px.fill()}}}px.globalCompositeOperation='source-over';
  g.strokeStyle=FL.grid;g.lineWidth=1;for(const f of [.25,.5,.75]){g.beginPath();g.arc(cx,base,R*f,Math.PI,0);g.stroke()}for(const a of [-Math.PI/4,Math.PI/4,-Math.PI/8*3,Math.PI/8*3,-Math.PI/8,Math.PI/8]){g.beginPath();g.moveTo(cx,base);g.lineTo(cx+Math.sin(a)*R,base-Math.cos(a)*R);g.stroke()}g.strokeStyle=FL.grid2;g.beginPath();g.arc(cx,base,R,Math.PI,0);g.stroke();g.beginPath();g.moveTo(cx-R,base);g.lineTo(cx+R,base);g.moveTo(cx,base);g.lineTo(cx,base-R);g.stroke();g.drawImage(T.ph,0,0);
  g.font=fnt(9*u);g.fillStyle=FL.lab;g.fillText('L',cx-R+2*u,base-4*u);g.textAlign='right';g.fillText('R',cx+R-2*u,base-4*u);g.textAlign='center';g.fillText('M',cx,base-R-2*u);g.textAlign='left';
  const bal=pdb(VU.pl)-pdb(VU.pr),p=clamp(bal/6,-1,1),red=Math.abs(bal)>=1.5&&E.active;g.fillStyle=FL.grid2;g.fillRect(cx-R*.5,H-4*u,R,1);g.fillStyle=red?FL.red:C.acc;g.fillRect(cx-p*R*.5-1.5*u,H-7*u,3*u,7*u)}
 if(v!=='vector'){const X=PW+10*u,w=W-X-8*u,top=16*u,bot=H-26*u,yv=c=>top+(bot-top)*(1-(clamp(c,-1,1)+1)/2),names=[['Lo',C.b1],['Mid',C.b2],['Hi',C.b3],['Air',C.b4]];
  g.font=mfnt(8.5*u);g.fillStyle=FL.lab;g.fillText('+1',X,top-4*u);g.fillText('−1',X,bot-3*u);g.fillStyle=FL.grid;g.fillRect(X,yv(0),w,1);
  names.forEach(([nm,col],i)=>{const x=X+w*(i+.5)/4,c=IM.c[i],bw=Math.min(12*u,w/4*.45),y0=yv(0),y1=yv(c),cl=c<0?FL.red:col;g.fillStyle='rgba(255,255,255,.05)';rrect(g,x-bw/2,top,bw,bot-top,bw/2);g.fill();const bg=g.createLinearGradient(0,y0,0,y1);bg.addColorStop(0,rgba(cl,.15));bg.addColorStop(1,rgba(cl,.9));g.fillStyle=bg;g.fillRect(x-bw/2,Math.min(y0,y1),bw,Math.abs(y1-y0)||1);g.fillStyle=rgba(cl,.35);g.fillRect(x-bw/2-2*u,y1-3*u,bw+4*u,6*u);g.fillStyle='#fff';g.fillRect(x-bw/2,y1-u,bw,2*u);g.font=fnt(8.5*u);g.textAlign='center';g.fillStyle=c<0?FL.red:col;g.fillText(nm,x,H-14*u);g.fillStyle=FL.lab;g.fillText((c>=0?'+':'−')+Math.abs(c).toFixed(1),x,H-4*u);g.textAlign='left'})}
 if(E.solo)fCorner(g,W,u,'solo '+E.solo);if(E.mono){g.fillStyle=C.acc;g.font=fnt(9*u,'600');g.fillText('MONO',6*u,12*u)}
 if(nowT()-LM.clip<400){g.strokeStyle=FL.red;g.lineWidth=3*u;g.strokeRect(1.5*u,1.5*u,W-3*u,H-3*u)}}

/* recorder: platte spoelen links, golfvorm van de buffer rechts, rood kader bij opnemen */
function fReel(g,cx,cy,R,fill,ang,u){const tr=R*.3+(R*.92-R*.3)*clamp(fill,0,1),tg=g.createRadialGradient(cx,cy,R*.28,cx,cy,tr);tg.addColorStop(0,rgba(C.acc,.15));tg.addColorStop(1,rgba(C.acc,.55));g.fillStyle=tg;g.beginPath();g.arc(cx,cy,tr,0,7);g.arc(cx,cy,R*.3,0,7,true);g.fill();
 g.strokeStyle=rgba(C.acc,.25);g.lineWidth=5*u;g.beginPath();g.arc(cx,cy,R,0,7);g.stroke();g.strokeStyle=shade(C.acc,1.2);g.lineWidth=Math.max(1,1.4*u);g.beginPath();g.arc(cx,cy,R,0,7);g.stroke();
 g.lineCap='round';g.lineWidth=Math.max(1.2,2*u);for(let k=0;k<3;k++){const a=ang+k*2*Math.PI/3;g.beginPath();g.moveTo(cx+Math.cos(a)*R*.18,cy+Math.sin(a)*R*.18);g.lineTo(cx+Math.cos(a)*R*.3,cy+Math.sin(a)*R*.3);g.stroke()}g.lineCap='butt';
 g.fillStyle='#16171a';g.beginPath();g.arc(cx,cy,R*.18,0,7);g.fill();g.strokeStyle=shade(C.acc,1.2);g.lineWidth=u;g.stroke();g.fillStyle=C.acc;g.beginPath();g.arc(cx,cy,R*.06,0,7);g.fill()}
function fRec(g,W,H,m,dt,T,u){fbg(g,W,H);const run=RC.on||RC.play,LW=Math.min(W*.34,H*1.3,220*u),R=Math.min(LW*.22,H*.2),cy=H*.38,c1=LW*.28,c2=LW*.72;T.a1=T.a1||0;
 const el=RC.on?RC.len/E.sr:RC.play?RC.pp:T.last||0;if(run)T.last=el;const p=clamp(el/600,0,1);if(run&&!m.frz)T.a1+=dt*2.6;
 fReel(g,c1,cy,R,1-p*.6,T.a1,u);fReel(g,c2,cy,R,.15+p*.6,T.a1*1.2,u);
 g.strokeStyle=C.acc;g.lineWidth=1.3*u;g.beginPath();g.moveTo(c1,cy+R);g.lineTo(c1+R*.4,cy+R*1.9);g.lineTo(c2-R*.4,cy+R*1.9);g.lineTo(c2,cy+R);g.stroke();g.fillStyle=C.acc;g.fillRect(LW/2-6*u,cy+R*1.9-4*u,12*u,6*u);
 const X=LW+6*u,Y=6*u,w=W-X-24*u,h=H-34*u;g.fillStyle=RC.on?'#3a2420':'#2d2d2d';g.fillRect(X,Y,w,h);if(RC.on){g.strokeStyle=FL.red;g.lineWidth=2*u;g.strokeRect(X+u,Y+u,w-2*u,h-2*u)}
 g.font=fnt(8.5*u,'600');g.fillStyle=RC.on?'#fff':FL.lab;if(RC.on){g.fillStyle=FL.red;g.fillRect(X,Y,w,13*u);g.fillStyle='#fff'}g.fillText(RC.on?'OPNAME · '+new Date().toLocaleDateString('nl-NL')+' '+new Date().toLocaleTimeString('nl-NL'):'BUFFER · laatste '+fmtT(RC.rf/E.sr),X+5*u,Y+9.5*u);
 const env=RC.env||[],cols=Math.floor(w/Math.max(1,u)),mid=Y+h/2+5*u,sh=(h-18*u)/2,st=Math.max(1,u);if(env.length){const n0=Math.max(0,env.length-cols);g.fillStyle=rgba(C.acc,.55);for(let i=n0,x=X+w-(env.length-n0)*st;i<env.length;i++,x+=st){const a=Math.min(1,env[i])*sh;g.fillRect(x,mid-a,st,a*2)}g.fillStyle=C.acc;for(let i=n0,x=X+w-(env.length-n0)*st;i<env.length;i++,x+=st){const a=Math.min(1,env[i])*sh*.45;g.fillRect(x,mid-a,st,a*2)}}
 const t=RC.on?RC.len/E.sr:RC.play?RC.pp:0;g.font=mfnt(13*u,'600');g.fillStyle=FL.val;g.fillText(fmtT(t),X,H-10*u);g.font=fnt(9*u);g.fillStyle=FL.lab;g.fillText((m.s.bits)+'-bit WAV',X+50*u,H-11*u);
 if(RC.on&&(nowT()/500|0)%2===0){g.fillStyle=FL.red;g.font=fnt(9*u,'700');g.fillText('● REC',X+w-40*u,H-11*u)}
 const mx=W-18*u,mh=H-16*u,lv=E.active?[clamp((VU.kl+48)/48,0,1),clamp((VU.kr+48)/48,0,1)]:[0,0];lv.forEach((q,i)=>{const x=mx+i*7*u;g.fillStyle=FL.track;g.fillRect(x,8*u,5*u,mh);const hh=mh*q;const gr=g.createLinearGradient(0,8*u+mh,0,8*u);gr.addColorStop(0,FL.green);gr.addColorStop(.8,FL.green);gr.addColorStop(.92,FL.yellow);gr.addColorStop(1,FL.red);g.fillStyle=gr;g.fillRect(x,8*u+mh-hh,5*u,hh)})}

/* platte stijl inhaken: per module de platte tekening gebruiken, behalve bij de hardware-look */
{const FMAP={spec:fSpec,scope:fScope,vu:fVU,loud:fLoud,hist:fHist,img:fImg,rec:fRec};for(const k in FMAP){const hw=MT[k].p,fl=FMAP[k];MT[k].p=(g,W,H,m,dt,T,u)=>isFlat()?fl(g,W,H,m,dt,T,u):hw(g,W,H,m,dt,T,u)}}
