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
export const login=()=>find().then(()=>claude(['auth','login'],{idle:3e5,max:3e5}));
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
export const say=e=>({missing:'這台 Mac 找不到 Claude Code，所以我還不能上網查。',login:'Claude Code 還沒登入，登入一次我就能上網查了。',limit:'Claude 用量到上限了，晚點再試。',stuck:'等太久沒有回應，我先停下來了。',too_long:'這件事太大，我做到一半停了。分小一點再叫我。',cancelled:'好，不查了。'})[e?.code]||'沒有成功：'+String(e?.message||e).slice(0,120);

// ---------- 阿照的大腦（桌面層版）：真的會動手的助理 ----------
// 在阿照自己的工作資料夾裡跑 Claude Code：會下指令、讀寫檔案、上網、看圖、派小幫手（.claude/agents 裡的）。
// 規則和小幫手寫在那個資料夾的 CLAUDE.md；危險的指令由 bin/guard 擋下。對話接續用 session。
const TOOLS='Bash,Read,Write,Edit,Glob,Grep,WebSearch,WebFetch,Task,Agent,TodoWrite';
export async function agent(prompt,{cwd,session='',model='sonnet',turns=80,onStep,onText,onInit,signal}={}){
 await find();let text='',last=null,sid=session;
 const args=['-p','--output-format','stream-json','--verbose','--include-partial-messages','--model',model,'--max-turns',String(turns),
  '--allowedTools',TOOLS,'--permission-mode','dontAsk','--setting-sources','project','--strict-mcp-config','--mcp-config','{"mcpServers":{}}','--add-dir',home,'--no-chrome'];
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
