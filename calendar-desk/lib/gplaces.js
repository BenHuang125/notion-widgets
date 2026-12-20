// Google 地圖的店家資料：阿照用 Ben 自己的 Chrome 打開 Google 地圖，照抄下面兩段固定的小程式讀資料，
// 這裡把讀回來的文字整理成清單（店名、星等、評論數、價位、分類、地址、營業中、有沒有訂位、座標）。
// 兩段小程式是固定的：bin/guard-web.js 只放行一字不差的這兩段，阿照不能在網頁上跑別的程式。
export const GEO=`await new Promise(ok=>{const t=setTimeout(()=>ok({err:'timeout'}),9000);navigator.geolocation.getCurrentPosition(p=>{clearTimeout(t);ok({lat:p.coords.latitude,lng:p.coords.longitude,acc:Math.round(p.coords.accuracy)})},e=>{clearTimeout(t);ok({err:e.code})},{enableHighAccuracy:true,timeout:8000,maximumAge:300000})})`;
export const LIST=`[...document.querySelectorAll('div[role=feed] > div')].map(d=>{const a=d.querySelector('a[href*="/maps/place/"]');if(!a)return null;const im=d.querySelector('img[src*="googleusercontent"]');return{n:a.getAttribute('aria-label'),h:a.href.split('?')[0],im:im?im.src.split('?')[0]:'',L:d.innerText.split('\\n').map(s=>s.trim()).filter(Boolean).slice(0,14)}}).filter(Boolean).slice(0,20)`;
export const SCROLL=`(()=>{const f=document.querySelector('div[role=feed]');if(!f)return 0;f.scrollTop=f.scrollHeight;return f.children.length})()`;
export const PHOTOS=`[...document.querySelectorAll('img[src*="googleusercontent.com"]')].filter(i=>i.width>=180).map(i=>i.src.split('?')[0].replace(/=w[0-9]+-h[0-9]+.*$/,'=w800-h520-k-no')).slice(0,6)`;
export const SCRIPTS=[GEO,LIST,SCROLL,PHOTOS];
const PLACE='https://www.google.com/maps';
export const searchUrl=(q,ll)=>`${PLACE}/search/${encodeURIComponent(String(q).trim())}/${ll?`@${(+ll[1]).toFixed(6)},${(+ll[0]).toFixed(6)},15z`:''}?hl=zh-TW`;
// Google 的分類字 → 地圖上用的圖示分類
const KIND=[[/咖啡/,'cafe'],[/早午餐|早餐/,'breakfast'],[/飲料|手搖|茶飲|珍珠/,'tea'],[/麵包|甜點|蛋糕|冰品|冰店|烘焙|點心/,'bakery'],[/酒吧|酒館|居酒屋/,'bar'],[/速食|小吃|便當|麵店|快餐/,'fast'],[/夜市/,'night'],
 [/便利商店/,'conv'],[/超市|量販|超級市場/,'market'],[/書店/,'book'],[/百貨|購物中心|商場/,'mall'],[/服飾|服裝|鞋/,'clothes'],[/捷運/,'metro'],[/公車/,'bus'],[/火車|高鐵/,'train'],[/停車/,'park'],[/加油/,'gas'],[/充電/,'ev'],[/醫院/,'hosp'],[/診所|牙醫|醫師/,'clinic'],
 [/餐|菜|料理|火鍋|燒肉|燒烤|拉麵|壽司|牛排|食堂|小館|義式|美式|泰式|韓式|日式|素食|麵|飯|鍋|廚/,'food']];
// 書桌上的分類（一次找所有種類後自動分好）
const BUCKET=[[/義|意大利|披薩|pizza|pasta/i,'義式'],[/日本|日式|壽司|拉麵|居酒屋|丼|燒鳥|割烹/,'日式'],[/韓/,'韓式'],[/泰|越南|南洋|印度|馬來|新加坡|印尼/,'南洋異國'],[/美式|漢堡|西式|法式|法國|西班牙|牛排|餐酒館|bistro|墨西哥|德/i,'西式'],
 [/早午餐|早餐|鬆餅/,'早午餐'],[/咖啡|甜點|蛋糕|冰|烘焙|麵包|茶館|下午茶/,'咖啡甜點'],[/火鍋|燒肉|燒烤|鍋/,'火鍋燒肉'],[/酒吧|酒館|bar/i,'酒吧'],[/小吃|小菜|麵店|便當|滷|夜市|臭豆腐|蚵仔/,'小吃'],[/中|台|川|粵|港|上海|江浙|湘|素食|海鮮|飯館|餐館/,'中式台菜']];
