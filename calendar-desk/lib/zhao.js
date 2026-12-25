import {rich,esc} from './rich.js';
// 阿照：立體放大鏡助手。只管樣子、動作和泡泡，不管它會做什麼事。鏡片裡是會流動的魔法光，正在做什麼就浮出什麼符號。
// Zhao.start(畫布,按鈕,對話框)；go(x,y)；home()；show(符號)；think(開關)；done()；say(話,[按鈕字,要做的事])；type(元素,話)；still(小畫布)
const RF=document.documentElement.classList.contains('rf'),LT=document.documentElement.classList.contains('lt'),rimg=new Image();if(RF)rimg.src=LT?'img/lt-zhao.webp':'img/rf-zhao.webp';
const TAU=Math.PI*2,SZ=154,N=15,img=new Image();const got=fetch('img/lens.webp').then(r=>r.ok?r.blob():Promise.reject()).then(b=>{img.src=URL.createObjectURL(b)}).catch(()=>{img.src='img/lens.webp'});const COL=RF?['#f3d4a3','#e8b878','#d9a869','#ffe2b8','#c8924f']:['#7d9bf4','#a583ea','#ec86b8','#ff9a6a','#ffc07a'],pick=()=>COL[Math.random()*COL.length|0],calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
// 表情（白線小臉，佔鏡片六七成）和圖示：先跳圖示＋鏡片變色，約一秒後變回表情
const FACE={idle:'M6.5 11q1.8-2.3 3.6 0M13.9 11q1.8-2.3 3.6 0M9 15.2q3 2.6 6 0',blink:'M6.5 11.2h3.6M13.9 11.2h3.6M9 15.2q3 2.4 6 0',
 listen:'M8.3 8.4a1.9 1.9 0 1 0 .01 0M15.7 8.4a1.9 1.9 0 1 0 .01 0M11 15.6h2',think:'M6.8 9.6q1.5-1.9 3-0M14.2 9.6q1.5-1.9 3 0M8 15.6h.01M12 15.6h.01M16 15.6h.01',
 yay:'M6.3 11.4l1.9-2.7 1.9 2.7M13.9 11.4l1.9-2.7 1.9 2.7M8 14q4 4.6 8 0',sorry:'M6.3 9.4l3.6 1.4M17.7 9.4l-3.6 1.4M8.6 16.6q3.4-2.6 6.8 0',
 sleep:'M6.5 11.4q1.8 1.7 3.6 0M13.9 11.4q1.8 1.7 3.6 0M11 15.6h2',love:'M6.4 10.2c0-1.3 1.8-1.9 2.4-.6.6-1.3 2.4-.7 2.4.6 0 1.3-2.4 3.1-2.4 3.1s-2.4-1.8-2.4-3.1zM12.8 10.2c0-1.3 1.8-1.9 2.4-.6.6-1.3 2.4-.7 2.4.6 0 1.3-2.4 3.1-2.4 3.1s-2.4-1.8-2.4-3.1zM9.5 15.4q2.5 2.1 5 0',
 alert:'M8.3 8.8a1.6 1.6 0 1 0 .01 0M15.7 8.8a1.6 1.6 0 1 0 .01 0M12 13.4a1.9 1.9 0 1 0 .01 0',drag:'M6.5 10.3l3.4 1.2M17.5 10.3l-3.4 1.2M9.8 15.6q2.2 1.7 4.4 0'};
const ICON={listen:'M12 4v16M8 8v8M16 8v8M4 11v2M20 11v2',find:'M10.5 4a6.5 6.5 0 100 13 6.5 6.5 0 000-13zM20 20l-4.8-4.8',box:'M4 8h16v11a1 1 0 01-1 1H5a1 1 0 01-1-1zM3 4h18v4H3zM10 12h4',
 cal:'M5 5h14a1 1 0 011 1v13a1 1 0 01-1 1H5a1 1 0 01-1-1V6a1 1 0 011-1zM4 10h16M8 3v4M16 3v4',gear:'M12 9a3 3 0 100 6 3 3 0 000-6zM12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1',
 yay:'M5 12.5l4.5 4.5L19 7.5',sorry:'M12 6v7M12 17.5v.5',sleep:'M15.5 4.5A8 8 0 1019.5 15 6.5 6.5 0 0115.5 4.5z',
 love:'M12 20s-7.5-4.6-7.5-10A4.2 4.2 0 0112 7.7 4.2 4.2 0 0119.5 10c0 5.4-7.5 10-7.5 10z',alert:'M6 17V11a6 6 0 0112 0v6l2 2H4zM10 21h4'};
