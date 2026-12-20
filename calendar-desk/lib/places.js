// 店家資料：直接跟 Google 地點資料（Places API 新版）要，1～2 秒回來，不開任何視窗。
// 金鑰只存在這台 Mac：~/Library/Application Support/CalendarDesk/maps-key（不進 GitHub）。
// 目前用的是 Google 的「試用金鑰」：每天 100 次、免費、用完會停到隔天，不會扣錢；它不給使用者上傳的照片和評論。
import * as mac from './mac.js';
import {bucketOf,kindOfCat} from './gplaces.js';
const D='~/Library/Application Support/CalendarDesk';
let KEY=null;
export async function key(){if(KEY)return KEY;const h=await mac.homeDir();
 // 第一次：Claude 把金鑰放在桌面的隱藏檔，這裡搬進資料夾、再把桌面那份刪掉
 const tmp=h+'/Desktop/.calendar-desk-mapkey',kf=h+'/Library/Application Support/CalendarDesk/maps-key';
 try{if(await mac.exists(tmp)){const k=String(await mac.readText(tmp)).trim();if(/^AIza[\w-]{30,}$/.test(k)){await mac.run('/bin/sh',['-c','umask 077; cat > "$1"','sh',kf],k);await mac.run('/bin/rm',['-f',tmp])}}}catch{}
 try{const k=String(await mac.readText(kf)).trim();if(/^AIza[\w-]{30,}$/.test(k))KEY=k}catch{}
 return KEY}
// 每天用了幾次（試用金鑰一天 100 次）
const LS={get:k=>{try{return JSON.parse(localStorage.getItem(k))}catch{return null}},put:(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}}};
const today=()=>new Date().toISOString().slice(0,10);
// 每天上限：每一種都控制在 Google 每月免費額度以內（每月約 900 次，免費是 1,000 次；地圖打開每月免費 10,000 次）
export const CAP={search:30,place:30,photo:30,map:300};
const U=()=>{const u=LS.get('gpUse2');return u?.d==today()?u:{d:today()}};
export const used=(k='search')=>U()[k]||0;
export const left=k=>CAP[k]-used(k);
export function take(k){const u=U();if((u[k]||0)>=CAP[k])throw Object.assign(new Error('今天的免費次數用完了，明天會自動恢復'),{code:'quota'});u[k]=(u[k]||0)+1;LS.put('gpUse2',u)}
const BASE=['id','displayName','location','rating','userRatingCount','priceRange','priceLevel','primaryTypeDisplayName','types','shortFormattedAddress','formattedAddress','currentOpeningHours.openNow','regularOpeningHours.periods','regularOpeningHours.weekdayDescriptions','nationalPhoneNumber','websiteUri','googleMapsUri','reservable','businessStatus'];
const FIELDS=BASE.map(f=>'places.'+f).join(',')+',nextPageToken';
// 跟 Google 要資料：金鑰用設定檔從標準輸入給 curl，不會出現在指令列上
async function call(url,{body,mask,kind='search'}={}){const k=await key();if(!k)throw Object.assign(new Error('還沒有地圖金鑰'),{code:'nokey'});take(kind);
 const cfg=`header = "X-Goog-Api-Key: ${k}"\n${mask?`header = "X-Goog-FieldMask: ${mask}"\n`:''}header = "Accept-Language: zh-TW"\n${body?'header = "Content-Type: application/json"\n':''}`;
 const out=await mac.run('/bin/sh',['-c',body?'cfg=$(cat); printf "%s" "$cfg" | /usr/bin/curl -sS -m 20 -K - -X POST --data-binary "$2" "$1"':'cfg=$(cat); printf "%s" "$cfg" | /usr/bin/curl -sS -m 20 -K - "$1"','sh',url,body?JSON.stringify(body):''],cfg,25000);
 let j;try{j=JSON.parse(out)}catch{throw new Error('Google 回的資料看不懂')}
 if(j.error){const m=String(j.error.message||''),q=/quota|RESOURCE_EXHAUSTED/i.test(m+j.error.status);throw Object.assign(new Error(q?'今天的免費查詢用完了，明天會自動恢復':m.slice(0,120)),{code:q?'quota':'api'})}
 return j}
