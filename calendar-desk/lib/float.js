// 阿照的浮動聊天視窗：跟背景的大腦說話，即時顯示它每一步、最後的回答和按鈕。
// 大腦本身在背景一直跑（桌面那邊叫醒的）；這裡只負責「送話」和「讀它的進度」。
const $=id=>document.getElementById(id),E=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const D=await window.claude.use('desktop'),H=await D.os.homedir(),CD=H+'/Library/Application Support/CalendarDesk',W=CD+'/brain';
const q=s=>"'"+String(s).replace(/'/g,"'\\''")+"'",LS={get:k=>{try{return JSON.parse(localStorage.getItem(k))}catch{return null}},put:(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}}};
const P=new URLSearchParams(location.search);
// 名字（Ben 可能幫它改過）
try{const s=JSON.parse(await D.fs.readFile(CD+'/state.json','utf8'));if(s.name&&s.name!='阿照'){$('nm').textContent='跟'+s.name+'說話';document.title=s.name}}catch{}
// 關閉：結束這個小視窗程式
$('cl').onclick=()=>D.childProcess.exec(`kill $(cat ${q(CD+'/float.pid')}) 2>/dev/null`);
addEventListener('keydown',e=>{if(e.key=='Escape'&&!busy)$('cl').click()});
const talk=$('talk');const say=(t,c='')=>{const p=document.createElement('p');p.className=c;p.textContent=t;talk.append(p);talk.scrollTop=1e6;save();return p};
const save=()=>{clearTimeout(save.t);save.t=setTimeout(()=>{const h=talk.innerHTML;LS.put('ftalk',h.length>150000?h.slice(-150000):h)},300)};
if(LS.get('ftalk')){talk.innerHTML=LS.get('ftalk');talk.querySelectorAll('.work:not(.done)').forEach(w=>{w.classList.add('done');w.querySelector('b').textContent='（接著顯示在下面）'})}else say('來了。要找什麼、做什麼，丟給我。圖片可以直接貼上或拖進來。');
talk.scrollTop=1e6;
// ---------- 大腦的進度 → 畫面 ----------
const STEP={Bash:'動手中',Read:'看檔案',Write:'寫檔案',Edit:'修改中',Glob:'找檔案',Grep:'找內容',WebSearch:'上網查',WebFetch:'看網頁',TodoWrite:'排步驟',Task:'派小幫手',Agent:'派小幫手'},HELPER={operator:'電腦操作員',researcher:'查資料員',vision:'看圖員',developer:'工程師'};
const BTN=/\[\[([^\]|]{1,40})(?:\|([^\]]{1,300}))?\]\]/g,host=u=>{try{return new URL(u).hostname.replace(/^www\./,'')}catch{return''}};
let cur=null,busy=false,waiting=0;
function card(){const w=document.createElement('div');w.className='work';w.innerHTML=`<div class="wh"><i></i><b>處理中</b><em>0 秒</em></div><ol></ol>`;const p=document.createElement('p');p.hidden=true;talk.append(w,p);talk.scrollTop=1e6;
 const c={w,p,ol:w.querySelector('ol'),t0:Date.now(),last:Date.now(),text:'',tools:new Map()};c.tick=setInterval(()=>{const s=Math.round((Date.now()-c.t0)/1000);w.querySelector('em').textContent=s<60?`${s} 秒`:`${s/60|0} 分 ${s%60} 秒`;const qq=Date.now()-c.last;if(qq>45000)w.querySelector('b').textContent='還在做，這一步比較久…';
  if(qq>20000&&s%15==0&&!c.chk){c.chk=1;D.childProcess.exec(`cd ${q(W)} && [ -f brain.pid ] && kill -0 "$(cat brain.pid)" 2>/dev/null && echo yes || echo no`).then(r=>{c.chk=0;if(cur===c&&!/yes/.test(r.stdout))fin(c,'',true)},()=>{c.chk=0})}
  if(qq>300000&&cur===c)fin(c,'',true,false,'大腦超過 5 分鐘完全沒有回應，我先停下來，不讓你一直等。按「重新開始」再說一次；如果又這樣，把這段拍給我。')},1000);return c}
