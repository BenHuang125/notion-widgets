// 阿照的「看不見的瀏覽器」：在背景常駐，用這台 Mac 的 Google Chrome（無視窗模式、自己的空白設定檔）。
// 阿照只能透過 bin/web 叫它做事；每個動作都先經過這裡的安全規則，規則寫在程式裡，阿照改不了：
//  - 付款、銀行、帳號密碼的網站打不開，網頁上的付款元件一律擋掉
//  - 不輸入密碼、卡號、身分證；表單只能填 Ben 的姓名（@name）和手機（@phone），其他個人資料欄一律不填
//  - 訂閱、行銷、加入會員的勾選不勾（已經勾好的會自動取消）；只能勾「同意條款／訂位須知」這類必要的
//  - 不按付款、結帳、登入、註冊、刪除、取消訂位這類按鈕；遇到要付款、要登入、機器人驗證就停下來回報
//  - 不下載檔案、不上傳檔案
// 學會的網站：sites/<名稱>.json 是一串步驟（不是程式），下次照步驟直接跑，每一步一樣經過上面的規則。
import net from 'node:net';import fs from 'node:fs';import path from 'node:path';import os from 'node:os';
const CD=process.env.DESK_DIR||path.join(os.homedir(),'Library/Application Support/CalendarDesk');
const SOCK=path.join(CD,'web.sock'),LOG=path.join(CD,'web-guard.log'),SITES=path.join(CD,'brain/sites'),ME=path.join(CD,'me.json'),PROFILE=path.join(CD,'web-profile');
const PW=process.env.DESK_PW||path.join(CD,'rt/node_modules/playwright-core/index.mjs');
const log=s=>{try{fs.appendFileSync(LOG,new Date().toISOString()+' '+s.replace(/\n/g,' ').slice(0,300)+'\n')}catch{}};
// ---------- 規則 ----------
const BLOCK_HOST=/(^|\.)(accounts\.google\.com|myaccount\.google\.com|passwords\.google\.com|pay\.google\.com|payments\.google\.com|wallet\.google\.com|paypal\.com|pay\.line\.me|jkopay\.com|jkos\.com|appleid\.apple\.com|icloud\.com|stripe\.com|js\.stripe\.com|adyen\.com|tappaysdk\.com|tappayapis\.com|ecpay\.com\.tw|newebpay\.com|payuni\.com\.tw|binance\.com|coinbase\.com|claude\.ai|anthropic\.com)$/i;
const BLOCK_WORD=/(bank|cathaybk|fubon|hncb|richart|dawho|yuanta|銀行|證券|securities|wallet|checkout|payment|billing|credit-?card|信用卡|付款|結帳|儲值)/i;
const hostOf=u=>{try{return new URL(u).hostname.toLowerCase()}catch{return''}};
function badUrl(u){if(!/^https?:\/\//i.test(u))return'只能打開一般網頁（http/https）。';const h=hostOf(u);if(!h)return'網址看不懂。';
 if(BLOCK_HOST.test(h))return`「${h}」是帳號、密碼或付款的網站，不能打開。`;
 let p='';try{p=decodeURIComponent(u.replace(/^https?:\/\/[^\/]+/,''))}catch{p=u}
 if(BLOCK_WORD.test(h)||BLOCK_WORD.test(p))return'這個網頁跟付款、銀行或信用卡有關，不能打開。';return''}
const PAY=/付款|付費|支付|結帳|刷卡|信用卡|儲值|購買|訂金付款|前往付款|立即付|pay(?!load)|checkout|purchase|buy now|billing/i;
const ACCT=/登入|登錄|註冊|加入會員|成為會員|sign ?in|log ?in|sign ?up|register|create account|忘記密碼/i;
const DANGER=/刪除|移除帳號|取消訂位|取消預約|delete|remove account|cancel (reservation|booking)/i;
const MARKET=/訂閱|電子報|行銷|優惠|廣告|促銷|最新消息|活動訊息|newsletter|marketing|promo|subscribe|offers|記住我|remember me|保持登入/i;
const AGREE=/同意|已閱讀|已詳閱|了解並|知悉|條款|規範|須知|注意事項|隱私權政策|agree|terms|policy|consent|i understand|acknowledge/i;
const PERSONAL=/姓名|名字|稱呼|name|電話|手機|phone|mobile|tel|e-?mail|信箱|郵件|地址|address|生日|birth|身分證|護照|id ?no|備註|留言|note|message|特殊需求|要求|comment|性別|gender|公司|統編/i;
const CARD=/(\d[ -]?){13,19}/,IDNO=/[A-Z][12]\d{8}/i,EMAIL=/\S+@\S+\.\S+/,LONGNUM=/\d{8,}/;
const isName=i=>/姓名|名字|稱呼|訂位人|聯絡人|full ?name|first ?name|last ?name|your name|^name$|name/i.test(i.label+' '+i.name+' '+i.id+' '+i.auto);
const isPhone=i=>i.type=='tel'||/電話|手機|phone|mobile|tel/i.test(i.label+' '+i.name+' '+i.id+' '+i.auto);
const isCardField=i=>i.type=='password'||/^cc-/.test(i.auto)||/card|卡號|信用卡|cvv|cvc|安全碼|有效期|expir|密碼|password|身分證/i.test(i.label+' '+i.name+' '+i.id);
const me=()=>{try{return JSON.parse(fs.readFileSync(ME,'utf8'))}catch{return{}}};
function fillValue(i,v){v=String(v??'');
 if(isCardField(i))return[0,'這是密碼或卡片資料的欄位，不能填。'];
 if(v=='@name'){const n=me().name;if(!n)return[0,'還沒有 Ben 的姓名：請 Ben 在書桌上填一次（desk \'{"do":"me"}\'）。'];if(!isName(i))return[0,'這格看起來不是姓名欄，不填。'];return[1,n]}
 if(v=='@phone'){const p=me().phone;if(!p)return[0,'還沒有 Ben 的手機：請 Ben 在書桌上填一次（desk \'{"do":"me"}\'）。'];if(!isPhone(i))return[0,'這格看起來不是電話欄，不填。'];return[1,p]}
 if(PERSONAL.test(i.label+' '+i.name+' '+i.id+' '+i.auto))return[0,'這是個人資料欄（只准填姓名 @name、手機 @phone），不填。'];
 if(CARD.test(v)||IDNO.test(v)||EMAIL.test(v)||LONGNUM.test(v))return[0,'不能填卡號、身分證、信箱或長串數字。'];
 if(v.length>60)return[0,'內容太長，不填。'];return[1,v]}
function clickWhy(i){const t=i.label+' '+i.text;
 if(i.type=='checkbox'||i.role=='checkbox')return checkWhy(i,!i.checked);
 if(PAY.test(t))return'這是付款／結帳的按鈕，不按。';if(ACCT.test(t))return'這是登入或註冊會員的按鈕，不按。';if(DANGER.test(t))return'這是刪除或取消的按鈕，要 Ben 自己決定。';
 if(i.href&&badUrl(i.href))return badUrl(i.href);return''}
function checkWhy(i,on){if(!on)return'';const t=i.label+' '+i.text;if(MARKET.test(t))return'這是訂閱／行銷的勾選，不勾。';if(i.type=='radio'||i.role=='radio')return'';if(AGREE.test(t))return'';return'這不是必要的條款勾選，不勾。'}
// ---------- 瀏覽器 ----------
let pw=null,ctx=null,page=null,last=Date.now(),UA='';
async function browser(){if(ctx)return;pw=pw||await import(PW);
 const opt={headless:true,acceptDownloads:false,locale:'zh-TW',timezoneId:'Asia/Taipei',viewport:{width:1280,height:900},args:['--disable-blink-features=AutomationControlled','--no-first-run','--no-default-browser-check']};
 if(process.env.DESK_CHROME)opt.executablePath=process.env.DESK_CHROME;else opt.channel='chrome';
 try{UA=fs.readFileSync(path.join(CD,'web-ua.txt'),'utf8').trim()}catch{}
 if(UA)opt.userAgent=UA;
 ctx=await pw.chromium.launchPersistentContext(PROFILE,opt);
 if(!UA){const p=ctx.pages()[0]||await ctx.newPage();UA=(await p.evaluate(()=>navigator.userAgent)).replace(/HeadlessChrome/,'Chrome');fs.writeFileSync(path.join(CD,'web-ua.txt'),UA);await ctx.close();ctx=null;return browser()}
 // 付款、帳號網站的東西整個不載入（包括嵌在店家網頁裡的付款框）
 await ctx.route('**/*',r=>{const u=r.request().url();if(/^https?:/i.test(u)&&BLOCK_HOST.test(hostOf(u))){log('擋下載入 '+hostOf(u));return r.abort()}return r.continue()});
 ctx.on('page',p=>{page=p;p.on('dialog',d=>d.dismiss().catch(()=>{}))});
 page=ctx.pages()[0]||await ctx.newPage();page.on('dialog',d=>d.dismiss().catch(()=>{}))}
const P=()=>{if(!page||page.isClosed()){const ps=ctx.pages();page=ps[ps.length-1]}return page};
// 元素的資料（給規則判斷用）
const INFO=el=>{const t=s=>String(s||'').replace(/\s+/g,' ').trim();const lab=el.labels&&el.labels[0]?el.labels[0].innerText:'';
 const wrap=el.closest&&el.closest('label');let near='';if(!lab&&!el.getAttribute('aria-label')){let p=el.parentElement;for(let k=0;k<3&&p&&!near;k++,p=p.parentElement){const x=t(p.innerText);if(x&&x.length<80)near=x}}
 return{tag:el.tagName.toLowerCase(),type:String(el.type||'').toLowerCase(),role:el.getAttribute('role')||'',name:el.getAttribute('name')||'',id:el.id||'',auto:String(el.getAttribute('autocomplete')||''),
  label:t(el.getAttribute('aria-label')||lab||(wrap&&wrap.innerText)||el.getAttribute('placeholder')||el.getAttribute('title')||near).slice(0,80),
  text:t(el.innerText||el.value||'').slice(0,80),href:el.href||'',checked:!!el.checked||el.getAttribute('aria-checked')=='true'}};
async function target(a){const p=P();let l;
 if(/^\d+$/.test(String(a).trim()))l=p.locator(`[data-z="${String(a).trim()}"]`);
 else{let s=a;if(typeof s=='string'){try{s=JSON.parse(s)}catch{s={text:s}}}
  if(s.css)l=p.locator(s.css);else if(s.role)l=p.getByRole(s.role,{name:s.name,exact:!!s.exact});else if(s.label)l=p.getByLabel(s.label,{exact:!!s.exact});else if(s.placeholder)l=p.getByPlaceholder(s.placeholder);else l=p.getByText(String(s.text??''),{exact:s.exact!==false});
  l=l.nth(s.nth||0)}
 const h=await l.elementHandle({timeout:8000}).catch(()=>null);if(!h)throw new Error('找不到這個元素（頁面可能變了，先 web snap 看一下）。');return h}
// 停下來的情況：要付款、要登入、機器人驗證
async function stops(){const p=P();try{return await p.evaluate(()=>{const r=[],vis=e=>{const b=e.getBoundingClientRect();return b.width>0&&b.height>0&&getComputedStyle(e).visibility!='hidden'};
 if([...document.querySelectorAll('iframe')].some(f=>/recaptcha|hcaptcha|turnstile|challenges\.cloudflare|captcha/i.test(f.src))||/我不是機器人|驗證你是人類|verify you are human/i.test(document.body.innerText.slice(0,5000)))r.push('captcha');
 if([...document.querySelectorAll('input[type=password]')].some(vis))r.push('login');
 if([...document.querySelectorAll('input[autocomplete^="cc-"],input[name*="card" i],input[id*="card" i]')].some(vis)||[...document.querySelectorAll('iframe')].some(f=>/tappay|stripe|ecpay|newebpay|payuni|adyen/i.test(f.src))||/信用卡卡號|卡片號碼|card number/i.test(document.body.innerText.slice(0,8000)))r.push('pay');
 return r})}catch{return[]}}
const STOPMSG={captcha:'⚠ 停：網頁要做機器人驗證，阿照不能代做。',login:'⚠ 停：網頁要登入（輸入密碼），阿照不能代做。',pay:'⚠ 停：網頁要付款／刷卡，阿照不能代做。'};
async function after(msg){const p=P();await p.waitForLoadState('domcontentloaded',{timeout:8000}).catch(()=>{});await p.waitForTimeout(400);const s=await stops();return[msg,...s.map(k=>STOPMSG[k])].join('\n')}
// 頁面上能按、能填的東西，編上號碼
async function snap(kw=''){const p=P();const L=await p.evaluate(kw=>{const t=s=>String(s||'').replace(/\s+/g,' ').trim();
 const Q='a[href],button,input:not([type=hidden]),select,textarea,[role=button],[role=link],[role=checkbox],[role=radio],[role=option],[role=tab],[role=menuitem],[role=gridcell],[role=combobox],[role=switch],[onclick]';
 document.querySelectorAll('[data-z]').forEach(e=>e.removeAttribute('data-z'));let n=0;const out=[];
 for(const el of document.querySelectorAll(Q)){const b=el.getBoundingClientRect();if(b.width<2||b.height<2)continue;const cs=getComputedStyle(el);if(cs.visibility=='hidden'||cs.display=='none')continue;
  if(el.parentElement&&el.parentElement.closest('[data-z]')&&!/^(input|select|textarea)$/i.test(el.tagName))continue;
  const tag=el.tagName.toLowerCase(),type=String(el.type||'').toLowerCase(),role=el.getAttribute('role')||'';
  const lab=t(el.getAttribute('aria-label')||(el.labels&&el.labels[0]&&el.labels[0].innerText)||el.getAttribute('placeholder')||el.getAttribute('title')||'');
  const txt=t(el.innerText||'').slice(0,50);const name=(lab||txt||t(el.value)||el.getAttribute('name')||'').slice(0,50);
  const kind=tag=='a'||role=='link'?'連結':tag=='select'||role=='combobox'?'下拉選單':type=='checkbox'||role=='checkbox'||role=='switch'?'勾選':type=='radio'||role=='radio'?'單選':tag=='textarea'||(tag=='input'&&!/button|submit|reset|image/.test(type))?'輸入框':role=='option'?'選項':role=='tab'?'分頁':role=='gridcell'?'格子':'按鈕';
  let extra='';if(tag=='select')extra=' 選項：'+[...el.options].slice(0,12).map(o=>t(o.text)).join('／');
  if(kind=='輸入框')extra=(type&&type!='text'?' ['+type+']':'')+(el.value?' 已填：'+t(el.value).slice(0,20):'')+(el.required?' 必填':'');
  if(kind=='勾選'||kind=='單選')extra=(el.checked||el.getAttribute('aria-checked')=='true')?' 已勾':'';
  if(el.disabled||el.getAttribute('aria-disabled')=='true')extra+=' 不能按';
  const line=`[${++n}] ${kind}「${name}」${extra}`;if(kw&&!line.includes(kw)){continue}el.setAttribute('data-z',n);out.push(line);if(out.length>=150)break}
 return out},kw);
 return`${await p.title()}\n${p.url()}\n${L.join('\n')||'（找不到能按的東西）'}`}
async function text(kw=''){const p=P();let s=await p.evaluate(()=>document.body.innerText.replace(/\n{3,}/g,'\n\n'));
 if(kw){const out=[];let i=0;while((i=s.indexOf(kw,i))>=0&&out.length<8){out.push(s.slice(Math.max(0,i-200),i+300));i+=kw.length}s=out.join('\n…\n')||`（頁面上沒有「${kw}」）`}
 return s.slice(0,4000)}
// 下拉選單：馬上從現有選項挑（不等 30 秒）；找不到就立刻說有哪些選項
async function pick(h,v){v=String(v);const r=await h.evaluate((el,v)=>{const n=s=>String(s).replace(/\s+/g,'').replace(/^0(\d)/,'$1').toLowerCase(),o=[...el.options];
 let i=o.findIndex(x=>x.value==v||x.text.trim()==v);if(i<0)i=o.findIndex(x=>n(x.text)==n(v)||n(x.value)==n(v));if(i<0)i=o.findIndex(x=>n(x.text).includes(n(v)));
 if(i<0)return{no:o.slice(0,30).map(x=>x.text.trim())};el.selectedIndex=i;el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}));return{ok:o[i].text.trim()}},v);
 if(r.no)throw new Error(`選單裡沒有「${v}」，有的是：${r.no.join('／')}`);return r.ok}
