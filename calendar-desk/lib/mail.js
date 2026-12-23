// 今日信箱：直接連 Ben 的 Gmail（他在 claude.ai 連好的 Google 官方連線），不經過「郵件」App、不把信下載到電腦。
// 讀：最近的收件匣；整理：標已讀、封存（封存不是刪除，Gmail 的「所有郵件」裡都找得到）。寄信、刪信一律不做。
// 讀到的結果存一份在電腦上，畫面打開時先秀上次的，背景再更新。
import * as mac from './mac.js';
import * as brain from './brain.js';
let CACHE=null,busy=null,DIRF='';
const dir=async()=>DIRF||(DIRF=(await mac.homeDir())+'/Library/Application Support/CalendarDesk');
const cacheFile=async()=>(await dir())+'/gmail-cache.json';
export const CONNECT_URL='https://claude.ai/customize/connectors';

// 分類：重要（面試、學校、帳單、銀行）／一般／廣告通知。Gmail 自己的「促銷」分頁也算廣告。
const RULE=[['面試',/面試|interview|offer|錄取|錄用|招募|徵才|應徵|職缺邀請|recruit|hiring|talent|人資|人力資源|候選人|candidate/i],
 ['學校',/大學|學院|university|college|\.edu|\.ac\.|durham|學位|畢業|註冊組|教務|學校|cipd/i],
 ['帳單',/帳單|對帳單|繳費|扣款|付款|invoice|bill|payment|statement|receipt|收據|信用卡|電費|水費|電信|保費|稅/i],
 ['帳號',/驗證碼|verification|security alert|安全性快訊|新的登入|new (sign.?in|login)|登入|密碼|新裝置|分享了部分 Google 帳戶/i]];
const AD=/優惠|折扣|特價|促銷|限時|免費送|sale|deal|% ?off|newsletter|電子報|digest|weekly|推薦給你|為你精選|活動|coupon|折價|點數|會員日|what.?s new|新圖像風格|marketing|news@|promo|updates@|em@/i;
const JOB=/104|1111|yourator|cakeresume|cake\.me|linkedin|indeed|glassdoor|518/i;
export function kind(m){const t=`${m.subj} ${m.addr} ${m.nm}`;
 for(const[k,r]of RULE)if(r.test(t)){if(k=='面試'&&JOB.test(m.addr)&&/新職缺|符合|推薦|job alert|jobs for you/i.test(m.subj))return{k:'norm',tag:'職缺'};return{k:k=='帳號'?'norm':'imp',tag:k}}
 if(JOB.test(m.addr))return{k:'norm',tag:'職缺'};
 if(m.lab?.includes('CATEGORY_PROMOTIONS')||m.lab?.includes('CATEGORY_SOCIAL')||AD.test(t))return{k:'ad'};return{k:'norm'}}

// Gmail 回來的一串信 → 畫面用的一列
function row(th,acc){const m=(th.messages||[]).at(-1)||{};const lab=[...new Set((th.messages||[]).flatMap(x=>x.labelIds||[]))];
 const addr=m.sender||'',nm=(m.addressDisplayNames||[]).find(x=>x.emailAddress==addr)?.displayName||'';
 const r={id:th.id,url:th.viewUrl||m.viewUrl||'',t:Math.round((+m.internalDate||Date.parse(m.date)||0)/1e3),r:!lab.includes('UNREAD'),addr,nm,subj:m.subject||'',sm:(m.snippet||'').replace(/[\u034f\ufeff\u200b-\u200d\s]+/g,' ').trim(),lab,n:th.messageCount||1,acc:0,to:(m.toRecipients||[])[0]||acc};
 return{...r,...kind(r)}}

// 現在的狀態：'ok'＝讀得到；'nogmail'＝Gmail 還沒連（或連線過期）；'login'＝這台 Mac 的 Claude 還沒登入
export async function state(){if(CACHE?.ok)return 'ok';try{const c=JSON.parse(await mac.run('/bin/cat',[await cacheFile()],null,5000));CACHE=c;if(c.ok)return 'ok'}catch{}
 try{await inbox(3,true)}catch(e){return e.code=='login'?'login':'nogmail'}return CACHE?.ok?'ok':'nogmail'}

// 讀最近幾天收件匣的信（未讀的不論多久都算進來）。fresh=false 時先回上次存的
export async function inbox(days=7,fresh=true){if(!fresh&&CACHE?.ok&&Date.now()-CACHE.at<10*6e4)return CACHE;
 if(busy)return busy;busy=(async()=>{
  const q=`in:inbox (newer_than:${days}d OR is:unread)`;
  const g=await brain.gmail(`用 Gmail 的 search_threads 工具查一次：query 是「${q}」，pageSize 50，view 用 THREAD_VIEW_SUMMARY。如果回來有 nextPageToken，再用它查一次（最多兩次）。查完只回「好了」兩個字，不用整理。`);
  const th=g.raw.flatMap(x=>x.threads||[]);
  if(!th.length&&!g.raw.some(x=>'threads' in x||x.resultCountEstimate!==undefined)){const e=new Error('Gmail 沒連上');e.code='nogmail';e.info={servers:g.servers,gtools:g.gtools,text:g.text.slice(0,200)};throw e}
  const me=th[0]?.messages?.[0]?.toRecipients?.[0]||'Gmail';
  const seen=new Set(),list=th.filter(x=>!seen.has(x.id)&&seen.add(x.id)).map(x=>row(x,me)).sort((a,b)=>b.t-a.t);
  CACHE={ok:true,at:Date.now(),list,acc:[{u:me,name:me}],total:+(g.raw.find(x=>x.resultCountEstimate)?.resultCountEstimate)||list.length};
  mac.run('/bin/sh',['-c','mkdir -p "$1" && cat > "$2"','x',await dir(),await cacheFile()],JSON.stringify(CACHE),10000).catch(()=>{});
  return CACHE})();
 try{return await busy}finally{busy=null}}

// 打開那一封：在瀏覽器打開 Gmail 的那一串
export const show=m=>mac.run('/usr/bin/open',[m.url||'https://mail.google.com/']);

// 標成已讀（archive=true 時一起封存）；直接改 Gmail 上的信
export async function markRead(ids,archive=false){if(!ids.length)return;const lab=archive?'["INBOX","UNREAD"]':'["UNREAD"]';
 const g=await brain.gmail(`用 Gmail 的 unlabel_thread 工具，對下面每一個 threadId 各叫一次，labelIds 都是 ${lab}。全部做完只回「好了」。\n${ids.join('\n')}`,{tools:brain.GM_ORG,turns:ids.length+4,idle:90000});
 if(CACHE?.list){for(const m of CACHE.list)if(ids.includes(m.id)){m.r=true;if(archive)m.gone=true}CACHE.list=CACHE.list.filter(m=>!m.gone)}
 return g}

// 連 Gmail（或連線過期要重連）：打開 claude.ai 的連接器頁
export const OPEN_CONNECT=()=>mac.run('/usr/bin/open',[CONNECT_URL]);
