// 地圖標記的分類：顏色分大類、圖示分小類（照 Google 地圖 2017 起的配色系統；2024 改版成「白底小圓頭針＋彩色圓圈」）。
// 外框照阿照的放大鏡（珍珠白玻璃圈＋金粉邊＋緞面彩色球），圖示是自己畫的圓角線條（24×24），跟桌面其他圖示同一種筆觸。
export const GLYPH={"food": "M7 3v8M5 3v5a2 2 0 004 0V3M7 11v10M17 3c-2 1-3 4-3 7h3v11", "breakfast": "M5 10a3.5 3.5 0 012-6.5h10A3.5 3.5 0 0119 10v10H5zM12 12.5a2.5 2.5 0 100 5 2.5 2.5 0 000-5", "cafe": "M4 9h12v5a5 5 0 01-5 5H9a5 5 0 01-5-5zM16 10h1.5a2.5 2.5 0 010 5H16M8 3c0 1.5 1.5 1.5 1.5 3M12 3c0 1.5 1.5 1.5 1.5 3", "tea": "M5 8h14M6.5 8l1.3 12a1.5 1.5 0 001.5 1.3h5.4a1.5 1.5 0 001.5-1.3L17.5 8M13 8l2.5-6M10 17h.01M13 15.5h.01M14 18.5h.01", "fast": "M4 11a8 6 0 0116 0zM3.5 14.5h17M5 17.5h14l-1 2.5H6z", "night": "M12 2v2M8.5 4h7M7.5 6c-2 4-2 8 0 12h9c2-4 2-8 0-12zM12 6v12M9 18l.5 3h5l.5-3", "bakery": "M5.5 12h13l-1.6 8.2a1 1 0 01-1 .8H8.1a1 1 0 01-1-.8zM5.5 12a6.5 5 0 0113 0M12 3.5v3", "bar": "M5 4h14l-7 8zM12 12v8M8 20h8", "conv": "M4 9l1.5-5h13L20 9M4 9a2.7 2.7 0 005.3 0 2.7 2.7 0 005.4 0 2.7 2.7 0 005.3 0M5 11v9h14v-9M10 20v-5h4v5", "market": "M3 4h2.5l2 11h10l2-8H6.5M9.5 19a1.2 1.2 0 100 2.4 1.2 1.2 0 000-2.4M16.5 19a1.2 1.2 0 100 2.4 1.2 1.2 0 000-2.4", "book": "M12 6c-2-1.5-5-2-8-1.5v14c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5v-14c-3-.5-6 0-8 1.5zM12 6v14", "mall": "M5 8h14l-1 12H6zM9 8V6a3 3 0 016 0v2", "beauty": "M9.5 3h5v4h-5zM8 7h8v13a1 1 0 01-1 1H9a1 1 0 01-1-1zM10.5 13h3", "clothes": "M8.5 3L3.5 6l2 4 3-1v12h7V9l3 1 2-4-5-3a3.5 3.5 0 01-7 0z", "metro": "M7 3h10a2 2 0 012 2v9a3 3 0 01-3 3H8a3 3 0 01-3-3V5a2 2 0 012-2zM5 10h14M9 13.5h.01M15 13.5h.01M8 17l-2 4M16 17l2 4", "bus": "M6 3h12a2 2 0 012 2v12H4V5a2 2 0 012-2zM4 12h16M7 17v3M17 17v3M8 14.5h.01M16 14.5h.01M8 7h8", "train": "M3 15h13a5 5 0 005-5c-3 0-7-4-12-4H3zM3 10h8M5 19h16", "bike": "M5.5 13.5a3.5 3.5 0 100 7 3.5 3.5 0 000-7zM18.5 13.5a3.5 3.5 0 100 7 3.5 3.5 0 000-7zM5.5 17l4-7h6l3 7M9 6h3M15.5 10L14 6h2", "park": "M5 3h14a2 2 0 012 2v14a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2zM10 17V7h3a3 3 0 010 6h-3", "gas": "M5 21V5a2 2 0 012-2h6a2 2 0 012 2v16M3 21h14M5 10h10M15 8l3 2v7a1.5 1.5 0 003 0V9l-3-3", "ev": "M13 2L5 13h6l-1 9 8-11h-6z", "hosp": "M5 3h14a2 2 0 012 2v14a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2zM12 7v10M7 12h10", "clinic": "M6 3v6a4 4 0 008 0V3M10 13v2a5 5 0 0010 0v-2M20 9a2 2 0 100 4 2 2 0 000-4", "pharm": "M10.5 3.5a5 5 0 017 7l-7 7a5 5 0 01-7-7zM7 10l7 7", "atm": "M3 6h18v12H3zM3 10h18M7 15h4", "post": "M3 6h18v12H3zM3 7l9 6 9-6", "wc": "M7 3.5a1.5 1.5 0 100 3 1.5 1.5 0 000-3zM17 3.5a1.5 1.5 0 100 3 1.5 1.5 0 000-3zM5 9h4v6H8v6H6v-6H5zM17 9l3 7h-6zM16 16v5M18 16v5M12 3v18", "hotel": "M3 6v14M3 16h18v4M21 16v-3a3 3 0 00-3-3h-7v6M7 9a1.8 1.8 0 100 3.6A1.8 1.8 0 007 9z", "green": "M12 22v-7M12 15c-4 0-7-2.5-7-6a7 7 0 0114 0c0 3.5-3 6-7 6zM9 22h6", "view": "M3 20l6-10 4 6 3-4 5 8zM17 3.5a2 2 0 100 4 2 2 0 000-4", "sight": "M4 8h3l2-3h6l2 3h3v11H4zM12 10a3.5 3.5 0 100 7 3.5 3.5 0 000-7", "cinema": "M4 10h16v10H4zM4 10l1.5-5 14 2.5-1 2.5M9 5.5l-1 4.5M14 6.5l-1 3.5", "museum": "M3 9l9-5 9 5zM5 9v9M9.5 9v9M14.5 9v9M19 9v9M3 20h18", "school": "M2 9l10-5 10 5-10 5zM6 11v5c3 2.5 9 2.5 12 0v-5M22 9v5", "gov": "M4 21V10h16v11M2 21h20M12 10V3l5 2-5 2M8 13.5v4M12 13.5v4M16 13.5v4", "temple": "M2 9c3 0 5-1 7-4h6c2 3 4 4 7 4M5 9v2h14V9M6 11v9M18 11v9M3 20h18M10 20v-5h4v5M12 2.5v2.5", "lib": "M4 4h4v16H4zM10 4h4v16h-4zM15.6 5.5l3.4-.9 3.1 14.5-3.4.9z", "home": "M3 11l9-8 9 8M5 9.5V20h5v-6h4v6h5V9.5", "saved": "M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z", "event": "M4 6h16v14H4zM4 10h16M8 3v4M16 3v4M8 14h3"};
// 大類：名稱、深色、亮色
export const FAM={"food": ["吃喝", "#f06a4a", "#ffb27a"], "shop": ["買東西", "#5f74ec", "#9db6ff"], "move": ["交通", "#2f9fe3", "#8fdcff"], "health": ["醫療", "#e2526f", "#ff9fb2"], "serve": ["生活服務", "#9364e3", "#d4b8ff"], "stay": ["住宿", "#de5c9c", "#ffb3d6"], "out": ["戶外", "#3eae6e", "#a8ecc0"], "fun": ["玩樂", "#1aa8a6", "#93ece6"], "civic": ["公共", "#7c74a8", "#c9c3e0"], "me": ["你的", "#c26be8", "#ffd98a"]};
// 小類：名稱、圖示、大類、找附近用的條件（Overpass）、沒有店名也要顯示
export const CAT={
 food:['餐廳','food','food',['amenity=restaurant']],
 breakfast:['早餐','breakfast','food',['amenity~"restaurant|fast_food|cafe"][cuisine~"breakfast"']],
 cafe:['咖啡','cafe','food',['amenity=cafe']],
 tea:['手搖飲','tea','food',['shop=beverages','cuisine~"bubble_tea|tea"']],
 fast:['速食小吃','fast','food',['amenity=fast_food','amenity=food_court']],
 night:['夜市','night','food',['amenity=marketplace']],
 bakery:['麵包甜點','bakery','food',['shop~"bakery|pastry|confectionery"','amenity=ice_cream']],
 bar:['酒吧','bar','food',['amenity~"bar|pub"']],
 conv:['便利商店','conv','shop',['shop=convenience']],
 market:['超市量販','market','shop',['shop~"supermarket|wholesale"']],
 book:['書店','book','shop',['shop=books']],
 mall:['百貨商場','mall','shop',['shop~"mall|department_store"']],
 beauty:['商店','beauty','shop',['shop~"chemist|cosmetics"']],
 clothes:['服飾','clothes','shop',['shop~"clothes|shoes"']],
 metro:['捷運','metro','move',['station=subway','railway=station][subway=yes']],
 bus:['公車站','bus','move',['highway=bus_stop'],1],
 train:['火車高鐵','train','move',['railway=station][train=yes','railway=station][station=train']],
 bike:['YouBike','bike','move',['amenity=bicycle_rental'],1],
 park:['停車場','park','move',['amenity=parking'],1],
 gas:['加油站','gas','move',['amenity=fuel']],
 ev:['充電站','ev','move',['amenity=charging_station'],1],
 hosp:['醫院','hosp','health',['amenity=hospital']],
 clinic:['診所','clinic','health',['amenity~"clinic|doctors|dentist"']],
 pharm:['藥局','pharm','health',['amenity=pharmacy','shop=chemist][dispensing=yes']],
 atm:['銀行ATM','atm','serve',['amenity~"bank|atm"'],1],
 post:['郵局','post','serve',['amenity=post_office']],
 wc:['廁所','wc','serve',['amenity=toilets'],1],
 hotel:['住宿','hotel','stay',['tourism~"hotel|hostel|guest_house|motel"']],
 green:['公園','green','out',['leisure=park']],
 view:['步道景觀','view','out',['tourism=viewpoint','highway=trailhead']],
 sight:['景點','sight','fun',['tourism~"attraction|zoo|theme_park"']],
 cinema:['電影院','cinema','fun',['amenity=cinema']],
 museum:['博物館','museum','fun',['tourism~"museum|gallery"']],
 school:['學校','school','civic',['amenity~"school|university|college"']],
 gov:['政府機關','gov','civic',['amenity~"townhall|police|courthouse"','office=government']],
 temple:['廟宇','temple','civic',['amenity=place_of_worship']],
 lib:['圖書館','lib','civic',['amenity=library']],
 home:['家','home','me',[]],saved:['已儲存','saved','me',[]],event:['行程','event','me',[]],pin:['地點','saved','civic',[]]};
