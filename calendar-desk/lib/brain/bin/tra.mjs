// 台鐵時刻：直接跟台鐵網站拿資料（不開網頁、不點），一次查詢約 1 秒。
// 書桌（app.js）和阿照的大腦（bin/tra）共用這一支。
// 做法：先拿查詢頁（拿到表單的通行碼和 cookie），再把起訖站、日期、時段一次送出，讀回結果表格。
const BASE='https://www.railway.gov.tw/tra-tip-web/tip/tip001/tip112/';
// 車站代碼（2026-12 從台鐵查詢頁取得）
const RAW='0900-基隆,0930-七堵,0980-南港,0990-松山,1000-臺北,1010-萬華,1020-板橋,1040-樹林,1080-桃園,1100-中壢,1210-新竹,1250-竹南,3160-苗栗,3230-豐原,3300-臺中,3360-彰化,3390-員林,3470-斗六,4080-嘉義,4120-新營,4220-臺南,4310-岡山,4340-新左營,4400-高雄,5000-屏東,5050-潮州,6000-臺東,6110-玉里,7000-花蓮,7130-蘇澳新,7190-宜蘭,7360-瑞芳,0950-五堵,0960-汐止,0970-汐科,1030-浮洲,1050-南樹林,1060-山佳,1070-鶯歌,1075-鳳鳴,7290-福隆,7300-貢寮,7310-雙溪,7320-牡丹,7330-三貂嶺,7331-大華,7332-十分,7333-望古,7334-嶺腳,7335-平溪,7336-菁桐,7350-猴硐,7362-八斗子,7380-四腳亭,2190-日南,2200-大甲,2210-臺中港,2220-清水,2230-沙鹿,2240-龍井,2250-大肚,2260-追分,3210-泰安,3220-后里,3240-栗林,3250-潭子,3260-頭家厝,3270-松竹,3280-太原,3290-精武,3310-五權,3320-大慶,3330-烏日,3340-新烏日,3350-成功,4290-大湖,4300-路竹,4320-橋頭,4330-楠梓,4350-左營,4360-內惟,4370-美術館,4380-鼓山,4390-三塊厝,4410-民族,4420-科工館,4430-正義,4440-鳳山,4450-後庄,4460-九曲堂,4070-嘉北,3432-濁水,3433-龍泉,3434-集集,3435-水里,3436-車埕,3370-花壇,3380-大村,3400-永靖,3410-社頭,3420-田中,3430-二水,3431-源泉,1190-北新竹,1191-千甲,1192-新莊,1220-三姓橋,1230-香山,3450-林內,3460-石榴,3480-斗南,3490-石龜,4050-大林,4060-民雄,4090-水上,4100-南靖,7070-漢本,7080-武塔,7090-南澳,7100-東澳,7110-永樂,7120-蘇澳,7150-冬山,7160-羅東,7170-中里,7180-二結,7200-四城,7210-礁溪,7220-頂埔,7230-頭城,7240-外澳,7250-龜山,7260-大溪,7270-大里,7280-石城,4470-六塊厝,5010-歸來,5020-麟洛,5030-西勢,5040-竹田,5060-崁頂,5070-南州,5080-鎮安,5090-林邊,5100-佳冬,5110-東海,5120-枋寮,5130-加祿,5140-內獅,5160-枋山,6080-富里,6090-東竹,6100-東里,6120-三民,6130-瑞穗,6140-富源,6150-大富,6160-光復,6170-萬榮,6180-鳳林,6190-南平,6200-林榮新光,6210-豐田,6220-壽豐,6230-平和,6240-志學,6250-吉安,7010-北埔,7020-景美,7030-新城,7040-崇德,7050-和仁,7060-和平,1150-北湖,1160-湖口,1170-新豐,1180-竹北,1193-竹中,1194-六家,1201-上員,1202-榮華,1203-竹東,1204-橫山,1205-九讚頭,1206-合興,1207-富貴,1208-內灣,5190-大武,5200-瀧溪,5210-金崙,5220-太麻里,5230-知本,5240-康樂,6010-山里,6020-鹿野,6030-瑞源,6040-瑞和,6050-關山,6060-海端,6070-池上,4110-後壁,4130-柳營,4140-林鳳營,4150-隆田,4160-拔林,4170-善化,4180-南科,4190-新市,4200-永康,4210-大橋,4250-保安,4260-仁德,4270-中洲,4271-長榮大學,4272-沙崙,1090-內壢,1105-平鎮,1110-埔心,1120-楊梅,1130-富岡,1140-新富,0910-三坑,0920-八堵,0940-百福,7361-海科館,7390-暖暖,1240-崎頂,2110-談文,2120-大山,2130-後龍,2140-龍港,2150-白沙屯,2160-新埔,2170-通霄,2180-苑裡,3140-造橋,3150-豐富,3170-南勢,3180-銅鑼,3190-三義,6022-中興,6023-初鹿,6025-檳榔,6027-馬蘭,0995-華山,4230-林森,4240-南臺南,5115-建興,5215-香蘭,5225-三和';
export const ST=RAW.split(',').map(s=>{const[c,n]=s.split('-');return{c,n}});
const NAMES=[...ST].sort((a,b)=>b.n.length-a.n.length);
const norm=s=>String(s||'').replace(/台/g,'臺').replace(/台/g,'臺');
const p2=n=>String(n).padStart(2,'0');
const hm=m=>`${p2(Math.floor(m/60))}:${p2(m%60)}`;

