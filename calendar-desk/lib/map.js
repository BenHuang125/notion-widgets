// 行事曆裡的「地圖」頁：真的全球地圖（開放地圖資料），平面、照你的配色。
// 網頁本身連不出去，所以地圖、搜尋、路線都由這台 Mac 自己上網拿（mac.getBin / getJSON）。
import * as mac from './mac.js';
const $=i=>document.getElementById(i),E=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),I=p=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${p}"/></svg>`;
const CAT={cafe:['咖啡','M5 8h11v5a5 5 0 01-5 5H10a5 5 0 01-5-5zM16 9h2a2 2 0 010 4h-2','amenity=cafe'],food:['美食','M4 11h16a8 8 0 01-16 0zM8 4v4M12 3v5M16 4v4','amenity~"restaurant|fast_food"'],metro:['捷運','M7 4h10a2 2 0 012 2v9a2 2 0 01-2 2H7a2 2 0 01-2-2V6a2 2 0 012-2zM5 11h14M8 21l2-4M16 21l-2-4','railway=station'],shop:['便利店','M5 8h14l-1 12H6zM9 8a3 3 0 016 0','shop=convenience'],park:['停車','M6 4h12a2 2 0 012 2v12a2 2 0 01-2 2H6a2 2 0 01-2-2V6a2 2 0 012-2zM10 16V8h3a2.5 2.5 0 010 5h-3','amenity=parking'],gas:['加油','M5 20V5a1 1 0 011-1h7a1 1 0 011 1v15M4 20h11M5 10h9M14 8l3 2v7a1.5 1.5 0 003 0V9l-2-3','amenity=fuel'],book:['書店','M5 5a2 2 0 012-2h11v16H7a2 2 0 00-2 2zM5 19V5','shop=books'],green:['公園','M12 3l6 9h-4l4 6H6l4-6H6zM12 18v3','leisure=park'],pin:['地點','M12 21s-7-6-7-11a7 7 0 0114 0c0 5-7 11-7 11zM12 8a2 2 0 100 4 2 2 0 000-4','']};
const KIND=t=>t.amenity=='cafe'?'cafe':/restaurant|fast_food|food_court/.test(t.amenity||'')?'food':t.railway=='station'||t.station=='subway'?'metro':t.shop=='convenience'?'shop':t.amenity=='parking'?'park':t.amenity=='fuel'?'gas':t.shop=='books'?'book':t.leisure=='park'?'green':'pin';
const MODE=[['foot','走路'],['bike','單車'],['car','開車'],['moto','機車'],['bus','大眾運輸']];
let map,lib,ready,K=1,box,pins=[],meM,sel=null,mode='foot',flow,list=[],saved=[],lastQ='';try{saved=JSON.parse(localStorage.getItem('saved2')||'[]')}catch{}
const LS={get:k=>{try{return JSON.parse(localStorage.getItem(k))}catch{return null}},put:(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}}};
// ---------- 我在哪：先問系統定位，不行就用網路推算；你也可以指定一個點 ----------
export const loc={ll:null,acc:0,src:'',name:''};
const KEEP=LS.get('loc2');if(KEEP?.ll)Object.assign(loc,KEEP);
let locBusy=null;const diag=(d)=>window.deskDiag?.('loc',d);
// 每次拿位置都記一行到 CalendarDesk/loc.log（只記來源、誤差、錯誤，不記座標），出問題時查得到
let lastLog='';const llog=(d)=>{diag(d);const k=JSON.stringify(d);if(k==lastLog)return;lastLog=k;try{window.deskLog?.('loc.log',new Date().toLocaleString('zh-TW',{hour12:false})+' '+k)}catch{}};
const fresh=u=>u?.ll&&Date.now()-(u.at||0)<15*60e3;
if(fresh(window.__ubLoc))Object.assign(loc,{ll:window.__ubLoc.ll,acc:window.__ubLoc.acc,src:'gps',name:''});
// 等 Mac 的定位送來（Übersicht 外層持續在問 Mac），最多等 ms 毫秒
const ubWait=ms=>new Promise(ok=>{if(fresh(window.__ubLoc))return ok(window.__ubLoc);const h=()=>{if(fresh(window.__ubLoc)){clearTimeout(t);removeEventListener('ubloc',h);ok(window.__ubLoc)}},t=setTimeout(()=>{removeEventListener('ubloc',h);ok(null)},ms);addEventListener('ubloc',h)});
const emit=()=>{LS.put('loc2',{ll:loc.ll,acc:loc.acc,src:loc.src,name:loc.name});dispatchEvent(new CustomEvent('loc',{detail:loc}))};
const useMac=u=>{Object.assign(loc,{ll:u.ll,acc:u.acc,src:'gps',name:''});emit()};
// Mac 的真實位置一送到就直接用（蓋過網路推算和「家」），而且之後你移動也會跟著更新
addEventListener('ubloc',()=>{const u=window.__ubLoc;if(fresh(u)){const first=loc.src!='gps';useMac(u);if(first)llog({src:'mac',acc:Math.round(u.acc)})}else if(window.__ubLocErr)llog({src:'mac-fail',err:window.__ubLocErr})});
export function locate(force){if(locBusy&&!force)return locBusy;return locBusy=(async()=>{
 const u=await ubWait(15000);
 if(u){useMac(u);llog({src:'mac',acc:Math.round(u.acc)});return loc}
 const why=window.__ubLocErr||'Mac 15 秒內沒有給位置';
 const home=LS.get('home');if(home?.ll){Object.assign(loc,home,{src:'home'});llog({src:'home',why});emit();return loc}
 const geo=await new Promise(ok=>{if(!navigator.geolocation)return ok(null);const t=setTimeout(()=>ok(null),6000);try{navigator.geolocation.getCurrentPosition(p=>{clearTimeout(t);ok(p)},()=>{clearTimeout(t);ok(null)},{enableHighAccuracy:true,timeout:6000,maximumAge:120000})}catch{ok(null)}});
 if(geo){Object.assign(loc,{ll:[geo.coords.longitude,geo.coords.latitude],acc:geo.coords.accuracy,src:'gps',name:''});llog({src:'page',acc:Math.round(loc.acc),why})}
 else{const cli=await mac.which('CoreLocationCLI').catch(()=>'');let got=false;
  if(cli)try{const t=await mac.run(cli,['-format','%latitude %longitude %h_accuracy'],null,15000),[a,b,c]=t.trim().split(/\s+/).map(Number);if(isFinite(a)&&isFinite(b)){Object.assign(loc,{ll:[b,a],acc:c||50,src:'cli',name:''});got=true}}catch(e){llog({cli:String(e.message).slice(0,80)})}
  if(!got)for(const u of['https://ipapi.co/json/','https://ipwho.is/'])try{const j=await mac.getJSON(u,8000),la=+(j.latitude??j.lat),lo=+(j.longitude??j.lon);if(isFinite(la)&&isFinite(lo)){Object.assign(loc,{ll:[lo,la],acc:3000,src:'ip',name:j.city||''});got=true;break}}catch{}
  llog({src:got?loc.src:'none',why})}
 emit();return loc})().finally(()=>{setTimeout(()=>locBusy=null,60000)})}
