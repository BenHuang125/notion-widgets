// Google 地圖的店家資料：阿照用 Ben 自己的 Chrome 打開 Google 地圖，照抄下面兩段固定的小程式讀資料，
// 這裡把讀回來的文字整理成清單（店名、星等、評論數、價位、分類、地址、營業中、有沒有訂位、座標）。
// 兩段小程式是固定的：bin/guard-web.js 只放行一字不差的這兩段，阿照不能在網頁上跑別的程式。
export const GEO=`await new Promise(ok=>{const t=setTimeout(()=>ok({err:'timeout'}),9000);navigator.geolocation.getCurrentPosition(p=>{clearTimeout(t);ok({lat:p.coords.latitude,lng:p.coords.longitude,acc:Math.round(p.coords.accuracy)})},e=>{clearTimeout(t);ok({err:e.code})},{enableHighAccuracy:true,timeout:8000,maximumAge:300000})})`;
export const LIST=`[...document.querySelectorAll('div[role=feed] > div')].map(d=>{const a=d.querySelector('a[href*="/maps/place/"]');if(!a)return null;return{n:a.getAttribute('aria-label'),h:a.href.split('?')[0],L:d.innerText.split('\\n').map(s=>s.trim()).filter(Boolean).slice(0,14)}}).filter(Boolean).slice(0,20)`;
export const SCRIPTS=[GEO,LIST];
const PLACE='https://www.google.com/maps';
export const searchUrl=(q,ll)=>`${PLACE}/search/${encodeURIComponent(String(q).trim())}/${ll?`@${(+ll[1]).toFixed(6)},${(+ll[0]).toFixed(6)},15z`:''}?hl=zh-TW`;
// Google 的分類字 → 地圖上用的圖示分類
const KIND=[[/咖啡/,'cafe'],[/早午餐|早餐/,'breakfast'],[/飲料|手搖|茶飲|珍珠/,'tea'],[/麵包|甜點|蛋糕|冰品|冰店|烘焙|點心/,'bakery'],[/酒吧|酒館|居酒屋/,'bar'],[/速食|小吃|便當|麵店|快餐/,'fast'],[/夜市/,'night'],
 [/便利商店/,'conv'],[/超市|量販|超級市場/,'market'],[/書店/,'book'],[/百貨|購物中心|商場/,'mall'],[/服飾|服裝|鞋/,'clothes'],[/捷運/,'metro'],[/公車/,'bus'],[/火車|高鐵/,'train'],[/停車/,'park'],[/加油/,'gas'],[/充電/,'ev'],[/醫院/,'hosp'],[/診所|牙醫|醫師/,'clinic'],
 [/餐|菜|料理|火鍋|燒肉|燒烤|拉麵|壽司|牛排|食堂|小館|義式|美式|泰式|韓式|日式|素食|麵|飯|鍋|廚/,'food']];
export const kindOfCat=s=>(KIND.find(([r])=>r.test(s||''))||[0,'pin'])[1];
const num=s=>+String(s).replace(/[,，]/g,'');
// 一張卡片的幾行字 → 一筆店家
export function parseCard(x){if(!x||!x.n)return null;const m=String(x.h||'').match(/!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/);if(!m)return null;
 const L=(x.L||[]).map(String),p={n:String(x.n).trim(),ll:[+m[2],+m[1]],url:String(x.h).split('?')[0],rating:0,count:0,price:'',cat:'',addr:'',open:null,status:'',book:false,order:false,tags:[]};
 for(const s of L){let r;
  if(!p.rating&&(r=s.match(/^(\d\.\d)\s*[（(]([\d,，]+)[)）]/))){p.rating=+r[1];p.count=num(r[2]);const pr=s.split('·').slice(1).join('·').trim();if(pr)p.price=pr;continue}
  if(!p.rating&&/^無評論/.test(s)){const pr=s.split('·').slice(1).join('·').trim();if(pr)p.price=pr;continue}
  if(/^(營業中|已打烊|即將打烊|即將開始營業|24 小時營業|暫停營業|永久停業)/.test(s)){p.status=s.replace(/\s+/g,' ');p.open=/^(營業中|即將打烊|24 小時營業)/.test(s);continue}
  if(s=='訂位'){p.book=true;continue}if(s=='線上點餐'){p.order=true;continue}
  if(/^(內用|外帶|外送|無外送服務|路邊取貨|免下車|·)$/.test(s)){if(s!='·')p.tags.push(s);continue}
  if(!p.cat&&s!=p.n&&s.includes('·')){const parts=s.split('·').map(t=>t.trim()).filter(Boolean);p.cat=parts[0]||'';p.addr=parts.slice(1).join(' ')||'';continue}}
 p.kind=kindOfCat(p.cat||p.n);return p}