const FILLED=new Set([ICON.sleep,ICON.love]);
const TINT={listen:['#9fd0ff',.35],work:['#a8c4ff',.22],yay:['#ffd27a',.55],sorry:['#7d8aa8',.6],sleep:['#3d3a7a',.62],love:['#ff8fc1',.55],alert:['#ffffff',.45]};
const BELL='M6 17V11a6 6 0 0112 0v6l2 2H4zM10 21h4',STAR='M12 3c1 6 3 8 9 9-6 1-8 3-9 9-1-6-3-8-9-9 6-1 8-3 9-9z',H=(()=>{try{const v=JSON.parse(localStorage.getItem('zhao'));if(v&&v.x>40&&v.x<(window.UB?6000:1290)&&v.y>70&&v.y<880)return v}catch{}return{x:1125,y:470}})(),AREA=[0,0],q={x:H.x,y:H.y,vx:0,vy:0,ay:0,az:0,vz:0,out:null,held:null,think:0,thinking:false,sym:STAR,old:null,mix:1,wave:[],sp:[],emit:0,mx:0,my:0,pulse:0,busy:false,st:'idle',face:null,fmix:1,fwant:1,tint:'#ffffff',ta:0,twant:0,sx:1,sy:1,vs:0,fx:[],spin:0,blinkAt:0,idleAt:0,until:0,faceAt:0,nod:0,droop:0,lookX:null};
const spark=(n,v=1,ring=1)=>{for(let i=0;i<n;i++){const a=Math.random()*TAU,r=40*ring,s=(.02+Math.random()*.07)*v;q.sp.push({x:q.x+Math.cos(a)*r,y:q.y+Math.sin(a)*r,vx:Math.cos(a)*s,vy:Math.sin(a)*s-.01,r:2+Math.random()*4.5,l:1,d:.0006+Math.random()*.0009,rot:Math.random(),star:Math.random()<.5,c:pick()})}};
// 一整支：魔法圈在後、鏡片光、立體鏡框、反光
function draw(c,x,y,o){const{ay=0,az=0,time=0,size=SZ,sym=STAR,old=null,mix=1,think=0,face=null,fmix=0,tint=null,ta=0,sx=1,sy=1}=o,u=size/2,yaw=ay*Math.PI/180,X=.14,cx=-.22,cy=.22,px=Math.cos(yaw)*cx,py=cy*Math.cos(X)-Math.sin(X)*Math.sin(yaw)*cx*-1,rx=.405*u*Math.cos(yaw),ry=.40*u;
 c.save();c.translate(x,y);
 if(think>.01){for(const[r,n,w,dir]of[[.80,28,.9,1],[.95,6,1.6,-1]]){c.save();c.rotate(time*dir*1.1);c.globalAlpha=think*.85;if(RF&&n>9){c.restore();continue}const g=c.createLinearGradient(-u*r,0,u*r,0);COL.slice(0,4).forEach((k,i)=>g.addColorStop(i/3,k));c.strokeStyle=g;c.fillStyle=g;c.lineWidth=w*1.3;const R=u*r*(.9+.1*think);c.beginPath();c.arc(0,0,R,0,TAU);c.stroke();c.beginPath();for(let i=0;i<n;i++){const a=i/n*TAU;if(n>9){c.moveTo(Math.cos(a)*(R-4),Math.sin(a)*(R-4));c.lineTo(Math.cos(a)*(R-(i%7?7:11)),Math.sin(a)*(R-(i%7?7:11)))}else{c.moveTo(Math.cos(a)*R+3.2,Math.sin(a)*R);c.arc(Math.cos(a)*R,Math.sin(a)*R,3.2,0,TAU)}}c.stroke();if(n<9)c.fill();c.restore()}}
 c.scale(sx,sy);c.rotate(az);
 // 鏡片
 c.save();c.beginPath();c.ellipse(0,0,rx*(RF?1.04:1),ry*(RF?1.04:1),0,0,TAU);c.clip();if(RF){const b=c.createRadialGradient(-rx*.25,-ry*.3,0,0,0,ry*1.05);b.addColorStop(0,LT?'#fdfbf6':'#4a4038');b.addColorStop(.6,LT?'#eeece8':'#2e2c2c');b.addColorStop(1,LT?'#dedcd7':'#1f1f22');c.fillStyle=b;c.fillRect(-u,-u,size,size)}else{const b=c.createLinearGradient(-rx,-ry,rx,ry);b.addColorStop(0,'#8fa6f7');b.addColorStop(.5,'#a678e6');b.addColorStop(1,'#f0809f');c.fillStyle=b;c.fillRect(-u,-u,size,size)}
 const sp=1+think*3.2;(RF?[['#7a5e40',0,.9],['#5e4a34',2.6,.7]]:[['#ffb27a',0,.9],['#6f8cf5',2.1,.8],['#ff86b4',4.2,.85],['#c9b4ff',5.4,.6]]).forEach(([k,p,r],i)=>{const a=time*(.5+.12*i)*sp+p,gx=Math.cos(a)*rx*.62,gy=Math.sin(a*1.1)*ry*.62,g=c.createRadialGradient(gx,gy,0,gx,gy,ry*r*1.15);g.addColorStop(0,k);g.addColorStop(1,k+'00');c.fillStyle=g;c.fillRect(-u,-u,size,size)});
 c.fillStyle=RF?'#ffe2b8':'#fff';for(let i=0;i<(RF?5:9);i++){const a=i*2.4+time*.35*sp*(i%2?1:-1),r=ry*(.25+.65*((i*.37)%1));c.globalAlpha=.35+.45*Math.sin(time*3+i*2);c.beginPath();c.arc(Math.cos(a)*r*rx/ry,Math.sin(a)*r,.7+(i%3)*.45,0,TAU);c.fill()}c.globalAlpha=1;
 if(RF&&think>.01){c.save();c.lineCap='round';for(const f0 of[0,Math.PI]){for(let i=0;i<24;i++){const a0=f0+time*2.2-i/24*1.5;c.strokeStyle=`rgba(255,214,150,${(think*.9*Math.sin(Math.PI*i/24)).toFixed(3)})`;c.lineWidth=2.2;c.beginPath();c.arc(0,0,ry*.84,a0,a0+.07);c.stroke()}}c.restore()}
 if(tint&&ta>.01){c.globalAlpha=RF?ta*.35:ta;c.fillStyle=tint;c.fillRect(-u,-u,size,size);c.globalAlpha=1}
 const emb=(p,fill,w)=>{const g=c.createLinearGradient(0,0,24,24);g.addColorStop(0,'#ffe6be');g.addColorStop(.5,'#e3b475');g.addColorStop(1,'#a8743c');c.save();c.shadowColor='rgba(0,0,0,.6)';c.shadowOffsetX=.9;c.shadowOffsetY=1.3;c.shadowBlur=1.6;if(fill){c.fillStyle=g;c.fill(p)}else{c.strokeStyle=g;c.lineWidth=w;c.stroke(p)}c.restore();c.save();c.translate(-.35,-.4);c.globalAlpha*=.55;if(fill){c.fillStyle='#fff6e6';c.globalAlpha*=.4;c.fill(p)}else{c.strokeStyle='#fff6e6';c.lineWidth=w*.32;c.stroke(p)}c.restore()};
 const icon=(d,al,sc)=>{if(al<=0||!d)return;c.save();c.scale(rx/ry*sc,sc);const k=ry*1.12/24;c.scale(k,k);c.translate(-12,-12);c.globalAlpha=al;c.lineCap=c.lineJoin='round';const p=new Path2D(d);if(RF){emb(p,d==STAR||FILLED.has(d),2.1)}else{c.shadowColor='#5b2f9e88';c.shadowBlur=6;if(d==STAR||FILLED.has(d)){c.fillStyle='#fff';c.fill(p)}else{c.strokeStyle='#fff';c.lineWidth=2.1;c.stroke(p)}}c.restore()};
 const faceD=(d,al)=>{if(al<=0||!d)return;c.save();c.scale(rx/ry,1);const k=ry*1.5/24;c.scale(k,k);c.translate(-12,-12.4);c.globalAlpha=al;c.lineCap=c.lineJoin='round';if(RF)emb(new Path2D(d),false,2.3);else{c.shadowColor='#5b2f9e99';c.shadowBlur=5;c.strokeStyle='#fff';c.lineWidth=2.2;c.stroke(new Path2D(d))}c.restore()};
 const beat=1+.05*Math.sin(time*2.4)+think*.10*Math.sin(time*7);const ia=1-fmix;if(old)icon(old,(1-mix)*ia,1+mix*.9);icon(sym,Math.min(1,mix*1.3)*ia,(.55+.45*mix)*beat*(1-.15*fmix));faceD(face,fmix*Math.min(1,mix*1.3+fmix*.3));
 const sh=c.createLinearGradient(0,-ry,0,ry);sh.addColorStop(0,RF?'#ffffff14':'#ffffff80');sh.addColorStop(.42,'#ffffff00');sh.addColorStop(.8,'#5a2c9600');sh.addColorStop(1,'#5a2c9640');c.fillStyle=sh;c.fillRect(-u,-u,size,size);c.restore();
 if(RF){if(rimg.complete&&rimg.naturalWidth){const Wd=ry/.23;c.save();c.scale(.86+.14*Math.cos(yaw),1);c.drawImage(rimg,-Wd/2,-Wd/2,Wd,Wd);c.restore()}}
 else{const f=Math.max(0,Math.min(N-1,Math.round((ay+42)/6)));if(img.complete&&img.naturalWidth){const Z=img.naturalHeight;c.drawImage(img,f*Z,0,Z,Z,-u-px*u,-u+py*u,size,size)}}
 c.strokeStyle=RF?'rgba(255,238,210,.32)':'#ffffffd9';c.lineWidth=size*.018;c.lineCap='round';c.beginPath();c.ellipse(0,0,rx*.78,ry*.78,0,Math.PI*1.08,Math.PI*1.42);c.stroke();c.restore()}
