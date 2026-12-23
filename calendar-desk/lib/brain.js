// 變色龍的大腦：在背景叫這台 Mac 上的 Claude Code 做事。只管「怎麼叫、怎麼停、怎麼收結果」，不管畫面。
// 安全：每次只給這裡列出的工具，沒列的一律不能用；連接器只准用 Gmail 的讀信和整理（寄信、刪信擋掉）。
let D=null,home='',bin='';
export const useBrain=(d,h)=>{D=d;home=h};
// 這幾個環境變數會讓它誤以為沒登入，或改用另外計費的金鑰
const ENV=['CLAUDECODE','CLAUDE_CODE_ENTRYPOINT','CLAUDE_CODE_OAUTH_TOKEN','CLAUDE_CONFIG_DIR','ANTHROPIC_API_KEY','ANTHROPIC_AUTH_TOKEN','ANTHROPIC_BASE_URL'].flatMap(k=>['-u',k]);
const E=(code,msg)=>Object.assign(new Error(msg||code),{code});
function proc(cmd,args,{input='',idle=60000,max=9e5,onLine,signal,cwd}={}){return new Promise((ok,no)=>{
 let out='',err='',rest='',done=false,t;const p=D.childProcess.spawn(cmd,args,{cwd:cwd||home});
 const end=(f,v)=>{if(done)return;done=true;clearTimeout(t);clearTimeout(m);signal?.removeEventListener('abort',ab);f(v)};
 const kill=c=>{p.kill('SIGTERM').catch(()=>{});setTimeout(()=>p.kill('SIGKILL').catch(()=>{}),3000);end(no,E(c))};
 const beat=()=>{clearTimeout(t);t=setTimeout(()=>kill('stuck'),idle)},ab=()=>kill('cancelled'),m=setTimeout(()=>kill('too_long'),max);
 if(signal?.aborted)return kill('cancelled');signal?.addEventListener('abort',ab);beat();
 p.stdout.on('data',c=>{beat();out+=c;if(onLine){rest+=c;let i;while((i=rest.indexOf('\n'))>=0){const l=rest.slice(0,i);rest=rest.slice(i+1);if(l.trim())try{onLine(JSON.parse(l))}catch{}}}});
 p.stderr.on('data',c=>{beat();err+=c});p.on('error',e=>end(no,E('spawn',String(e?.message||e))));
 p.on('close',code=>{if(onLine&&rest.trim())try{onLine(JSON.parse(rest))}catch{}end(ok,{code,out,err})});
 (input?p.stdin.write(input):Promise.resolve()).then(()=>p.stdin.end()).catch(()=>{});
})}
// MCP_CONNECTION_NONBLOCKING=0：背景模式先等 claude.ai 連好的服務（Gmail）載好再開始（不然第一句話時清單還是空的）
const NB=['MCP_CONNECTION_NONBLOCKING=0'];
const claude=(args,o)=>proc('/usr/bin/env',[...ENV,...NB,bin,...args],o);
// 讀哪些設定：'project' 或 'user,project'（有些版本只有讀 user 設定時才載入 claude.ai 的服務）；試過哪個拿得到 Gmail 就記住
let SRC='project';export const setSrc=v=>{if(v=='project'||v=='user,project')SRC=v};export const getSrc=()=>SRC;
async function find(){if(bin)return bin;for(const p of['/.local/bin/claude','/.claude/local/claude'].map(x=>home+x).concat('/opt/homebrew/bin/claude','/usr/local/bin/claude'))if(await D.fs.exists(p))return bin=p;
 const r=await proc('/bin/zsh',['-lc','command -v claude'],{idle:15000}).catch(()=>null),p=r?.out.trim().split('\n').pop();if(p?.startsWith('/'))return bin=p;throw E('missing')}
export async function status(){await find();const v=await claude(['--version'],{idle:20000}),a=await claude(['auth','status'],{idle:20000});let j={};try{j=JSON.parse(a.out)}catch{}
 return{version:v.out.trim().slice(0,60),loggedIn:!!j.loggedIn,method:String(j.authMethod||''),plan:String(j.subscriptionType||'')}}