// 價位的大概數字（排序用）：$1-200 → 100；超過 $2,000 → 2500
export function priceNum(s){const v=String(s||'').replace(/[,，]/g,'').match(/\d+/g);if(!v)return 0;if(/超過/.test(s))return+v[0]*1.25;return v.length>1?(+v[0]+ +v[1])/2:+v[0]}
// 阿照回的文字 → {geo, items}：容忍前後多講話、或整段被包成字串
export function parseReply(t){const s=String(t||'');const i=s.indexOf('{'),j=s.lastIndexOf('}');if(i<0||j<i)return null;let o;try{o=JSON.parse(s.slice(i,j+1))}catch{return null}
 let items=o.items;if(typeof items=='string')try{items=JSON.parse(items)}catch{items=[]}let geo=o.geo;if(typeof geo=='string')try{geo=JSON.parse(geo)}catch{geo=null}
 const L=(Array.isArray(items)?items:[]).map(parseCard).filter(Boolean),seen=new Set();
 return{geo:geo&&isFinite(geo.lat)&&isFinite(geo.lng)?{ll:[+geo.lng,+geo.lat],acc:+geo.acc||50}:null,geoErr:geo&&geo.err!=null?String(geo.err):'',items:L.filter(p=>{const k=p.n+p.ll.join();if(seen.has(k))return false;seen.add(k);return true})}}
// 給阿照的固定步驟（只用瀏覽器工具）
const fence=s=>'\n```js\n'+s+'\n```\n';
export function searchTask(q,ll){return`你現在只能用瀏覽器工具，照下面的步驟做，不要做別的事，不要點任何按鈕：
1. 用 tabs_context_mcp（createIfEmpty: true）拿一個分頁，記住它的 tabId，後面都用這個分頁。
${ll?`2. （不用拿位置）\n3. 用 navigate 打開：${searchUrl(q,ll)}`:`2. 用 navigate 打開 https://www.google.com/maps?hl=zh-TW ，然後用 javascript_tool 一字不改地執行下面這段（照抄，不要改任何字）：${fence(GEO)}   記下結果，叫它 GEO。
3. 如果 GEO 有 lat 和 lng：用 navigate 打開 ${PLACE}/search/${encodeURIComponent(q)}/@{lat},{lng},15z?hl=zh-TW （把 {lat}、{lng} 換成 GEO 的數字）；GEO 是 err 的話就打開 ${searchUrl(q)}`}
4. 用 computer 的 wait 等 3 秒。
5. 用 javascript_tool 一字不改地執行下面這段（照抄）：${fence(LIST)}   結果叫它 ITEMS。如果 ITEMS 是空的，再等 3 秒重跑一次這段。
6. 最後只回一行 JSON，不要任何其他字：{"geo":GEO,"items":ITEMS}。GEO 原樣貼上（就算是 {"err":1} 也照貼；第 2 步沒做才寫 null）；ITEMS 原樣貼上，不要刪改、不要翻譯。`}
// 只拿位置
export function geoTask(){return`你現在只能用瀏覽器工具，照步驟做，不要做別的事：
1. 用 tabs_context_mcp（createIfEmpty: true）拿一個分頁。
2. 用 navigate 打開 https://www.google.com/maps?hl=zh-TW
3. 用 javascript_tool 一字不改地執行（照抄）：${fence(GEO)}
4. 只回一行 JSON：{"geo":第 3 步的結果,"items":[]}`}
// 訂位：打開店家頁、按「訂位」、填好，停在送出前
export function bookTask(p,b){return`你現在只能用瀏覽器工具。Ben 剛剛按了「幫我填訂位」，這 10 分鐘內你可以在訂位頁打字填表。規則：
- 絕對不要按最後的「送出／確認訂位／完成／付款／預付訂金」那顆按鈕，填到最後一步前就停，送出由 Ben 自己按。
- 看到要輸入信用卡、付訂金、登入密碼、驗證碼：馬上停，回報。
- 只填下面給的資料，不要編造。
步驟：
1. 用 tabs_context_mcp（createIfEmpty: true）拿分頁，用 navigate 打開：${p.url}?hl=zh-TW
2. 用 find 找「訂位」按鈕並點它；如果開了新分頁，用 tabs_context_mcp 找到它切過去。
3. 在訂位頁選：日期 ${b.date}、時間 ${b.time}、人數 ${b.people} 位。這個時間沒有位子就選最接近的時段，回報你選了哪個。
4. 需要聯絡資料就填：姓名 ${b.name}，電話 ${b.phone}${b.note?`，備註 ${b.note}`:''}。
5. 停在送出前。最後只回一行 JSON：{"ok":true 或 false,"at":"實際選到的日期 時間","site":"訂位網站名稱","stop":"停在哪一步、還差什麼（一句話）"}`}