function tick(c,dt,time){const f=dt/16,o=q.out||[H.x,H.y];let T=q.held||[o[0]+Math.sin(time*.8)*5,o[1]+Math.sin(time*1.5)*6];if(q.thinking)T=[o[0]+Math.cos(time*3.2)*9,o[1]+Math.sin(time*3.2)*6];
 q.vx=(q.vx+(T[0]-q.x)*.008*f)*Math.pow(.90,f);q.vy=(q.vy+(T[1]-q.y)*.008*f)*Math.pow(.90,f);const dx=q.vx*f,dy=q.vy*f,sp=Math.hypot(dx,dy);q.x+=dx;q.y+=dy;
 // 轉頭：平常看向滑鼠，移動時朝前進的方向
 const look=Math.max(-30,Math.min(30,(q.mx-q.x)/14)),want=Math.max(-40,Math.min(40,look*(sp>2?.2:1)+q.vx*5+Math.sin(time*.9)*4));q.ay+=(want-q.ay)*.09*f;q.vz=(q.vz+(-q.vx*.028+Math.sin(time*1.1)*.05-q.az)*.06*f)*Math.pow(.86,f);q.az+=q.vz*f;
 q.think+=((q.thinking?1:0)-q.think)*.09*f;q.mix=Math.min(1,q.mix+dt/320);
 q.emit+=dt*(q.thinking?.012:sp>1.6?.03:.0016);while(q.emit>1){q.emit--;spark(1,.5,sp>1.6?.5:1.1)}
 for(const w of q.wave)w.t+=dt/750;q.wave=q.wave.filter(w=>w.t<1);for(const w of q.wave){const e=1-Math.pow(1-w.t,3),r=34+e*62,g=c.createLinearGradient(q.x-r,q.y-r,q.x+r,q.y+r);COL.slice(0,4).forEach((k,i)=>g.addColorStop(i/3,k));c.strokeStyle=g;c.globalAlpha=1-w.t;c.lineWidth=5*(1-e)+.6;c.beginPath();c.arc(q.x,q.y,r,0,TAU);c.stroke();c.globalAlpha=1}
 const g=c.createRadialGradient(q.x,q.y,20,q.x,q.y,88);g.addColorStop(0,`rgba(190,130,235,${.26+.18*q.think})`);g.addColorStop(1,'rgba(255,160,130,0)');c.fillStyle=g;c.fillRect(q.x-90,q.y-90,180,180);
 life(dt,time,sp);
 draw(c,q.x,q.y,{ay:q.ay,az:q.az+q.spin+bias(time),time,sym:q.sym,old:q.old,mix:q.mix,think:q.think,face:q.face,fmix:q.fmix,tint:q.tint,ta:q.ta,sx:1-q.vs*.55,sy:1+q.vs});
 fxDraw(c,dt,time);
 q.sp=q.sp.filter(s=>(s.l-=s.d*dt)>0);for(const s of q.sp){s.x+=s.vx*dt;s.y+=s.vy*dt;s.vx*=.98;s.vy*=.98;s.rot+=dt*.001;const r=s.r*Math.min(1,s.l*2.4)*(s.star?1.5+.3*Math.sin(time*8+s.r*9):.72);c.save();c.translate(s.x,s.y);c.globalAlpha=Math.min(1,s.l*2);const g=c.createRadialGradient(-r*.3,-r*.35,0,0,0,r*1.1);g.addColorStop(0,'#fff');g.addColorStop(.55,s.c);g.addColorStop(1,s.c);c.fillStyle=g;c.beginPath();if(s.star){c.rotate(s.rot*.5);for(let i=0;i<4;i++){const p=i*Math.PI/2;i||c.moveTo(r,0);c.quadraticCurveTo(0,0,Math.cos(p+Math.PI/2)*r,Math.sin(p+Math.PI/2)*r)}}else c.arc(0,0,r,0,TAU);c.fill();c.restore()}}