// ---------- 動作 ----------
async function open(u){const why=badUrl(u);if(why){log('擋下 open '+u+'：'+why);throw new Error(why)}await browser();await P().goto(u,{waitUntil:'domcontentloaded',timeout:30000});return after('打開了：'+await P().title())}
async function click(a){const h=await target(a);const i=await h.evaluate(INFO);const why=clickWhy(i);if(why){log('擋下 click '+i.text+'：'+why);throw new Error(why)}
 if((await stops()).includes('pay')&&/送出|確認|完成|下一步|submit|confirm|next|continue/i.test(i.label+i.text))throw new Error('頁面要付款，送出前停下來。');
 // 送出前：已經被勾好的訂閱／行銷勾選自動取消
 if(/送出|確認|完成|預約|訂位|submit|confirm|book|reserve/i.test(i.label+' '+i.text))await P().evaluate(re=>{const R=new RegExp(re,'i');for(const c of document.querySelectorAll('input[type=checkbox]:checked')){const l=(c.labels&&c.labels[0]?c.labels[0].innerText:'')+(c.closest('label')?.innerText||'')+(c.parentElement?.innerText||'');if(R.test(l))c.click()}},MARKET.source).catch(()=>{});
 await h.click({timeout:8000});log('按 '+(i.text||i.label));return after('按了「'+(i.text||i.label).slice(0,30)+'」')}