// Claude Code 太舊時，自己更新到最新版（裝在使用者自己的資料夾，不用管理員密碼）
export const verNum=v=>{const m=String(v||'').match(/(\d+)\.(\d+)\.(\d+)/);return m?(+m[1])*1e6+(+m[2])*1e3+(+m[3]):0};
export async function upgrade(){await find();const r=await claude(['update'],{idle:240000,max:300000});return String(r.out+r.err).trim().slice(-400)}
export const login=()=>find().then(()=>claude(['auth','login'],{idle:3e5,max:3e5}));
// 安全檢查（bin/guard）直接用 --settings 交給 Claude Code：
// 放在資料夾的 .claude/settings.json 的話，資料夾沒被「信任」時 Claude Code 會略過裡面的安全檢查，所以不能只靠那個檔。
const HOOKS=ws=>JSON.stringify({hooks:{PreToolUse:[{matcher:'Bash|Write|Edit|Read|Grep|Glob',hooks:[{type:'command',command:`/bin/bash "${ws}/bin/guard"`}]}]}});
const KIT={chat:[],web:['WebSearch','WebFetch']};
// onStep 收到「正在做什麼」，onText 收到目前為止的答案
export async function ask(prompt,{kit='web',rule='',model='',turns=30,idle=180000,onStep,onText,signal}={}){
 await find();const tools=KIT[kit];let text='',last=null;
 const args=['-p','--output-format','stream-json','--verbose','--include-partial-messages','--tools',tools.join(','),'--disallowedTools','mcp__*','--strict-mcp-config','--mcp-config','{"mcpServers":{}}','--setting-sources','project','--disable-slash-commands','--no-chrome','--no-session-persistence','--permission-mode','dontAsk','--max-turns',String(turns)];
 if(tools.length)args.push('--allowedTools',tools.join(','));if(model)args.push('--model',model);if(rule)args.push('--append-system-prompt',rule);
 const r=await claude(args,{input:prompt,idle,signal,onLine:m=>{
  if(m.type=='stream_event'&&m.event?.type=='message_start')text='';
  if(m.type=='stream_event'&&m.event?.delta?.type=='text_delta'){text+=m.event.delta.text;onText?.(text)}
  if(m.type=='assistant')for(const b of m.message?.content||[])if(b.type=='tool_use')onStep?.(b.name,b.input||{});
  if(m.type=='result')last=m}});
 if(!last)throw E(/log ?in|auth/i.test(r.out+r.err)?'login':'failed',(r.err||r.out).trim().slice(0,200));
 if(last.is_error||last.subtype!='success'){const s=String(last.result||last.subtype||'');throw E(/not logged in|login|authenticat/i.test(s)?'login':/limit/i.test(s)?'limit':last.subtype=='error_max_turns'?'too_long':'failed',s.slice(0,200))}
 return String(last.result||text).trim()}
export const say=e=>({missing:'這台 Mac 找不到 Claude Code，所以我還不能上網查。',login:'Claude Code 還沒登入，登入一次我就能上網查了。',limit:'Claude 用量到上限了，晚點再試。',stuck:'等太久沒有回應，我先停下來了。',too_long:'這件事太大，我做到一半停了。分小一點再叫我。',cancelled:'好，不查了。',web:'看不見的瀏覽器沒有啟動。'})[e?.code]||'沒有成功：'+String(e?.message||e).slice(0,120);