// ---- 表情和動作（狀態機）：每個狀態 = 鏡片顏色 + 先出現的圖示 + 之後的表情 + 身體動作 + 旁邊的小效果 ----
const now=()=>performance.now(),R=(a,b)=>a+Math.random()*(b-a);let sq=0,sqv=0;
function life(dt,time,sp){const t=now(),f=dt/16;
 q.fmix+=(q.fwant-q.fmix)*Math.min(1,dt/180);q.ta+=(q.twant-q.ta)*Math.min(1,dt/260);
 if(q.faceAt&&t>q.faceAt){q.faceAt=0;q.fwant=1}
 if(q.until&&t>q.until){q.until=0;feel('idle')}
 // 壓扁拉長：彈簧
 let want=0;if(q.held&&sp>.6)want=Math.min(.24,sp*.03);sqv=(sqv+(want-sq)*.16*f)*Math.pow(.78,f);sq+=sqv*f;q.vs=sq;
 q.spin*=Math.pow(.93,f);if(Math.abs(q.spin)<.002)q.spin=0;
 const fc=q.st=='idle'||q.st=='listen';
 if(fc&&q.fmix>.9&&t>q.blinkAt){const keep=q.face;q.face=FACE.blink;setTimeout(()=>{if(q.face==FACE.blink)q.face=keep},130);q.blinkAt=t+R(2600,6000)}
 if(q.st=='sleep'&&t>q.blinkAt){q.blinkAt=t+3200;q.fwant=q.fwant>.5?0:1}
 if(q.st=='idle'&&!q.held&&!q.out&&t>q.idleAt){q.idleAt=t+R(9000,22000);idleAct()}
 if(q.lookX!=null&&q.st=='idle')q.mx=q.lookX(t)}