export function setHome(ll,name){LS.put('home',{ll,acc:20,name});Object.assign(loc,{ll,acc:20,src:'home',name});dispatchEvent(new CustomEvent('loc',{detail:loc}));meM?.setLngLat(ll)}
export function clearHome(){localStorage.removeItem('home');return locate(true)}
const where=()=>loc.src=='gps'||loc.src=='cli'?`已定位 · 誤差 ${Math.round(loc.acc)} 公尺`:loc.src=='home'?'用你指定的位置':loc.src=='ip'?`大概在${loc.name||'附近'}（網路推算）`:'還不知道你在哪';
// ---------- 距離、時間 ----------
const R=6371e3,rad=x=>x*Math.PI/180,dist=(a,b)=>{const p=rad(b[1]-a[1]),q=rad(b[0]-a[0]),h=Math.sin(p/2)**2+Math.cos(rad(a[1]))*Math.cos(rad(b[1]))*Math.sin(q/2)**2;return 2*R*Math.asin(Math.sqrt(h))};
const fmt=l=>l<1000?Math.round(l/10)*10+' 公尺':(l/1000).toFixed(l<1e4?1:0)+' 公里',mins=s=>s<3600?Math.max(1,Math.round(s/60))+' 分':`${Math.floor(s/3600)} 小時 ${Math.round(s%3600/60)} 分`,walk=l=>l*1.25/1.35;
// ---------- 地點資料：OSM 的標籤整理成看得懂的樣子 ----------
function addr(t){const a=[t['addr:city'],t['addr:district']||t['addr:suburb'],t['addr:street'],t['addr:housenumber']&&t['addr:housenumber']+'號'].filter(Boolean).join('');return a||t._addr||''}
const nm=t=>t['name:zh-Hant']||t['name:zh_TW']||t.name||t['name:zh']||t['name:en']||'';
function poi(e){const t=e.tags||{},ll=e.lon!=null?[e.lon,e.lat]:e.center?[e.center.lon,e.center.lat]:null;return ll&&nm(t)?{id:e.type+e.id,n:nm(t),ll,c:KIND(t),t}:null}
async function nearby(k){const c=CAT[k];if(!loc.ll)await locate();const[lo,la]=loc.ll||map.getCenter().toArray(),q=`[out:json][timeout:15];nwr[${c[2]}][name](around:${loc.src=='ip'?3000:1500},${la},${lo});out center 40;`;
 const j=await mac.getJSON('https://overpass-api.de/api/interpreter?data='+encodeURIComponent(q),20000);return(j.elements||[]).map(poi).filter(Boolean)}