// 地圖上方的分類按鈕（照常用排）
export const CHIPS=['food','cafe','tea','breakfast','conv','market','metro','bus','bike','park','gas','ev','clinic','pharm','hosp','atm','post','wc','green','sight','hotel','cinema'];
// OSM 標籤 → 小類
export function kindOf(t){t=t||{};const a=t.amenity||'',s=t.shop||'',c=t.cuisine||'',tr=t.tourism||'';
 if(a=='cafe')return /breakfast/.test(c)?'breakfast':'cafe';if(s=='beverages'||/bubble_tea/.test(c))return'tea';
 if(/breakfast/.test(c))return'breakfast';if(a=='restaurant')return'food';if(a=='fast_food'||a=='food_court')return'fast';if(a=='marketplace')return'night';
 if(/bakery|pastry|confectionery/.test(s)||a=='ice_cream')return'bakery';if(/^(bar|pub|nightclub)$/.test(a))return'bar';
 if(s=='convenience')return'conv';if(/supermarket|wholesale|grocery/.test(s))return'market';if(s=='books')return'book';if(/mall|department_store/.test(s))return'mall';
 if(s=='chemist'&&t.dispensing=='yes')return'pharm';if(/clothes|shoes/.test(s))return'clothes';
 if(t.station=='subway'||t.subway=='yes')return'metro';if(t.railway=='station'||t.railway=='halt')return'train';
 if(t.highway=='bus_stop')return'bus';if(a=='bicycle_rental')return'bike';
 if(a=='parking'||a=='parking_entrance')return'park';if(a=='fuel')return'gas';if(a=='charging_station')return'ev';
 if(a=='hospital')return'hosp';if(/clinic|doctors|dentist/.test(a))return'clinic';if(a=='pharmacy')return'pharm';
 if(a=='bank'||a=='atm')return'atm';if(a=='post_office')return'post';if(a=='toilets')return'wc';
 if(/hotel|hostel|guest_house|motel/.test(tr))return'hotel';if(t.leisure=='park'||t.leisure=='garden')return'green';
 if(tr=='viewpoint'||t.highway=='trailhead')return'view';if(/museum|gallery/.test(tr))return'museum';if(/attraction|zoo|theme_park/.test(tr))return'sight';
 if(a=='cinema'||a=='theatre')return'cinema';if(/school|university|college|kindergarten/.test(a))return'school';if(/townhall|police|courthouse|fire_station/.test(a)||t.office=='government')return'gov';
 if(a=='place_of_worship')return'temple';if(a=='library')return'lib';if(s)return'beauty';return'pin'}
