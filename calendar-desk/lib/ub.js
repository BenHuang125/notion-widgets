// 在 Übersicht 裡跑的時候用：把「指令、檔案、資料」接到 Übersicht 自己的指令通道（POST /run/），
// 讓同一套畫面和功能不用改就能貼在桌面層。在 Claude 的 App 裡這個檔什麼都不做。
(()=>{if(!/\.widget\//.test(location.pathname)||window.claude)return;document.documentElement.classList.add('ub');
// 阿照的介面視窗（永遠在最前面的那個）：同一套程式，只顯示阿照的面板
const PANEL=/[?&]panel=1/.test(location.search);window.UBPANEL=PANEL;if(PANEL)document.documentElement.classList.add('panel');
const q=s=>"'"+String(s).replace(/'/g,"'\\''")+"'",B64=u=>{let s='';for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode(...u.subarray(i,i+8192));return btoa(s)},enc=t=>B64(new TextEncoder().encode(t)),dec=b=>{const s=atob(b),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return u};
const P=p=>{p=String(p);return p=='~'?'"$HOME"':p.startsWith('~/')?'"$HOME"/'+q(p.slice(2)):q(p)};
const X='\n__UBX:';
// 執行一段 shell；stdout 一邊收一邊交給 onOut；最後回傳 {code,err}
async function sh(cmd,{input=null,onOut}={}){const body=`T=$(/usr/bin/mktemp -t ub);{ ${input!=null?`printf %s ${q(enc(input))} | /usr/bin/base64 -D | `:''}( ${cmd}
) ${input!=null?'':'</dev/null'}; } 2>"$T";c=$?;printf '${X}%s:' "$c";/usr/bin/head -c 4000 "$T" | /usr/bin/base64;/bin/rm -f "$T"`;
 const r=await fetch('/run/',{method:'POST',body});const rd=r.body.getReader(),td=new TextDecoder();let buf='',sent=0;
 for(;;){const{value,done}=await rd.read();if(value)buf+=td.decode(value,{stream:!done});if(done)break;const i=buf.indexOf(X,Math.max(0,sent-1));let safe=i>=0?i:buf.length;if(i<0)for(let k=Math.min(X.length-1,buf.length);k>1;k--)if(X.startsWith(buf.slice(-k))){safe=buf.length-k;break}if(onOut&&safe>sent){onOut(buf.slice(sent,safe));sent=safe}}
 const i=buf.lastIndexOf(X);if(i<0)throw new Error('EIO: 指令沒有回應');if(onOut&&i>sent)onOut(buf.slice(sent,i));const[c,e]=buf.slice(i+X.length).split(':');
 return{out:buf.slice(0,i),code:+c,err:e?new TextDecoder().decode(dec(e.trim())):''}}
const ok=async(cmd,o)=>{const r=await sh(cmd,o);if(r.code){const m=r.err.trim()||('exit '+r.code);throw new Error((/No such file/.test(m)?'ENOENT: ':/Permission denied|Operation not permitted/.test(m)?'EPERM: ':/File exists/.test(m)?'EEXIST: ':/Directory not empty/.test(m)?'ENOTEMPTY: ':'')+m)}return r.out};
// ---- 檔案 ----
const fs={
 async readFile(p,e){const b=dec((await ok(`/usr/bin/base64 -i ${P(p)}`)).replace(/\s/g,''));return e=='utf8'?new TextDecoder().decode(b):e=='base64'?B64(b):b},
 async writeFile(p,d,e){const b=typeof d=='string'?(e=='base64'?d:enc(d)):B64(d);await ok(`printf %s ${q(b)} | /usr/bin/base64 -D > ${P(p)}`)},
 async appendFile(p,d,e){const b=typeof d=='string'?(e=='base64'?d:enc(d)):B64(d);await ok(`printf %s ${q(b)} | /usr/bin/base64 -D >> ${P(p)}`)},
 async readdir(p){const o=await ok(`cd ${P(p)} && for f in * .[!.]* ..?*; do [ -e "$f" ] || [ -L "$f" ] || continue; t=F; [ -d "$f" ] && t=D; [ -L "$f" ] && t=L; printf '%s\\t%s\\0' "$t" "$f"; done`);
  return o.split('\0').filter(Boolean).map(l=>{const t=l[0],n=l.slice(2);return{name:n,isFile:t=='F',isDirectory:t=='D',isSymbolicLink:t=='L'}})},
 async stat(p){const[s,m,c,b,t]=(await ok(`/usr/bin/stat -L -f '%z %Fm %Fc %FB %HT' ${P(p)}`)).trim().split(' ');return{size:+s,mode:0,mtimeMs:m*1e3,ctimeMs:c*1e3,birthtimeMs:b*1e3,isFile:t=='Regular',isDirectory:t=='Directory',isSymbolicLink:false}},
 async lstat(p){const[s,m,c,b,...t]=(await ok(`/usr/bin/stat -f '%z %Fm %Fc %FB %HT' ${P(p)}`)).trim().split(' ');const T=t.join(' ');return{size:+s,mode:0,mtimeMs:m*1e3,ctimeMs:c*1e3,birthtimeMs:b*1e3,isFile:T=='Regular File',isDirectory:T=='Directory',isSymbolicLink:T=='Symbolic Link'}},
 async exists(p){return(await sh(`[ -e ${P(p)} ] || [ -L ${P(p)} ]`)).code==0},
 async mkdir(p,o){await ok(`/bin/mkdir ${o?.recursive?'-p ':''}${P(p)}`)},
 async rm(p,o){await ok(`/bin/rm ${o?.recursive?'-r ':''}${o?.force?'-f ':''}${P(p)}`)},
 async rmdir(p){await ok(`/bin/rmdir ${P(p)}`)},
 async rename(a,b){await ok(`/bin/mv -f ${P(a)} ${P(b)}`)},
 async copyFile(a,b){await ok(`/bin/cp ${P(a)} ${P(b)}`)},
 async realpath(p){return(await ok(`cd ${P(p)} 2>/dev/null && pwd -P || (cd "$(dirname ${P(p)})" && printf '%s/%s' "$(pwd -P)" "$(basename ${P(p)})")`)).trim()}};
for(const k of['stat','lstat'])fs[k]=(f=>async p=>{try{return await f(p)}catch(e){throw new Error('ENOENT: '+e.message)}})(fs[k]);
// ---- 程式 ----
function spawn(cmd,args=[],opts={}){const L={out:[],err:[],close:[],exit:[],error:[]};let inp=null,started=false,killed=false;
 const go=()=>{if(started)return;started=true;const line=`${opts.cwd?`cd ${P(opts.cwd)} && `:''}${opts.shell?cmd:[cmd,...args].map(q).join(' ')}`;
  sh(line,{input:inp,onOut:s=>{if(!killed)L.out.forEach(f=>f(s))}}).then(r=>{if(killed)return;if(r.err)L.err.forEach(f=>f(r.err));L.exit.forEach(f=>f(r.code,null));L.close.forEach(f=>f(r.code,null))},e=>L.error.forEach(f=>f(e)))};
 setTimeout(()=>{if(inp==null)go()},0);
 return{pid:Promise.resolve(null),stdout:{on:(_,f)=>L.out.push(f)},stderr:{on:(_,f)=>L.err.push(f)},on:(e,f)=>(L[e]||(L[e]=[])).push(f),
  stdin:{write:async d=>{inp=(inp||'')+d},end:async()=>{if(inp==null)inp='';go()}},kill:async()=>{if(killed)return;killed=true;L.close.forEach(f=>f(null,'SIGTERM'))}}}
const childProcess={spawn,async exec(c,o={}){const r=await sh(`${o.cwd?`cd ${P(o.cwd)} && `:''}${c}`,{input:o.input??null});return{stdout:r.out,stderr:r.err,code:r.code,signal:null,truncated:false}}};
let HOME='';const homedir=async()=>HOME||=(await ok('printf %s "$HOME"'));
const os={platform:async()=>'darwin',arch:async()=>'arm64',homedir,tmpdir:async()=>(await ok('printf %s "${TMPDIR:-/tmp}"')).replace(/\/$/,''),username:async()=>(await ok('id -un')).trim()};
const shell={openPath:p=>ok(`/usr/bin/open ${P(p)}`).then(()=>{}),showItemInFolder:p=>ok(`/usr/bin/open -R ${P(p)}`).then(()=>{}),
 trashItem:p=>ok(`f=${P(p)};n=$(basename "$f");d="$HOME/.Trash/$n";[ -e "$d" ] && d="$HOME/.Trash/$(date +%H%M%S)-$n";/bin/mv "$f" "$d"`).then(()=>{})};
// ---- 視窗：Übersicht 的桌面層。位置、大小交給外面那層（index.jsx）擺 ----
let box={x:0,y:0,width:innerWidth,height:innerHeight};addEventListener('message',e=>{if(e.data?.ub=='loc'){if(e.data.loc?.ll){window.__ubLoc={...e.data.loc,at:Date.now()};window.__ubLocErr=''}else window.__ubLocErr=String(e.data.err||'Mac 沒有給位置').slice(0,120);dispatchEvent(new CustomEvent('ubloc'))}});
const win={setOptions:async o=>({applied:'now',reloading:false,options:o}),getOptions:async()=>({options:{},applied:{}}),place:async p=>({width:box.width,height:box.height}),show:async()=>{},hide:async()=>{},getBounds:async()=>box,
 setBounds:async b=>{box={...box,...b};const s=document.documentElement.style;s.setProperty('--bx',box.x+'px');s.setProperty('--by',box.y+'px');s.setProperty('--bw',box.width+'px');s.setProperty('--bh',box.height+'px')},print:async()=>false,setIgnoreMouseEvents:async()=>{},setVisibleOnAllWorkspaces:async()=>{}};
const scr=()=>{const s=screen,top=s.availTop??(s.height-s.availHeight);return{id:1,label:'',bounds:{x:0,y:0,width:s.width,height:s.height},workArea:{x:s.availLeft||0,y:top,width:s.availWidth,height:s.availHeight},size:{width:s.width,height:s.height},workAreaSize:{width:s.availWidth,height:s.availHeight},scaleFactor:devicePixelRatio,rotation:0,internal:true}};
const G=['full-access','overlay','notifications','menu-bar','shortcuts'],st=Object.fromEntries(G.map(k=>[k,'granted']));
const desktop={install:{state:async()=>'installed',request:async()=>'installed',open:async()=>'opened'},permissions:{state:async n=>n?st[n]:{...st},request:async()=>({...st}),manage:async()=>{}},
 window:win,Menu:{setApplicationMenu:async()=>{},popup:async()=>{}},app:{dock:{setIcon:async()=>({written:false}),setBadge:async()=>false,setProgress:async()=>false,setMenu:async()=>false}},
 fs,childProcess,os,shell,screen:{getCursorScreenPoint:async()=>({x:0,y:0}),getAllDisplays:async()=>[scr()]},globalShortcut:{register:async()=>false,unregister:async()=>{},unregisterAll:async()=>{}},
 notification:{show:async({body})=>{await sh(`/usr/bin/osascript -e ${q('display notification '+JSON.stringify(String(body).slice(0,300))+' with title "阿照"')}`)}},tray:{set:async()=>false,remove:async()=>{}},ub:true};
// ---- 資料：存在這台 Mac 的一個檔案裡（原本存在 Claude 的資料庫） ----
const DIR='~/Library/Application Support/CalendarDesk',FILE=DIR+'/db.json';let D={},subs=[],wt=null,loaded=null;
// 桌面和阿照的介面視窗會同時開著，共用這個檔：改之前先讀最新的、只改自己那一筆、立刻寫回；別人改了（檔案時間變了）就重讀、重畫
let M=0,chain=Promise.resolve();const mt=async()=>{try{return(await fs.stat(FILE)).mtimeMs}catch{return 0}};
const read=async()=>{try{D=JSON.parse(await fs.readFile(FILE,'utf8'))}catch{D=D||{}}M=await mt()};
const load=()=>loaded||=read();
const save=()=>{};
const fire=p=>subs.forEach(s=>{if(s.p==p||p.startsWith(s.c+'/'))s.f()});
const write=op=>chain=chain.then(async()=>{await load();if(await mt()!=M)await read();const p=op();await fs.mkdir(DIR,{recursive:true}).catch(()=>{});const t=FILE+'.'+Math.random().toString(36).slice(2)+'.tmp';await fs.writeFile(t,JSON.stringify(D));await fs.rename(t,FILE);M=await mt();if(p)fire(p)});
setInterval(async()=>{if(!loaded)return;const m=await mt();if(m&&m!=M){await read();subs.forEach(x=>x.f())}},2000);
const clone=v=>v==null?v:JSON.parse(JSON.stringify(v)),mg=(a,b)=>{for(const k in b)if(b[k]&&typeof b[k]=='object'&&!Array.isArray(b[k])&&a[k]&&typeof a[k]=='object'&&!Array.isArray(a[k]))mg(a[k],b[k]);else a[k]=b[k];return a};
const db={doc:p=>({get:async()=>{await load();return{exists:p in D,data:()=>clone(D[p])}},set:async d=>write(()=>{D[p]=clone(d);return p}),update:async d=>{let miss=false;await write(()=>{if(!(p in D)){miss=true;return}mg(D[p],clone(d));return p});if(miss)throw new Error('not-found: '+p)},delete:async()=>write(()=>{delete D[p];return p}),
  onSnapshot:(n,err)=>{const s={p,f:()=>n({exists:p in D,data:()=>clone(D[p]),metadata:{fromCache:false}})};subs.push(s);load().then(s.f,err);return()=>subs.splice(subs.indexOf(s),1)}}),
 collection:c=>({onSnapshot:(n,err)=>{const s={c,f:()=>n({docs:Object.keys(D).filter(k=>k.startsWith(c+'/')&&!k.slice(c.length+1).includes('/')).map(k=>({id:k.slice(c.length+1),exists:true,data:()=>clone(D[k])})),metadata:{fromCache:false}})};subs.push(s);load().then(s.f,err);return()=>subs.splice(subs.indexOf(s),1)}})};
// ---- 跟 Claude 說話：用這台 Mac 的 Claude Code（原本用 Claude App 的連線） ----
async function sample(msgs,{signal,onText}={}){const home=await homedir();let bin='';for(const p of[home+'/.local/bin/claude',home+'/.claude/local/claude','/opt/homebrew/bin/claude','/usr/local/bin/claude'])if(await fs.exists(p)){bin=p;break}
 if(!bin)throw Object.assign(new Error('missing'),{code:'missing'});const sys=msgs[0]?.content||'',conv=msgs.slice(1).map(m=>(m.role=='user'?'Ben：':'阿照：')+m.content).join('\n\n');
 const env=['CLAUDECODE','CLAUDE_CODE_ENTRYPOINT','CLAUDE_CODE_OAUTH_TOKEN','CLAUDE_CONFIG_DIR','ANTHROPIC_API_KEY','ANTHROPIC_AUTH_TOKEN','ANTHROPIC_BASE_URL'].map(k=>'-u '+k).join(' ');
 const r=await sh(`cd "$HOME" && /usr/bin/env ${env} ${q(bin)} -p --model haiku --output-format text --max-turns 1 --disallowedTools 'Bash,Edit,Write,WebFetch,WebSearch,Read,Glob,Grep,Task,mcp__*'`,{input:sys+'\n\n---\n\n'+conv+'\n\n阿照：',onOut:s=>onText?.({text:s})});
 if(signal?.aborted)throw{code:'cancelled'};if(r.code)throw Object.assign(new Error(r.err),{code:/login|auth/i.test(r.err)?'login':'fail'});return{text:r.out.trim()}}
// ---- 第一次在這裡打開：把搬家時帶過來的設定放進來 ----
const seed=(async()=>{try{if(PANEL){try{const s=JSON.parse(await fs.readFile(DIR+'/lsnap.json','utf8'));for(const k in s)localStorage.setItem(k,s[k])}catch{}localStorage.setItem('ubSeeded','1');return}if(localStorage.getItem('ubSeeded'))return;const s=JSON.parse(await fs.readFile(DIR+'/ls.json','utf8'));for(const k in s)localStorage.setItem(k,s[k]);localStorage.setItem('ubSeeded','1')}catch{}})();
// 心跳：讓舊的視窗知道這邊真的在跑，才會退場；出錯記下來方便查
const beat=()=>sh(`/bin/mkdir -p ${P(DIR)} && /bin/date +%s > ${P(DIR+'/alive')}`).catch(()=>{});window.ubBeat=()=>{if(window.__beat)return;window.__beat=1;beat();setInterval(beat,60000)};
addEventListener('error',e=>sh(`/bin/mkdir -p ${P(DIR)} && printf '%s\n' ${q(new Date().toISOString()+' '+String(e.message||e.error).slice(0,300))} >> ${P(DIR+'/ub-errors.log')}`).catch(()=>{}));
addEventListener('unhandledrejection',e=>sh(`printf '%s\n' ${q(new Date().toISOString()+' P '+String(e.reason?.message||e.reason).slice(0,300))} >> ${P(DIR+'/ub-errors.log')}`).catch(()=>{}));
parent.postMessage({ub:'ready'},'*');window.claude={use:async n=>{await seed;return n=='desktop'?desktop:n=='db'?db:n=='sample'?sample:null}};window.UB=true})();