async function search(q){const c=(loc.ll||map.getCenter().toArray());const j=await mac.getJSON(`https://photon.komoot.io/api/?q=${encodeURIComponent(q)}&lat=${c[1]}&lon=${c[0]}&limit=15`,15000);
 return(j.features||[]).map(f=>{const p=f.properties||{},t={name:p.name,[p.osm_key]:p.osm_value,_addr:[p.city||p.county,p.district,p.street,p.housenumber&&p.housenumber+'號'].filter(Boolean).join('')};return p.name?{id:(p.osm_type||'')+p.osm_id,n:p.name,ll:f.geometry.coordinates,c:KIND(t),t,osm:[p.osm_type,p.osm_id]}:null}).filter(Boolean)}
async function details(p){if(p.more||!p.osm)return p;try{const T={N:'node',W:'way',R:'relation'}[p.osm[0]]||'node',j=await mac.getJSON(`https://overpass-api.de/api/interpreter?data=${encodeURIComponent(`[out:json];${T}(${p.osm[1]});out tags;`)}`,12000);Object.assign(p.t,j.elements?.[0]?.tags||{})}catch{}p.more=1;return p}
const HRS=s=>String(s||'').replace(/Mo/g,'一').replace(/Tu/g,'二').replace(/We/g,'三').replace(/Th/g,'四').replace(/Fr/g,'五').replace(/Sa/g,'六').replace(/Su/g,'日').replace(/PH/g,'國定假日').replace(/off/g,'公休').replace(/;\s*/g,'；');
// ---------- 畫面 ----------
function listPane(back){const cats=['cafe','food','metro','shop','park','gas','book','green'];
 $('ms').innerHTML=`<div class="mpane ${back?'back':''}" id="mpn"><form class="ask in" id="msf">${I('M11 4a7 7 0 100 14 7 7 0 000-14zM20 20l-4-4')}<input id="msq" autocomplete="off" aria-label="搜尋地點" placeholder="搜尋店名、地址" value="${E(lastQ)}"></form><div class="cats" id="mct">${[['saved','已儲存'],...cats.map(k=>[k,CAT[k][0]])].map(([k,t])=>`<button type="button" data-c="${k}">${t}</button>`).join('')}</div><p class="demo" id="mloc">${E(where())}</p><div class="sc"><div class="ls" id="mpl"></div></div></div>`;
 $('msf').onsubmit=e=>{e.preventDefault();const q=$('msq').value.trim();if(q)run(q)};$('mct').onclick=e=>{const b=e.target.closest('[data-c]');if(!b)return;[...$('mct').children].forEach(x=>x.setAttribute('aria-pressed',x==b));b.dataset.c=='saved'?showList(saved.map(x=>({...x,t:x.t||{}})),'已儲存的地點'):run(null,b.dataset.c)};
 $('mpl').onclick=e=>{const b=e.target.closest('[data-i]');if(b)place(list[b.dataset.i])};$('mpl').onpointerover=e=>{const b=e.target.closest('[data-i]');pins.forEach((m,i)=>m.getElement().classList.toggle('on',b?.dataset.i==i))};rows()}