export const bucketOf=(cat,n='')=>(BUCKET.find(([r])=>r.test(cat||''))||BUCKET.find(([r])=>r.test(n||''))||[0,/餐/.test(cat||'')?'餐廳':'其他'])[1];
export const kindOfCat=s=>(KIND.find(([r])=>r.test(s||''))||[0,'pin'])[1];
const num=s=>+String(s).replace(/[,，]/g,'');
// 一張卡片的幾行字 → 一筆店家
export function parseCard(x){if(!x||!x.n)return null;const m=String(x.h||'').match(/!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/);if(!m)return null;
 const L=(x.L||[]).map(String),p={n:String(x.n).trim(),ll:[+m[2],+m[1]],url:String(x.h).split('?')[0],rating:0,count:0,price:'',cat:'',addr:'',open:null,status:'',book:false,order:false,tags:[],img:/^https:\/\/lh[0-9]\.googleusercontent\.com\//.test(x.im||'')?String(x.im).replace(/=w[0-9]+-h[0-9]+.*$/,'=w400-h300-k-no'):''};
 for(const s of L){let r;
  if(!p.rating&&(r=s.match(/^(\d\.\d)\s*[（(]([\d,，]+)[)）]/))){p.rating=+r[1];p.count=num(r[2]);const pr=s.split('·').slice(1).join('·').trim();if(pr)p.price=pr;continue}
  if(!p.rating&&/^無評論/.test(s)){const pr=s.split('·').slice(1).join('·').trim();if(pr)p.price=pr;continue}
  if(/^(營業中|已打烊|即將打烊|即將開始營業|24 小時營業|暫停營業|永久停業)/.test(s)){p.status=s.replace(/\s+/g,' ');p.open=/^(營業中|即將打烊|24 小時營業)/.test(s);continue}
  if(s=='訂位'){p.book=true;continue}if(s=='線上點餐'){p.order=true;continue}
  if(/^(內用|外帶|外送|無外送服務|路邊取貨|免下車|·)$/.test(s)){if(s!='·')p.tags.push(s);continue}
  if(!p.cat&&s!=p.n&&s.includes('·')){const parts=s.split('·').map(t=>t.trim()).filter(Boolean);p.cat=parts[0]||'';p.addr=parts.slice(1).join(' ')||'';continue}}
 p.kind=kindOfCat(p.cat||p.n);p.bucket=bucketOf(p.cat,p.n);return p}
// 價位的大概數字（排序用）：$1-200 → 100；超過 $2,000 → 2500
export function priceNum(s){const v=String(s||'').replace(/[,，]/g,'').match(/\d+/g);if(!v)return 0;if(/超過/.test(s))return+v[0]*1.25;return v.length>1?(+v[0]+ +v[1])/2:+v[0]}
// 阿照回的文字 → {geo, items}：容忍前後多講話、或整段被包成字串
export function parseReply(t){const s=String(t||'');const i=s.indexOf('{'),j=s.lastIndexOf('}');if(i<0||j<i)return null;let o;try{o=JSON.parse(s.slice(i,j+1))}catch{return null}
 let items=o.items;if(typeof items=='string')try{items=JSON.parse(items)}catch{items=[]}let geo=o.geo;if(typeof geo=='string')try{geo=JSON.parse(geo)}catch{geo=null}
 const L=(Array.isArray(items)?items:[]).map(parseCard).filter(Boolean),seen=new Set();
 return{geo:geo&&isFinite(geo.lat)&&isFinite(geo.lng)?{ll:[+geo.lng,+geo.lat],acc:+geo.acc||50}:null,geoErr:geo&&geo.err!=null?String(geo.err):'',items:L.filter(p=>{const k=p.n+p.ll.join();if(seen.has(k))return false;seen.add(k);return true})}}

// 從工具的原始回傳拿資料（不靠阿照轉述）：javascript_tool 的回傳是 JSON，後面可能接「Tab Context」等說明
const SQ=s=>String(s||'').replace(/\s+/g,'').replace(/;+$/,'');
export function rawJSON(out){const s=String(out||'');const k=s.search(/\n\s*\n\s*Tab Context|\nTab Context/);const body=(k>0?s.slice(0,k):s).trim();try{return JSON.parse(body)}catch{}
 const i=body.search(/[\[{]/);if(i<0)return null;const open=body[i],close=open=='['?']':'}';const j=body.lastIndexOf(close);try{return JSON.parse(body.slice(i,j+1))}catch{return null}}
export function collector(){const st={geo:null,geoErr:'',raw:[]};return{st,
 on(name,input,out,err){if(name!='javascript_tool'||err)return;const t=SQ(input.text);const v=rawJSON(out);if(t==SQ(GEO)&&v){if(isFinite(v.lat)&&isFinite(v.lng))st.geo={ll:[+v.lng,+v.lat],acc:+v.acc||50};else if(v.err!=null)st.geoErr=String(v.err)}
  if(t==SQ(LIST)&&Array.isArray(v))st.raw.push(...v)},
 result(){const seen=new Set();const items=st.raw.map(parseCard).filter(Boolean).filter(p=>{const k=p.n+p.ll.join();if(seen.has(k))return false;seen.add(k);return true});return{geo:st.geo,geoErr:st.geoErr,items}}}}
// 給阿照的固定步驟（只用瀏覽器工具）
const fence=s=>'\n```js\n'+s+'\n```\n';
export function searchTask(q,ll){return`你現在只能用瀏覽器工具，照下面的步驟做，不要做別的事，不要點任何按鈕：
1. 用 tabs_context_mcp（createIfEmpty: true）拿一個分頁，記住它的 tabId，後面都用這個分頁。
${ll?`2. （不用拿位置）\n3. 用 navigate 打開：${searchUrl(q,ll)}`:`2. 用 navigate 打開 https://www.google.com/maps?hl=zh-TW ，然後用 javascript_tool 一字不改地執行下面這段（照抄，不要改任何字）：${fence(GEO)}   記下結果，叫它 GEO。
3. 如果 GEO 有 lat 和 lng：用 navigate 打開 ${PLACE}/search/${encodeURIComponent(q)}/@{lat},{lng},15z?hl=zh-TW （把 {lat}、{lng} 換成 GEO 的數字）；GEO 是 err 的話就打開 ${searchUrl(q)}`}
4. 用 computer 的 wait 等 3 秒。
5. 用 javascript_tool 一字不改地執行下面這段（照抄）：${fence(LIST)}   結果叫它 ITEMS。如果 ITEMS 是空的，再等 3 秒重跑一次這段。
6. 最後只回一行 JSON，不要任何其他字：{"geo":GEO,"items":ITEMS}。GEO 原樣貼上（就算是 {"err":1} 也照貼；第 2 步沒做才寫 null）；ITEMS 原樣貼上，不要刪改、不要翻譯。`}
// 一次找好幾種（例如「美食」＋「咖啡甜點」），結果合在一起
export function multiTask(qs,ll){const nav=q=>ll?searchUrl(q,ll):`${PLACE}/search/${encodeURIComponent(q)}/@{lat},{lng},15z?hl=zh-TW`;
 return`你現在只能用瀏覽器工具，照下面的步驟做，不要做別的事，不要點任何按鈕：
1. 用 tabs_context_mcp（createIfEmpty: true）拿一個分頁，記住它的 tabId，後面都用這個分頁。
${ll?'2. （不用拿位置）':`2. 用 navigate 打開 https://www.google.com/maps?hl=zh-TW ，用 javascript_tool 一字不改地執行：${fence(GEO)}   結果叫 GEO。GEO 有 lat、lng 就把下面網址裡的 {lat}、{lng} 換成數字；GEO 是 err 就把網址裡的「/@{lat},{lng},15z」整段拿掉。`}
3. 下面每一個網址都照做一次：用 navigate 打開 → 用 computer 的 wait 等 3 秒 → 用 javascript_tool 一字不改地執行${fence(SCROLL)}→ 等 2 秒 → 用 javascript_tool 一字不改地執行${fence(LIST)}   把結果收起來（空的就再等 3 秒重跑一次 LIST）。
${qs.map((q,i)=>`   網址 ${i+1}：${nav(q)}`).join('\n')}
4. 全部做完後只回兩個字：好了。（結果我會直接從工具拿，你不用貼出來。）`}
// 一間店的細節：打開店家頁，讀文字、拿照片，整理成書桌要的格式（評論重點用自己的話寫）
export function detailTask(p){return`你現在只能用瀏覽器工具，照步驟做，不要點訂位、不要填任何東西：
1. 用 tabs_context_mcp（createIfEmpty: true）拿分頁，用 navigate 打開：${p.url}?hl=zh-TW
2. 用 computer 的 wait 等 3 秒，用 get_page_text 讀整頁文字。
3. 用 javascript_tool 一字不改地執行${fence(PHOTOS)}   結果叫 PHOTOS。
4. 只回一行 JSON，不要其他字，繁體中文，查不到的欄位寫空字串或空陣列，不要猜：
{"addr":"地址","phone":"電話","hours":"營業時間（一行，例如 平日 12:00–15:20、17:30–21:20｜假日 11:30–21:20）","notice":"店家最近的公告重點（例如店休、包場），沒有就空字串","good":"大家稱讚什麼（一句，用你自己的話）","bad":"要注意什麼（一句，用你自己的話）","dishes":["熱門菜最多 4 個"],"tags":["內用、外帶、外送這類服務"],"site":"官網網址","photos":PHOTOS}`}
// 只拿位置
export function geoTask(){return`你現在只能用瀏覽器工具，照步驟做，不要做別的事：
1. 用 tabs_context_mcp（createIfEmpty: true）拿一個分頁。
2. 用 navigate 打開 https://www.google.com/maps?hl=zh-TW
3. 用 javascript_tool 一字不改地執行（照抄）：${fence(GEO)}
4. 只回一行 JSON：{"geo":第 3 步的結果,"items":[]}`}
// 訂位：打開店家頁、按「訂位」、填好 → 先回報 READY 讓書桌跳出確認卡 → 等 Ben 在書桌按「確認送出」（confirm.json）→ 才送出
export function bookTask(p,b,confirmPath){return`你現在只能用瀏覽器工具和讀一個確認檔。Ben 剛剛在書桌按了「幫我訂」。規則：
- 看到要輸入信用卡、付訂金、預付、登入密碼、驗證碼、我不是機器人：馬上停，最後回報，不要繼續。
- 只填下面給的資料，不要編造。
步驟：
1. 用 tabs_context_mcp（createIfEmpty: true）拿分頁，用 navigate 打開：${p.url}?hl=zh-TW
2. 用 find 找「訂位」或「預約」按鈕並點它；開了新分頁就用 tabs_context_mcp 找到它切過去。
3. 選：日期 ${b.date}、時間 ${b.time}、人數 ${b.people} 位。這個時段沒位子就選最接近的，記下實際選的。
4. 需要聯絡資料就填：姓名 ${b.name}，電話 ${b.phone}${b.note?`，備註 ${b.note}`:''}。
5. 停在最後「送出／確認訂位」按鈕前（還不要按）。先只說一行，開頭一定是 READY，後面接 JSON：
READY {"at":"實際選到的日期 時間","people":人數,"site":"訂位網站名稱","notes":"訂位頁上的注意事項（用餐限時、取消規定、要不要訂金，照頁面寫，最多兩句）","fee":true 或 false（要不要付錢或訂金）}
6. 如果 fee 是 true：不要送出，直接回最後的 JSON，ok 寫 false、stop 寫「要付訂金」。
7. 否則每 5 秒用 Read 讀這個檔：${confirmPath} 。內容有 "go":true 才按送出；有 "go":false 就停。最多等 5 分鐘（用 computer 的 wait 等）。
8. 按了送出後等 4 秒，用 get_page_text 讀完成頁。最後只回一行 JSON：{"ok":true 或 false,"at":"日期 時間","people":人數,"site":"網站","code":"訂位編號（有的話）","stop":"沒成功的話停在哪、為什麼"}`}