function bias(time){return q.st=='sorry'?.3:q.st=='sleep'?.2+.09*Math.sin(time*1.6):q.st=='love'?.14*Math.sin(time*9):0}
function idleAct(){const k=['look','spin','hop','stretch','star'][Math.random()*5|0],t0=now(),x0=q.x;
 if(k=='look'){q.lookX=t=>{const p=(t-t0)/2600;if(p>1){q.lookX=null;return q.mx}return x0+Math.sin(p*Math.PI*2)*420}}
 if(k=='spin')q.spin+=Math.PI*2*(Math.random()<.5?1:-1)*.999,q.spin=q.spin;
 if(k=='hop'){q.vy-=5;sqv-=.05}
 if(k=='stretch'){sqv+=.07}
 if(k=='star'){q.fwant=0;setTimeout(()=>{if(q.st=='idle')q.fwant=1},1600);spark(6,.8)}}
// 旁邊的小效果：問號、Zzz、汗滴、愛心、聲波、掃描線
function fxAdd(k,life=1600,o={}){q.fx.push({k,t:0,life,...o})}
function fxDraw(c,dt,time){q.fx=q.fx.filter(e=>(e.t+=dt)<e.life);const X=q.x,Y=q.y;c.save();c.fillStyle=c.strokeStyle='#fff';c.lineCap='round';
 for(const e of q.fx){const p=e.t/e.life,a=p<.15?p/.15:p>.75?(1-p)/.25:1;c.globalAlpha=a;
  if(e.k=='q'){c.font='700 26px -apple-system,sans-serif';c.fillText('?',X+38+Math.sin(time*3)*2,Y-58-p*14);c.font='700 17px -apple-system,sans-serif';c.globalAlpha=a*.7;c.fillText('?',X+60,Y-42-p*10)}
  if(e.k=='z'){c.font='700 '+(14+p*10)+'px -apple-system,sans-serif';c.fillText('Z',X+34+p*26,Y-46-p*40)}
  if(e.k=='sweat'){const y=Y-56+p*10;c.fillStyle='#bfe3ff';c.beginPath();c.moveTo(X+44,y);c.quadraticCurveTo(X+36,y+14,X+44,y+18);c.quadraticCurveTo(X+52,y+14,X+44,y);c.fill();c.fillStyle='#fff'}
  if(e.k=='heart'){const hx=X+(e.dx||40)+Math.sin(time*4+e.dx)*4,hy=Y-50-p*46,k=(e.s||8)/10;c.save();c.translate(hx,hy);c.scale(k,k);c.beginPath();c.moveTo(0,4);c.bezierCurveTo(-10,-4,-6,-12,0,-6);c.bezierCurveTo(6,-12,10,-4,0,4);c.fillStyle='#ff9fc8';c.fill();c.restore()}
  if(e.k=='arcs'){c.strokeStyle='#cfe6ff';c.lineWidth=2;for(let i=0;i<3;i++){const r=46+i*10+Math.sin(time*10+i)*2;c.globalAlpha=a*(.7-i*.2);c.beginPath();c.arc(X,Y,r,-.6,.6);c.stroke();c.beginPath();c.arc(X,Y,r,Math.PI-.6,Math.PI+.6);c.stroke()}c.strokeStyle='#fff'}
  if(e.k=='scan'){c.lineWidth=2;const o=Math.sin(time*5)*8;for(let i=0;i<3;i++){c.globalAlpha=a*.6;c.beginPath();c.moveTo(X-92+i*6+o,Y-20+i*14);c.lineTo(X-70+i*6+o,Y-20+i*14);c.stroke()}}}
 c.restore()}
