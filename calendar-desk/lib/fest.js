// 節慶裝飾：到了節日自己出現、過了自己收起來（現在有聖誕節 12/18–12/26）。
// 全部是小小的東西：飄雪、面板上緣的積雪和彩色小燈、角落冬青、右下角的小雪景村（房子、聖誕樹、禮物、雪人、會來回走的馴鹿雪橇）。
// 省電：動畫每秒最多 30 張、畫面看不到時停、雪花數量少；滑鼠點得穿過去。設定裡可以關掉（localStorage fest=off）。
const d=document;let on=false,raf=0,last=0;
export function which(now=new Date()){const m=now.getMonth()+1,dd=now.getDate();if(m==12&&dd>=18&&dd<=26)return'xmas';return''}
const SH='filter:drop-shadow(0 1.5px 1.2px rgba(60,50,40,.32))';
const pine=(h,c='#2f7a4f',c2='#1f5c3a')=>`<svg width="${(h*.7)|0}" height="${h}" viewBox="0 0 28 40"><path d="M14 2 L24 16 H19 L26 27 H20 L27 36 H1 L8 27 H2 L9 16 H4Z" fill="${c}"/><path d="M14 2 L24 16 H19 L26 27 H20 L27 36 H14Z" fill="${c2}" opacity=".55"/><path d="M6 15 q8 3 16 0 M4 26 q10 3 20 0" stroke="#fff" stroke-width="1.6" fill="none" opacity=".9"/><rect x="12" y="36" width="4" height="4" fill="#7a5233"/><circle cx="10" cy="20" r="1.3" fill="#e2463b"/><circle cx="18" cy="30" r="1.3" fill="#f2c94c"/><circle cx="16" cy="12" r="1.2" fill="#4aa3df"/></svg>`;
const gift=(w,c,r)=>`<svg width="${w}" height="${w}" viewBox="0 0 20 20"><rect x="2" y="7" width="16" height="12" rx="1.5" fill="${c}"/><rect x="1" y="5" width="18" height="4" rx="1" fill="${c}" style="filter:brightness(1.12)"/><rect x="9" y="5" width="2.4" height="14" fill="${r}"/><path d="M10 5 q-5-5-6-1 q1 2 6 1 q5-5 6-1 q-1 2-6 1" fill="none" stroke="${r}" stroke-width="1.6"/></svg>`;
const house=`<svg width="50" height="42" viewBox="0 0 58 48"><path d="M6 46 V22 L29 6 L52 22 V46Z" fill="#c8553d"/><path d="M2 24 L29 4 L56 24" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/><rect x="40" y="6" width="6" height="10" fill="#8a3b2c"/><rect x="39" y="4" width="8" height="3" rx="1.5" fill="#fff"/><rect x="12" y="28" width="9" height="8" rx="1" fill="#ffe08a"/><rect x="36" y="28" width="9" height="8" rx="1" fill="#ffe08a"/><path d="M25 46 v-11 a4 4 0 0 1 8 0 v11" fill="#5a2f24"/><circle cx="29" cy="20" r="4" fill="none" stroke="#2f7a4f" stroke-width="2.2"/><circle cx="29" cy="16.5" r="1" fill="#e2463b"/></svg>`;
const snowman=`<svg width="22" height="30" viewBox="0 -4 26 38"><circle cx="13" cy="24" r="9" fill="#fff"/><circle cx="13" cy="11" r="6.5" fill="#fff"/><rect x="7" y="1" width="12" height="3" rx="1" fill="#2b2b2b"/><rect x="9" y="-3" width="8" height="5" fill="#2b2b2b"/><circle cx="11" cy="10" r=".9" fill="#333"/><circle cx="15" cy="10" r=".9" fill="#333"/><path d="M13 12 l4 1 -4 1z" fill="#f08a3c"/><path d="M6 16 q7 3 14 0" stroke="#e2463b" stroke-width="2.4" fill="none"/><path d="M19 16 l3 6" stroke="#e2463b" stroke-width="2.4"/><circle cx="13" cy="22" r="1" fill="#333"/><circle cx="13" cy="26" r="1" fill="#333"/></svg>`;
const sleigh=`<svg width="84" height="30" viewBox="0 0 112 40"><path d="M2 32 q2 5 9 5 h26 q4 0 5-4" fill="none" stroke="#e2b84f" stroke-width="2.2" stroke-linecap="round"/><path d="M6 32 l3-14 h22 q5 0 5 6 l-2 8z" fill="#c9302c"/><path d="M8 18 h24" stroke="#e2b84f" stroke-width="2"/><g transform="translate(10,4)">${gift(14,'#2f7a4f','#f2c94c')}</g><g transform="translate(21,8)">${gift(11,'#3b6fd1','#fff')}</g><path d="M36 26 L60 24" stroke="#7a5a32" stroke-width="1"/><g class="fl"><ellipse cx="74" cy="25" rx="13" ry="7" fill="#a5774a"/><path d="M65 30 l-1.5 8 M70 31 l.5 7 M78 31 l-.5 7 M83 30 l1.5 8" stroke="#6e4d2b" stroke-width="2.2" stroke-linecap="round"/><path d="M84 22 q5-7 9-9" stroke="#a5774a" stroke-width="5.5" stroke-linecap="round"/><ellipse cx="96" cy="12" rx="5.5" ry="4.5" fill="#a5774a"/><circle cx="101.5" cy="13" r="2.2" fill="#e2463b"/><circle cx="96.5" cy="11" r=".9" fill="#222"/><path d="M93 8 l-2-6 m0 3 l-3-1 M98 8 l2-6 m0 3 l3-1" stroke="#6e4d2b" stroke-width="1.4" stroke-linecap="round" fill="none"/><path d="M64 22 h18" stroke="#c9302c" stroke-width="2.4"/><circle cx="68" cy="22" r="1.4" fill="#f2c94c"/><circle cx="74" cy="22" r="1.4" fill="#f2c94c"/><circle cx="80" cy="22" r="1.4" fill="#f2c94c"/></g></svg>`;
const holly=`<svg width="40" height="30" viewBox="0 0 46 34"><path d="M4 18 q8-14 20-6 q-4 8-20 6z" fill="#2f7a4f"/><path d="M42 16 q-8-14-20-6 q4 8 20 6z" fill="#3a8a5a"/><circle cx="20" cy="20" r="4" fill="#d63a33"/><circle cx="27" cy="21" r="4" fill="#e2463b"/><circle cx="23.5" cy="27" r="4" fill="#c9302c"/></svg>`;
const COLS=['#e2463b','#f2c94c','#3fb36b','#4aa3df','#e86fb0'];
const CSS=`.fx{position:absolute;pointer-events:none}
@keyframes fxBlink{0%,100%{opacity:.35}50%{opacity:1}}
.fx .xb{animation:fxBlink 1.6s ease-in-out infinite}
@keyframes fxSmoke{0%{transform:translate(0,0);opacity:.9}100%{transform:translate(3px,-14px);opacity:0}}
.fx .smk{animation:fxSmoke 2.6s ease-out infinite}
@keyframes fxBob{0%,100%{transform:translateY(0)}50%{transform:translateY(-1.5px)}}
.fx .fl{animation:fxBob .5s ease-in-out infinite}`;
let els=[],cv=null,F=[],sl=null,slX=0,slDir=1,vilW=0;addEventListener('resize',()=>on&&(clearTimeout(rz),rz=setTimeout(start,400)));let rz=0;
function clear(){cancelAnimationFrame(raf);raf=0;els.forEach(e=>e.remove());els=[];cv=null;sl=null}
function add(html,css,par){const e=d.createElement('div');e.className='fx';e.style.cssText=css;e.innerHTML=html;par.appendChild(e);els.push(e);return e}
export function start(){clear();if(!which()||localStorage.getItem('fest')=='off')return;const cal=d.getElementById('cal');if(!cal)return;on=true;
 if(!d.getElementById('fxcss')){const st=d.createElement('style');st.id='fxcss';st.textContent=CSS;d.head.appendChild(st)}
 if(getComputedStyle(cal).position=='static')cal.style.position='relative';
 const W=cal.clientWidth;
 // 上緣：積雪 + 彩色小燈（在面板裡面，不會被選單列蓋住）
 const w=W-28;let p='M0 12 ';for(let x=0;x<=w;x+=18){const h=3+((x*37)%9);p+=`Q${x+9} ${12-h} ${x+18} ${10+((x*13)%4)} `}p+=`L${w} 16 L0 16Z`;
 let wire='M0 4 ',bul='',n=0;for(let x=0;x<=w;x+=46){wire+=`Q${x+23} 14 ${x+46} 4 `;const bx=x+23,by=10;bul+=`<g class="xb" style="animation-delay:${-(n*0.37)%1.6}s"><rect x="${bx-1.5}" y="${by-3}" width="3" height="3" fill="#555"/><ellipse cx="${bx}" cy="${by+3}" rx="2.8" ry="4" fill="${COLS[n%5]}"/></g>`;n++}
 add(`<svg width="${w}" height="34"><path d="${p}" fill="#fff" style="${SH}"/><g transform="translate(0,12)"><path d="${wire}" stroke="#4a4744" stroke-width="1" fill="none"/>${bul}</g></svg>`,'left:14px;top:2px;z-index:6',cal);
 add(holly,'left:4px;top:2px;z-index:7;transform:rotate(-16deg)',cal);add(holly,'right:4px;top:2px;z-index:7;transform:scaleX(-1) rotate(-16deg)',cal);
 // 右下角小雪景村：放在右邊「桌面」欄的下面空白處
 const dz=d.getElementById('dz'),col=dz?.parentElement;if(col){if(getComputedStyle(col).position=='static')col.style.position='relative';vilW=col.clientWidth-8;
  const v=add(`<svg width="${vilW}" height="40" style="position:absolute;left:0;bottom:0"><path d="M0 24 Q${vilW*.3} 8 ${vilW*.55} 18 T${vilW} 14 V40 H0Z" fill="#fff" style="${SH}"/></svg>`,`left:4px;bottom:6px;width:${vilW}px;height:96px;z-index:4`,col);
  const pl=(h,x,y)=>add(h,`left:${x}px;bottom:${y}px;${SH}`,v);
  pl(pine(40),vilW*.02,18);pl(house,vilW*.30,16);pl(`<svg class="smk" width="14" height="20"><g fill="#e5e8ec"><circle cx="7" cy="16" r="2.6"/><circle cx="8.5" cy="9" r="3.2" opacity=".7"/></g></svg>`,vilW*.30+34,56);
  pl(pine(30,'#3a8a5a','#24603f'),vilW*.58,20);pl(gift(16,'#c9302c','#f2c94c'),vilW*.70,14);pl(gift(13,'#3b6fd1','#fff'),vilW*.79,12);pl(snowman,vilW*.86,14);pl(pine(46),vilW*.90,16);
  sl=add(sleigh,'left:0;bottom:4px;will-change:transform',v);slX=vilW*.05;slDir=1}
 // 前面一層很少的雪（整個畫面，點得穿過去）。雪花先畫好一張小圖，之後只是貼上去，不做陰影計算，才不會卡
 const VW=innerWidth,VH=innerHeight;cv=d.createElement('canvas');cv.width=VW;cv.height=VH;cv.className='fx';cv.style.cssText=`position:fixed;left:0;top:0;width:${VW}px;height:${VH}px;z-index:9998`;d.body.appendChild(cv);els.push(cv);
 const g=cv.getContext('2d'),spr=d.createElement('canvas');spr.width=spr.height=12;{const s=spr.getContext('2d'),gr=s.createRadialGradient(6,6.6,0,6,6.6,6);gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(.55,'rgba(250,251,253,.95)');gr.addColorStop(.8,'rgba(150,160,175,.45)');gr.addColorStop(1,'rgba(150,160,175,0)');s.fillStyle=gr;s.fillRect(0,0,12,12)}
 F=[...Array(55)].map(()=>({x:Math.random()*VW,y:Math.random()*VH,r:2.2+Math.random()*2.8,v:14+Math.random()*24,w:Math.random()*6.28}));
 const loop=ts=>{raf=requestAnimationFrame(loop);if(d.hidden||ts-last<40)return;const dt=Math.min(.1,(ts-(last||ts))/1000);last=ts;
  g.clearRect(0,0,VW,VH);
  for(const f of F){f.y+=f.v*dt;if(f.y>VH+6){f.y=-6;f.x=Math.random()*VW}g.drawImage(spr,(f.x+Math.sin(ts/1300+f.w)*7)|0,f.y|0,f.r*2,f.r*2)}
  // 馴鹿雪橇：在雪景村裡來回走，走到邊就掉頭（不會瞬間跳回去）
  if(sl){slX+=slDir*14*dt;const max=vilW-90;if(slX>max){slX=max;slDir=-1}if(slX<0){slX=0;slDir=1}sl.style.transform=`translateX(${slX|0}px)`+(slDir<0?' scaleX(-1)':'')}};
 raf=requestAnimationFrame(loop)}
export function stop(){on=false;clear()}
