// 跟 Mac 溝通的部分：檔案、垃圾桶、行事曆、提醒事項。畫面怎麼改都不影響這裡。
let D=null;
export const useDesktop=d=>{D=d};
export const CATS=[['圖片','jpg jpeg png gif webp heic heif tiff tif bmp svg avif raw cr2 nef'],['文件','pdf doc docx pages txt md rtf odt epub hwp'],['試算表','xls xlsx csv tsv numbers ods'],['簡報','ppt pptx key odp'],['影片','mp4 mov m4v mkv avi webm'],['音樂','mp3 wav m4a aac flac aiff ogg'],['壓縮檔','zip rar 7z gz tar tgz bz2 xz'],['安裝檔','dmg pkg iso'],['設計與 3D','psd ai sketch fig xd blend glb gltf fbx obj stl usdz'],['程式','html css js ts jsx tsx py json swift sh ipynb yml yaml']].map(([n,e])=>[n,new Set(e.split(' '))]);
export const KNOWN=['螢幕截圖',...CATS.map(c=>c[0]),'應用程式','舊資料夾','其他'];
const PART=/\.(crdownload|download|part|partial|opdownload|icloud)$/i;
export const skip=n=>n.startsWith('.')||n.startsWith('~$')||n==='Icon\r'||PART.test(n);
export function folderFor(name,mtime,how,rules){
 const low=name.normalize('NFC').toLowerCase();
 for(const r of rules)if(low.includes(r.word.normalize('NFC').toLowerCase()))return r.to;
 if(how=='month'){const d=new Date(mtime);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')}
 if(/^(截圖|螢幕截圖|螢幕快照|螢幕錄影|screenshot|screen shot|screen recording|cleanshot)/i.test(name.normalize('NFC')))return'螢幕截圖';
 const e=(name.match(/\.([^.]+)$/)||[])[1]?.toLowerCase();
 return CATS.find(c=>c[1].has(e))?.[0]||'其他';
}
async function pool(a,n,f){const out=[];let i=0;await Promise.all(Array.from({length:Math.min(n,a.length)},async()=>{while(i<a.length){const k=i++;out[k]=await f(a[k])}}));return out}
export function run(cmd,args,input,ms=60000){return new Promise((ok,no)=>{
 const p=D.childProcess.spawn(cmd,args);let o='',e='',done=false;
 const t=setTimeout(()=>{if(done)return;done=true;p.kill('SIGKILL').catch(()=>{});no(new Error('TIMEOUT'))},ms);
 const end=f=>v=>{if(done)return;done=true;clearTimeout(t);f(v)};
 p.stdout.on('data',c=>o+=c);p.stderr.on('data',c=>e+=c);p.on('error',end(no));
 p.on('close',end(c=>c===0?ok(o.replace(/\n$/,'')):no(new Error(e.trim()||'exit '+c))));
 if(input!=null)(async()=>{for(let i=0;i<input.length;i+=30000)await p.stdin.write(input.slice(i,i+30000));await p.stdin.end()})().catch(()=>{});
})}
const osa=(s,args=[],ms)=>run('/usr/bin/osascript',['-',...args.map(String)],s,ms);
// 沒有副檔名的：可能是捷徑（開頭是 book…mark），歸到應用程式
async function bare(p,size){if(size>2e5)return'其他';try{const b=await D.fs.readFile(p);return b[0]==98&&b[1]==111&&b[2]==111&&b[3]==107?'應用程式':'其他'}catch{return'其他'}}
// dirs：連程式和舊資料夾一起收；minAge：自動整理時只動放了一陣子的檔案
export async function scan(root,how,rules,{minAge=0,dirs=false}={}){
 const keep=new Set([...KNOWN,...rules.map(r=>r.to)]),now=Date.now();
 const es=(await D.fs.readdir(root)).filter(e=>!e.isSymbolicLink&&!skip(e.name)&&(e.isFile||dirs&&e.isDirectory&&!keep.has(e.name.normalize('NFC'))&&!/^\d{4}-\d\d$/.test(e.name)));
 const a=await pool(es,8,async e=>{try{const p=root+'/'+e.name;if(e.isDirectory)return{name:e.name,to:/\.app$/i.test(e.name)?'應用程式':'舊資料夾',age:1e12};
  const s=await D.fs.stat(p);let to=folderFor(e.name,s.mtimeMs,how,rules);if(!e.name.includes('.')&&to=='其他'){if(minAge)return null;to=await bare(p,s.size)}return{name:e.name,to,age:Math.max(0,now-Math.max(s.mtimeMs,s.ctimeMs))}}catch{return null}});
 return a.filter(x=>x&&x.age>=minAge&&(dirs||x.to!='應用程式'));
}
export const made=async rules=>{const k=[...KNOWN,...rules.map(r=>r.to)],d=new Set((await D.fs.readdir('~/Desktop')).filter(e=>e.isDirectory).map(e=>e.name.normalize('NFC')));return[...new Set(k)].filter(n=>d.has(n))};
// 每個資料夾裡有幾樣東西
export const inside=async names=>Object.fromEntries(await Promise.all(names.map(async n=>[n,await D.fs.readdir('~/Desktop/'+n).then(L=>L.filter(e=>!skip(e.name)).length,()=>0)])));
const LOG='~/.calendar-desk-undo.json';
const readLog=async()=>{try{return JSON.parse(await D.fs.readFile(LOG,'utf8'))}catch{return[]}};
// 先寫好「復原紀錄」才開始搬；同名不覆蓋，改成加號碼
export async function move(root,files){
 const moves=[],used=new Set();
 for(const f of files){
  const dir=root+'/'+f.to,dot=f.name.lastIndexOf('.'),b=dot>0?f.name.slice(0,dot):f.name,x=dot>0?f.name.slice(dot):'';
  let t=dir+'/'+f.name,i=2;while(used.has(t.toLowerCase())||await D.fs.exists(t))t=`${dir}/${b} ${i++}${x}`;
  used.add(t.toLowerCase());moves.push([root+'/'+f.name,t]);
 }
 const log=await readLog();log.push({at:Date.now(),moves});
 await D.fs.writeFile(LOG,JSON.stringify(log.slice(-20)),'utf8');
 let n=0;const bad=[];
 for(const d of new Set(files.map(f=>root+'/'+f.to)))await D.fs.mkdir(d,{recursive:true});
 for(const[a,b]of moves)try{if(await D.fs.exists(b))throw new Error('EEXIST');await D.fs.rename(a,b);n++}catch(e){bad.push(a.split('/').pop())}
 return{n,bad};
}
export async function undo(){
 const log=await readLog(),last=log.pop();if(!last)return null;let n=0,bad=0;const left=[];
 for(const[a,b]of last.moves.slice().reverse()){try{if(!await D.fs.exists(b))continue;if(await D.fs.exists(a)){bad++;left.push([a,b]);continue}await D.fs.rename(b,a);n++}catch{bad++;left.push([a,b])}}
 if(left.length)log.push({...last,moves:left.reverse()});
 await D.fs.writeFile(LOG,JSON.stringify(log),'utf8');
 for(const d of new Set(last.moves.map(m=>m[1].slice(0,m[1].lastIndexOf('/')))))if(!d.endsWith('/螢幕截圖'))try{ // 只收掉空的；裡面只剩圖案檔也算空
  const e=(await D.fs.readdir(d)).map(x=>x.name);if(e.every(n=>n=='Icon\r'||n=='.DS_Store')){for(const n of e)await D.fs.rm(d+'/'+n);await D.fs.rmdir(d)}}catch{}
 return{n,bad};
}
export const pick=()=>osa('POSIX path of (choose folder with prompt "要整理哪個資料夾？")',[],300000).then(s=>s.replace(/\/$/,''));
export const arrange=k=>osa(`tell application "Finder" to set arrangement of icon view options of window of desktop to ${k=='grid'?'snap to grid':'arranged by '+k}`);
export async function downloads(keep){
 const root='~/Downloads',es=(await D.fs.readdir(root)).filter(e=>!skip(e.name)),now=Date.now();
 return(await pool(es,8,async e=>{try{const s=await D.fs.lstat(root+'/'+e.name);return{path:root+'/'+e.name,size:e.isFile?s.size:0,dir:e.isDirectory,t:Math.max(s.mtimeMs,s.ctimeMs)}}catch{return null}})).filter(x=>x&&(!keep||now-x.t>keep*864e5));
}
export const trashCount=async()=>+(await osa('tell application "Finder" to return count of items of trash'));
export async function clear({dl,trash,keep}){
 const r={n:0,bad:0,emptied:false,left:0};
 if(dl)await pool(await downloads(keep),4,async f=>{try{await D.shell.trashItem(f.path);r.n++}catch{r.bad++}});
 if(trash){if(await trashCount())await osa('tell application "Finder" to empty trash',[],600000);r.left=await trashCount();r.emptied=!r.left}
 return r;
}
// ---- 行事曆與提醒事項 ----
const MK=`on mk(y, m, d, s)
set t to current date
set day of t to 1
set year of t to (y as integer)
set month of t to (m as integer)
set day of t to (d as integer)
set time of t to (s as integer)
return t
end mk
`;
const ymd=(date,time)=>{const[h,m]=(time||'0:0').split(':').map(Number);return[...date.split('-').map(Number),h*3600+m*60]};
const lines=s=>s.split('\n').filter(Boolean);
export const calendars=()=>osa(`tell application "Calendar" to set a to name of every calendar whose writable is true
set AppleScript's text item delimiters to linefeed
return a as text`).then(lines);
export const lists=()=>osa(`tell application "Reminders" to set a to name of every list
set AppleScript's text item delimiters to linefeed
return a as text`).then(lines);
export async function putEvent(cal,it){
 const last=it.endDate||it.date,[h,m]=(it.time||'0:0').split(':').map(Number),e=Math.min(h*60+m+60,1439);
 const end=it.time?ymd(last,it.end||`${Math.floor(e/60)}:${e%60}`):ymd(Desk.add(last,1));
 const id=await osa(MK+`on run a
set sd to mk(item 4 of a, item 5 of a, item 6 of a, item 7 of a)
set ed to mk(item 8 of a, item 9 of a, item 10 of a, item 11 of a)
tell application "Calendar"
tell (first calendar whose name is (item 1 of a))
set e to make new event at end of events with properties {summary:(item 2 of a), description:(item 3 of a), start date:sd, end date:ed, allday event:((item 12 of a) is "1")}
end tell
if (item 13 of a) is not "0" then
tell e to make new display alarm at end of display alarms with properties {trigger interval:(0 - ((item 13 of a) as integer))}
end if
return uid of e
end tell
end run`,[cal,it.title,it.note||'',...ymd(it.date,it.time),...end,it.time?0:1,it.remind||0]);
 if(it.mac?.id)await dropEvent(it.mac);
 return{id,in:cal};
}
export const dropEvent=m=>osa(`on run a
tell application "Calendar"
if exists (first calendar whose name is (item 1 of a)) then
tell (first calendar whose name is (item 1 of a)) to delete (every event whose uid is (item 2 of a))
end if
end tell
end run`,[m.in,m.id]);
export async function putTodo(list,it){
 const al=it.date&&it.time?new Date(Desk.day(it.date).getTime()+ymd(it.date,it.time)[3]*1000-(it.remind||0)*6e4):null;
 const r=al?[al.getFullYear(),al.getMonth()+1,al.getDate(),al.getHours()*3600+al.getMinutes()*60]:[0,0,0,0];
 const id=await osa(MK+`on run a
set k to item 5 of a
if k is not "none" then set dd to mk(item 6 of a, item 7 of a, item 8 of a, item 9 of a)
if k is "time" then set rd to mk(item 10 of a, item 11 of a, item 12 of a, item 13 of a)
tell application "Reminders"
set r to missing value
if (item 2 of a) is not "" then
if exists reminder id (item 2 of a) then set r to reminder id (item 2 of a)
end if
if r is missing value then
if (item 1 of a) is "" then
set L to default list
else
set L to list (item 1 of a)
end if
set r to make new reminder at end of reminders of L with properties {name:(item 3 of a)}
end if
set name of r to (item 3 of a)
set body of r to (item 4 of a)
if k is "time" then
set due date of r to dd
set remind me date of r to rd
else if k is "day" then
set allday due date of r to dd
else
try
set due date of r to missing value
end try
end if
set completed of r to ((item 14 of a) is "1")
return id of r
end tell
end run`,[list,it.mac?.id||'',it.title,it.note||'',it.date?(it.time?'time':'day'):'none',...(it.date?ymd(it.date,it.time):[0,0,0,0]),...r,it.done?1:0]);
 return{id,in:list};
}
export const dropTodo=m=>osa(`on run a
tell application "Reminders"
if exists reminder id (item 1 of a) then delete reminder id (item 1 of a)
end tell
end run`,[m.id]);
export const doneTodos=async ids=>ids.length?new Set(lines(await osa(`on run a
set o to ""
tell application "Reminders"
repeat with x in a
try
if completed of reminder id (x as text) then set o to o & (x as text) & linefeed
end try
end repeat
end tell
return o
end run`,ids))):new Set();
// ---- 截圖自動收好：改 Mac 的截圖位置，再讀回來確認 ----
const DF='/usr/bin/defaults',SC='com.apple.screencapture';let home='';
export const homeDir=async()=>home||=(await D.os.homedir());
export const shotPath=()=>run(DF,['read',SC,'location']).catch(()=>'');
export const shotsOn=async()=>(await shotPath()).normalize('NFC').replace(/\/$/,'')==(await homeDir())+'/Desktop/螢幕截圖';
export async function shots(on,prev){
 const to=(await homeDir())+'/Desktop/螢幕截圖',was=await shotPath();let n=0;
 if(on){await D.fs.mkdir(to,{recursive:true});await run(DF,['write',SC,'location',to])}
 else if(prev)await run(DF,['write',SC,'location',prev]);else await run(DF,['delete',SC,'location']).catch(()=>{});
 await run('/usr/bin/killall',['SystemUIServer']).catch(()=>{});
 if(await shotsOn()!=on)throw new Error('截圖位置沒有改成功');
 if(on){const f=(await scan('~/Desktop','type',[])).filter(x=>x.to=='螢幕截圖');if(f.length)n=(await move('~/Desktop',f)).n}
 return{n,was:was.endsWith('/螢幕截圖')?'':was};
}
// ---- 資料夾外觀、桌布 ----
// 直接寫進資料夾的 Icon 檔（真機上 NSWorkspace.setIcon 會把圖案清掉，不要改回去）
const hex=b=>Array.from(b,x=>x.toString(16).padStart(2,'0')).join('');
export function iconFork(pngs){
 const B=n=>[n>>>24,n>>>16&255,n>>>8&255,n&255],T=s=>[...s].map(c=>c.charCodeAt(0)),P=['ic07','ic08'].flatMap((t,i)=>{const d=[...atob(pngs[i])].map(c=>c.charCodeAt(0));return[...T(t),...B(d.length+8),...d]});
 const ic=[...T('icns'),...B(P.length+8),...P],data=[...B(ic.length),...ic],h=[...B(256),...B(256+data.length),...B(data.length),...B(50)];
 return[...h,...Array(240).fill(0),...data,...h,...Array(8).fill(0),0,28,0,50,0,0,...T('icns'),0,0,0,10,0xbf,0xb9,255,255,0,0,0,0,0,0,0,0];
}
export async function folderIcon(name,pngs){
 const d=`${await homeDir()}/Desktop/${name}`,tmp=`${await D.os.tmpdir?.().catch(()=>0)||await homeDir()+"/Library/Caches"}/desk-icon-${Date.now()}.png`;
 // 用 Mac 自己換圖示的方法（跟在「簡介」視窗貼圖一樣）；路徑裡沒有特殊字元，不會被擋
 await D.fs.mkdir(tmp.slice(0,tmp.lastIndexOf('/')),{recursive:true}).catch(()=>{});await D.fs.writeFile(tmp,pngs[pngs.length-1],'base64');
 let r='';try{r=await run('/usr/bin/osascript',['-l','JavaScript','-',tmp,d],`ObjC.import('AppKit');function run(a){const i=$.NSImage.alloc.initWithContentsOfFile(a[0]);if(!i||i.isNil())return 'noimg';return $.NSWorkspace.sharedWorkspace.setIconForFileOptions(i,a[1],0)?'ok':'no'}`)}catch(e){r=String(e.message||e).slice(0,120)}
 await D.fs.rm(tmp).catch(()=>{});
 if(r=='ok'){await osa('on run a\ntell application "Finder" to update (POSIX file (item 1 of a) as alias)\nend run',[d]).catch(()=>{});return'ws'}
 // 不行的話：整個用 shell 寫（路徑只在 shell 裡組，App 那邊不碰 Icon\r）
 const b=Uint8Array.from(iconFork(pngs));let s='';for(let i=0;i<b.length;i+=8192)s+=String.fromCharCode(...b.subarray(i,i+8192));
 const z='0'.repeat(16),sh=`d="$1";f="$d/$(printf 'Icon\\r')";rm -f "$f" 2>/dev/null;[ -e "$f" ] || : > "$f" || exit 3;/usr/bin/base64 -D > "$f/..namedfork/rsrc" || exit 4;/usr/bin/xattr -wx com.apple.FinderInfo ${z}4000${'0'.repeat(44)} "$f" || exit 5;/usr/bin/xattr -wx com.apple.FinderInfo ${z}0400${'0'.repeat(44)} "$d" || exit 6;/usr/bin/xattr "$f" | grep -q ResourceFork || exit 7`;
 await run('/bin/sh',['-c',sh,'sh',d],btoa(s).replace(/.{76}/g,'$&\n')+'\n').catch(e=>{throw new Error('資料夾圖案沒有換成功（'+(r||'')+'；'+String(e.message).slice(0,60)+'）')});
 await osa('on run a\ntell application "Finder" to update (POSIX file (item 1 of a) as alias)\nend run',[d]).catch(()=>{});return'sh'
}
export async function wallpaper(jpg){
 const h=await homeDir(),f='/Pictures/calendar-desk-wall-dots.jpg',was=await osa('tell application "System Events" to return picture of desktop 1').catch(()=>'');
 if(jpg)await D.fs.writeFile('~'+f,jpg.split(',')[1],'base64');return{was:/calendar-desk-wall|desk-wall\.jpg$/.test(was)?'':was,set:await setWall(h+f)};
}
export const setWall=p=>osa('on run a\ntell application "System Events" to tell every desktop to set picture to (item 1 of a)\nend run',[p]);
// ---- 點桌布不要把東西推開、開機自動出現 ----
const WM='com.apple.WindowManager',K='EnableStandardClickToShowDesktop';
export const stay=on=>on?run(DF,['write',WM,K,'-bool','false']):run(DF,['delete',WM,K]).catch(()=>{});
const NAME='日曆紙書桌';
export const loginOn=async()=>(await osa('tell application "System Events"\nset a to name of every login item\nset AppleScript\'s text item delimiters to linefeed\nreturn a as text\nend tell')).normalize('NFC').split('\n').includes(window.UB?'Übersicht':NAME);
export async function login(on){
 if(window.UB)return ubLogin(on);
 if(on){const p=`${await homeDir()}/Applications/Claude Apps/${NAME}.app`;if(!await D.fs.exists(p))throw new Error('找不到裝好的 App');if(!await loginOn())await osa('on run a\ntell application "System Events" to make login item at end with properties {path:(item 1 of a), hidden:false}\nend run',[p])}
 else await osa('on run a\ntell application "System Events" to delete (every login item whose name is (item 1 of a))\nend run',[NAME]);
 if(await loginOn()!=on)throw new Error('沒有改成功');
}
// ---- 找檔案、開程式 ----
export async function find(q){const h=await homeDir();return lines(await run('/usr/bin/mdfind',['-onlyin',h,'-name',q],null,15000)).filter(p=>!/\/(Library|node_modules|\.[^/]+)\//.test(p)).slice(0,8)}
export const openApp=n=>run('/usr/bin/open',['-a',n]);
export const reveal=p=>D.shell.showItemInFolder(p);
export const openPath=p=>D.shell.openPath(p);
export const openDir=n=>D.shell.openPath('~/Desktop/'+n);
export function why(e){const m=String(e?.message||e);
 if(/-1743|not allowed|Not authori[sz]ed|未獲授權|未授權/i.test(m))return'Mac 還沒允許。到「系統設定 → 隱私權與安全性 → 自動化」，把 Claude 底下的「行事曆」「提醒事項」「Finder」打開。';
 if(/EPERM|EACCES|Operation not permitted/i.test(m))return'Mac 擋住了這個資料夾。到「系統設定 → 隱私權與安全性 → 檔案與檔案夾」，把 Claude 的桌面、下載、文件打開。';
 if(/-128/.test(m))return'已取消。';
 if(/TIMEOUT/.test(m))return'Mac 太久沒回應。看看有沒有一個等你按「允許」的視窗。';
 return'沒有成功：'+m.slice(0,160)}

// 桌面圖示大小，順便調字
export const iconSize=n=>osa(`tell application "Finder" to tell icon view options of window of desktop\nset icon size to ${n|0}\nset text size to ${n>80?14:12}\nreturn icon size as text\nend tell`).then(r=>{if(+r!=(n|0))throw new Error('圖示大小沒有改成功')});

export async function saveDoc(name,text){const dir='~/Desktop/文件',b=name.replace(/[\/:\n\r]/g,' ').replace(/^\.+/,'').trim().slice(0,40)||'查資料';await D.fs.mkdir(dir,{recursive:true});let f=`${b}.txt`,i=2;while(await D.fs.exists(dir+'/'+f))f=`${b} ${i++}.txt`;await D.fs.writeFile(dir+'/'+f,text,'utf8');return'文件／'+f}

// ---- 桌面上真正的資料夾圖示：工具貼在桌面時，排到月曆後面，畫面上只看到會動的那一組；收起來時排回右邊 ----
// 桌面上其他散著的東西（不含我們的資料夾）
export const loose=async mine=>(await D.fs.readdir('~/Desktop')).map(e=>e.name).filter(n=>!skip(n)&&!mine.includes(n.normalize('NFC'))).concat(await osa(`tell application "Finder" to set a to name of every disk whose ejectable is true
set AppleScript's text item delimiters to linefeed
return a as text`).then(lines).catch(()=>[]));
export const tuck=(names,spots)=>osa(`on run a
set n to 0
tell application "Finder"
repeat with i from 1 to (count of a) by 3
try
set desktop position of item (item i of a) of desktop to {(item (i + 1) of a) as integer, (item (i + 2) of a) as integer}
set n to n + 1
end try
end repeat
end tell
return n as text
end run`,names.flatMap((n,i)=>[n,...spots[i]])).then(n=>{if(+n<names.length*.6)throw new Error('資料夾圖示沒有全部排好')});
// ---- 別的視窗永遠在前面：我們一被點到，就把原本在前面的視窗依順序推回來 ----
export const front=(me,how)=>run('/usr/bin/osascript',['-l','JavaScript','-',JSON.stringify(me),how],`ObjC.import('CoreGraphics');ObjC.import('AppKit');
function run(a){const me=JSON.parse(a[0]),near=(x,y,w,h,b)=>Math.abs(x-b.x)+Math.abs(y-b.y)+Math.abs(w-b.width)+Math.abs(h-b.height)<24;
const L=ObjC.deepUnwrap(ObjC.castRefToObject($.CGWindowListCopyWindowInfo(17,0))).filter(w=>w.kCGWindowLayer===0&&w.kCGWindowAlpha>0).map(w=>({pid:w.kCGWindowOwnerPID,x:w.kCGWindowBounds.X,y:w.kCGWindowBounds.Y,width:w.kCGWindowBounds.Width,height:w.kCGWindowBounds.Height})).filter(w=>w.width>80&&w.height>60);
const i=L.findIndex(w=>near(w.x,w.y,w.width,w.height,me));if(i<0)return JSON.stringify({n:0,e:'nome'});
const U=L.slice(i+1).filter(w=>w.x<me.x+me.width&&w.x+w.width>me.x&&w.y<me.y+me.height&&w.y+w.height>me.y).slice(0,8).reverse();let n=0,e='';
if(a[1]=='raise'){const S=Application('System Events');for(const u of U)try{const p=S.processes.whose({unixId:u.pid})[0];for(const v of p.windows()){const[x,y]=v.position(),[w,h]=v.size();if(near(x,y,w,h,u)){v.actions['AXRaise'].perform();n++;break}}}catch(x){e=String(x).slice(0,120)}}
else for(const u of U)try{if($.NSRunningApplication.runningApplicationWithProcessIdentifier(u.pid).activateWithOptions(1))n++}catch(x){e=String(x).slice(0,120)}
return JSON.stringify({n,of:U.length,e})}`,8000).then(JSON.parse);

// ---------- 上網拿地圖資料（從這台 Mac 自己連，網頁本身連不出去） ----------
const UA='CalendarDesk/1.0 (personal Mac desk tool)';
export const getJSON=(url,ms=20000)=>run('/usr/bin/curl',['-sfL','--compressed','-m',String(Math.round(ms/1000)),'-A',UA,'-H','Accept-Language: zh-TW,zh;q=0.9,en;q=0.5',url],null,ms+3000).then(t=>JSON.parse(t));
export async function getBin(url){const t=await run('/bin/sh',['-c','/usr/bin/curl -sfL --compressed -m 20 -A "$2" "$1" | /usr/bin/base64','sh',url,UA],null,25000);const b=atob(t.replace(/\s/g,'')),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u}
export const which=async p=>{for(const d of['/opt/homebrew/bin/','/usr/local/bin/'])if(await D.fs.exists(d+p).catch(()=>false))return d+p;return''};

// ---------- 搬到桌面層（Übersicht）：下載官方版、檢查指紋、放好小工具、打開 ----------
const UEB='https://tracesof.net/uebersicht/releases/Uebersicht-1.6.82.app.zip',UEB_SHA='39db5e0abf03f6390992511c946c19b97a89f84ebe2ac87219ebf921fffb972b';
export async function uebApp(){const h=await homeDir();for(const p of['/Applications/Übersicht.app',h+'/Applications/Übersicht.app'])if(await D.fs.exists(p))return p;return''}
export async function installUeb(){let p=await uebApp();if(p)return p;
 return(await run('/bin/sh',['-c',`set -e;t=$(/usr/bin/mktemp -d);/usr/bin/curl -sfL -m 300 -o "$t/u.zip" "$1";echo "$2  $t/u.zip" | /usr/bin/shasum -a 256 -c - >/dev/null;/usr/bin/ditto -x -k "$t/u.zip" "$t/x";d=/Applications;[ -w "$d" ] || { d="$HOME/Applications";/bin/mkdir -p "$d"; };for a in "$t"/x/*.app;do /bin/rm -rf "$d/$(basename "$a")";/bin/mv "$a" "$d/";echo "$d/$(basename "$a")";done;/bin/rm -rf "$t"`,'sh',UEB,UEB_SHA],null,330000)).trim().split('\n').pop()}
export const uebWidgets=async()=>`${await homeDir()}/Library/Application Support/Übersicht/widgets`;
export async function uebOpen(app){await run('/usr/bin/open',['-a',app]);}
export async function uebLogin(app,on){if(on)await osa('on run a\ntell application "System Events"\nif not (exists login item "Übersicht") then make login item at end with properties {path:(item 1 of a), hidden:true}\nend tell\nend run',[app]);else await osa('tell application "System Events" to delete (every login item whose name is "Übersicht")').catch(()=>{})}
async function ubLogin(on){const a=await uebApp();if(!a)throw new Error('找不到 Übersicht');await uebLogin(a,on)}

// 桌面層那邊現在怎樣：程式有沒有在跑、小工具有沒有心跳、最近的錯誤
export async function ubStatus(){const r=await run('/bin/sh',['-c',`D="$HOME/Library/Application Support/CalendarDesk";p=$(/usr/bin/pgrep -x Übersicht >/dev/null && echo 1 || echo 0);a=$(cat "$D/alive" 2>/dev/null || echo 0);h=$(/usr/bin/curl -s -m 3 -o /dev/null -w '%{http_code}' http://127.0.0.1:41416/ 2>/dev/null);n=$(date +%s);e=$(tail -n 3 "$D/ub-errors.log" 2>/dev/null | tr '\\n' '|' | cut -c1-600);w=$(ls "$HOME/Library/Application Support/Übersicht/widgets" 2>/dev/null | tr '\\n' ',');printf '%s\\t%s\\t%s\\t%s\\t%s\\t%s' "$p" "$((n-a))" "$h" "$e" "$w" "$(ls -d /Applications/Übersicht.app "$HOME/Applications/Übersicht.app" 2>/dev/null | head -1)"`]);
 const[p,age,http,err,w,app]=r.split('\t');return{running:p=='1'||http=='200',age:+age,http,err,widgets:w,app}}
export const uebQuit=()=>osa('tell application id "tracesOf.Uebersicht" to quit');

// 桌面層換新版：先全部下載到暫存、每個都有內容才換上去（半途失敗不會留下壞掉的版本）
export async function uebUpdate(base,files){if(!/^https:\/\/raw\.githubusercontent\.com\/BenHuang125\/notion-widgets\/[0-9a-f]{40}\/calendar-desk\/$/.test(base))throw new Error('來源不對');
 if(!Array.isArray(files)||!files.length||!files.every(f=>/^(index\.jsx|lib\/[\w.\/-]+)$/.test(f)&&!f.includes('..')))throw new Error('檔案清單不對');
 const W=(await uebWidgets())+'/calendar-desk.widget';
 await run('/bin/sh',['-c','set -e;b="$1";w="$2";shift 2;t=$(/usr/bin/mktemp -d);for f in "$@";do /bin/mkdir -p "$t/$(dirname "$f")";/usr/bin/curl -sfL -m 60 -o "$t/$f" "$b$f";[ -s "$t/$f" ];done;/bin/cp -R "$t/." "$w/";/bin/rm -rf "$t"','sh',base,W,...files],null,300000)}
export const exists=p=>D.fs.exists(p).catch(()=>false);export const readText=p=>D.fs.readFile(p,'utf8');export const mtime=async p=>(await D.fs.stat(p)).mtimeMs;