// 進入一個狀態。icon：先出現的圖示（沒有就直接表情）；tint：鏡片顏色；ms：多久後回到待機（0 = 一直維持）
function feel(st,o={}){const t=now(),was=q.st;q.st=st;q.lookX=null;const tn=TINT[st]||(st=='work'?TINT.work:null);q.tint=tn?tn[0]:'#fff';q.twant=tn?tn[1]:0;q.until=0;q.faceAt=0;q.thinking=st=='think'||st=='work';
 q.fx=q.fx.filter(e=>e.k=='heart'&&st=='love');
 const showIcon=(d,faceAfter)=>{Zhao.show(d);q.fwant=0;q.fmix=Math.min(q.fmix,.2);if(faceAfter)q.faceAt=t+faceAfter};
 switch(st){
  case'idle':q.face=FACE.idle;Zhao.show(STAR);q.fwant=1;q.blinkAt=t+R(1500,4000);q.idleAt=t+R(6000,14000);if(was=='sleep'){q.vy-=4;sqv+=.05}break;
  case'listen':q.face=FACE.listen;showIcon(ICON.listen,1200);fxAdd('arcs',1400);q.until=t+(o.ms||6000);break;
  case'think':q.face=FACE.think;Zhao.show(STAR);q.fwant=1;fxAdd('q',2600);break;
  case'work':q.face=null;showIcon(ICON[o.icon]||ICON.gear,0);fxAdd('scan',100000);break;
  case'yay':q.face=FACE.yay;showIcon(ICON.yay,1000);q.vy-=6;sqv-=.07;spark(18,2);q.wave.push({t:0});q.until=t+(o.ms||3600);break;
  case'sorry':q.face=FACE.sorry;showIcon(ICON.sorry,1000);q.vy+=3;sqv+=.06;fxAdd('sweat',2200);q.until=t+(o.ms||4200);break;
  case'sleep':q.face=FACE.sleep;showIcon(ICON.sleep,0);q.blinkAt=t+3000;break;
  case'love':q.face=FACE.love;showIcon(ICON.love,800);for(let i=0;i<4;i++)setTimeout(()=>q.st=='love'&&fxAdd('heart',1500,{dx:R(10,60),s:R(5,10)}),i*260);q.until=t+(o.ms||3200);break;
  case'alert':q.face=FACE.alert;showIcon(ICON.alert,1000);q.vy-=7;sqv-=.08;q.wave.push({t:0});q.until=t+(o.ms||3600);break;
  case'drag':q.face=FACE.drag;Zhao.show(STAR);q.fwant=1;break}
 if(st=='sleep')(function zz(){if(q.st!='sleep')return;fxAdd('z',2400);setTimeout(zz,1300)})();
 if(st=='think')(function qq(){if(q.st!='think')return;fxAdd('q',2600);setTimeout(qq,2700)})()}