function rows(msg){const el=$('mpl');if(!el)return;if(msg!=null){el.innerHTML=`<p style="color:var(--m);padding:12px 6px">${E(msg)}</p>`;return}
 el.innerHTML=list.map((p,i)=>`<button class="row up" style="--n:${Math.min(i,6)}" data-i="${i}" data-p="${E(p.n)}"><span class="pi">${I(CAT[p.c][1])}</span><span><b>${E(p.n)}</b><small>${CAT[p.c][0]}${p.d?` · 走路 ${mins(walk(p.d))}`:''}</small></span><em>${p.d?fmt(p.d):''}</em></button>`).join('')||'<p style="color:var(--m);padding:12px 6px">找不到。換個字試試。</p>'}
function showList(L,why){const me=loc.ll;list=L.map(p=>({...p,d:me?dist(me,p.ll):0})).sort((a,b)=>a.d-b.d).slice(0,30);pins.forEach(m=>m.remove());pins=list.map((p,i)=>{const e=document.createElement('button');e.className='pin';e.setAttribute('aria-label',p.n);e.innerHTML=`<i>${I(CAT[p.c][1])}</i><span>${E(p.n)}</span>`;e.onclick=x=>{x.stopPropagation();place(list[i])};return new lib.Marker({element:e,anchor:'bottom-left',offset:[-4,0]}).setLngLat(p.ll).addTo(map)});
 if(!$('mpl'))listPane(1);rows();if(list.length){const b=list.reduce((b,p)=>b.extend(p.ll),new lib.LngLatBounds(list[0].ll,list[0].ll));if(me&&list[0].d<5e4)b.extend(me);map.fitBounds(b,{padding:{left:60,right:60,top:60,bottom:60},maxZoom:16.5,duration:900})}}
export async function run(q,c){if(!map)await load();if(!$('mpl'))listPane();lastQ=q||'';if($('msq')&&q)$('msq').value=q;rows('找找看…');
 try{const L=c?await nearby(c):await search(q);showList(L);return list}catch(e){rows('連不上地圖資料：'+String(e.message).slice(0,60));return[]}}