// 這句話是不是在問台鐵
export const isTrain=t=>{const s=norm(t);if(/訂票|訂位|退票|改票/.test(s))return false;const k=stations(s).length;return k>=2&&(/火車|臺鐵|區間|自強|莒光|普悠瑪|太魯閣|班次|車次|列車|時刻|幾點的車|搭車|坐車/.test(s)||/(到|去|往|→|->)/.test(s))};

// 找出句子裡的車站（照出現的順序；「到/去/往」後面那站當終點）
export function stations(t){const s=norm(t),used=[];const hits=[];
 for(const st of NAMES){let i=s.indexOf(st.n);while(i>=0){const e=i+st.n.length;if(!used.some(([a,b])=>i<b&&e>a)){used.push([i,e]);hits.push({...st,i})}i=s.indexOf(st.n,e)}}
 hits.sort((a,b)=>a.i-b.i);const out=[];for(const h of hits)if(!out.some(o=>o.c==h.c))out.push(h);
 if(out.length>=2){const to=out.findIndex(h=>/(到|去|往|→|->|至)\s*$/.test(s.slice(Math.max(0,h.i-3),h.i)));const fr=out.findIndex(h=>/(從|由)\s*$/.test(s.slice(Math.max(0,h.i-2),h.i)));
  if(to==0&&out.length>=2||fr==1)return[out[1],out[0]]}
 return out.slice(0,2)}

// 日期：今天／明天／後天／12/25／12月25日／週五／下週五
function day(s,now){const d=new Date(now);d.setHours(0,0,0,0);let m;
 if(/大後天/.test(s))d.setDate(d.getDate()+3);else if(/後天/.test(s))d.setDate(d.getDate()+2);else if(/明天|明早|明晚/.test(s))d.setDate(d.getDate()+1);
 else if(m=s.match(/(\d{1,2})\s*[\/月]\s*(\d{1,2})\s*[日號]?/)){d.setMonth(+m[1]-1,+m[2]);if(d<new Date(now).setHours(0,0,0,0)-864e5)d.setFullYear(d.getFullYear()+1)}
 else if(m=s.match(/(下)?(?:週|周|星期|禮拜)([一二三四五六日天])/)){const w='日一二三四五六'.indexOf(m[2]=='天'?'日':m[2]);let k=(w-d.getDay()+7)%7;if(m[1])k+=7;d.setDate(d.getDate()+k)}
 return d}