// 對話框：固定在阿照旁邊（不跟著他上下飄，被拖走才跟過去），整句一起淡入，內容一律排好版（rich.js）
let bub,gone,anc=null,cur={pr:-1,kind:''};const type=(el,t)=>{el.textContent=t};
const hush=()=>{clearTimeout(gone);if(bub){bub.classList.remove('on');cur={pr:-1,kind:''}}};
function place(){if(!bub.classList.contains('on'))return;const w=bub.offsetWidth,h=bub.offsetHeight;
 if(anc&&Math.hypot(q.x-anc.x,q.y-anc.y)<40&&anc.h==h&&anc.w==w)return;
 const ax=anc&&Math.hypot(q.x-anc.x,q.y-anc.y)<40?anc.x:q.x,ay=anc&&Math.hypot(q.x-anc.x,q.y-anc.y)<40?anc.y:q.y;anc={x:ax,y:ay,w,h};
 const lf=ax-w-30>8;bub.classList.toggle('rt',!lf);bub.style.left=(lf?ax-w-30:Math.min(1322-w,ax+46))+'px';bub.style.top=Math.max(12,ay+10-h)+'px'}
const MOODOF={happy:'yay',good:'yay',think:'think',sorry:'sorry',love:'love',alert:'alert'};
export const Zhao={q,STAR,type,hush,H,feel,state:()=>q.st,drag(x,y){H.x=x;H.y=y;q.held=[x,y];q.out=null},drop(){q.held=null;try{localStorage.setItem('zhao',JSON.stringify(H))}catch{}},start(cv,hit,b){bub=b;const c=cv.getContext('2d');let last=0,res=0;q.mx=H.x;const next=()=>{if(!document.hidden)requestAnimationFrame(loop);else document.addEventListener('visibilitychange',()=>requestAnimationFrame(loop),{once:true})};const loop=t=>{if(!q.out&&!q.thinking&&!q.sp.length&&Math.abs(q.vx)+Math.abs(q.vy)<.6&&t-last<38)return next();const dt=Math.min(48,t-last||16);last=t;const s=Math.min(2,Math.max(1,(devicePixelRatio||1)*(cv.getBoundingClientRect().width/cv.offsetWidth||1)));if(s!==res){res=s;cv.width=cv.offsetWidth*s;cv.height=cv.offsetHeight*s}c.setTransform(s,0,0,s,0,0);c.clearRect(0,0,cv.offsetWidth,cv.offsetHeight);c.translate(-AREA[0],-AREA[1]);if(calm){const o=q.out||[H.x,H.y];q.x=o[0];q.y=o[1];draw(c,q.x,q.y,{sym:q.sym})}else tick(c,dt,t/1000);hit.style.transform=`translate(${q.x-46}px,${q.y-46}px)`;if(bub)place();next()};requestAnimationFrame(loop)},
look(x,y){q.mx=x;q.my=y},go(x,y){hush();q.held=null;if(!q.out){q.vy-=6;q.wave.push({t:0})}q.out=[x,y]},home(){q.held=null;q.out=null;this.show(STAR)},show(d){if(d==q.sym)return;q.old=q.sym;q.sym=d;q.mix=0},think(v){q.thinking=v},done(){q.thinking=false;q.vy-=5;q.vz+=.05;q.wave.push({t:0});spark(18,2)},hold(v){q.held=v&&!q.thinking?[q.x,q.y]:null;if(v)spark(7,1.3)},
name:'阿照',
// say(文字, 選項)；選項可以是：{mood,btns:[[字,動作,主要?]],ms,low,title,steps:[{t,s:'d|r|x'}],secs,more}
// 為了舊的寫法：第二格是字串＝表情；是 [字,動作]＝一顆按鈕；第三格＝幾毫秒後收起來
say(t,o,ms){if(q.out||!bub)return;if(typeof o=='string')o={mood:o};else if(Array.isArray(o))o={btns:[[o[0],o[1],1]]};else if(!o||typeof o!='object')o={};if(ms)o.ms=ms;
 const pr=o.low?0:(o.btns?.length||o.steps)?2:1,on=bub.classList.contains('on');if(on&&cur.pr>pr)return;
 if(o.mood&&o.mood!='idle'&&MOODOF[o.mood])feel(MOODOF[o.mood]);
 const B=(o.btns||[]).slice(0,3),work=!!o.steps;
 bub.innerHTML=`<div class="zh"><i class="${work?'w':''}"></i><b>${esc(this.name)}${o.title?' · '+esc(o.title):''}</b><span>${esc(o.secs||'剛剛')}</span>${work?'':'<button type="button" class="zx" aria-label="關掉">✕</button>'}</div>`+
  (work?`<ul class="zs">${o.steps.slice(-4).map(s=>`<li class="${s.s||'r'}"><b>${s.s=='d'?'✓':s.s=='x'?'!':''}</b>${esc(s.t)}</li>`).join('')}</ul>`:`<div class="zt">${rich(t)}</div>`)+
  `<div class="zo"></div><i class="tl"></i><i class="tl"></i>`;
 const zo=bub.querySelector('.zo'),add=(l,f,k)=>{const b=document.createElement('button');b.type='button';b.className=k?'k':'';b.textContent=l;b.onclick=()=>{hush();f()};zo.append(b)};
 B.forEach(([l,f,k],i)=>add(l,f,k??i==0));
 bub.querySelector('.zx')?.addEventListener('click',hush);
 cur={pr,kind:work?'work':'say'};clearTimeout(gone);
 if(!(on&&work))anc=null;bub.classList.add('on');
 // 太長：先給三行，「看全部」打開聊天
 if(!work&&o.more){const zt=bub.querySelector('.zt');if(zt.scrollHeight>zt.clientHeight+4&&zo.children.length<3)add('看全部',o.more,!B.length)}
 zo.hidden=!zo.children.length;
 const life=o.ms||(work?0:B.length?60000:12000);if(life)gone=setTimeout(hush,life)}};
// 大頭照：說話泡泡旁邊用
setTimeout(()=>feel('idle'),50);
export let face='';export const faceReady=(async()=>{await got;await img.decode().catch(()=>{});if(RF)await rimg.decode().catch(()=>{});const c=document.createElement('canvas');c.width=c.height=132;const g=c.getContext('2d');draw(g,53,53,{size:148,time:1});return face=c.toDataURL('image/png')})();
// 心情：想事情、完成、提醒、做不到
let moodT;export const mood={now:'idle'};export function pose(p,ms=0){clearTimeout(moodT);mood.now=p;
 const m={think:['think'],clean:['work',{icon:'box'}],print:['yay'],yay:['yay'],happy:['yay'],alert:['alert',{ms:ms||3600}],sorry:['sorry'],idle:['idle']}[p]||['idle'];
 if(q.st=='sleep'&&m[0]=='idle')return;feel(m[0],m[1]||{});if(ms&&p!='think'&&p!='clean')moodT=setTimeout(()=>{mood.now='idle'},ms)}
