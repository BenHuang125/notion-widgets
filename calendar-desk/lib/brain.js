// 變色龍的大腦：在背景叫這台 Mac 上的 Claude Code 做事。只管「怎麼叫、怎麼停、怎麼收結果」，不管畫面。
// 安全：每次只給這裡列出的工具，沒列的一律不能用；不載入使用者的外掛、連接器和設定。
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
const claude=(args,o)=>proc('/usr/bin/env',[...ENV,bin,...args],o);
async function find(){if(bin)return bin;for(const p of['/.local/bin/claude','/.claude/local/claude'].map(x=>home+x).concat('/opt/homebrew/bin/claude','/usr/local/bin/claude'))if(await D.fs.exists(p))return bin=p;
 const r=await proc('/bin/zsh',['-lc','command -v claude'],{idle:15000}).catch(()=>null),p=r?.out.trim().split('\n').pop();if(p?.startsWith('/'))return bin=p;throw E('missing')}
export async function status(){await find();const v=await claude(['--version'],{idle:20000}),a=await claude(['auth','status'],{idle:20000});let j={};try{j=JSON.parse(a.out)}catch{}
 return{version:v.out.trim().slice(0,60),loggedIn:!!j.loggedIn,method:String(j.authMethod||''),plan:String(j.subscriptionType||'')}}