const post=body=>call('https://places.googleapis.com/v1/places:searchText',{body,mask:FIELDS});
// 價位：TWD 200–400
const price=p=>{const a=p.priceRange?.startPrice?.units,b=p.priceRange?.endPrice?.units;if(a&&b)return`$${(+a).toLocaleString()}–${(+b).toLocaleString()}`;if(a)return`$${(+a).toLocaleString()} 以上`;return['','','$','$$','$$$','$$$$'][['PRICE_LEVEL_UNSPECIFIED','PRICE_LEVEL_FREE','PRICE_LEVEL_INEXPENSIVE','PRICE_LEVEL_MODERATE','PRICE_LEVEL_EXPENSIVE','PRICE_LEVEL_VERY_EXPENSIVE'].indexOf(p.priceLevel)]||''};
export const priceLow=g=>+(String(g.price).replace(/,/g,'').match(/\d+/)||[0])[0];
// 營業時間：某一天、某個時段有沒有開（periods：day 0=星期日）
export function openAt(g,date,slot){const P=g.periods;if(!P?.length)return null;const wd=new Date(date+'T12:00:00').getDay(),S={lunch:[11*60+30,13*60+30],dinner:[18*60,20*60],any:[0,24*60]}[slot||'any'];
 for(const p of P){if(!p.open)continue;if(!p.close)return true;const od=p.open.day,cd=p.close.day,o=p.open.hour*60+(p.open.minute||0);let c=p.close.hour*60+(p.close.minute||0);
  if(od!=wd&&!(cd==wd&&cd!=od))continue;if(od==wd){if(cd!=od)c=24*60;if(o<S[1]&&c>S[0])return true}else if(c>S[0])return true}return false}
const nameOf=t=>String(t||'').trim();
function card(p){const ll=p.location?[p.location.longitude,p.location.latitude]:null;if(!ll)return null;const type=nameOf(p.primaryTypeDisplayName?.text),n=nameOf(p.displayName?.text);
 const g={id:p.id,n,ll,url:p.googleMapsUri||'',rating:+p.rating||0,count:+p.userRatingCount||0,price:price(p),cat:type,addr:p.shortFormattedAddress||p.formattedAddress||'',open:p.currentOpeningHours?.openNow??null,
  status:p.businessStatus&&p.businessStatus!='OPERATIONAL'?'暫停營業':p.currentOpeningHours?.openNow===true?'營業中':p.currentOpeningHours?.openNow===false?'休息中':'',book:!!p.reservable,order:false,tags:[],img:'',
  hours:p.regularOpeningHours?.weekdayDescriptions||[],periods:p.regularOpeningHours?.periods||[],phone:p.nationalPhoneNumber||'',site:p.websiteUri||''};
 g.kind=kindOfCat(type||n);g.bucket=bucketOf(type,n);return g}
// 你說的話裡有沒有地名：拿掉「附近、美食、找…」這些字後還剩東西，就當作地名（照地名找，不混進你現在的位置）
const FILLER=/幫我|請|一下|找找?|搜尋|查|看看|我|附近的?|周邊|一帶|旁邊|有什麼|有沒有|哪裡有|推薦|好吃的?|美食|吃的|喝的|餐廳|餐館|小吃|晚餐|午餐|早餐|早午餐|宵夜|咖啡廳?|甜點|飲料|酒吧|火鍋|燒肉|拉麵|義大利麵|的|[，。？?!！\s]/g;
export const placeWords=q=>String(q||'').replace(FILLER,'');
export async function search(q,{ll,page=''}={}){const named=!!placeWords(q);const body={textQuery:String(q).trim()||'美食',languageCode:'zh-TW',regionCode:'TW',pageSize:20};
 if(!named&&ll)body.locationBias={circle:{center:{latitude:ll[1],longitude:ll[0]},radius:1500}};if(page)body.pageToken=page;
 const j=await post(body);return{items:(j.places||[]).map(card).filter(Boolean),next:j.nextPageToken||'',named,scope:named?placeWords(q):'你現在的位置附近'}}

// 一間店（點地圖上 Google 自己標的店時用）
export async function place(id){const j=await call(`https://places.googleapis.com/v1/places/${encodeURIComponent(id)}?languageCode=zh-TW&regionCode=TW`,{mask:BASE.join(','),kind:'place'});return card(j)}
// 點開一間店才拿：照片、評論、評論摘要（一天內同一間不重拿）。試用金鑰拿不到照片和評論，會回空的。
export async function details(id){const k='pd2:'+id,c=LS.get(k);if(c&&Date.now()-c.at<864e5&&(c.photos.length||c.reviews.length))return c;
 const j=await call(`https://places.googleapis.com/v1/places/${encodeURIComponent(id)}?languageCode=zh-TW&regionCode=TW`,{mask:'photos,reviews,reviewSummary,editorialSummary',kind:'place'});
 const rv=(j.reviews||[]).slice(0,5).map(r=>({who:r.authorAttribution?.displayName||'',stars:+r.rating||0,when:r.relativePublishTimeDescription||'',text:r.text?.text||r.originalText?.text||''})).filter(r=>r.text||r.stars);
 const photos=[];for(const p of(j.photos||[]).slice(0,4)){try{const m=await call(`https://places.googleapis.com/v1/${p.name}/media?maxWidthPx=900&skipHttpRedirect=true`,{kind:'photo'});if(/^https:\/\//.test(m.photoUri||''))photos.push({u:m.photoUri,by:p.authorAttributions?.[0]?.displayName||''})}catch{break}}
 const d={at:Date.now(),photos,reviews:rv,summary:j.reviewSummary?.text?.text||'',about:j.editorialSummary?.text||''};if(photos.length||rv.length)LS.put(k,d);return d}