async function place(p,back){sel=p;clearRoute();pins.forEach(m=>m.getElement().classList.toggle('on',m.getElement().getAttribute('aria-label')==p.n));const s=saved.some(x=>x.id==p.id);
 const paint=()=>{const t=p.t||{},a=addr(t),web=/^https:\/\//.test(t.website||t['contact:website']||'')?t.website||t['contact:website']:'';
 $('ms').innerHTML=`<div class="mpane ${back?'back':''} pc"><button class="chip" id="mbk" aria-label="回到清單">${I('M15 5l-7 7 7 7')}</button><h3>${E(p.n)}</h3><p class="meta">${CAT[p.c][0]}${p.d?` · 離你 ${fmt(p.d)} · 走路約 ${mins(walk(p.d))}`:''}</p>
 <div class="acts"><button type="button" id="mgo">${I('M5 12h14M13 6l6 6-6 6')}路線</button><button type="button" id="msv" class="${s?'on':''}">${I('M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z')}${s?'已儲存':'儲存'}</button><a href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(p.n)}%20${p.ll[1]},${p.ll[0]}" target="_blank" rel="noopener">${I('M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 01-1 1H5a1 1 0 01-1-1V7a1 1 0 011-1h5')}Google</a></div>
 <div class="info">${a?`<p>${I('M12 21s-7-6-7-11a7 7 0 0114 0c0 5-7 11-7 11zM12 8a2 2 0 100 4 2 2 0 000-4')}${E(a)}</p>`:''}${t.opening_hours?`<p>${I('M12 4a8 8 0 100 16 8 8 0 000-16zM12 8v4l3 2')}${E(HRS(t.opening_hours))}</p>`:''}${t.phone||t['contact:phone']?`<p>${I('M5 4h4l2 5-2.5 1.5a11 11 0 005 5L15 13l5 2v4a2 2 0 01-2 2A16 16 0 013 6a2 2 0 012-2')}${E(t.phone||t['contact:phone'])}</p>`:''}${web?`<p>${I('M12 3a9 9 0 100 18 9 9 0 000-18zM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18')}<a href="${E(web)}" target="_blank" rel="noopener">網站</a></p>`:''}${!a&&!t.opening_hours?'<p class="demo">地圖上沒有寫地址和營業時間，評價我可以幫你上網查。</p>':''}</div>
 <button class="row" type="button" id="mask">${I('M11 4a7 7 0 100 14 7 7 0 000-14zM20 20l-4-4').replace('<svg','<svg style="width:20px;height:20px;fill:none;stroke:url(#ln);stroke-width:2"')}<span><b>請阿照查評價</b><small>網路上大家怎麼說、幾顆星、要不要訂位</small></span></button>
 <button class="row" type="button" id="mhome"><span style="width:20px"></span><span><b>這裡是我的位置</b><small>定位不準的時候，用這個指定</small></span></button></div>`;
 $('mbk').onclick=()=>{sel=null;clearRoute();listPane(1)};$('mgo').onclick=()=>route(p);$('msv').onclick=()=>{saved=s?saved.filter(x=>x.id!=p.id):[...saved,{id:p.id,n:p.n,ll:p.ll,c:p.c,t:p.t}].slice(-60);LS.put('saved2',saved);place(p,1)};$('mask').onclick=()=>window.zhaoReviews?.(p);$('mhome').onclick=()=>{setHome(p.ll,p.n);window.Zhao2?.say('好，以後就從這裡算距離。')}};
 paint();if(!back)map.flyTo({center:p.ll,zoom:16.6,duration:1100,essential:true});if(!p.more){await details(p);if(sel==p)paint()}}
async function route(p){sel=p;$('ms').innerHTML=`<div class="mpane"><button class="chip" id="mbk" aria-label="回到地點">${I('M15 5l-7 7 7 7')}</button><div class="fromto" style="margin-top:10px"><span><i></i>${loc.src=='home'?'我設定的位置':'我的位置'}</span><span><i></i>${E(p.n)}</span></div><div class="seg2 modes" id="mmd" style="--k:5;--i:${MODE.findIndex(x=>x[0]==mode)}">${MODE.map(([k,t])=>`<button type="button" data-m="${k}" aria-pressed="${k==mode}">${t}</button>`).join('')}</div><div id="mrt" class="sc"></div></div>`;
 $('mbk').onclick=()=>place(p,1);$('mmd').onclick=e=>{const b=e.target.closest('[data-m]');if(!b)return;mode=b.dataset.m;[...$('mmd').children].forEach((x,i)=>{x.setAttribute('aria-pressed',x==b);if(x==b)$('mmd').style.setProperty('--i',i)});steps(p)};return steps(p)}
