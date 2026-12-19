// 行事曆裡的「地圖」頁：真的全球地圖（開放地圖資料），平面、照你的配色。
// 網頁本身連不出去，所以地圖、搜尋、路線都由這台 Mac 自己上網拿（mac.getBin / getJSON）。
import * as mac from './mac.js';
const $=i=>document.getElementById(i),E=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),I=p=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${p}"/></svg>`;
import {GLYPH,FAM,CAT,CHIPS,TILE,kindOf,color,light,fam,orb,chain,openNow} from './mapcat.js';
// 圖示：阿照風格的小球（列表、分類按鈕用不帶尾巴的）
const G15=(k,off)=>orb(k,off,false),LB=k=>CAT[k]?.[0]||'地點';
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
 const u=await ubWait(5000);
 if(u){useMac(u);llog({src:'mac',acc:Math.round(u.acc)});return loc}
 // 阿照自己做的定位小程式（CalendarDesk/bin/whereami，用 Mac 的定位服務）：印出「緯度 經度 準確度」；同時也會寫進 loc.txt
 try{const h=await mac.homeDir(),D=h+'/Library/Application Support/CalendarDesk',bin=D+'/bin/whereami';if(await mac.exists(bin)){let t='';try{t=await mac.run(bin,[],null,20000)}catch(e){llog({whereami:String(e.message).slice(0,80)})}
  let m=String(t).match(/(-?\d+\.\d+)\s+(-?\d+\.\d+)(?:\s+(\d+(?:\.\d+)?))?/);if(!m){const f=await mac.readText(D+'/loc.txt').catch(()=>'');const st=await mac.mtime(D+'/loc.txt').catch(()=>0);if(Date.now()-st<30*6e4)m=String(f).match(/(-?\d+\.\d+)\s+(-?\d+\.\d+)(?:\s+(\d+(?:\.\d+)?))?/)}
  if(m){Object.assign(loc,{ll:[+m[2],+m[1]],acc:+m[3]||50,src:'gps',name:''});llog({src:'whereami',acc:Math.round(loc.acc)});emit();return loc}if(/ERR/.test(t))llog({src:'whereami-fail',err:String(t).trim().slice(0,80)})}}catch(e){llog({whereami:String(e.message||e).slice(0,80)})}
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
function poi(e,k){const t=e.tags||{},ll=e.lon!=null?[e.lon,e.lat]:e.center?[e.center.lon,e.center.lat]:null;if(!ll)return null;const kk=kindOf(t),c=k&&kk=='pin'?k:kk,n=nm(t)||(CAT[c]?.[4]?(chain(t)||LB(c)):'');return n?{id:e.type+e.id,n,ll,c,t}:null}
// 找附近：一個分類可能有好幾種標籤，一次問完
async function nearby(k){const c=CAT[k];if(!c)return[];if(!loc.ll)await locate();const[lo,la]=loc.ll||map.getCenter().toArray(),r=loc.src=='ip'?3000:k=='bus'||k=='bike'||k=='wc'?600:1500,nm1=c[4]?'':'[name]';
 const q=`[out:json][timeout:15];(${c[3].map(f=>`nwr[${f}]${nm1}(around:${r},${la},${lo});`).join('')});out center 60;`;
 const j=await mac.getJSON('https://overpass-api.de/api/interpreter?data='+encodeURIComponent(q),20000);return uniq((j.elements||[]).map(e=>poi(e,k)).filter(Boolean))}
async function search(q){const c=(loc.ll||map.getCenter().toArray());const j=await mac.getJSON(`https://photon.komoot.io/api/?q=${encodeURIComponent(q)}&lat=${c[1]}&lon=${c[0]}&limit=20`,15000);
 return uniq((j.features||[]).map(f=>{const p=f.properties||{},t={name:p.name,[p.osm_key]:p.osm_value,_addr:[p.city||p.county,p.district,p.street,p.housenumber&&p.housenumber+'號'].filter(Boolean).join('')};return p.name?{id:(p.osm_type||'')+p.osm_id,n:p.name,ll:f.geometry.coordinates,c:kindOf(t),t,osm:[p.osm_type,p.osm_id]}:null}).filter(Boolean))}