// Claude Code 太舊時（2.1.270 以前 -p 模式連不上 Chrome），自己更新到最新版（裝在使用者自己的資料夾，不用管理員密碼）
export const verNum=v=>{const m=String(v||'').match(/(\d+)\.(\d+)\.(\d+)/);return m?(+m[1])*1e6+(+m[2])*1e3+(+m[3]):0};
export async function upgrade(){await find();const r=await claude(['update'],{idle:240000,max:300000});return String(r.out+r.err).trim().slice(-400)}
export const login=()=>find().then(()=>claude(['auth','login'],{idle:3e5,max:3e5}));
// 安全檢查（bin/guard、bin/guard-web）直接用 --settings 交給 Claude Code：
// 放在資料夾的 .claude/settings.json 的話，資料夾沒被「信任」時 Claude Code 會略過裡面的安全檢查，所以不能只靠那個檔。
const HOOKS=ws=>JSON.stringify({hooks:{PreToolUse:[{matcher:'Bash|Write|Edit',hooks:[{type:'command',command:`/bin/bash "${ws}/bin/guard"`}]},{matcher:'mcp__claude-in-chrome__.*',hooks:[{type:'command',command:`/bin/bash "${ws}/bin/guard-web"`}]}]}});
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
// ---------- 用 Ben 自己的 Chrome 做事（地圖找店、拿位置、填訂位） ----------
// 只給瀏覽器工具；每個動作先經過阿照資料夾裡的 bin/guard-web（付款、密碼、帳號設定打不開；網頁上只能跑固定的小程式；打字要 Ben 先按同意）。
// Chrome 沒開也沒關係：先在背景把 Chrome 叫起來（不搶畫面），等擴充功能連上再開始。
// Chrome 一直藏在背後：Ben 沒在用 Chrome 的話，阿照工作時每 2 秒把 Chrome 藏起來，畫面上只看得到書桌
const osa=s=>proc('/usr/bin/osascript',['-e',s],{idle:8000}).then(r=>String(r.out).trim()).catch(()=>'');
const frontApp=()=>osa('tell application "System Events" to get name of first application process whose frontmost is true');
const hideChrome=()=>osa('tell application "System Events" to if exists application process "Google Chrome" then set visible of application process "Google Chrome" to false');
export async function web(prompt,{cwd,model='sonnet',turns=25,idle=150000,max=240000,read='',onStep,onInit,onText,onResult,signal}={}){
 await find();const before=await frontApp(),keep=/Google Chrome/.test(before);
 try{await proc('/usr/bin/open',['-g','-j','-a','Google Chrome'],{idle:15000})}catch{}
 let tick=null;if(!keep){hideChrome();tick=setInterval(hideChrome,2000)}
 let last=null,text='',used=0;const calls={};
 const args=['-p','--output-format','stream-json','--verbose','--tools',read?'Read':'','--chrome','--allowedTools',read?`mcp__claude-in-chrome,Read(/${read})`:'mcp__claude-in-chrome','--strict-mcp-config','--mcp-config','{"mcpServers":{}}','--setting-sources','project','--settings',HOOKS(cwd),'--disable-slash-commands','--no-session-persistence','--permission-mode','dontAsk','--max-turns',String(turns),'--model',model];
 let r;try{r=await claude(args,{input:prompt,cwd,idle,max,signal,onLine:m=>{
  if(m.type=='system'&&m.subtype=='init')onInit?.({tools:(m.tools||[]).filter(x=>/chrome/i.test(x)),mcp:m.mcp_servers||[],version:m.claude_code_version,perm:m.permissionMode});
  if(m.type=='assistant')for(const b of m.message?.content||[]){if(b.type=='tool_use'){used++;calls[b.id]={name:b.name.replace('mcp__claude-in-chrome__',''),input:b.input||{}};onStep?.(calls[b.id].name,b.input||{})}if(b.type=='text'){text=b.text;onText?.(b.text)}}
  // 工具真正回傳的內容（例如讀店家清單的結果）直接交出去，不經過阿照轉述，資料不會被改到
  if(m.type=='user')for(const b of m.message?.content||[])if(b.type=='tool_result'&&calls[b.tool_use_id]){const c=calls[b.tool_use_id],out=Array.isArray(b.content)?b.content.filter(x=>x.type=='text').map(x=>x.text).join('\n'):String(b.content||'');onResult?.(c.name,c.input,out,!!b.is_error)}
  if(m.type=='result')last=m}})}finally{if(tick){clearInterval(tick);setTimeout(hideChrome,1500)}}
 if(!last)throw E(/log ?in|auth/i.test(r.out+r.err)?'login':'failed',(r.err||r.out).trim().slice(0,200));
 if(last.is_error||last.subtype!='success'){const s=String(last.result||last.subtype||'');throw E(/not logged in|login|authenticat/i.test(s)?'login':/limit/i.test(s)?'limit':last.subtype=='error_max_turns'?'too_long':/not connected|no browsers|extension/i.test(s)?'chrome':'failed',s.slice(0,200))}
 const out=String(last.result||text).trim();if(/browser extension is not connected|no browsers are connected/i.test(out))throw E('chrome',out.slice(0,200));
 // 沒有真的用到瀏覽器（例如瀏覽器工具沒載入），回來的字不能信
 if(!used)throw E('chrome','瀏覽器工具沒有載入：'+out.slice(0,120));return out}
export const showChrome=()=>proc('/usr/bin/open',['-a','Google Chrome'],{idle:15000}).catch(()=>{});
export const say=e=>({missing:'這台 Mac 找不到 Claude Code，所以我還不能上網查。',login:'Claude Code 還沒登入，登入一次我就能上網查了。',limit:'Claude 用量到上限了，晚點再試。',stuck:'等太久沒有回應，我先停下來了。',too_long:'這件事太大，我做到一半停了。分小一點再叫我。',cancelled:'好，不查了。',chrome:'Chrome 沒有連上：要用你的 Chrome，Chrome 裡的 Claude 擴充功能要登入同一個 Claude 帳號。'})[e?.code]||'沒有成功：'+String(e?.message||e).slice(0,120);