const TURN={left:['l','左轉'],'slight left':['l','靠左'],'sharp left':['l','向左急轉'],right:['r','右轉'],'slight right':['r','靠右'],'sharp right':['r','向右急轉'],straight:['s','直走'],uturn:['l','迴轉']},ARROW={l:'M14 6l-6 6 6 6M8 12h12',r:'M10 6l6 6-6 6M16 12H4',s:'M12 20V5M6 11l6-6 6 6',e:'M12 3a7 7 0 017 7c0 5-7 11-7 11S5 15 5 10a7 7 0 017-7z'};
async function steps(p){const r=$('mrt');if(!loc.ll)await locate();if(mode=='bus'||!loc.ll){clearRoute();r.innerHTML=`<p style="padding:8px 4px;color:var(--m)">${loc.ll?'大眾運輸的班表要用 Google 地圖查，按下去會直接排好這段路。':'還不知道你在哪，先用 Google 地圖排。'}</p><a class="go" style="display:grid;place-items:center;text-decoration:none;margin-top:8px" href="https://www.google.com/maps/dir/?api=1${loc.ll?`&origin=${loc.ll[1]},${loc.ll[0]}`:''}&destination=${p.ll[1]},${p.ll[0]}&travelmode=${mode=='bus'?'transit':'walking'}" target="_blank" rel="noopener">用 Google 地圖查</a>`;return}
 r.innerHTML='<p style="padding:8px 4px;color:var(--m)">排路線中…</p>';const prof={foot:'routed-foot',bike:'routed-bike',car:'routed-car',moto:'routed-car'}[mode];
 try{const j=await mac.getJSON(`https://routing.openstreetmap.de/${prof}/route/v1/driving/${loc.ll[0]},${loc.ll[1]};${p.ll[0]},${p.ll[1]}?overview=full&geometries=geojson&steps=true`,20000),o=j.routes?.[0];if(!o)throw new Error(j.message||'沒有路線');
  const t=mode=='moto'?o.duration*.85:o.duration,at=new Date(Date.now()+t*1e3),S=o.legs[0].steps.map(s=>{const m=s.maneuver||{},n=s.name?`走 ${s.name}`:'';if(m.type=='depart')return['s',`出發${n?'，'+n:''}`,s.distance];if(m.type=='arrive')return['e',`抵達 ${p.n}`,0];const tr=TURN[m.modifier]||['s','繼續'];return[tr[0],`${tr[1]}${s.name?'，到 '+s.name:''}`,s.distance]}).filter((x,i,a)=>x[2]>5||x[0]=='e'||i==0);
  r.innerHTML=`<div class="eta"><b>${mins(t)}</b><span>${fmt(o.distance)} · ${String(at.getHours()).padStart(2,'0')}:${String(at.getMinutes()).padStart(2,'0')} 到</span></div><div class="steps">${S.map(([k,t,l],i)=>`<p style="animation-delay:${Math.min(i,12)*45}ms">${I(ARROW[k])}${E(t)}${l?`<em>${fmt(l)}</em>`:''}</p>`).join('')}</div>`;draw(o.geometry.coordinates);return{t,d:o.distance}}
 catch(e){r.innerHTML=`<p style="padding:8px 4px;color:var(--m)">路線沒排出來：${E(String(e.message).slice(0,60))}</p>`}}
// 路線：從起點一路畫到終點，畫好後有個光點沿著跑
const G=x=>['interpolate',['linear'],['line-progress'],0,'#6f8cf5',x*.35,'#a583ea',x*.7,'#ec86b8',x,'#ff9a6a',...(x<.999?[x+.0005,'rgba(0,0,0,0)',1,'rgba(0,0,0,0)']:[])];
function clearRoute(){cancelAnimationFrame(flow?.r);flow?.mk.remove();flow=null;map?.getSource('r')?.setData({type:'FeatureCollection',features:[]})}
function draw(pts){clearRoute();map.getSource('r').setData({type:'Feature',geometry:{type:'LineString',coordinates:pts}});const b=pts.reduce((b,q)=>b.extend(q),new lib.LngLatBounds(pts[0],pts[0]));map.fitBounds(b,{padding:70,duration:1100,maxZoom:17});
 const el=document.createElement('div');el.className='flow';flow={mk:new lib.Marker({element:el}).setLngLat(pts[0]).addTo(map)};const L=[0];for(let i=1;i<pts.length;i++)L.push(L[i-1]+dist(pts[i-1],pts[i]));const t0=performance.now(),T=Math.min(9000,Math.max(3000,L.at(-1)/2));
 const tick=t=>{const a=(t-t0)/900;map.setPaintProperty('r','line-gradient',G(Math.min(.999,Math.max(.001,a))));if(a>=1)map.setPaintProperty('r','line-gradient',G(1));const f=((t-t0)/T%1)*L.at(-1);let i=1;while(i<L.length-1&&L[i]<f)i++;const u=(f-L[i-1])/(L[i]-L[i-1]||1);flow.mk.setLngLat([pts[i-1][0]+(pts[i][0]-pts[i-1][0])*u,pts[i-1][1]+(pts[i][1]-pts[i-1][1])*u]);el.style.opacity=a<1?0:1;flow.r=requestAnimationFrame(tick)};flow.r=requestAnimationFrame(tick)}