// 時段（分鐘）：「6點到8點」「早上6點」「8點前」「晚上」「6:30後」
const CN={零:0,一:1,二:2,兩:2,三:3,四:4,五:5,六:6,七:7,八:8,九:9,十:10,十一:11,十二:12};
function clock(h,mi,pre){h=+h;if(/下午|晚上|傍晚|晚間/.test(pre||'')&&h<12)h+=12;if(/中午/.test(pre||'')&&h<6)h+=12;return h*60+(mi=='半'?30:+(mi||0))}
function span(s,isToday,now){s=s.replace(/(十[一二]?|[零一二兩三四五六七八九])(?=\s*[點時])/g,m=>CN[m]);
 const P='(早上|上午|清晨|凌晨|中午|下午|傍晚|晚上|晚間)?\\s*';const T='(\\d{1,2})\\s*(?:[:：點時]\\s*(\\d{1,2}|半)?\\s*分?)';
 let m=s.match(new RegExp(P+T+'\\s*(?:到|至|-|~|–|－)\\s*'+P+'(\\d{1,2})\\s*(?:[:：點時]?\\s*(\\d{1,2}|半)?)'));
 if(m){const a=clock(m[2],m[3],m[1]);let b=clock(m[5],m[6],m[4]||m[1]);if(b<a&&b<720)b+=720;return[a,Math.min(b,1439)]}
 m=s.match(new RegExp(P+T+'\\s*(以前|之前|前)'));if(m)return[isToday?now:0,clock(m[2],m[3],m[1])];
 m=s.match(new RegExp(P+T));if(m){const a=clock(m[2],m[3],m[1]);return[a,1439]}
 m=s.match(/早上|上午|清晨/);if(m)return[isToday?Math.max(now,300):300,720];
 if(/中午/.test(s))return[660,840];if(/下午/.test(s))return[720,1080];if(/傍晚/.test(s))return[960,1140];if(/晚上|晚間/.test(s))return[1080,1439];
 return[isToday?now:0,1439]}

// 把一句話變成查詢內容
export function parse(text,now=new Date()){const s=norm(text);const st=stations(s);if(st.length<2)return null;
 const d=day(s,now),isToday=d.toDateString()==new Date(now).toDateString();const nm=new Date(now).getHours()*60+new Date(now).getMinutes();
 const[a,b]=span(s.replace(/\d{1,2}\s*[\/月]\s*\d{1,2}\s*[日號]?/,''),isToday,nm);
 return{from:st[0],to:st[1],date:`${d.getFullYear()}/${p2(d.getMonth()+1)}/${p2(d.getDate())}`,dayObj:d,a,b}}

// 表單：台鐵的時段選單是每半小時一格，送出時往外取整，回來再照真正的時段篩
export const form=(q,csrf)=>{const lo=Math.floor(q.a/30)*30,hi=Math.min(Math.ceil(q.b/30)*30,1439);
 return new URLSearchParams({_csrf:csrf,startStation:`${q.from.c}-${q.from.n}`,endStation:`${q.to.c}-${q.to.n}`,transfer:'ONE',rideDate:q.date,startOrEndTime:'true',startTime:hm(lo),endTime:hi>=1439?'23:59':hm(hi),trainTypeList:'ALL',queryClassification:'NORMAL',query:'查詢'}).toString()};
export const csrfOf=h=>(String(h).match(/name="_csrf"\s+value="([^"]+)"/)||[])[1]||'';

