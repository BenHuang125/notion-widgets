// 一句話 → 行程／提醒／目標。純計算，不連網、不花 Claude 用量。
(function(){
const p2=n=>String(n).padStart(2,'0');
const iso=d=>d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate());
const day=s=>{const[a,b,c]=s.split('-').map(Number);return new Date(a,b-1,c)};
const add=(s,n)=>{const d=day(s);d.setDate(d.getDate()+n);return iso(d)};
const N={一:1,二:2,兩:2,三:3,四:4,五:5,六:6,七:7,八:8,九:9};
const cn=s=>{if(!s.includes('十'))return N[s]??s;const[a,b]=s.split('十');return(a?N[a]:1)*10+(b?N[b]:0)};
const WD={日:0,天:0,一:1,二:2,三:3,四:4,五:5,六:6,末:6};
function parse(raw,today,forced,defRemind=30){
 let s=' '+raw.replace(/[０-９：／]/g,c=>String.fromCharCode(c.charCodeAt(0)-65248)).trim()+' ';
 const r={kind:'todo',title:'',date:'',time:'',end:'',remind:null,period:'',target:null,unit:'',dates:null};
 const T=day(today),y=T.getFullYear(),m=T.getMonth();
 // 10–11am、3pm 這種寫法先換成 24 小時
 const h24=(t,p)=>{let[h,m]=t.split(':');h=+h%12+(/p/i.test(p)?12:0);return p2(h)+':'+(m||'00')};
 s=s.replace(/(\d{1,2}(?::\d\d)?)\s*(am|pm)?\s*[-–—~～到至]\s*(\d{1,2}(?::\d\d)?)\s*(am|pm)/gi,(x,a,pa,b,pb)=>{let A=h24(a,pa||pb);const B=h24(b,pb);if(!pa&&A>=B)A=h24(a,'am');return` ${A}-${B} `}).replace(/(\d{1,2}(?::\d\d)?)\s*(am|pm)(?![a-z])/gi,(x,a,p)=>` ${h24(a,p)} `);
 const cut=(re,f)=>{const k=s.match(re);if(!k)return false;if(f(k)===false)return false;s=s.slice(0,k.index)+' '+s.slice(k.index+k[0].length);return true};
 // 目標
 let g='';
 cut(/^\s*(今年|年度|全年|當年|明年|(20\d\d)年?)的?目標[:：\s]*/,k=>{g='year';r.period=String(k[2]||(k[1]=='明年'?y+1:y))})
 ||cut(/^\s*(這個月|本月|當月|下個月|(\d{1,2})月)的?目標[:：\s]*/,k=>{g='month';const d=k[2]?new Date(+k[2]-1<m?y+1:y,k[2]-1):new Date(y,m+(k[1]=='下個月'?1:0));r.period=iso(d).slice(0,7)})
 ||cut(/^\s*(今年|本月|這個月)(要|想|內要?)/,k=>{g=k[1]=='今年'?'year':'month';r.period=g=='year'?String(y):today.slice(0,7)});
 const kind=forced||g;
 if(kind=='month'||kind=='year'){
  r.kind=kind;if(g!=kind||!r.period)r.period=kind=='year'?(r.period||String(y)).slice(0,4):today.slice(0,7);
  r.title=s.trim().replace(/\s+/g,' ');
  const k=r.title.match(/(\d[\d,]*(?:\.\d+)?)\s*(公里|公斤|小時|分鐘|間|次|本|篇|家|份|場|題|個|天|萬|元|堂|支|部|件|%)/);
  if(k){r.target=+k[1].replace(/,/g,'');r.unit=k[2]}return r}
 s=s.replace(/今晚/,'今天晚上').replace(/明晚/,'明天晚上').replace(/明早/,'明天早上').replace(/今早/,'今天早上')
  .replace(/(?<![週周期拜每])([一二兩三四五六七八九十]{1,3})(?=點|月|號|天後|日(?!本)|個?(?:小時|分鐘)後)/g,(a,b)=>cn(b))
  .replace(/點([一二三四五六七八九十]{1,3})分?/g,(a,b)=>'點'+cn(b)+'分').replace(/(\d{1,2})\s*[-–—~～到至]\s*(\d{1,2})點/g,'$1點到$2點');
 cut(/提前\s*(\d+)\s*(分鐘|分|小時|天)(提醒)?/,k=>{r.remind=k[1]*({小時:60,天:1440}[k[2]]||1)});
 const todoW=/提醒|記得|待辦|截止|要交|繳|到期/.test(s);
 const put=d=>{r.date=typeof d=='string'?d:iso(d)};
 const many=(n,f)=>{r.dates=Array.from({length:n},(_,i)=>f(i));r.date=r.dates[0]};
 const M=(T.getDay()+6)%7; // 距離本週一
 cut(/每天|每日/,()=>many(30,i=>add(today,i)))
 ||cut(/每個?(?:週|周|星期|禮拜)([一二三四五六日天])/,k=>{const o=(WD[k[1]]-T.getDay()+7)%7;many(12,i=>add(today,o+7*i))})
 ||cut(/每個?月(\d{1,2})[號日]/,k=>{const a=[];for(let i=0;a.length<12&&i<30;i++){const d=new Date(y,m+i,+k[1]);if(d.getDate()==k[1]&&iso(d)>=today)a.push(iso(d))}if(!a.length)return false;r.dates=a;r.date=a[0]})
 ||cut(/大後天/,()=>put(add(today,3)))||cut(/後天/,()=>put(add(today,2)))||cut(/明天/,()=>put(add(today,1)))||cut(/今天/,()=>put(today))
 ||cut(/(\d+)天後/,k=>put(add(today,+k[1])))
 ||cut(/(20\d\d)[\/\-年](\d{1,2})[\/\-月](\d{1,2})[日號]?/,k=>put(new Date(k[1],k[2]-1,k[3])))
 ||cut(/(\d{1,2})[\/月](\d{1,2})[日號]?(?!\d)/,k=>{if(k[1]<1||k[1]>12||k[2]<1||k[2]>31)return false;let d=new Date(y,k[1]-1,k[2]);if(iso(d)<today){if(T-d<=60*864e5)r.past=true;else d=new Date(y+1,k[1]-1,k[2])}put(d)})
 ||cut(/下個?月(\d{1,2})[號日]/,k=>put(new Date(y,m+1,k[1])))
 ||cut(/(下下|下|這|本)?個?(?:週|周|星期|禮拜)([一二三四五六日天末])/,k=>{const i=(WD[k[2]]+6)%7,w={下:1,下下:2}[k[1]]||0;let o=i-M+7*w;if(!k[1]&&o<0)o+=7;put(add(today,o))})
 ||cut(/月底/,()=>put(new Date(y,m+1,0)))||cut(/年底/,()=>put(new Date(y,11,31)))
 ||cut(/(?<!\d)(\d{1,2})[號日]/,k=>{if(k[1]<1||k[1]>31)return false;let d=new Date(y,m,k[1]);if(iso(d)<today)d=new Date(y,m+1,k[1]);put(d)});
 // 時間
 const P='(凌晨|清晨|早上|上午|中午|下午|傍晚|晚上)?\\s*(\\d{1,2})(?::(\\d{2})|點(?:(半)|(\\d{1,2})分?)?)';
 const hm=(p,h,c,half,mm,after)=>{h=+h;let q=+(c||(half?30:mm||0)),pm=/下午|傍晚|晚上/.test(p||'');if(h>24||q>59)return null;
  if(pm&&h<12)h+=12;else if(p=='晚上'&&h==12)h=24;else if(p=='中午'&&h<11)h+=12;else if(/凌晨|早上|上午/.test(p||'')&&h==12)h=p=='凌晨'?0:12;else if(!p&&!c&&after==null&&h>=1&&h<=6)h+=12;
  let v=h*60+q;if(!p&&after!=null)while(v<=after&&v+720<=1440)v+=720;return v};
 const fmt=v=>p2(Math.floor(v/60)%24)+':'+p2(v%60);
 let shift=0;
 cut(new RegExp(P+'(?:\\s*(?:到|至|-|~|–)\\s*'+P+')?'),k=>{const a=hm(k[1],k[2],k[3],k[4],k[5]);if(a==null)return false;if(a>=1440)shift=1;r.time=fmt(a);
  let b=k[7]!=null?hm(k[6],k[7],k[8],k[9],k[10],a):null;r.end=fmt(b!=null&&b>a?Math.min(b,1439):Math.min(a%1440+60,1439))});
 if(r.time&&!r.date)r.date=today;
 if(shift){r.date=add(r.date,1);if(r.dates)r.dates=r.dates.map(d=>add(d,1))}
 const dl=(r.date||r.time)&&/^\s*(之?前)(?=\s|[^\s天])/.test(s)||/\s(之?前)(?=\s*[^\s])/.test(s)&&!!r.date;
 if(dl)s=s.replace(/(^|\s)之?前/,' ');
 s=s.replace(/(^|\s)(提醒我?|記得|待辦)[:：\s]*/g,' ').replace(/\s+/g,' ').trim().replace(/[，,、\s]*(請?幫我|麻煩)(排|記|加|安排)?(一下|進去|起來)?[。.!！]*$/,'').replace(/^[，,、:：\s]*((請|麻煩|幫我|我要去?|我想要?|我得|安排|排一下|記一下|加一個|有(?=[個場面約])|要(?!求|素|點))\s*)+/,'').replace(/^[，,、:：在的]+\s*|[，,、:：。]+$/g,'').trim();
 r.title=s||raw.trim();
 r.kind=forced||(todoW||dl||!r.date?'todo':'event');
 if(r.kind=='event'&&!r.date)r.date=today;
 if(r.kind=='todo')r.end='';
 if(r.remind==null)r.remind=r.kind=='event'&&r.time?defRemind:0;
 return r}
// 找最像的目標：共用兩個連續中文字
function matchGoal(title,goals){const gr=t=>{const a=new Set();(t.match(/[\u4e00-\u9fff]+|[a-z0-9]{3,}/gi)||[]).forEach(w=>{if(/^[a-z0-9]/i.test(w))a.add(w.toLowerCase());else for(let i=0;i<w.length-1;i++)a.add(w.slice(i,i+2))});return a};
 const a=gr(title);let best='',n=0;for(const g of goals){let c=0;for(const x of gr(g.title))if(a.has(x))c++;if(c>n){n=c;best=g.id}}return best}
globalThis.Desk={parse,matchGoal,iso,day,add,p2};
})();