// 同一個地方只留一筆：同 id，或名字一樣又在 400 公尺內（例如同一間學校的好幾棟樓）
const key=n=>String(n).toLowerCase().replace(/[\s·・,，.。()（）'"\-–—]/g,'');
function uniq(L){const out=[];for(const p of L){if(out.some(o=>o.id==p.id||key(o.n)==key(p.n)&&dist(o.ll,p.ll)<400))continue;out.push(p)}return out}
async function details(p){if(p.more||!p.osm)return p;try{const T={N:'node',W:'way',R:'relation'}[p.osm[0]]||'node',j=await mac.getJSON(`https://overpass-api.de/api/interpreter?data=${encodeURIComponent(`[out:json];${T}(${p.osm[1]});out tags;`)}`,12000);Object.assign(p.t,j.elements?.[0]?.tags||{});p.c=kindOf(p.t)}catch{}p.more=1;return p}
const HRS=s=>String(s||'').replace(/^24\/7$/,'每天 24 小時').replace(/Mo/g,'一').replace(/Tu/g,'二').replace(/We/g,'三').replace(/Th/g,'四').replace(/Fr/g,'五').replace(/Sa/g,'六').replace(/Su/g,'日').replace(/PH/g,'國定假日').replace(/off/g,'公休').replace(/;\s*/g,'；');
// 距離、走路：太遠就不算走路時間
const far=d=>d>2e4,howFar=p=>!p.d?'':far(p.d)?fmt(p.d):`${fmt(p.d)} · 走路 ${mins(walk(p.d))}`;
// 營業狀態、連鎖名、評分（評分是阿照上網查到的，存在這台電腦）
const st=p=>openNow(p.t?.opening_hours);
const RV=n=>LS.get('rv:'+key(n));const rv=p=>{const r=RV(p.n);return r&&Date.now()-r.at<7*864e5?r:null};
const stars=p=>{const r=rv(p);return r?.rating?`★${Number(r.rating).toFixed(1)}`:''};
// 行事曆：接下來 7 天的行程，標題裡寫到這個地方的名字
const evOf=p=>{const L=window.deskUpcoming?.()||[],k=key(p.n);return k.length>=2?L.find(e=>key(e.title).includes(k)):null};
// ---------- 畫面 ----------
function listPane(back){
 $('ms').innerHTML=`<div class="mpane ${back?'back':''}" id="mpn"><form class="ask in" id="msf">${I('M11 4a7 7 0 100 14 7 7 0 000-14zM20 20l-4-4')}<input id="msq" autocomplete="off" aria-label="搜尋地點" placeholder="搜尋店名、地址" value="${E(lastQ)}"></form><div class="cats" id="mct">${[['saved','已儲存'],...CHIPS.map(k=>[k,LB(k)])].map(([k,t])=>`<button type="button" data-c="${k}" style="--c:${k=='saved'?FAM.me[1]:color(k)}"><i>${G15(k)}</i>${t}</button>`).join('')}</div><p class="demo" id="mloc">${E(where())}</p><div class="sc"><div class="ls" id="mpl"></div></div></div>`;
 $('msf').onsubmit=e=>{e.preventDefault();const q=$('msq').value.trim();if(q)go(q)};$('mct').onclick=e=>{const b=e.target.closest('[data-c]');if(!b)return;[...$('mct').children].forEach(x=>x.setAttribute('aria-pressed',x==b));b.dataset.c=='saved'?showList(saved.map(x=>({...x,t:x.t||{}})),'已儲存的地點'):go('',b.dataset.c)};
 $('mpl').onclick=e=>{const b=e.target.closest('[data-i]');if(b)place(list[b.dataset.i])};$('mpl').onpointerover=e=>{const b=e.target.closest('[data-i]');pins.forEach((m,i)=>m.getElement().classList.toggle('on',b?.dataset.i==i))};rows()}
function rows(msg){const el=$('mpl');if(!el)return;if(msg!=null){el.innerHTML=`<p style="color:var(--m);padding:12px 6px">${E(msg)}</p>`;return}
 el.innerHTML=list.map((p,i)=>{const o=st(p),ch=p.c=='conv'?chain(p.t):'',s=stars(p),ev=evOf(p);return`<button class="row up${o.known&&!o.open?' closed':''}" style="--n:${Math.min(i,6)};--c:${color(p.c)}" data-i="${i}" data-p="${E(p.n)}"><span class="gpi">${G15(p.c,o.known&&!o.open)}</span><span><b>${E(p.n)}</b><small>${[ch||LB(p.c),s,o.known?(o.h24?'24 小時':o.open?'營業中':'已打烊'):'',ev?'📅 '+ev.when:''].filter(Boolean).join(' · ')}</small></span><em>${p.d?fmt(p.d):''}</em></button>`}).join('')||'<p style="color:var(--m);padding:12px 6px">找不到。換個字試試。</p>'}
// 地圖上的標記：白底小圓頭針，裡面是分類顏色的圓圈＋圖示；旁邊寫店名、評分；打烊變淡、24 小時加小標
function pinEl(p,i){const e=document.createElement('button'),o=st(p),ch=p.c=='conv'?chain(p.t):'',s=stars(p),ev=evOf(p);e.className='gpin'+(o.known&&!o.open?' closed':'');e.style.setProperty('--c',color(p.c));e.setAttribute('aria-label',p.n);
 e.innerHTML=`<i>${orb(p.c,o.known&&!o.open)}${o.h24?'<u>24</u>':''}${ev?'<u class="ev">📅</u>':''}</i><span>${E(ch&&!p.n.includes(ch)?ch+' '+p.n:p.n)}${s?`<em>${s}</em>`:''}</span>`;e.onclick=x=>{x.stopPropagation();place(list[i])};return e}
function showList(L,why){const me=loc.ll;let A=L.map(p=>({...p,d:me?dist(me,p.ll):0}));const near=A.filter(p=>p.d<5e4);if(near.length)A=[...near.sort((a,b)=>a.d-b.d),...A.filter(p=>p.d>=5e4)];list=A.slice(0,40);
 pins.forEach(m=>m.remove());pins=list.map((p,i)=>new lib.Marker({element:pinEl(p,i),anchor:'bottom'}).setLngLat(p.ll).addTo(map));
 if(!$('mpl'))listPane(1);rows();if(list.length){const F=list.filter(p=>p.d<5e4).slice(0,15),U=F.length?F:list.slice(0,1),b=U.reduce((b,p)=>b.extend(p.ll),new lib.LngLatBounds(U[0].ll,U[0].ll));if(me&&U[0].d<5e4)b.extend(me);map.fitBounds(b,{padding:{left:60,right:60,top:110,bottom:60},maxZoom:16.5,duration:900})}cluster()}
// 同一區太多標記：縮成一顆數字泡泡，點了放大
let bubbles=[];function cluster(){if(!map)return;bubbles.forEach(b=>b.remove());bubbles=[];const P=pins.map((m,i)=>({m,i,xy:map.project(list[i].ll)})),used=new Set();
 for(const a of P){if(used.has(a.i))continue;const g=P.filter(b=>!used.has(b.i)&&Math.hypot(a.xy.x-b.xy.x,a.xy.y-b.xy.y)<38);if(g.length<3||map.getZoom()>=17.5){a.m.getElement().style.display='';used.add(a.i);continue}
  g.forEach(b=>{used.add(b.i);b.m.getElement().style.display='none'});const cnt={};g.forEach(b=>{const f=CAT[list[b.i].c]?.[2]||'civic';cnt[f]=(cnt[f]||0)+1});const f=Object.keys(cnt).sort((x,y)=>cnt[y]-cnt[x])[0];
  const el=document.createElement('button');el.className='gclu';el.style.setProperty('--c',FAM[f][1]);el.style.setProperty('--l',FAM[f][2]);el.textContent=g.length;el.setAttribute('aria-label',`這裡有 ${g.length} 個地點，點了放大`);
  const ll=[g.reduce((s,b)=>s+list[b.i].ll[0],0)/g.length,g.reduce((s,b)=>s+list[b.i].ll[1],0)/g.length];el.onclick=x=>{x.stopPropagation();const bb=g.reduce((bb,b)=>bb.extend(list[b.i].ll),new lib.LngLatBounds(list[g[0].i].ll,list[g[0].i].ll));map.fitBounds(bb,{padding:80,maxZoom:18,duration:700})};
  bubbles.push(new lib.Marker({element:el}).setLngLat(ll).addTo(map))}}
// 你自己的地點：家、已儲存（一直顯示在地圖上，小小的）
let mine=[];function drawMine(){if(!map)return;mine.forEach(m=>m.remove());mine=[];const home=LS.get('home');const L=[...(home?.ll?[{n:home.name||'家',ll:home.ll,c:'home'}]:[]),...saved.map(x=>({...x,c:'saved'})),...tripCache.filter(t=>t.place?.ll).map(t=>({n:t.place.n,ll:t.place.ll,c:'event',t:{},ev:{when:`${t.when} ${t.title}`}}))];
 mine=L.map(p=>{const e=document.createElement('button');e.className='gmine';e.style.setProperty('--c',FAM.me[1]);e.setAttribute('aria-label',p.n);const ev=p.ev||evOf(p);e.innerHTML=`<i>${orb(p.c)}</i><span>${E(p.n)}${ev?` · 📅 ${E(ev.when)}`:''}</span>`;e.onclick=x=>{x.stopPropagation();place({...p,id:p.id||'me'+p.n,t:p.t||{},c:p.c=='home'||p.c=='event'?p.c:kindOf(p.t||{}),d:loc.ll?dist(loc.ll,p.ll):0})};return new lib.Marker({element:e,anchor:'bottom'}).setLngLat(p.ll).addTo(map)})}
async function place(p,back){sel=p;clearRoute();pins.forEach(m=>m.getElement().classList.toggle('on',m.getElement().getAttribute('aria-label')==p.n));const s=saved.some(x=>x.id==p.id);
 const paint=()=>{const t=p.t||{},a=addr(t),o=st(p),ch=p.c=='conv'?chain(t):'',ev=evOf(p),web=/^https:\/\//.test(t.website||t['contact:website']||'')?t.website||t['contact:website']:'';
 $('ms').innerHTML=`<div class="mpane ${back?'back':''} pc" style="--c:${color(p.c)}"><button class="chip" id="mbk" aria-label="回到清單">${I('M15 5l-7 7 7 7')}</button><h3>${E(p.n)}</h3><p class="meta"><span class="gtag">${G15(p.c)}${ch||LB(p.c)}</span>${o.known?` <span class="${o.open?'opn':'cls'}">${o.h24?'24 小時營業':o.open?'營業中':'已打烊'}</span>`:''}${p.d?` · ${howFar(p)}`:''}</p>${ev?`<p class="evl">📅 ${E(ev.when)} ${E(ev.title)}</p>`:''}
 <div class="acts"><button type="button" id="mgo">${I('M5 12h14M13 6l6 6-6 6')}路線</button><button type="button" id="msv" class="${s?'on':''}">${I('M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z')}${s?'已儲存':'儲存'}</button><a href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(p.n)}%20${p.ll[1]},${p.ll[0]}" target="_blank" rel="noopener">${I('M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 01-1 1H5a1 1 0 01-1-1V7a1 1 0 011-1h5')}Google</a></div>
 <div class="info">${a?`<p>${I('M12 21s-7-6-7-11a7 7 0 0114 0c0 5-7 11-7 11zM12 8a2 2 0 100 4 2 2 0 000-4')}${E(a)}</p>`:''}${t.opening_hours?`<p>${I('M12 4a8 8 0 100 16 8 8 0 000-16zM12 8v4l3 2')}${E(HRS(t.opening_hours))}</p>`:''}${t.phone||t['contact:phone']?`<p>${I('M5 4h4l2 5-2.5 1.5a11 11 0 005 5L15 13l5 2v4a2 2 0 01-2 2A16 16 0 013 6a2 2 0 012-2')}${E(t.phone||t['contact:phone'])}</p>`:''}${web?`<p>${I('M12 3a9 9 0 100 18 9 9 0 000-18zM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18')}<a href="${E(web)}" target="_blank" rel="noopener">網站</a></p>`:''}</div>
 <div class="rvw" id="mrv">${rvHtml(p)}</div>
 <button class="row" type="button" id="mhome"><span style="width:20px"></span><span><b>這裡是我的位置</b><small>定位不準的時候，用這個指定</small></span></button></div>`;
 $('mbk').onclick=()=>{sel=null;clearRoute();listPane(1);strip.quick()};$('mgo').onclick=()=>route(p);$('msv').onclick=()=>{saved=s?saved.filter(x=>x.id!=p.id):[...saved,{id:p.id,n:p.n,ll:p.ll,c:p.c,t:p.t}].slice(-60);LS.put('saved2',saved);drawMine();place(p,1)};$('mhome').onclick=()=>{setHome(p.ll,p.n);drawMine();window.Zhao2?.say('好，以後就從這裡算距離。')};
 const rr=$('mrv').querySelector('[data-re]');if(rr)rr.onclick=()=>reviews(p,true)};
 p.repaint=()=>{if(sel==p)paint()};paint();strip.quick();if(!back)map.flyTo({center:p.ll,zoom:16.6,duration:1100,essential:true});if(!p.more){await details(p);if(sel==p)paint()}reviews(p)}
// ---------- 評論：開店家卡片就自動上網查，查好直接填進同一張卡片（不用再問） ----------
function rvHtml(p){const r=rv(p),j=rvJobs.get(key(p.n));if(r&&r.none)return`<p class="demo">網路上找不到這間的評論。<button class="u" data-re>再查一次</button></p>`;
 if(r&&!r.short){const L=(a,c)=>a?.length?`<ul class="${c}">${a.slice(0,3).map(x=>`<li>${E(x)}</li>`).join('')}</ul>`:'';return`<div class="rvh"><b>${r.rating?`★ ${Number(r.rating).toFixed(1)}`:'評論'}</b><span>${r.count?`${E(r.count)} 則`:''}${r.source?` · ${E(r.source)}`:''}${r.price?` · ${E(r.price)}`:''}</span></div>${r.one?`<p>${E(r.one)}</p>`:''}${L(r.good,'gd')}${L(r.bad,'bd')}${r.tip?`<p class="tip">${E(r.tip)}</p>`:''}${(r.links||[]).slice(0,3).map(l=>/^https:\/\//.test(l.u||'')?`<a href="${E(l.u)}" target="_blank" rel="noopener">${E(l.t||'來源')}</a>`:'').join(' ')}<p class="demo">${new Date(r.at).toLocaleDateString('zh-TW')} 查的 <button class="u" data-re>重新查</button></p>`}
 return`<div class="rvload"><i></i><span>${j?.now||'阿照正在網路上查評論…'}</span></div>`}
const rvJobs=new Map(),J=t=>{const m=String(t).match(/\{[\s\S]*\}/);if(!m)return null;try{return JSON.parse(m[0])}catch{return null}};
async function reviews(p,force){const k=key(p.n);if(!force&&rv(p)&&!rv(p).short)return;if(rvJobs.has(k)||!window.deskAsk)return;const c=new AbortController;c.now='阿照正在網路上查評論…';rvJobs.set(k,c);p.repaint?.();
 if(sel==p)strip.say(`正在網路上查「${p.n}」的評論…`,'think');const a=addr(p.t||{});
 try{const r=await window.deskAsk(`查「${p.n}」${a?`（地址：${a}）`:''}${p.ll?`（座標 ${p.ll[1].toFixed(4)},${p.ll[0].toFixed(4)}）`:''}這個地方在網路上的評價（Google 地圖評分、評論、部落格）。
只回一個 JSON，不要別的字：{"rating":4.3,"count":"1,234","source":"Google 地圖","price":"每人約 200–300 元","one":"一句話總評","good":["好的地方",""],"bad":["要注意的",""],"tip":"去之前的提醒（訂位、排隊、休息日）","links":[{"t":"來源標題","u":"https://…"}]}
查不到就回 {"none":true}。數字要是真的查到的，不要猜；繁體中文。`,{signal:c.signal,onStep:(kk,i)=>{c.now=kk=='WebSearch'?`正在搜尋：${String(i.query||'').slice(0,30)}`:'正在看網頁…';const el=$('mrv')?.querySelector('.rvload span');if(el&&sel==p)el.textContent=c.now}});
  const d=J(r);LS.put('rv:'+k,{...(d&&!d.none?d:{none:true}),at:Date.now()});mapLog(`查好「${p.n}」的評論：${d?.rating?`★${d.rating}`:''}${d?.one?' '+d.one:d?.none?'網路上找不到':''}`);
  if(sel==p)strip.say(d?.rating?`「${p.n}」評分 ★${Number(d.rating).toFixed(1)}${d.one?'：'+d.one:''}`:`「${p.n}」網路上的評論不多，資料都放在左邊了。`,d?.rating?'yay':'idle')}
 catch(e){if(sel==p)strip.say('評論沒查到：'+String(e.message||e).slice(0,40),'sorry')}
 rvJobs.delete(k);p.repaint?.();rows();refreshPins()}
// 清單前幾名的評分一次查好，標在地圖上
async function ratings(L){const need=L.filter(p=>!rv(p)).slice(0,6);if(!need.length||!window.deskAsk)return;strip.say(`找到 ${list.length} 個。正在幫你查前 ${need.length} 間的評分…`,'think');
 try{const r=await window.deskAsk(`查下面這幾個地方在網路上的評分（Google 地圖為主）。只回一個 JSON：{"items":[{"n":"店名（照抄下面的）","rating":4.3,"count":"1,234","one":"一句話評價"}]}，查不到的 rating 寫 null，不要猜。繁體中文。\n${need.map(p=>`- ${p.n}（${addr(p.t||{})||`座標 ${p.ll[1].toFixed(4)},${p.ll[0].toFixed(4)}`}）`).join('\n')}`);
  const d=J(r);for(const x of d?.items||[]){const p=need.find(q=>key(q.n)==key(x.n));if(p&&x.rating)LS.put('rv:'+key(p.n),{rating:x.rating,count:x.count,one:x.one,source:'Google 地圖',at:Date.now(),short:1})}
  rows();refreshPins();const best=[...list].filter(p=>rv(p)?.rating).sort((a,b)=>rv(b).rating-rv(a).rating)[0];strip.say(best?`評分查好了，標在地圖上。最高分是「${best.n}」★${Number(rv(best).rating).toFixed(1)}，點它就有完整評論。`:'評分網路上查不太到，點一間我就幫你看那間的評論。',best?'yay':'idle')}
 catch(e){strip.say('評分沒查到：'+String(e.message||e).slice(0,40),'sorry')}}
function refreshPins(){if(!map)return;const on=sel?.n;pins.forEach(m=>m.remove());pins=list.map((p,i)=>{const m=new lib.Marker({element:pinEl(p,i),anchor:'bottom'}).setLngLat(p.ll).addTo(map);if(p.n==on)m.getElement().classList.add('on');return m});cluster()}
// ---------- 地圖上的阿照說明列：說現在在做什麼；可以直接打字或點按鈕，跟聊天是同一個阿照 ----------
const LOG='~/Library/Application Support/CalendarDesk/maplog.jsonl';
function mapLog(text,who='zhao'){try{window.deskLog?.('maplog.jsonl',JSON.stringify({at:Date.now(),who,text:String(text).slice(0,400)}))}catch{}}
const strip={el:null,
 mount(){if(this.el||!$('mc'))return;const d=document.createElement('div');d.className='mzh';d.id='mzh';d.innerHTML=`<i class="mav" aria-hidden="true"></i><div class="mzt"><span id="mzt">要找什麼？直接打字跟我說，或點左邊的分類。</span><div class="mzq" id="mzq"></div></div><form id="mzf"><input id="mzi" autocomplete="off" aria-label="跟阿照說" placeholder="跟阿照說，例如「便宜一點的」"><button aria-label="送出">${I('M5 12h14M13 6l6 6-6 6')}</button></form>`;$('mc').append(d);this.el=d;
  $('mzf').onsubmit=e=>{e.preventDefault();const t=$('mzi').value.trim();if(!t)return;$('mzi').value='';talkMap(t)};
  $('mzq').onclick=e=>{const b=e.target.closest('[data-q]');if(!b)return;const k=b.dataset.q;if(k=='open')return filterOpen();if(k=='route'&&sel)return route(sel).then(r=>r&&strip.say(`到「${sel.n}」${mins(r.t)}，${fmt(r.d)}。路線畫在地圖上了。`,'yay'));if(k=='near')return list[0]&&place(list[0]);talkMap(b.textContent)};this.quick()},
 say(t,mood='idle'){this.mount();const s=$('mzt');if(!s)return;s.textContent=t;this.el.classList.remove('pop');void this.el.offsetWidth;this.el.classList.add('pop');this.el.classList.toggle('busy',mood=='think');try{window.Zhao2?.feel?.(mood=='think'?'think':mood=='yay'?'yay':mood=='sorry'?'sorry':'idle')}catch{}},
 quick(){const q=$('mzq');if(!q)return;const B=sel?[['route','排路線'],['','換一間'],['','附近還有什麼']]:list.length?[['open','只看營業中'],['near','最近的那間'],['','便宜一點的']]:[['','附近吃的'],['','附近咖啡'],['','最近的捷運站']];q.innerHTML=B.map(([k,t])=>`<button type="button" data-q="${k}">${t}</button>`).join('')}};
function filterOpen(){const L=list.filter(p=>{const o=st(p);return!o.known||o.open});const n=list.length-L.length;showList(L);strip.say(n?`收起 ${n} 間已打烊的。沒寫營業時間的先留著。`:'這些店沒有打烊的（或沒寫營業時間）。','idle');mapLog('只看營業中','me')}
// 在說明列打字：交給阿照（大腦）讀懂，回來的是要地圖做什麼
async function talkMap(t){mapLog(t,'me');strip.say('好，我看一下…','think');if(!window.deskAsk){return go(t)}
 const now=list.slice(0,10).map((p,i)=>`${i}. ${p.n}（${LB(p.c)}${p.d?'，'+fmt(p.d):''}${rv(p)?.rating?'，★'+rv(p).rating:''}${st(p).known?st(p).open?'，營業中':'，已打烊':''}）`).join('\n');
 try{const r=await window.deskAsk(`Ben 在地圖上跟你說：「${t}」
現在地圖：${lastQ?`剛剛找「${lastQ}」`:'還沒找東西'}${sel?`；正在看「${sel.n}」`:''}
清單：
${now||'（空的）'}
決定地圖要做什麼，只回一個 JSON：{"say":"給 Ben 的一句話（繁體中文、直接）","do":"search|near|open|route|filter|none","q":"要搜尋的字","cat":"${Object.keys(CAT).filter(k=>CAT[k][3].length).join('|')}","i":清單編號,"mode":"foot|bike|car|moto|bus"}
search=找店名或地址或「地區＋種類」；near=找附近某一類；open=打開清單第 i 個；route=排去目前這間（或第 i 個）的路線；filter=只看營業中；none=只回話。需要上網確認的事（例如哪間便宜）可以先查再決定。`,{onStep:(k,i)=>strip.say(k=='WebSearch'?`正在搜尋：${String(i.query||'').slice(0,30)}`:'正在看網頁…','think')});
  const d=J(r)||{say:String(r).slice(0,120),do:'none'};if(d.say){strip.say(d.say,'idle');mapLog(d.say)}
  if(d.do=='search'&&d.q)await go(d.q);else if(d.do=='near'&&CAT[d.cat])await go('',d.cat);else if(d.do=='open'&&list[+d.i])await place(list[+d.i]);
  else if(d.do=='route'){const p=list[+d.i]||sel;if(p){if(d.mode&&MODE.some(m=>m[0]==d.mode))mode=d.mode;if(sel!=p)await place(p);const x=await route(p);if(x)strip.say(`到「${p.n}」${mins(x.t)}，${fmt(x.d)}。`,'yay')}}
  else if(d.do=='filter')filterOpen()}
 catch(e){strip.say('剛剛沒接上：'+String(e.message||e).slice(0,40),'sorry')}}
// ---------- 一條龍：找 → 打開最符合的那間 → 位置資料先出來 → 評論自動補上 ----------
const WORDS=[[/早餐|早午餐/,'breakfast'],[/咖啡|cafe/i,'cafe'],[/手搖|飲料|珍奶|奶茶/,'tea'],[/便利|超商|7-?11|全家|萊爾富/,'conv'],[/超市|全聯|家樂福|好市多/,'market'],[/捷運/,'metro'],[/公車/,'bus'],[/youbike|ubike|單車/i,'bike'],[/停車/,'park'],[/加油/,'gas'],[/充電/,'ev'],[/藥局|藥房/,'pharm'],[/診所|看醫生/,'clinic'],[/醫院|急診/,'hosp'],[/atm|提款|銀行/i,'atm'],[/郵局/,'post'],[/廁所|洗手間/,'wc'],[/公園|散步/,'green'],[/景點|好玩/,'sight'],[/飯店|旅館|住宿/,'hotel'],[/電影/,'cinema'],[/吃|餐廳|美食|晚餐|午餐|宵夜/,'food']];
export async function go(q,cat){if(!map)await load();if(!$('mpl'))listPane();strip.mount();q=String(q||'').trim();
 const core=q.replace(/幫我|請|一下|找找?|搜尋|查|看看|附近的?|有沒有|哪裡有|最近的?|在哪裡?|[，。？?!！\s]/g,'');
 // 「附近咖啡」「咖啡廳」是找一類；「好咖啡」「XX咖啡館」是找一間店
 if(!cat&&q){const w=WORDS.find(([r])=>r.test(core));if(w){const rest=core.replace(new RegExp(w[0].source,'gi'),'').replace(/^(廳|店|館|站|場|吃的|喝的|的|在哪)+$/,'');if(!rest||/附近|最近/.test(q))cat=w[1]}}
 lastQ=cat?LB(cat):q;if($('msq'))$('msq').value=cat?'':q;sel=null;clearRoute();[...($('mct')?.children||[])].forEach(x=>x.setAttribute('aria-pressed',x.dataset.c==cat));
 strip.say(cat?`正在找你附近的${LB(cat)}…`:`正在找「${q}」…`,'think');rows('找找看…');mapLog(cat?`找附近的${LB(cat)}`:`找「${q}」`);
 let L=[];try{L=cat?await nearby(cat):await search(q)}catch(e){rows('連不上地圖資料：'+String(e.message).slice(0,60));strip.say('地圖資料連不上，等一下再試。','sorry');return[]}
 showList(L);strip.quick();if(!list.length){strip.say(cat?`附近找不到${LB(cat)}。`:`找不到「${q}」。換個說法，或給我地址。`,'sorry');return list}
 // 指定一間：名字對得上就直接打開（7-11／統一超商＝7-ELEVEN；「慶豐門市」這種分店名對上也算）
 const AL=x=>key(x).replace(/7-?11|統一超商/g,'7eleven').replace(/7-?eleven/g,'7eleven').replace(/全家便利商店/g,'全家'),k=AL(core||q),top=list[0],tn=AL(top.n),br=k.replace(/^(7eleven|全家|萊爾富|ok|星巴克|路易莎|麥當勞|肯德基|摩斯)/,''),hit=n=>{const t=AL(n);return t.includes(k)||k.includes(t)||br.length>=2&&t.includes(br)},best=cat?null:list.length==1?top:list.find(p=>hit(p.n)),exact=!!best;
 if(exact){strip.say(`找到「${best.n}」${best.d?`，${howFar(best)}`:''}。資料放在左邊，評論我正在查。`,'yay');await place(best)}
 else{strip.say(`找到 ${list.length} 個${cat?LB(cat):''}，最近的是「${top.n}」${top.d?`（${fmt(top.d)}）`:''}。`,'yay');ratings(list)}
 return list}
export const run=go;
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
// 底圖上本來就有的店家也用同一套標記（分類 → 圖示名 k-分類，第一次用到才畫）
const TK=['match',['get','subclass'],'subway','metro','beverages','tea',...Object.entries(TILE).filter(([k])=>k!='shop').flatMap(([k,v])=>[k,v]),['match',['get','class'],'railway','train',...Object.entries(TILE).filter(([k])=>!['shop','railway'].includes(k)).flatMap(([k,v])=>[k,v]),'']];
function tileIcon(id){const k=id.slice(2),c=CAT[k];if(!c)return null;const S=2,W=34*S,cv=document.createElement('canvas');cv.width=cv.height=W;const x=cv.getContext('2d'),m=W/2;
 x.shadowColor='#4a2f8a44';x.shadowBlur=4*S;x.shadowOffsetY=1.5*S;let g=x.createRadialGradient(m-3*S,m-4*S,1,m,m,14*S);g.addColorStop(0,'#fff');g.addColorStop(1,'#f1ebff');x.fillStyle=g;x.beginPath();x.arc(m,m,13*S,0,7);x.fill();x.shadowColor='transparent';
 g=x.createLinearGradient(m-13*S,m-13*S,m+13*S,m+13*S);g.addColorStop(0,'#ffe2b0');g.addColorStop(.5,'#ffc9dc');g.addColorStop(1,'#c9b6ff');x.strokeStyle=g;x.lineWidth=1.6*S;x.stroke();
 g=x.createRadialGradient(m-4*S,m-5*S,0,m,m,12*S);g.addColorStop(0,'#ffffffe6');g.addColorStop(.25,light(k));g.addColorStop(1,color(k));x.fillStyle=g;x.beginPath();x.arc(m,m,10*S,0,7);x.fill();
 x.save();x.translate(m-6*S,m-6*S);x.scale(.5*S,.5*S);x.strokeStyle='#fff';x.lineWidth=2.6;x.lineCap='round';x.lineJoin='round';x.stroke(new Path2D(GLYPH[c[1]]||GLYPH.saved));x.restore();
 x.fillStyle='#ffffff8c';x.beginPath();x.ellipse(m-4.5*S,m-6*S,3.2*S,1.6*S,-.6,0,7);x.fill();return{width:W,height:W,data:x.getImageData(0,0,W,W).data}}
const NAME=['coalesce',['get','name:zh-Hant'],['get','name:zh'],['get','name'],['get','name:latin']];
function style(tiles){const W=['interpolate',['exponential',1.6],['zoom']],F=['Noto Sans Regular'];return{version:8,glyphs:'mac://https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',sources:{o:{type:'vector',tiles,maxzoom:14,attribution:'© OpenStreetMap'},r:{type:'geojson',lineMetrics:true,data:{type:'FeatureCollection',features:[]}}},layers:[
 {id:'bg',type:'background',paint:{'background-color':'#f7f3fc'}},
 {id:'park',type:'fill',source:'o','source-layer':'park',paint:{'fill-color':'#d3efdd'}},
 {id:'green',type:'fill',source:'o','source-layer':'landcover',filter:['in',['get','class'],['literal',['grass','wood','farmland']]],paint:{'fill-color':'#dcf1e3','fill-opacity':.85}},
 {id:'water',type:'fill',source:'o','source-layer':'water',paint:{'fill-color':'#d6dcfb'}},
 {id:'river',type:'line',source:'o','source-layer':'waterway',paint:{'line-color':'#d6dcfb','line-width':['interpolate',['linear'],['zoom'],10,1,16,4]}},
 {id:'bldsh',type:'fill',source:'o','source-layer':'building',minzoom:15,paint:{'fill-color':'#dcd0f0','fill-opacity':.7,'fill-translate':[1.5,2.5]}},{id:'bld',type:'fill',source:'o','source-layer':'building',minzoom:15,paint:{'fill-color':'#fffdff','fill-outline-color':'#e8def6'}},
 {id:'glow',type:'line',source:'o','source-layer':'transportation',minzoom:5,filter:['in',['get','class'],['literal',['motorway','trunk','primary']]],layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':'#f6c6e0','line-opacity':.5,'line-blur':4,'line-width':['interpolate',['exponential',1.6],['zoom'],6,3,18,44]}},
 ...[['minor',['minor','service','track','path'],'#eadff7','#ffffff',[13,.6,18,14],[13,.4,18,11],13],['mid',['secondary','tertiary'],'#e6d3f5','#ffffff',[10,1,18,22],[10,.6,18,18],9],['major',['motorway','trunk','primary'],'#efc9e4','#fffafd',[6,1,18,28],[6,.6,18,23],5]].flatMap(([id,cls,c1,c2,a,b,mz])=>[{id:id+'c',type:'line',source:'o','source-layer':'transportation',minzoom:mz,filter:['in',['get','class'],['literal',cls]],layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':c1,'line-width':[...W,...a]}},{id,type:'line',source:'o','source-layer':'transportation',minzoom:mz,filter:['in',['get','class'],['literal',cls]],layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':c2,'line-width':[...W,...b]}}]),
 {id:'rail',type:'line',source:'o','source-layer':'transportation',filter:['all',['==',['get','class'],'rail'],['!=',['get','subclass'],'subway']],paint:{'line-color':'#cdbfe6','line-width':1.4,'line-dasharray':[3,3]}},{id:'mrt',type:'line',source:'o','source-layer':'transportation',filter:['==',['get','subclass'],'subway'],layout:{'line-cap':'round'},paint:{'line-color':'#c9a7ff','line-width':['interpolate',['linear'],['zoom'],11,2,17,5]}},{id:'mrtd',type:'line',source:'o','source-layer':'transportation',minzoom:13,filter:['==',['get','subclass'],'subway'],paint:{'line-color':'#ffffff','line-width':1.4,'line-dasharray':[3,4]}},
 {id:'rc',type:'line',source:'r',layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':'#ffffff','line-width':12}},{id:'r',type:'line',source:'r',layout:{'line-cap':'round','line-join':'round'},paint:{'line-width':6.5,'line-gradient':G(1)}},
 {id:'rn',type:'symbol',source:'o','source-layer':'transportation_name',minzoom:14,layout:{'symbol-placement':'line','text-field':NAME,'text-font':F,'text-size':11.5},paint:{'text-color':'#7a5aa8','text-halo-color':'#fff','text-halo-width':1.8}},
 {id:'poi',type:'symbol',source:'o','source-layer':'poi',minzoom:15,filter:['all',['<=',['get','rank'],25],['!=',TK,'']],layout:{'icon-image':['concat','k-',TK],'icon-size':['interpolate',['linear'],['zoom'],15,.75,17,1],'text-field':['step',['zoom'],'',16,NAME],'text-font':F,'text-size':11,'text-max-width':8,'text-anchor':'left','text-offset':[1.1,0],'text-optional':true,'icon-allow-overlap':false},paint:{'text-color':'#6f5f8f','text-halo-color':'#fff','text-halo-width':1.5}},
 {id:'place',type:'symbol',source:'o','source-layer':'place',filter:['in',['get','class'],['literal',['city','town','suburb','quarter','neighbourhood','village']]],layout:{'text-field':NAME,'text-font':F,'text-size':['match',['get','class'],'city',16,'town',14,13],'text-max-width':7},paint:{'text-color':'#4b3a6e','text-halo-color':'#fff','text-halo-width':2}}]}}
export function load(){return ready??=(async()=>{const V='https://cdn.jsdelivr.net/npm/maplibre-gl@4.7.1/dist/maplibre-gl';await Promise.all([css(V+'.css'),js(V+'.js')]);lib=window.maplibregl;
 const cache=new Map();lib.addProtocol('mac',async p=>{const u=p.url.slice(6);if(cache.has(u))return{data:cache.get(u)};const b=await mac.getBin(u);const d=b.buffer;if(cache.size>600)cache.delete(cache.keys().next().value);cache.set(u,d);return{data:d}});
 const tj=await mac.getJSON('https://tiles.openfreemap.org/planet',15000);if(!loc.ll)await Promise.race([locate(),new Promise(r=>setTimeout(r,4000))]);
 map=new lib.Map({container:'mvw',style:style(tj.tiles.map(t=>'mac://'+t)),center:loc.ll||[121.565,25.033],zoom:loc.ll?15.4:11,dragRotate:false,pitchWithRotate:false,touchPitch:false,maxPitch:0,attributionControl:{compact:true},localIdeographFontFamily:'"PingFang TC","Heiti TC",sans-serif'});
 map.on('error',e=>window.deskDiag?.('map',{e:String(e.error?.message||e).slice(0,120)}));map.on('styleimagemissing',e=>{if(!/^k-/.test(e.id)||map.hasImage(e.id))return;const im=tileIcon(e.id);if(im)map.addImage(e.id,im,{pixelRatio:2})});await new Promise(r=>map.once('load',r));
 map.on('moveend',()=>cluster());map.on('click','poi',e=>{const f=e.features?.[0];if(!f)return;const g=f.geometry.coordinates,t={name:f.properties.name};place({id:'t'+(f.id||f.properties.name),n:f.properties['name:zh-Hant']||f.properties.name,ll:g,c:(f.properties.subclass=='subway'?'metro':TILE[f.properties.subclass]||TILE[f.properties.class])||'pin',t,d:loc.ll?dist(loc.ll,g):0})});map.on('mouseenter','poi',()=>map.getCanvas().style.cursor='pointer');map.on('mouseleave','poi',()=>map.getCanvas().style.cursor='');
 const me=document.createElement('div');me.className='me-dot';meM=new lib.Marker({element:me}).setLngLat(loc.ll||[0,0]).addTo(map);if(!loc.ll)me.style.display='none';
 addEventListener('loc',()=>{if(!loc.ll)return;me.style.display='';meM.setLngLat(loc.ll);const t=$('mloc');if(t)t.textContent=where()});
 $('mload').style.opacity=0;setTimeout(()=>$('mload').hidden=true,500);listPane();rows('搜尋店名、地址，或點上面的分類。');strip.mount();drawMine();return map})().catch(e=>{$('mload').textContent='地圖沒有載入成功：'+String(e.message).slice(0,80);ready=null;throw e})}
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
// ---------- 行程自動算出門時間：行事曆上有地點的行程，先找到地點、算好交通時間 ----------
const tripMode=d=>d<1500?['foot','走路']:['car','開車或騎車'];
export async function trips(){const L=window.deskTrips?.()||[],out=[];if(!L.length)return out;if(!loc.ll)await locate().catch(()=>{});
 for(const e of L){const k='tp:'+e.id;let c=LS.get(k);
  try{if(!c||c.where!=e.where){let r=uniq(await search(e.where));if(loc.ll)r=r.filter(p=>dist(loc.ll,p.ll)<8e4);c=r[0]?{where:e.where,n:r[0].n,ll:r[0].ll,c:r[0].c}:{where:e.where,none:1};LS.put(k,c)}
   if(c.none||!loc.ll){out.push({...e,none:!!c.none});continue}
   const d=dist(loc.ll,c.ll),[m,label]=tripMode(d);if(!c.secs||Date.now()-(c.at||0)>20*6e4||c.mode!=m){const j=await mac.getJSON(`https://routing.openstreetmap.de/routed-${m}/route/v1/driving/${loc.ll[0]},${loc.ll[1]};${c.ll[0]},${c.ll[1]}?overview=false`,15000),o=j.routes?.[0];if(o){c.secs=Math.round(o.duration);c.dist=o.distance;c.mode=m;c.at=Date.now();LS.put(k,c)}}
   const start=new Date(`${e.date}T${e.time}:00`).getTime(),go=start-((c.secs||0)+10*60)*1e3;out.push({...e,place:c,label,mins:Math.max(1,Math.round((c.secs||0)/60)),go})}
  catch(x){out.push({...e,err:String(x.message||x).slice(0,60)})}}
 tripCache=out;drawMine();return out}
let tripCache=[];
export async function tripRoute(id){const t=tripCache.find(x=>x.id==id);if(!t?.place?.ll)return;if(!map)await load();const p={id:'tp'+id,n:t.place.n,ll:t.place.ll,c:t.place.c||'event',t:{},d:loc.ll?dist(loc.ll,t.place.ll):0};mode=t.place.mode=='foot'?'foot':'car';await place(p);const r=await route(p);strip.say(`「${t.title}」${t.time} 在 ${t.place.n}。${t.label}約 ${t.mins} 分，${new Date(t.go).toTimeString().slice(0,5)} 出門剛好（多留 10 分鐘）。`,'yay')}
// ---------- 貼連結或截圖：阿照讀出裡面的店，標上地圖、存進「已儲存」 ----------
export async function addPins(items,src=''){if(!map)await load();if(!$('mpl'))listPane();strip.mount();items=(items||[]).filter(x=>x&&x.n).slice(0,15);if(!items.length)return;
 strip.say(`從${src||'你給的內容'}讀到 ${items.length} 個地點，正在找位置…`,'think');mapLog(`從${src||'貼上的內容'}讀到：${items.map(x=>x.n).join('、')}`);const got=[],miss=[];
 for(const it of items){try{let r=uniq(await search(`${it.n} ${it.addr||''}`.trim()));if(!r.length&&it.addr)r=uniq(await search(it.n));if(loc.ll){const near=r.filter(p=>dist(loc.ll,p.ll)<3e5);if(near.length)r=near}
  const base=x=>key(x).replace(/(門市|分店|總店|本店|店)$/,''),want=base(it.n),p=r.find(q=>{const b=base(q.n);return b&&want&&(b.includes(want)||want.includes(b))});if(p){p.src=src;got.push(p);if(!saved.some(x=>x.id==p.id))saved=[...saved,{id:p.id,n:p.n,ll:p.ll,c:p.c,t:p.t,src}].slice(-60)}else miss.push(it.n)}catch{miss.push(it.n)}}
 LS.put('saved2',saved);drawMine();lastQ='';showList(got);strip.quick();
 strip.say(got.length?`標好 ${got.length} 個，也存進「已儲存」了${miss.length?`；找不到：${miss.join('、')}`:''}。評分我正在查。`:`這些地點地圖上找不到：${miss.join('、')}。給我地址我再找一次。`,got.length?'yay':'sorry');
 mapLog(got.length?`標上地圖並存起來：${got.map(p=>p.n).join('、')}${miss.length?`（找不到：${miss.join('、')}）`:''}`:'地點都找不到');if(got.length)ratings(got)}