// 讀結果表格（不靠瀏覽器，書桌和大腦都能用）
const txt=h=>h.replace(/<!--[\s\S]*?-->/g,'').replace(/<[^>]+>/g,' ').replace(/&amp;/g,'&').replace(/&nbsp;/g,' ').replace(/\s+/g,' ').trim();
export function rows(html){const out=[];const re=/<tr class="trip-column">([\s\S]*?)<\/tr>/g;let m;
 while(m=re.exec(html)){const td=[...m[1].matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map(x=>x[1]);if(td.length<5)continue;
  const train=txt((td[0].match(/<a[^>]*>([\s\S]*?)<\/a>/)||[])[1]||'');const loc=[...td[0].matchAll(/class="location">([^<]*)</g)].map(x=>x[1].trim());
  const price=(txt(td[6]||'').match(/\$\s*(\d+)/)||[])[1]||'';const book=/訂票/.test(txt(td[td.length-1]||''));
  out.push({train,route:loc.join('→'),dep:txt(td[1]),arr:txt(td[2]),dur:txt(td[3]),via:txt(td[4]),price,book})}
 return out}
const toM=t=>{const[h,m]=t.split(':').map(Number);return h*60+m};
// 排好的回答：一班一行，時間對齊
export function format(q,L,max=12){const W='日一二三四五六'[q.dayObj.getDay()];const d=q.dayObj;
 const head=`${q.from.n} → ${q.to.n}｜${d.getMonth()+1}/${d.getDate()}（${W}）${hm(q.a)}–${q.b>=1439?'23:59':hm(q.b)}`;
 L=L.filter(r=>toM(r.dep)>=q.a&&toM(r.dep)<=q.b);
 if(!L.length)return`${head}\n這段時間沒有直達的班次。`;
 const fast=L.reduce((x,r)=>parseInt(r.dur)<parseInt(x.dur)?r:x,L[0]);
 const lines=L.slice(0,max).map(r=>`- ${r.dep} → ${r.arr}　${r.train}・${r.dur}${r.price?'・$'+r.price:''}${r.book?'・可訂票':''}`);
 return`${head}，共 ${L.length} 班：\n${lines.join('\n')}${L.length>max?`\n還有 ${L.length-max} 班沒列出`:''}\n最快：${fast.train}，${fast.dur}`}

// 查一次。http 由呼叫的人給：{get(url)→html, post(url,body)→html}（要能帶 cookie）
export async function query(text,http,now=new Date()){const q=parse(text,now);if(!q)throw new Error('沒聽出起站和到站（例如：彰化到新烏日）');
 const p=await http.get(BASE+'gobytime');const c=csrfOf(p);if(!c)throw new Error('台鐵網站沒回查詢頁');
 const h=await http.post(BASE+'querybytime',form(q,c));const L=rows(h);
 if(!L.length&&!/trip-column|查無|沒有/.test(h))throw new Error('台鐵網站沒回結果');
 return{q,rows:L,text:format(q,L)}}

// 大腦用的指令：tra "彰化到新烏日 明天 6點到8點"
if(typeof process!='undefined'&&process.argv?.[1]&&/tra\.mjs$/.test(process.argv[1])){
 const jar=new Map();const keep=r=>{for(const c of r.headers.getSetCookie?.()||[]){const[kv]=c.split(';');const i=kv.indexOf('=');jar.set(kv.slice(0,i),kv.slice(i+1))}};
 const ck=()=>[...jar].map(([k,v])=>k+'='+v).join('; ');const UA='Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15';
 const http={get:async u=>{const r=await fetch(u,{headers:{'User-Agent':UA,Cookie:ck()},signal:AbortSignal.timeout(15000)});keep(r);return r.text()},
  post:async(u,b)=>{const r=await fetch(u,{method:'POST',body:b,headers:{'User-Agent':UA,Cookie:ck(),'Content-Type':'application/x-www-form-urlencoded',Referer:BASE+'gobytime'},signal:AbortSignal.timeout(15000)});keep(r);return r.text()}};
 query(process.argv.slice(2).join(' '),http).then(r=>console.log(r.text),e=>{console.log('✗ '+e.message);process.exit(1)})}