async function fill(a,v){const h=await target(a);const i=await h.evaluate(INFO);const[ok,val]=fillValue(i,v);if(!ok){log('擋下 fill '+i.label+'：'+val);throw new Error(val)}
 if(i.tag=='select')await pick(h,val);else await h.fill(val,{timeout:8000});log('填 '+(i.label||i.name)+(String(v).startsWith('@')?' ← '+v:''));return after('填好「'+(i.label||i.name).slice(0,20)+'」'+(String(v).startsWith('@')?'（'+v+'）':'：'+val))}
async function select(a,v){const h=await target(a);const i=await h.evaluate(INFO);if(PERSONAL.test(i.label+' '+i.name)&&!/人數|大人|小孩|兒童|時間|日期|people|guest|party|size|time|date/i.test(i.label+' '+i.name))throw new Error('這是個人資料欄，不選。');
 const got=await pick(h,v);return after('選了「'+got+'」')}
async function check(a,on=true){const h=await target(a);const i=await h.evaluate(INFO);const why=checkWhy(i,on);if(why){log('擋下 check '+i.label+'：'+why);throw new Error(why)}
 if(i.checked!=on)await h.click({timeout:8000});return after((on?'勾了':'取消了')+'「'+(i.label||i.text).slice(0,30)+'」')}