// ---------- 阿照的大腦（桌面層版）：真的會動手的助理 ----------
// 在阿照自己的工作資料夾裡跑 Claude Code：會下指令、讀寫檔案、上網、看圖、派小幫手（.claude/agents 裡的）。
// 規則和小幫手寫在那個資料夾的 CLAUDE.md；危險的指令由 bin/guard 擋下。對話接續用 session。
const TOOLS='Bash,Read,Write,Edit,Glob,Grep,WebSearch,WebFetch,Task,Agent,TodoWrite';
export async function agent(prompt,{cwd,session='',model='sonnet',turns=80,onStep,onText,onInit,signal}={}){
 await find();let text='',last=null,sid=session;
 const args=['-p','--output-format','stream-json','--verbose','--include-partial-messages','--model',model,'--max-turns',String(turns),
  '--allowedTools',TOOLS,'--permission-mode','dontAsk','--setting-sources','project','--settings',HOOKS(cwd),'--strict-mcp-config','--mcp-config','{"mcpServers":{}}','--add-dir',home,'--no-chrome'];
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
 '--allowedTools',TOOLS,'--permission-mode','dontAsk','--setting-sources','project','--settings',HOOKS(ws),'--strict-mcp-config','--mcp-config','{"mcpServers":{}}','--add-dir',home,'--no-chrome'];
let W='',reader=null,onEv=null;
// 叫醒大腦：已經在跑就沿用（不打斷手上的事）；restart=true 時重開（例如規則換新了，而且它閒著）
export async function daemon({cwd,model='opus',restart=false}={}){await find();W=cwd;const env=ENV.filter(x=>x!='-u').map(k=>'-u '+k).join(' '),id=Date.now();
 const run=`${[...LIVE_ARGS(model,cwd)].map(q).join(' ')}`;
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
export function follow(cwd,from,on){unfollow();onEv=on;const me={};reader=me;let pos=Math.max(0,from|0);const enc=new TextEncoder();
 const tick=async()=>{if(reader!==me)return;let wait=800;
  try{const r=await D.childProcess.exec(`cd ${q(cwd)} && touch brain-out.jsonl && s=$(wc -c < brain-out.jsonl | tr -d ' ') && f=${pos} && { [ "$f" -le "$s" ] || f=0; } && echo "@@$f" && tail -c +$((f+1)) brain-out.jsonl | head -c 300000`);
   if(reader!==me)return;const o=r.stdout||'',k=o.indexOf('\n');if(o.startsWith('@@')&&k>0){pos=+o.slice(2,k)||0;const body=o.slice(k+1),end=body.lastIndexOf('\n');
    if(end>=0){wait=60;for(const l of body.slice(0,end).split('\n')){pos+=enc.encode(l).length+1;if(!l.trim())continue;let m;try{m=JSON.parse(l)}catch{continue}try{onEv?.(m,pos)}catch(x){console.error(x)}}}}}
  catch(x){wait=2000}
  if(reader===me)setTimeout(tick,wait)};
 tick();return me}
export function unfollow(){reader=null}
// 說一句話：文字加上可有可無的圖片
export async function send(text,images=[]){const content=[...images.map(i=>({type:'image',source:{type:'base64',media_type:i.type,data:i.data}})),{type:'text',text}];
 await D.fs.appendFile(W+'/brain-in.jsonl',JSON.stringify({type:'user',message:{role:'user',content}})+'\n','utf8')}
// 停下手上這件（官方的中斷指令）
export async function interrupt(){await D.fs.appendFile(W+'/brain-in.jsonl',JSON.stringify({type:'control_request',request_id:'stop'+Date.now(),request:{subtype:'interrupt'}})+'\n','utf8').catch(()=>{})}
// 大腦還活著嗎（看 brain.pid）
export async function alive(){try{const r=await D.childProcess.exec(`cd ${q(W)} && [ -f brain.pid ] && kill -0 "$(cat brain.pid)" 2>/dev/null && echo yes || echo no`);return /yes/.test(r.stdout)}catch{return true}}
export async function brainErr(){try{return(await D.fs.readFile(W+'/brain-err.log','utf8')).slice(-400)}catch{return''}}