// ---------- 阿照的大腦（桌面層版）：真的會動手的助理 ----------
// 在阿照自己的工作資料夾裡跑 Claude Code：會下指令、讀寫檔案、上網、看圖、派小幫手（.claude/agents 裡的）。
// 規則和小幫手寫在那個資料夾的 CLAUDE.md；危險的指令由 bin/guard 擋下。對話接續用 session。
// Gmail：直接用 Ben 在 claude.ai 連好的 Gmail（Google 官方連線），准讀、加標籤、封存、Ben 明說時丟垃圾桶；寄信、回信、轉寄、永久刪除一律擋掉
const GM='mcp__claude_ai_Gmail__';
export const GM_READ=['search_threads','get_thread','get_message','list_labels'].map(x=>GM+x);
export const GM_ORG=['label_thread','unlabel_thread','label_message','unlabel_message','create_label'].map(x=>GM+x);
// 丟垃圾桶（Gmail 垃圾桶 30 天內救得回來）：只有 Ben 明說要刪時才用，規則寫在 CLAUDE.md
const GM_TRASH=['trash_thread','trash_message','untrash_thread','untrash_message'].map(x=>GM+x);
const GM_NO=['send_message','reply','forward','create_draft','update_draft','delete_draft','apply_sensitive_thread_label','apply_sensitive_message_label','mark_thread_spam','mark_message_spam','delete_label','update_label','download_gmail_attachment'].map(x=>GM+x).join(',');
const TOOLS='Bash,Read,Write,Edit,Glob,Grep,WebSearch,WebFetch,Task,Agent,TodoWrite,'+[...GM_READ,...GM_ORG,...GM_TRASH].join(',');
export async function agent(prompt,{cwd,session='',model='sonnet',turns=80,onStep,onText,onInit,signal}={}){
 await find();let text='',last=null,sid=session;
 const args=['-p','--output-format','stream-json','--verbose','--include-partial-messages','--model',model,'--max-turns',String(turns),
  '--allowedTools',TOOLS,'--disallowedTools',GM_NO,'--permission-mode','dontAsk','--setting-sources',SRC,'--settings',HOOKS(cwd),'--add-dir',home,'--no-chrome'];
 if(session)args.push('--resume',session);
 const r=await claude(args,{input:prompt,cwd,idle:240000,max:1.8e6,signal,onLine:m=>{
  if(m.type=='system'&&m.subtype=='init'&&m.session_id){sid=m.session_id;onInit?.(sid)}
  if(m.type=='stream_event'&&m.event?.type=='message_start')text='';
  if(m.type=='stream_event'&&m.event?.delta?.type=='text_delta'&&!m.parent_tool_use_id){text+=m.event.delta.text;onText?.(text)}
  if(m.type=='assistant')for(const b of m.message?.content||[])if(b.type=='tool_use')onStep?.(b.name,b.input||{},!!m.parent_tool_use_id);
  if(m.type=='result')last=m}});
 if(!last){const s=(r.err||r.out).trim();if(session&&/session|resume|not found/i.test(s))return agent(prompt,{cwd,session:'',model,turns,onStep,onText,onInit,signal});throw E(/log ?in|auth/i.test(s)?'login':'failed',s.slice(0,200))}
 if(last.is_error||last.subtype!='success'){const s=String(last.result||last.subtype||'');throw E(/not logged in|login|authenticat/i.test(s)?'login':/limit/i.test(s)?'limit':last.subtype=='error_max_turns'?'too_long':'failed',s.slice(0,200))}
 return{text:String(last.result||text).trim(),session:last.session_id||sid}}