async function press(k){if(!/^(Enter|Tab|Escape|ArrowDown|ArrowUp|ArrowLeft|ArrowRight|PageDown|PageUp|Home|End|Space|Backspace)$/.test(k))throw new Error('只能按 Enter、Tab、方向鍵這類按鍵。');
 if(k=='Enter'&&(await stops()).includes('pay'))throw new Error('頁面要付款，不按 Enter。');await P().keyboard.press(k);return after('按了 '+k)}
async function shot(){const f=path.join(CD,'brain/uploads/web-'+Date.now()+'.png');fs.mkdirSync(path.dirname(f),{recursive:true});await P().screenshot({path:f});return f}
// ---------- 學會的網站：照步驟重播 ----------
const siteFile=n=>{n=String(n||'').toLowerCase().replace(/[^a-z0-9.-]/g,'');if(!n)throw new Error('網站名稱只能用英文、數字、點和減號。');return path.join(SITES,n+'.json')};
const tpl=(v,P0)=>typeof v=='string'?v.replace(/\{\{(\w+)\}\}/g,(_,k)=>P0[k]??''):v;
async function step(s,P0){const g=k=>tpl(s[k],P0),L=()=>{const o={};for(const k of['css','role','name','label','placeholder','text','nth','exact'])if(s[k]!=null)o[k]=tpl(s[k],P0);return o};
 switch(s.do){case'open':return open(g('url'));case'click':return click(L());case'fill':return fill(L(),g('value'));case'select':return select(L(),g('option'));case'check':return check(L(),s.on!==false);case'press':return press(g('key'));
  case'wait':if(s.text){await P().getByText(g('text'),{exact:false}).first().waitFor({timeout:s.ms||15000});return'看到了「'+g('text')+'」'}await P().waitForTimeout(Math.min(+s.ms||800,10000));return'等了一下';
  case'table':{const rows=await P().evaluate(([css,max])=>[...document.querySelectorAll(css)].slice(0,max).map(r=>[...r.querySelectorAll('th,td')].map(c=>c.innerText.replace(/\s+/g,' ').trim()).filter(Boolean).join(' | ')||r.innerText.replace(/\s+/g,' ').trim()).filter(Boolean),[g('css')||'table tr',+s.max||40]);
   if(!rows.length)throw new Error('找不到結果表格（'+g('css')+'）');return'— 結果 —\n'+rows.map(r=>'- '+r).join('\n')}
  case'expect':{const t=await P().evaluate(()=>document.body.innerText);if(!t.includes(g('text')))throw new Error('沒看到「'+g('text')+'」');return'確認看到「'+g('text')+'」'}
  default:throw new Error('不認得的步驟：'+s.do)}}