// 地圖底圖（OpenMapTiles 的 poi 圖層）上的店家 → 小類
export const TILE={restaurant:'food',fast_food:'fast',cafe:'cafe',bar:'bar',beer:'bar',ice_cream:'bakery',bakery:'bakery',confectionery:'bakery',grocery:'market',supermarket:'market',convenience:'conv',clothing_store:'clothes',books:'book',library:'lib',bus:'bus',bicycle_rental:'bike',parking:'park',fuel:'gas',hospital:'hosp',doctors:'clinic',dentist:'clinic',pharmacy:'pharm',bank:'atm',atm:'atm',post:'post',toilets:'wc',lodging:'hotel',park:'green',garden:'green',attraction:'sight',zoo:'sight',theatre:'cinema',cinema:'cinema',museum:'museum',art_gallery:'museum',school:'school',college:'school',town_hall:'gov',police:'gov',place_of_worship:'temple'};
export function kindOfTile(cls,sub){if(sub=='subway')return'metro';if(sub=='beverages')return'tea';if(cls=='railway')return sub=='subway'?'metro':'train';return TILE[sub]||TILE[cls]||null}
export const TILEKINDS=Object.keys(CAT);
export const fam=k=>CAT[k]?.[2]||'civic',color=k=>FAM[fam(k)][1],light=k=>FAM[fam(k)][2];
// 阿照風格的標記圖：外圈玻璃＋金粉邊、裡面緞面彩色球、白色線條圖示、左上反光（每顆自己帶漸層，避免共用定義在別的畫面裡找不到）
let oid=0;export function orb(k,off,tail=true){const u='z'+(++oid).toString(36),f=off?'off':fam(k),[,b,a]=off?[0,'#a9a3bd','#e4e0ee']:FAM[f];return`<svg class="zorb" viewBox="0 0 46 ${tail?55:46}" aria-hidden="true"><defs><linearGradient id="${u}r" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffe2b0"/><stop offset=".5" stop-color="#ffc9dc"/><stop offset="1" stop-color="#c9b6ff"/></linearGradient><radialGradient id="${u}g" cx="40%" cy="35%" r="70%"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#f1ebff"/></radialGradient><radialGradient id="${u}s" cx="35%" cy="30%" r="75%"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset=".25" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></radialGradient></defs>${tail?`<ellipse cx="23" cy="52" rx="8" ry="2.2" fill="${b}" opacity=".28"/><path d="M23 50c-2.5-3.5-5-5.6-5-5.6h10s-2.5 2.1-5 5.6z" fill="url(#${u}g)"/>`:''}<circle cx="23" cy="23" r="20" fill="url(#${u}g)" stroke="url(#${u}r)" stroke-width="2.4"/><circle cx="23" cy="23" r="15.2" fill="url(#${u}s)"/><g transform="translate(13.6 13.6) scale(.78)" fill="none" stroke="#fff" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="${GLYPH[CAT[k]?.[1]]||GLYPH.saved}"/></g><ellipse cx="16.5" cy="13.5" rx="5" ry="2.6" transform="rotate(-35 16.5 13.5)" fill="#fff" opacity=".55"/></svg>`}
// 連鎖便利商店：標記旁直接寫是哪一家（只寫名字，不用商標圖案）
export function chain(t){t=t||{};const b=[t.brand,t['brand:zh'],t.name,t['name:en']].filter(Boolean).join(' ');return /7-?eleven|7-11|統一超商/i.test(b)?'7-ELEVEN':/全家|familymart/i.test(b)?'全家':/萊爾富|hi-?life/i.test(b)?'萊爾富':/OK ?mart|OK超商/i.test(b)?'OK':/美廉社|simple ?mart/i.test(b)?'美廉社':''}
// 營業時間（OSM 寫法，例如 "Mo-Fr 07:00-22:00; Sa,Su 08:00-21:00"、"24/7"）→ 現在有沒有開；看不懂就回「不知道」
const DAY=['Su','Mo','Tu','We','Th','Fr','Sa'];
export function openNow(s,now=new Date()){s=String(s||'').trim();if(!s)return{known:false};if(/^24\/7$/.test(s))return{known:true,open:true,h24:true};
 const d=now.getDay(),y=(d+6)%7,m=now.getHours()*60+now.getMinutes();let hit=null,late=false,h24=false;
 const dayOn=(days,k)=>{if(!days)return true;let on=false;for(const r of days.split(',')){if(!r||r=='PH')continue;const[a,b]=r.split('-'),i=DAY.indexOf(a),j=b?DAY.indexOf(b):i;if(i<0||j<0)continue;for(let x=i;;x=(x+1)%7){if(x==k)on=true;if(x==j)break}}return on};
 for(const part of s.split(/\s*;\s*/)){const mm=part.match(/^((?:(?:Mo|Tu|We|Th|Fr|Sa|Su|PH)(?:-(?:Mo|Tu|We|Th|Fr|Sa|Su))?,?)+)?\s*(.*)$/);if(!mm)continue;const days=mm[1],times=mm[2].trim();
  const today=dayOn(days,d),yest=dayOn(days,y);if(!today&&!yest)continue;
  if(/^(off|closed)$/i.test(times)){if(today)hit=false;continue}
  const R=[...times.matchAll(/(\d{1,2}):(\d{2})\s*-\s*(\d{1,2}):(\d{2})/g)];if(!R.length){if(!times&&today)hit=true;continue}
  let any=false;for(const r of R){const a=+r[1]*60+ +r[2];let b=+r[3]*60+ +r[4];if(a==0&&b>=1440&&today)h24=true;if(b<=a)b+=1440;if(today&&m>=a&&m<b)any=true;if(yest&&b>1440&&m+1440<b)late=true}
  if(today)hit=any}
 return hit==null&&!late?{known:false}:{known:true,open:!!hit||late,h24}}
