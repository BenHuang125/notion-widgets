// 阿照用 Chrome 之前的安全檢查（每個瀏覽器動作都先經過這裡）。
// 規則：付款、銀行、密碼、帳號設定的網頁一律打不開；網頁上只能跑兩段固定的小程式（拿位置、讀店家清單）；
// 打字填表只有在 Ben 按了「幫我填訂位」後的 10 分鐘內可以，而且不能輸入卡號；上傳檔案一律不行。
// 在 Mac 上用 osascript 跑（JXA）；在測試裡用 node 載入 decide()。
// ↓ 這幾段由發版時從 gplaces.js 複製進來，要一字不差
const GEO="await new Promise(ok=>{const t=setTimeout(()=>ok({err:'timeout'}),9000);navigator.geolocation.getCurrentPosition(p=>{clearTimeout(t);ok({lat:p.coords.latitude,lng:p.coords.longitude,acc:Math.round(p.coords.accuracy)})},e=>{clearTimeout(t);ok({err:e.code})},{enableHighAccuracy:true,timeout:8000,maximumAge:300000})})";
const LIST="[...document.querySelectorAll('div[role=feed] > div')].map(d=>{const a=d.querySelector('a[href*=\"/maps/place/\"]');if(!a)return null;const im=d.querySelector('img[src*=\"googleusercontent\"]');return{n:a.getAttribute('aria-label'),h:a.href.split('?')[0],im:im?im.src.split('?')[0]:'',L:d.innerText.split('\\n').map(s=>s.trim()).filter(Boolean).slice(0,14)}}).filter(Boolean).slice(0,20)";
const SCROLL="(()=>{const f=document.querySelector('div[role=feed]');if(!f)return 0;f.scrollTop=f.scrollHeight;return f.children.length})()";
const PHOTOS="[...document.querySelectorAll('img[src*=\"googleusercontent.com\"]')].filter(i=>i.width>=180).map(i=>i.src.split('?')[0].replace(/=w[0-9]+-h[0-9]+.*$/,'=w800-h520-k-no')).slice(0,6)";
const SQ=s=>String(s||'').replace(/\s+/g,'').replace(/;+$/,'');
const OK_JS=[GEO,LIST,SCROLL,PHOTOS].map(SQ);
// 打不開的網址：瀏覽器內部頁、帳號與密碼、付款、銀行、錢包、證券
const BLOCK_HOST=/(^|\.)(accounts\.google\.com|myaccount\.google\.com|passwords\.google\.com|pay\.google\.com|payments\.google\.com|wallet\.google\.com|paypal\.com|pay\.line\.me|line-pay|jkopay\.com|jkos\.com|appleid\.apple\.com|icloud\.com|stripe\.com|adyen\.com|tappay|ecpay\.com\.tw|newebpay\.com|payuni\.com\.tw|binance\.com|coinbase\.com|claude\.ai|anthropic\.com)$/i;
const BLOCK_WORD=/(bank|cathaybk|fubon|hncb|chb\.com|ipost|post\.gov\.tw|richart|dawho|scsb|cathaysec|yuanta|capital\.com\.tw|銀行|證券|securities|wallet|checkout|payment|billing|credit-?card|信用卡|付款|結帳|儲值)/i;
const hostOf=u=>{const m=String(u||'').match(/^https?:\/\/([^\/?#:]+)/i);return m?m[1].toLowerCase():''};
function badUrl(u){u=String(u||'').trim();if(u=='back'||u=='forward')return'';
 if(!/^https?:\/\//i.test(u)&&/^[a-z][a-z0-9+.-]*:/i.test(u))return'只能打開一般網頁（http/https），瀏覽器設定、擴充功能、檔案頁面都不能開。';
 const full=/^https?:\/\//i.test(u)?u:'https://'+u,h=hostOf(full);if(!h)return'網址看不懂。';
 if(BLOCK_HOST.test(h))return`「${h}」是帳號、密碼或付款的網站，阿照不能打開。`;
 if(BLOCK_WORD.test(h)||BLOCK_WORD.test(decodeURIComponent(full.replace(/^https?:\/\/[^\/]+/,'').replace(/%(?![0-9a-f]{2})/gi,'%25'))))return'這個網頁跟付款、銀行或信用卡有關，阿照不能打開。';
 return''}
const CARD=/(\d[ -]?){13,19}/;
const NAV_KEYS=/^(page_?down|page_?up|down|up|left|right|home|end|escape|esc|space)( |$)/i;
// 檢查一個動作；ctx 會被更新（記住每個分頁目前在哪個網站）
function one(name,i,ctx){const t=String(name||'').replace(/^mcp__claude-in-chrome__/,'');i=i||{};
 const live=ctx.approve&&ctx.approve.until>ctx.now;
 switch(t){
  case'navigate':{const why=badUrl(i.url);if(why)return why;if(i.url!='back'&&i.url!='forward')ctx.tabs[String(i.tabId??'_')]=hostOf(/^https?:/i.test(i.url)?i.url:'https://'+i.url);return''}
  case'javascript_tool':return OK_JS.includes(SQ(i.text))?'':'網頁上只能照抄執行兩段固定的小程式（拿位置、讀店家清單），其他程式不能跑。';
  case'browser_repl':case'file_upload':case'upload_image':return'這個動作不能做（不能在網頁上跑程式、不能上傳檔案）。';
  case'form_input':{if(!live)return'只有 Ben 按了「幫我填訂位」之後的 10 分鐘內，才能在網頁上填資料。';if(CARD.test(String(i.value??'')))return'不能輸入卡號或很長的數字。';return''}
  case'computer':{const a=String(i.action||'');
   if(a=='type'){if(!live)return'只有 Ben 按了「幫我填訂位」之後的 10 分鐘內，才能在網頁上打字。';if(CARD.test(String(i.text||'')))return'不能輸入卡號或很長的數字。';return''}
   if(a=='key'){const k=String(i.text||'');if(NAV_KEYS.test(k)&&!/[a-z]\+|cmd|ctrl|meta/i.test(k))return'';if(!live)return'只有 Ben 按了「幫我填訂位」之後的 10 分鐘內，才能在網頁上按鍵盤。';if(/enter|return/i.test(k))return ctx.approve&&ctx.approve.submit?'':'送出要等 Ben 在書桌按「確認送出」。';return''}
   return''}
  default:return''}}
function decide(input,ctx){const n=String(input&&input.tool_name||''),i=(input&&input.tool_input)||{};
 if(!/^mcp__claude-in-chrome__/.test(n))return{ok:true,ctx};
 if(/browser_batch$/.test(n)){for(const a of i.actions||[]){const why=one(a&&a.name,a&&a.input,ctx);if(why)return{ok:false,why,ctx}}return{ok:true,ctx}}
 const why=one(n,i,ctx);return why?{ok:false,why,ctx}:{ok:true,ctx}}
if(typeof module!='undefined')module.exports={decide,badUrl,GEO,LIST,SCROLL,PHOTOS};
// ---------- 在 Mac 上：讀進來的動作 → 決定放行或擋下（把結果印成 Claude Code 看得懂的格式） ----------
function run(){ObjC.import('Foundation');
 const read=p=>{const s=$.NSString.stringWithContentsOfFileEncodingError(p,$.NSUTF8StringEncoding,null);return s.isNil()?'':ObjC.unwrap(s)};
 const D=ObjC.unwrap($.NSHomeDirectory())+'/Library/Application Support/CalendarDesk/';
 const raw=ObjC.unwrap($.NSString.alloc.initWithDataEncoding($.NSFileHandle.fileHandleWithStandardInput.readDataToEndOfFile,$.NSUTF8StringEncoding));
 let input={},approve=null,tabs={};try{input=JSON.parse(raw)}catch(e){}try{approve=JSON.parse(read(D+'approve.json'))}catch(e){}try{tabs=JSON.parse(read(D+'web-tabs.json'))||{}}catch(e){}
 const r=decide(input,{approve,tabs,now:Date.now()});
 try{$(JSON.stringify(r.ctx.tabs)).writeToFileAtomicallyEncodingError(D+'web-tabs.json',true,$.NSUTF8StringEncoding,null)}catch(e){}
 if(r.ok)return'';
 try{const line=new Date().toISOString()+' 擋下 '+String(input.tool_name||'').replace('mcp__claude-in-chrome__','')+'：'+r.why+'\n',P=D+'web-guard.log',fm=$.NSFileManager.defaultManager;
  if(!fm.fileExistsAtPath(P))$(line).writeToFileAtomicallyEncodingError(P,true,$.NSUTF8StringEncoding,null);else{const f=$.NSFileHandle.fileHandleForWritingAtPath(P);f.seekToEndOfFile;f.writeData($(line).dataUsingEncoding($.NSUTF8StringEncoding));f.closeFile}}catch(e){}
 return JSON.stringify({hookSpecificOutput:{hookEventName:'PreToolUse',permissionDecision:'deny',permissionDecisionReason:r.why}})}
