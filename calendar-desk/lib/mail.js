// 今日信箱：直接讀 Mac「郵件」存在電腦裡的索引（只讀，不改信），幾十毫秒就讀完。
// 帳號和密碼都在 Apple 的「郵件」裡，這裡碰不到也不存。
import * as mac from './mac.js';
const SQ='/usr/bin/sqlite3';
let DB='',ACC=null,COLS=null;
const q=(db,sql)=>mac.run(SQ,['-readonly','-json',db,sql],null,15000).then(s=>s.trim()?JSON.parse(s):[]);

// 現在的狀態：'nofda'＝還沒給讀信權限，'noacct'＝「郵件」裡還沒有帳號，'ok'
export async function state(){const h=await mac.homeDir();
 let L;try{L=await mac.run('/bin/ls',[h+'/Library/Mail'],null,5000)}catch(e){return /not permitted|Operation/i.test(String(e.message||e))?'nofda':'noacct'}
 const v=L.split('\n').filter(x=>/^V\d+$/.test(x)).sort((a,b)=>+b.slice(1)-+a.slice(1))[0];if(!v)return 'noacct';
 DB=`${h}/Library/Mail/${v}/MailData/Envelope Index`;
 try{if(!COLS){const T=await q(DB,"select name from sqlite_master where type='table'");COLS={t:new Set(T.map(x=>x.name))};
   for(const t of['messages','message_global_data','summaries'])if(COLS.t.has(t))COLS[t]=new Set((await q(DB,`pragma table_info(${t})`)).map(x=>x.name))}
  const n=await q(DB,"select count(*) n from mailboxes where lower(url) like '%/inbox'");return n[0]?.n?'ok':'noacct'}
 catch(e){return /not permitted|authoriz|unable to open/i.test(String(e.message||e))?'nofda':'noacct'}}

// 帳號名稱：從系統帳號表找（拿不到就用「信箱 1、2、3」）
async function accounts(){if(ACC)return ACC;ACC={};const h=await mac.homeDir();
 try{const R=await q(`${h}/Library/Accounts/Accounts4.sqlite`,'select a.ZIDENTIFIER id,a.ZUSERNAME u,a.ZACCOUNTDESCRIPTION d,p.ZUSERNAME pu from ZACCOUNT a left join ZACCOUNT p on p.Z_PK=a.ZPARENTACCOUNT');
  for(const r of R)ACC[r.id]=r.u||r.pu||r.d||''}catch{}return ACC}
const uuid=u=>(String(u).match(/^[a-z]+:\/\/([^/]+)\//i)||[])[1]||'';

// 分類：重要（面試、學校、帳單、銀行）／一般／廣告通知
const RULE=[['面試',/面試|interview|offer|錄取|錄用|招募|徵才|應徵|職缺邀請|recruit|hiring|talent|人資|人力資源|候選人|candidate/i],
 ['學校',/大學|學院|university|college|\.edu|\.ac\.|durham|學位|畢業|註冊組|教務|學校|cipd/i],
 ['帳單',/帳單|繳費|扣款|付款|invoice|bill|payment|statement|信用卡|電費|水費|電信|保費|稅/i],
 ['帳號',/驗證碼|verification|security alert|安全性快訊|登入|密碼|sign.?in|新裝置/i]];
const AD=/優惠|折扣|特價|促銷|限時|免費送|sale|deal|% ?off|newsletter|電子報|訂閱|digest|weekly|推薦給你|為你精選|活動|coupon|折價|點數|會員日|no.?reply|noreply|marketing|news@|promo/i;
const JOB=/104|1111|yourator|cakeresume|cake\.me|linkedin|indeed|glassdoor|518/i;
export function kind(m){const t=`${m.subj} ${m.addr} ${m.nm}`;
 for(const[k,r]of RULE)if(r.test(t)){if(k=='面試'&&JOB.test(m.addr)&&/新職缺|符合|推薦|job alert|jobs for you/i.test(m.subj))return{k:'norm',tag:'職缺'};return{k:k=='帳號'?'norm':'imp',tag:k}}
 if(JOB.test(m.addr))return{k:'norm',tag:'職缺'};
 if(AD.test(t))return{k:'ad'};return{k:'norm'}}

// 讀最近幾天收件匣的信
export async function inbox(days=3){if(!DB)await state();const A=await accounts(),M=COLS.messages||new Set(),G=COLS.message_global_data,S=COLS.summaries;
 const gj=M.has('global_message_id')&&G?.has('message_id_header')?'left join message_global_data g on g.ROWID=m.global_message_id':'';
 const mid=M.has('message_id_header')?'m.message_id_header':gj?'g.message_id_header':"''";
 const sj=M.has('summary')&&S?.has('summary')?'left join summaries su on su.ROWID=m.summary':'',sm=sj?'su.summary':"''";
 const R=await q(DB,`select m.ROWID id,m.date_received d,m.read r,m.flagged f,coalesce(a.address,'') addr,coalesce(a.comment,'') nm,coalesce(s.subject,'') subj,mb.url box,${mid} mid,${sm} sm
  from messages m join mailboxes mb on mb.ROWID=m.mailbox left join addresses a on a.ROWID=m.sender left join subjects s on s.ROWID=m.subject ${gj} ${sj}
  where m.deleted=0 and lower(mb.url) like '%/inbox' order by m.date_received desc limit 300`);
 if(!R.length)return{list:[],acc:[]};
 const apple=R[0].d<1e9,now=Date.now()/1e3,ids=[...new Set(R.map(r=>uuid(r.box)))];
 const acc=ids.map((u,i)=>({u,name:(A[u]||'').trim()||`信箱 ${i+1}`}));
 const list=R.map(r=>{const t=(apple?r.d+978307200:r.d);return{...r,t,acc:ids.indexOf(uuid(r.box)),...kind(r)}}).filter(r=>now-r.t<days*86400||!r.r);
 return{list,acc}}

// 打開那一封（在「郵件」裡）
export async function show(m){await mac.openApp('Mail').catch(()=>{});
 if(m.mid){const id=String(m.mid).replace(/^<|>$/g,'');return mac.run('/usr/bin/open',['message://'+encodeURIComponent('<'+id+'>')])}
 return mac.run('/usr/bin/osascript',['-',String(m.id)],`on run a\nset n to (item 1 of a) as integer\ntell application "Mail"\nactivate\ntry\nopen (first message of inbox whose id is n)\nend try\nend tell\nend run`,20000)}

// 標成已讀（廣告那一堆）
export const markRead=ids=>ids.length?mac.run('/usr/bin/osascript',['-',...ids.map(String)],`on run a\ntell application "Mail"\nrepeat with x in a\nset n to x as integer\ntry\nset read status of (every message of inbox whose id is n) to true\nend try\nend repeat\nend tell\nend run`,60000):Promise.resolve();

export const OPEN_FDA=()=>mac.run('/usr/bin/open',['x-apple.systempreferences:com.apple.preference.security?Privacy_AllFiles']);
export const OPEN_ACC=()=>mac.run('/usr/bin/open',['x-apple.systempreferences:com.apple.Internet-Accounts-Settings.extension']);