// ---------- 一直開著的大腦（Anthropic 官方建議聊天用的「持續對話」模式），在背景常駐 ----------
// 大腦是 Mac 上一個獨立在跑的程式：畫面重開（更新、阿照改程式）它照樣做完手上的事，畫面回來再接著讀它的進度。
// 送話：寫一行到 brain-in.jsonl；它的每個動作、每段文字都寫進 brain-out.jsonl，畫面從上次讀到的地方接著讀。
const q=s=>"'"+String(s).replace(/'/g,"'\\''")+"'";
const LIVE_ARGS=(m,ws)=>['-p','--input-format','stream-json','--output-format','stream-json','--verbose','--include-partial-messages','--model',m,'--max-turns','200',
 '--allowedTools',TOOLS,'--disallowedTools',GM_NO,'--permission-mode','dontAsk','--setting-sources',SRC,'--settings',HOOKS(ws),'--add-dir',home,'--no-chrome'];
// 一直開著的大腦可以有好幾個（阿照本人、分流用的小腦袋），各自一個資料夾、各自的輸入輸出檔
export function live(argsOf){let W='',reader=null,onEv=null,dbg={ticks:0,lines:0,err:'',pos:0};

// 叫醒大腦：已經在跑就沿用（不打斷手上的事）；restart=true 時重開（例如規則換新了，而且它閒著）
async function daemon({cwd,model='opus',restart=false}={}){await find();W=cwd;const env=ENV.filter(x=>x!='-u').map(k=>'-u '+k).join(' ')+' '+NB.join(' '),id=Date.now();
 const run=`${[...(argsOf||LIVE_ARGS)(model,cwd)].map(q).join(' ')}`;
 const sh=`cd ${q(cwd)} || exit 1
P=brain.pid; alive(){ [ -f $P ] && kill -0 "$(cat $P)" 2>/dev/null; }
if alive && [ ${restart?1:0} = 0 ]; then echo running; exit 0; fi
if alive; then o=$(cat $P); /usr/bin/pkill -TERM -P "$o" 2>/dev/null; kill "$o" 2>/dev/null; sleep 0.3; fi
# 不清空 brain-out.jsonl（畫面記著讀到的位置，清空會讓畫面讀不到新回覆）；太大才整本換新，畫面會發現位置超過檔案大小而從頭讀
s=$(wc -c < brain-out.jsonl 2>/dev/null | tr -d ' '); s=\${s:-0}; if [ "$s" -gt 20000000 ]; then /bin/mv -f brain-out.jsonl brain-out.old.jsonl; fi
: > brain-in.jsonl; printf '%s\\n' '{"type":"daemon","id":${id}}' >> brain-out.jsonl; : > brain-err.log
nohup /bin/bash -c 'echo $$ > brain.pid; /usr/bin/tail -n0 -F brain-in.jsonl | /usr/bin/env ${env} ${q(bin).replace(/'/g,"'\\''")} ${run.replace(/'/g,"'\\''")} >> brain-out.jsonl 2>> brain-err.log; printf "%s\\n" "{\\"type\\":\\"daemon\\",\\"subtype\\":\\"exit\\"}" >> brain-out.jsonl' >/dev/null 2>&1 &
sleep 0.2; echo started`;
 const r=await D.childProcess.exec(sh);return /started/.test(r.stdout)?'started':'running'}
// 從上次讀到的位置（位元組）接著讀大腦的輸出；每一行交給 on(事件, 讀到的位置)
// 每秒短短問一次「紀錄本有沒有新的」（不用一直開著的接收線：在 Übersicht 裡那種線會無聲無息斷掉）
// pos 是讀到的位元組位置；只吃完整的行，半行留到下次；記著的位置比檔案大（檔案換新過）就從頭讀
function follow(cwd,from,on){unfollow();onEv=on;const me={};reader=me;let pos=Math.max(0,from|0);const enc=new TextEncoder();
 const tick=async()=>{if(reader!==me)return;let wait=800;dbg.ticks++;dbg.pos=pos;
  try{const r=await D.childProcess.exec(`cd ${q(cwd)} && touch brain-out.jsonl && s=$(wc -c < brain-out.jsonl | tr -d ' ') && f=${pos} && { [ "$f" -le "$s" ] || f=0; } && echo "@@$f" && tail -c +$((f+1)) brain-out.jsonl | head -c 300000`);
   if(reader!==me)return;const o=r.stdout||'',k=o.indexOf('\n');if(o.startsWith('@@')&&k>0){pos=+o.slice(2,k)||0;const body=o.slice(k+1),end=body.lastIndexOf('\n');
    if(end>=0){wait=60;for(const l of body.slice(0,end).split('\n')){pos+=enc.encode(l).length+1;dbg.lines++;if(!l.trim())continue;let m;try{m=JSON.parse(l)}catch{continue}try{onEv?.(m,pos)}catch(x){console.error(x)}}}
    // 一整行超過 30 萬字（例如工具回來一大包資料、截圖）：以前會卡在這行永遠讀不過去，畫面就一直「還在做」。改成單獨把這一行整行讀完
    else if(enc.encode(body).length>=290000){const f0=pos,r2=await D.childProcess.exec(`cd ${q(cwd)} && tail -c +$((${f0}+1)) brain-out.jsonl | head -n 1 | head -c 40000000`);if(reader!==me)return;const L=(r2.stdout||'');
     if(L.endsWith('\n')){const l=L.slice(0,-1);pos=f0+enc.encode(l).length+1;dbg.lines++;dbg.big=(dbg.big||0)+1;wait=30;let m=null;try{m=JSON.parse(l)}catch{}if(m)try{onEv?.(m,pos)}catch(x){console.error(x)}}}}}
  catch(x){wait=2000;dbg.err=String(x?.message||x).slice(0,120)}
  if(reader===me)setTimeout(tick,wait)};
 tick();return me}
function unfollow(){reader=null}
// 說一句話：文字加上可有可無的圖片
async function send(text,images=[]){const content=[...images.map(i=>({type:'image',source:{type:'base64',media_type:i.type,data:i.data}})),{type:'text',text}];
 await D.fs.appendFile(W+'/brain-in.jsonl',JSON.stringify({type:'user',message:{role:'user',content}})+'\n','utf8')}
// 停下手上這件（官方的中斷指令）
async function interrupt(){await D.fs.appendFile(W+'/brain-in.jsonl',JSON.stringify({type:'control_request',request_id:'stop'+Date.now(),request:{subtype:'interrupt'}})+'\n','utf8').catch(()=>{})}
// 大腦還活著嗎（看 brain.pid）
async function alive(){try{const r=await D.childProcess.exec(`cd ${q(W)} && [ -f brain.pid ] && kill -0 "$(cat brain.pid)" 2>/dev/null && echo yes || echo no`);return /yes/.test(r.stdout)}catch{return true}}
async function brainErr(){try{return(await D.fs.readFile(W+'/brain-err.log','utf8')).slice(-400)}catch{return''}}

return{daemon,follow,unfollow,send,interrupt,alive,brainErr,dbg:()=>({...dbg,following:!!reader})}}
const main=live();export const{daemon,follow,unfollow,send,interrupt,alive,brainErr,dbg}=main;
// 分流用的小腦袋：最快的模型、不給任何工具、每次只回一行 JSON（規則在它資料夾的 CLAUDE.md）
export const ROUTER_ARGS=(m,ws)=>['-p','--input-format','stream-json','--output-format','stream-json','--verbose','--model',m,'--max-turns','1','--tools','','--permission-mode','dontAsk','--setting-sources','project','--strict-mcp-config','--mcp-config','{"mcpServers":{}}','--disable-slash-commands','--no-chrome','--no-session-persistence','--settings','{"alwaysThinkingEnabled":false,"env":{"MAX_THINKING_TOKENS":"0"}}'];
export const router=live(ROUTER_ARGS);

// ---------- Gmail 直接連線（不經過「郵件」App、不下載信）----------
// 叫一次最快的模型，只准用 Gmail 的工具；信的內容直接從 Gmail 回來的原始資料拿（不讓模型重打，免得打錯）。
// 回傳 {ok, raw:[工具回來的 JSON], servers:[連線狀態], text}
export let onSrc=null;export const setOnSrc=f=>onSrc=f;
export async function gmail(prompt,o={}){const g=await gmail1(prompt,o,SRC);if(g.gmailOn)return g;
 const alt=SRC=='project'?'user,project':'project',h=await gmail1(prompt,o,alt);if(h.gmailOn){SRC=alt;onSrc?.(alt);return h}return{...g,tried:[SRC,alt],alt:{servers:h.servers}}}
async function gmail1(prompt,{tools=GM_READ,model='haiku',idle=60000,turns=8}={},src){await find();const raw=[];let init=null,last=null;
 const args=['-p','--output-format','stream-json','--verbose','--model',model,'--max-turns',String(turns),'--tools','','--allowedTools',tools.join(','),'--disallowedTools',GM_NO,
  '--permission-mode','dontAsk','--setting-sources',src,'--disable-slash-commands','--no-chrome','--no-session-persistence','--settings','{"alwaysThinkingEnabled":false}'];
 const r=await claude(args,{input:prompt,idle,max:180000,onLine:m=>{
  if(m.type=='system'&&m.subtype=='init')init=m;
  if(m.type=='user')for(const b of m.message?.content||[])if(b.type=='tool_result'){const c=Array.isArray(b.content)?b.content.map(x=>x.text||'').join(''):String(b.content||'');try{raw.push(JSON.parse(c))}catch{raw.push({text:c.slice(0,400)})}}
  if(m.type=='result')last=m}});
 const servers=(init?.mcp_servers||[]).map(x=>({name:x.name,status:x.status})),gtools=(init?.tools||[]).filter(t=>/gmail/i.test(t));
 if(!last)throw E(/log ?in|auth/i.test(r.out+r.err)?'login':'failed',(r.err||r.out).trim().slice(0,200));
 return{ok:!last.is_error,raw,servers,gtools,src,gmailOn:servers.some(x=>/gmail/i.test(x.name)&&x.status=='connected')||gtools.length>0,text:String(last.result||'').trim()}}
// 檢查用：這台 Mac 的 Claude 版本、登入方式、看得到哪些連好的服務（只讀，不改任何設定）
export async function diagMcp(){await find();const o={bin};const T=(s,n=1500)=>String(s||'').trim().slice(-n);
 try{const v=await claude(['--version'],{idle:20000});o.version=T(v.out,80)}catch(e){o.version='ERR '+e.code}
 try{const a=await claude(['auth','status'],{idle:20000});o.auth=T(a.out+a.err,600)}catch(e){o.auth='ERR '+e.code}
 try{const l=await claude(['mcp','list'],{idle:90000,max:120000});o.mcpList=T(l.out+l.err,2000)}catch(e){o.mcpList='ERR '+e.code}
 const probe=async(extra)=>{let init=null;const args=['-p','--output-format','stream-json','--verbose','--model','haiku','--max-turns','1','--tools','','--permission-mode','dontAsk','--no-session-persistence','--no-chrome'];
  try{const r=await proc('/usr/bin/env',[...ENV,...extra,bin,...args],{input:'只回 OK',idle:90000,max:120000,onLine:m=>{if(m.type=='system'&&m.subtype=='init')init=m}});
   return{servers:(init?.mcp_servers||[]).map(x=>x.name+':'+x.status),gtools:(init?.tools||[]).filter(t=>/gmail/i.test(t)).length,apiKeySource:init?.apiKeySource,err:init?'':T(r.err+r.out,300)}}catch(e){return{err:'ERR '+e.code}}};
 o.probe=await probe(NB);o.probeNoSearch=await probe([...NB,'ENABLE_TOOL_SEARCH=false']);o.src=SRC;
 return o}