async function run(name,params,inline){let S,f='';if(inline){S={steps:typeof inline=='string'?JSON.parse(inline):inline};if(!Array.isArray(S.steps))throw new Error('步驟要是一串。')}else{f=siteFile(name);if(!fs.existsSync(f))throw new Error('還沒學會「'+name+'」，要一步一步做，做成功後用 web save 記下來。');S=JSON.parse(fs.readFileSync(f,'utf8'))}
 const P0=typeof params=='string'?JSON.parse(params||'{}'):params||{};const out=[];let table='';
 for(let i=0;i<S.steps.length;i++){let r;try{r=await step(S.steps[i],P0)}catch(e){out.push(`✗ 第 ${i+1} 步（${JSON.stringify(S.steps[i]).slice(0,120)}）沒成功：${String(e.message).split("\n")[0].slice(0,200)}`);out.push('— 從這裡改成一步一步做（下面是現在頁面上的東西），做完記得用 web save 更新步驟 —');out.push(await snap().catch(()=>''));return out.join('\n')}
  if(/^— 結果 —/.test(r)){table=r;out.push(`✓ ${i+1}. 讀出結果`);continue}out.push(`✓ ${i+1}. ${r.split('\n')[0]}`);if(/⚠ 停/.test(r)){out.push(r.split('\n').filter(x=>/⚠/.test(x)).join('\n'));return out.join('\n')}}
 if(f){S.used=(S.used||0)+1;S.last=new Date().toISOString();fs.writeFileSync(f,JSON.stringify(S,null,1))}out.push(table||await text().then(t=>'— 最後的頁面 —\n'+t.slice(0,1200)));return out.join('\n')}