// ---------- 載入地圖（OpenFreeMap 的全球向量地圖；自己配色、平面） ----------
const css=h=>new Promise((r,j)=>{const l=document.createElement('link');l.rel='stylesheet';l.href=h;l.onload=r;l.onerror=j;document.head.append(l)}),js=h=>new Promise((r,j)=>{const s=document.createElement('script');s.src=h;s.onload=r;s.onerror=j;document.head.append(s)});
const NAME=['coalesce',['get','name:zh-Hant'],['get','name:zh'],['get','name'],['get','name:latin']];
function style(tiles){const W=['interpolate',['exponential',1.6],['zoom']],F=['Noto Sans Regular'];return{version:8,glyphs:'mac://https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',sources:{o:{type:'vector',tiles,maxzoom:14,attribution:'© OpenStreetMap'},r:{type:'geojson',lineMetrics:true,data:{type:'FeatureCollection',features:[]}}},layers:[
 {id:'bg',type:'background',paint:{'background-color':'#f2f1f5'}},
 {id:'park',type:'fill',source:'o','source-layer':'park',paint:{'fill-color':'#d5ead8'}},
 {id:'green',type:'fill',source:'o','source-layer':'landcover',filter:['in',['get','class'],['literal',['grass','wood','farmland']]],paint:{'fill-color':'#dcebdc','fill-opacity':.8}},
 {id:'water',type:'fill',source:'o','source-layer':'water',paint:{'fill-color':'#c6dafa'}},
 {id:'river',type:'line',source:'o','source-layer':'waterway',paint:{'line-color':'#c6dafa','line-width':['interpolate',['linear'],['zoom'],10,1,16,4]}},
 {id:'bld',type:'fill',source:'o','source-layer':'building',minzoom:15,paint:{'fill-color':'#e7e4ee','fill-outline-color':'#d6d1e0'}},
 ...[['minor',['minor','service','track','path'],'#dedbe6','#ffffff',[13,.6,18,14],[13,.4,18,11],13],['mid',['secondary','tertiary'],'#d9cdf0','#ffffff',[10,1,18,22],[10,.6,18,18],9],['major',['motorway','trunk','primary'],'#cbbdeb','#fbf8ff',[6,1,18,28],[6,.6,18,23],5]].flatMap(([id,cls,c1,c2,a,b,mz])=>[{id:id+'c',type:'line',source:'o','source-layer':'transportation',minzoom:mz,filter:['in',['get','class'],['literal',cls]],layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':c1,'line-width':[...W,...a]}},{id,type:'line',source:'o','source-layer':'transportation',minzoom:mz,filter:['in',['get','class'],['literal',cls]],layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':c2,'line-width':[...W,...b]}}]),
 {id:'rail',type:'line',source:'o','source-layer':'transportation',filter:['==',['get','class'],'rail'],paint:{'line-color':'#c9c3d6','line-width':1.2,'line-dasharray':[3,3]}},
 {id:'rc',type:'line',source:'r',layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':'#ffffff','line-width':12}},{id:'r',type:'line',source:'r',layout:{'line-cap':'round','line-join':'round'},paint:{'line-width':6.5,'line-gradient':G(1)}},
 {id:'rn',type:'symbol',source:'o','source-layer':'transportation_name',minzoom:14,layout:{'symbol-placement':'line','text-field':NAME,'text-font':F,'text-size':11.5},paint:{'text-color':'#6f6a80','text-halo-color':'#fff','text-halo-width':1.6}},
 {id:'poi',type:'symbol',source:'o','source-layer':'poi',minzoom:16,filter:['<=',['get','rank'],20],layout:{'text-field':NAME,'text-font':F,'text-size':11,'text-max-width':8},paint:{'text-color':'#8a83a0','text-halo-color':'#fff','text-halo-width':1.4}},
 {id:'place',type:'symbol',source:'o','source-layer':'place',filter:['in',['get','class'],['literal',['city','town','suburb','quarter','neighbourhood','village']]],layout:{'text-field':NAME,'text-font':F,'text-size':['match',['get','class'],'city',16,'town',14,13],'text-max-width':7},paint:{'text-color':'#3d3850','text-halo-color':'#fff','text-halo-width':1.8}}]}}