function line(c,t,id){const li=document.createElement('li');li.textContent=t;c.ol.append(li);if(id)c.tools.set(id,li);c.w.querySelector('b').textContent=t+'…';talk.scrollTop=1e6;save();return li}
const show=(p,t)=>{const v=t.replace(BTN,'').replace(/\[\[[^\]]*$/,'').trim();p.hidden=!v;p.textContent=v};
function buttons(p,t){const L=[...t.matchAll(BTN)].map(m=>({l:m[1].trim(),s:(m[2]||m[1]).trim()})).slice(0,5);if(!L.length)return;const r=document.createElement('div');r.className='qbs';r.innerHTML=L.map(b=>`<button type="button" class="qb" data-send="${E(b.s)}">${E(b.l)}</button>`).join('');p.after(r)}
function setBusy(v){busy=v;$('ts').textContent=v?'停止':'送出'}
function onBrain(m){if(m.type=='daemon'){if(m.subtype=='exit'&&cur)fin(cur,'',true);return}if(m.type=='system')return;
 if(m.type=='ask'){askCard(m);return}
 if(!cur&&(m.type=='assistant'||m.type=='stream_event'||m.type=='result')){if(m.type=='result'&&!m.result)return;cur=card();setBusy(true)}
 const c=cur;if(!c)return;c.last=Date.now();
 if(m.type=='stream_event'&&!m.parent_tool_use_id){if(m.event?.type=='message_start')c.text='';if(m.event?.delta?.type=='text_delta'){c.text+=m.event.delta.text;show(c.p,c.text);talk.scrollTop=1e6}}
 if(m.type=='assistant')for(const b of m.message?.content||[])if(b.type=='tool_use'){const i=b.input||{},n=b.name,h=(n=='Task'||n=='Agent')&&HELPER[i.subagent_type];
  const t=h?`請${h}：${String(i.description||'').slice(0,40)}`:(m.parent_tool_use_id?'小幫手 · ':'')+(n=='Bash'&&i.description?String(i.description).slice(0,46):(STEP[n]||'處理中')+(n=='WebSearch'&&i.query?'：'+String(i.query).slice(0,40):n=='WebFetch'&&i.url?'：'+host(i.url):''));
  if(c.text.trim()&&!m.parent_tool_use_id){const note=c.text.replace(BTN,'').trim();if(note)line(c,note).className='say';c.text='';c.p.hidden=true}line(c,t,b.id)}
 if(m.type=='user')for(const b of m.message?.content||[])if(b.type=='tool_result'){const li=c.tools.get(b.tool_use_id);if(li)li.className=b.is_error?'bad':'ok'}
 if(m.type=='result'){const err=m.is_error||m.subtype!='success';fin(c,String(m.result||(err?m.subtype:c.text)||''),false,err)}}
function fin(c,text,died,err,why){clearInterval(c.tick);cur=null;waiting=Math.max(0,waiting-1);const s=Math.round((Date.now()-c.t0)/1000);c.w.classList.add('done');c.w.querySelector('b').textContent=died?'大腦中斷了':err?'沒有完成':'完成';c.w.querySelector('i').className=died||err?'x':'v';c.w.querySelector('em').textContent=`${s} 秒`;
 if(!c.ol.children.length)c.w.remove();talk.append(c.p);c.p.hidden=false;
 if(died){c.p.textContent=why||'剛剛大腦停掉了。按下面重新開始，再說一次就好。';if(!why)D.fs.readFile(W+'/brain-err.log','utf8').then(e=>{e=e.trim();if(e)c.p.textContent+='（原因：'+e.slice(-160)+'）'},()=>{});const r=document.createElement('div');r.className='qbs';r.innerHTML='<button type="button" class="qb" data-restart="1">重新開始</button>';c.p.after(r)}
 else if(err)c.p.textContent=/limit/i.test(text)?'用量暫時到上限了，晚點再試。':/log ?in|auth/i.test(text)?'大腦需要重新登入一次。':/interrupt|abort|cancel/i.test(text)?'好，停下來了。':'這件沒做完：'+text.slice(0,140);
 else{show(c.p,text||'好了。');buttons(c.p,text)}
 setBusy(waiting>0);talk.scrollTop=1e6;save()}
function askCard(a){const id=String(a.id).replace(/[^\w]/g,'');if(talk.querySelector(`[data-ask="${id}"]`))return;const p=say(String(a.q||'要繼續嗎？'),'did'),r=document.createElement('div');r.className='qbs';
 r.innerHTML=`<button type="button" class="qb" data-ask="${id}" data-v="yes">${E(String(a.yes||'好').slice(0,20))}</button><button type="button" class="qb" data-ask="${id}" data-v="no">先不要</button>`;p.after(r);talk.scrollTop=1e6;save()}
// 從「現在」開始讀大腦的輸出（桌面那邊若剛幫你送出一句，就從那句之前開始）
let reader=null;function follow(from){const me={};reader=me;let pos=Math.max(0,from|0);const enc=new TextEncoder();
 const tick=async()=>{if(reader!==me)return;let wait=800;try{const r=await D.childProcess.exec(`cd ${q(W)} && touch brain-out.jsonl && s=$(wc -c < brain-out.jsonl | tr -d ' ') && f=${pos} && { [ "$f" -le "$s" ] || f=0; } && echo "@@$f" && tail -c +$((f+1)) brain-out.jsonl | head -c 300000`);
   const o=r.stdout||'',k=o.indexOf('\n');if(o.startsWith('@@')&&k>0){pos=+o.slice(2,k)||0;const body=o.slice(k+1),end=body.lastIndexOf('\n');
    if(end>=0){wait=60;for(const l of body.slice(0,end).split('\n')){pos+=enc.encode(l).length+1;if(!l.trim())continue;try{onBrain(JSON.parse(l))}catch(e){console.error(e)}}}}}catch(e){wait=2000}
  if(reader===me)setTimeout(tick,wait)};tick()}
const start=P.has('from')?+P.get('from'):(await D.fs.stat(W+'/brain-out.jsonl').catch(()=>({size:0}))).size;
follow(start);
// ---------- 送出 ----------
const b64=u=>{let s='';for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode(...u.subarray(i,i+8192));return btoa(s)};
let att=[];function drawAtt(){const w=$('att');w.innerHTML=att.map((f,i)=>`<span><img src="${URL.createObjectURL(f)}" alt=""><button type="button" data-i="${i}" aria-label="拿掉">×</button></span>`).join('');w.hidden=!att.length}
$('att').onclick=e=>{const b=e.target.closest('[data-i]');if(b){att.splice(+b.dataset.i,1);drawAtt()}};
const addImgs=L=>{for(const x of L)if(/^image\//.test(x.type)&&att.length<6)att.push(x);drawAtt()};
$('fi').onchange=e=>{addImgs(e.target.files);e.target.value=''};
addEventListener('paste',e=>{const L=[...(e.clipboardData?.items||[])].filter(i=>i.kind=='file').map(i=>i.getAsFile()).filter(Boolean);if(L.length){e.preventDefault();addImgs(L)}});
addEventListener('dragover',e=>{if([...e.dataTransfer.items].some(i=>i.kind=='file')){e.preventDefault();document.body.classList.add('over')}});
addEventListener('dragleave',e=>{if(!e.relatedTarget)document.body.classList.remove('over')});
addEventListener('drop',e=>{e.preventDefault();document.body.classList.remove('over');addImgs(e.dataTransfer.files)});
async function send(t){const imgs=att.splice(0);drawAtt();const p=say(t||'（圖片）','me');
 const images=[];for(const f of imgs){const type=/^image\/(png|jpeg|gif|webp)$/.test(f.type)?f.type:'image/png';const data=b64(new Uint8Array(await f.arrayBuffer()));images.push({type,data});const im=document.createElement('img');im.src=`data:${type};base64,${data}`;p.append(im)}
 const content=[...images.map(i=>({type:'image',source:{type:'base64',media_type:i.type,data:i.data}})),{type:'text',text:`${t||'看這張圖'}\n\n（現在時間 ${new Date().toLocaleString('zh-TW',{hour12:false})}）`}];
 waiting++;setBusy(true);if(!cur)cur=card();
 try{await D.fs.appendFile(W+'/brain-in.jsonl',JSON.stringify({type:'user',message:{role:'user',content}})+'\n','utf8')}catch(e){fin(cur,String(e.message||e),false,true)}save()}
$('tf').onsubmit=e=>{e.preventDefault();const t=$('ti').value.trim();if(busy&&!t&&!att.length){D.fs.appendFile(W+'/brain-in.jsonl',JSON.stringify({type:'control_request',request_id:'stop'+Date.now(),request:{subtype:'interrupt'}})+'\n','utf8');$('ts').textContent='停止中…';return}
 if(!t&&!att.length)return;$('ti').value='';send(t)};
talk.addEventListener('click',async e=>{const b=e.target.closest('.qb');if(!b)return;const r=b.parentElement;r.querySelectorAll('.qb').forEach(x=>{x.disabled=true;x.classList.toggle('picked',x===b)});
 if(b.dataset.restart){await D.fs.appendFile(CD+'/inbox.jsonl','{"do":"brainstart"}\n','utf8').catch(()=>{});say('重新開好了，再說一次吧。','did');return}
 if(b.dataset.ask){await D.fs.writeFile(CD+'/answers/'+b.dataset.ask,b.dataset.v,'utf8').catch(()=>{});save();return}
 send(b.dataset.send)});
$('ti').focus();
if(P.get('q'))send(P.get('q'));