function save(name,steps,note=''){let S=typeof steps=='string'?JSON.parse(steps):steps;if(!Array.isArray(S))S=S.steps;if(!Array.isArray(S)||!S.length)throw new Error('steps 要是一串步驟。');
 const OK=['open','click','fill','select','check','press','wait','expect','table'];for(const s of S){if(!OK.includes(s.do))throw new Error('步驟只能用：'+OK.join('、'));if(s.do=='open'&&badUrl(String(s.url).replace(/\{\{\w+\}\}/g,'x')))throw new Error('步驟裡的網址不能開：'+s.url)}
 fs.mkdirSync(SITES,{recursive:true});const f=siteFile(name);let old={};try{old=JSON.parse(fs.readFileSync(f,'utf8'))}catch{}
 fs.writeFileSync(f,JSON.stringify({name,note:note||old.note||'',steps:S,used:old.used||0,saved:new Date().toISOString()},null,1));return'記下來了：'+name+'（'+S.length+' 步）'}
function sites(){try{return fs.readdirSync(SITES).filter(f=>f.endsWith('.json')).map(f=>{const s=JSON.parse(fs.readFileSync(path.join(SITES,f),'utf8'));return`${f.slice(0,-5)}：${s.note||''}（${s.steps.length} 步，用過 ${s.used||0} 次）`}).join('\n')||'還沒學會任何網站'}catch{return'還沒學會任何網站'}}
// ---------- 指令 ----------
const CMDS={open:a=>open(a[0]),snap:a=>browser().then(()=>snap(a[0]||'')),text:a=>browser().then(()=>text(a[0]||'')),click:a=>click(a[0]),fill:a=>fill(a[0],a[1]),select:a=>select(a[0],a[1]),check:a=>check(a[0],a[1]!='off'),press:a=>press(a[0]),
 back:async()=>{await P().goBack({timeout:15000});return after('回上一頁')},shot:()=>shot(),run:a=>browser().then(()=>run(a[0],a[1])),do:a=>browser().then(()=>run('',a[1]||'{}',a[0])),save:async a=>save(a[0],a[1],a[2]),sites:async()=>sites(),
 forget:async a=>{const f=siteFile(a[0]);if(fs.existsSync(f))fs.renameSync(f,f+'.forgotten');return'忘記了：'+a[0]},url:async()=>P()?.url()||'（還沒打開網頁）',
 stop:async()=>{setTimeout(()=>process.exit(0),100);return'關掉了'},ping:async()=>'ok'};