export function load(){return ready??=(async()=>{const V='https://cdn.jsdelivr.net/npm/maplibre-gl@4.7.1/dist/maplibre-gl';await Promise.all([css(V+'.css'),js(V+'.js')]);lib=window.maplibregl;
 const cache=new Map();lib.addProtocol('mac',async p=>{const u=p.url.slice(6);if(cache.has(u))return{data:cache.get(u)};const b=await mac.getBin(u);const d=b.buffer;if(cache.size>600)cache.delete(cache.keys().next().value);cache.set(u,d);return{data:d}});
 const tj=await mac.getJSON('https://tiles.openfreemap.org/planet',15000);if(!loc.ll)await Promise.race([locate(),new Promise(r=>setTimeout(r,4000))]);
 map=new lib.Map({container:'mvw',style:style(tj.tiles.map(t=>'mac://'+t)),center:loc.ll||[121.565,25.033],zoom:loc.ll?15.4:11,dragRotate:false,pitchWithRotate:false,touchPitch:false,maxPitch:0,attributionControl:{compact:true},localIdeographFontFamily:'"PingFang TC","Heiti TC",sans-serif'});
 map.on('error',e=>window.deskDiag?.('map',{e:String(e.error?.message||e).slice(0,120)}));await new Promise(r=>map.once('load',r));
 const me=document.createElement('div');me.className='me-dot';meM=new lib.Marker({element:me}).setLngLat(loc.ll||[0,0]).addTo(map);if(!loc.ll)me.style.display='none';
 addEventListener('loc',()=>{if(!loc.ll)return;me.style.display='';meM.setLngLat(loc.ll);const t=$('mloc');if(t)t.textContent=where()});
 $('mload').style.opacity=0;setTimeout(()=>$('mload').hidden=true,500);listPane();rows('搜尋店名、地址，或點上面的分類。');return map})().catch(e=>{$('mload').textContent='地圖沒有載入成功：'+String(e.message).slice(0,80);ready=null;throw e})}
const goMe=async()=>{await locate(true);if(loc.ll)map?.flyTo({center:loc.ll,zoom:16,duration:1100})};
// ---------- 貼在行事曆右邊那塊（地圖本身不放進縮放的畫面，滑鼠才點得準） ----------
const AX=288,AY=124;
export function fit(k=K){K=k;box=$('map');Object.assign(box.style,{left:AX*K+'px',top:(AY-30)*K+'px',width:762*K+'px',height:740*K+'px'});$('mi').style.transform=`scale(${K})`;Object.assign($('mc').style,{left:290*K+'px',top:0,width:472*K+'px',height:740*K+'px'});map?.resize()}
export function show(){box=$('map');if(box.hidden){box.hidden=false;fit();box.animate([{opacity:0,transform:'translateY(12px)',filter:'blur(8px)'},{opacity:1,transform:'none',filter:'none'}],{duration:480,easing:'cubic-bezier(.2,1,.3,1)'})}return load().catch(()=>{})}
export function hide(){$('map').hidden=true}
export const current=()=>sel,results=()=>list;
export function info(p){p=p||sel;if(!p)return null;const t=p.t||{};return{n:p.n,cat:CAT[p.c][0],addr:addr(t),dist:p.d?fmt(p.d):'',walk:p.d?mins(walk(p.d)):'',hours:HRS(t.opening_hours),ll:p.ll}}
$('zi').onclick=()=>map?.zoomIn();$('zo').onclick=()=>map?.zoomOut();$('lo').onclick=goMe;
setTimeout(()=>locate().catch(()=>{}),3000);