let chain=Promise.resolve();
const srv=net.createServer(c=>{let buf='';c.on('data',d=>{buf+=d;const i=buf.indexOf('\n');if(i<0)return;let q;try{q=JSON.parse(buf.slice(0,i))}catch{c.end('✗ 看不懂的指令\n');return}
 chain=chain.then(async()=>{last=Date.now();const f=CMDS[q.cmd];if(!f){c.end('✗ 沒有這個指令。可用：'+Object.keys(CMDS).join(' ')+'\n');return}
  try{c.end(String(await Promise.race([f(q.args||[]),new Promise((_,no)=>setTimeout(()=>no(new Error('這一步超過 75 秒沒完成（網頁可能卡住）')),75000))]))+'\n')}catch(e){c.end('✗ '+String(e.message||e).split('\n')[0].slice(0,300)+'\n')}})})});
try{fs.unlinkSync(SOCK)}catch{}
srv.listen(SOCK,()=>{try{fs.chmodSync(SOCK,0o600)}catch{}});
// 十分鐘沒用就自己關掉（不佔記憶體）
setInterval(()=>{if(Date.now()-last>10*6e4){ctx?.close().catch(()=>{});process.exit(0)}},30000);
process.on('SIGTERM',()=>{ctx?.close().catch(()=>{});process.exit(0)});
export{badUrl,fillValue,clickWhy,checkWhy};
