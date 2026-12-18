// 阿照的手：你說一句，它真的飛過去、按按鈕、打字，把事情做完。小事直接做。
import {Zhao} from './zhao.js';
import * as MapWin from './map.js';
const $=i=>document.getElementById(i),wait=ms=>new Promise(r=>setTimeout(r,ms));let busy=false,H={};
export const hooks=H;// shut、say、reviews、view 由 app.js 接上
const K=()=>$('s').getBoundingClientRect().width/1330;
function at(el){const r=el.getBoundingClientRect(),s=$('s').getBoundingClientRect(),k=K();return[(r.left+r.width/2-s.left)/k,(r.top+r.height/2-s.top)/k]}
function tell(t,x,y){const a=$('act');a.textContent=t;a.style.left=Math.min(1180,x+56)+'px';a.style.top=Math.max(40,y-70)+'px';a.classList.add('on')}
async function go(el,t){if(!el)return;const[x,y]=at(el);Zhao.go(x,y);if(t)tell(t,x,y);await wait(560)}
async function tap(el,t){if(!el)return false;await go(el,t);const[x,y]=at(el),d=document.createElement('div');d.className='tap';d.style.left=x+'px';d.style.top=y+'px';$('s2').append(d);setTimeout(()=>d.remove(),800);el.classList.add('agent-hl');setTimeout(()=>el.classList.remove('agent-hl'),1000);await wait(120);el.click();await wait(320);return true}
async function type(el,txt,t){await go(el,t);el.focus({preventScroll:true});el.value='';for(const c of txt){el.value+=c;el.dispatchEvent(new Event('input',{bubbles:true}));await wait(70)}await wait(220)}
async function until(f,ms=6000){const t=Date.now();while(Date.now()-t<ms){const v=f();if(v)return v;await wait(120)}return null}
function done(msg,ms=9000){$('act').classList.remove('on');Zhao.home();H.log?.(msg);setTimeout(()=>Zhao.say(msg,0,ms),650)}
const nav=v=>document.querySelector(`#nav [data-v="${v}"]`),vw=()=>document.querySelector('#nav .on')?.dataset.v;
// 地圖：查店、看資料、排路線；評價交給大腦上網查
async function findPlace(q,wantRoute){
 const CATW=[[/咖啡|cafe/i,'cafe'],[/吃|餐廳|飯|麵|美食|早午餐|小吃/,'food'],[/捷運|車站/,'metro'],[/便利|超商|7-?11|全家/,'conv'],[/停車/,'park'],[/加油/,'gas'],[/公園|散步/,'green']];
 let k=q.replace(/打開|開一下|地圖|阿照|幫我|請|一下|查查|查|找找|找|搜尋|看看|附近的?|有沒有|哪裡有|帶我去?|導航|路線|怎麼去|怎麼走|去|到|在哪裡?|的?評價|的?評論|地址|多遠|[，。？?!！\s]/g,'').trim();
 const cat=!k||/^(咖啡廳?|餐廳|美食|捷運站?|便利商店|超商|停車場|加油站|書店|公園)$/.test(k)?CATW.find(([r])=>r.test(q))?.[1]:null;
 if(vw()!='map')await tap(nav('map'),'打開地圖');else await go(nav('map'),'地圖');
 if(!await until(()=>$('msq')||$('mbk'),15000)){done('地圖還沒載入好（可能網路慢），等一下再叫我一次。');return}
 if(!$('msq')){await tap($('mbk'),'回到清單');await until(()=>$('msq'))}
 if(!k&&!cat){done('地圖開好了。要找哪裡，直接跟我說店名、地址，或「附近咖啡」。');return}
 let L;if(cat){const b=document.querySelector(`#mct [data-c="${cat}"]`);if(b)await tap(b,`找附近的${b.textContent}`);else MapWin.go('',cat);L=await until(()=>MapWin.results().length&&$('mpl')?.querySelector('.row')?MapWin.results():null,22000)}
 else{await type($('msq'),k,`搜尋「${k}」`);L=MapWin.run(k);L=await L}
 const row=await until(()=>$('mpl')?.querySelector('.row'),4000);
 if(!row){done(`找不到「${k||'附近'}」。換個說法，或給我地址。`);return}
 const name=row.dataset.p;await tap(row,`打開 ${name}`);await until(()=>$('mgo'));await go($('mvw'),'看位置');await wait(900);
 const d=MapWin.info()||{};
 if(wantRoute){await tap($('mgo'),'排路線');const e=await until(()=>document.querySelector('#mrt .eta'),22000);await wait(400);done(e?`${name}：${e.innerText.replace('\n','，')}\n路線畫在地圖上了。`:`${name} 的路線沒排出來，地圖上有 Google 按鈕可以接著查。`);return}
 done(`${name}${d.addr?`\n${d.addr}`:''}${d.dist?`\n離你 ${d.dist}，走路約 ${d.walk}`:''}${d.hours?`\n${d.hours}`:''}\n評價我去網路上查，好了在對話裡跟你說。`,11000);H.reviews?.({n:name,addr:d.addr})}
// 行事曆：新增、切換畫面、目標
async function addEvent(q){if(vw()=='map')await tap(nav('month'),'回到月曆');if($('qa').hidden)await tap($('addb'),'新增');await type($('qi'),q,'幫你寫進去');await tap($('qs'),'加入');await wait(1200);done('記好了。',3500)}
async function view(v,t,msg){await tap(nav(v),t);done(msg,4000)}
async function addGoal(txt,year){if(vw()=='map')await tap(nav('month'),'回到月曆');await tap($(year?'gyh':'gmh'),year?'當年目標':'當月目標');const ul=$(year?'gy':'gm');await go(ul,'寫目標');let li=[...ul.children].find(l=>!l.textContent.trim());if(!li){li=document.createElement('li');ul.append(li)}for(const c of txt){li.textContent+=c;await wait(70)}ul.dispatchEvent(new Event('input'));ul.dispatchEvent(new Event('blur'));done(`加好了：「${txt}」。`,4000)}
function pick(q){q=q.replace(/^\s*(阿照[，,\s]*)?(幫我|請你?|麻煩你?)?/,'').trim();
 if(/路線|怎麼去|怎麼走|導航|帶我去/.test(q))return()=>findPlace(q,true);
 if(/地圖|附近|評價|評論|哪裡有|在哪/.test(q)&&!/我在哪|我的位置/.test(q)||/^(查|找|搜尋)/.test(q)&&!/資料|新聞|天氣|股|匯率|是什麼|為什麼|怎麼|檔|資料夾|文件|履歷|照片|截圖|信|郵件|行程|提醒|目標|程式|app|App/.test(q)&&q.length<=24)return()=>findPlace(q,false);
 if(/^(看|打開|切到)?(本週|這週|這禮拜)/.test(q))return()=>view('week','看本週','這週的排程在這。');
 if(/^(看|打開)?(提醒事項|提醒清單|待辦)/.test(q))return()=>view('todo','打開提醒','提醒事項在這。');
 if(/^(看|打開)?(月曆|這個月)$/.test(q))return()=>view('month','打開月曆','這個月的在這。');
 if(/^(下個月|下一頁)$/.test(q))return async()=>{if(vw()!='month')await tap(nav('month'),'月曆');await tap($('mn'),'下一個月');done('下個月的在這。',3000)};
 if(/^(上個月|上一頁)$/.test(q))return async()=>{if(vw()!='month')await tap(nav('month'),'月曆');await tap($('mp'),'上一個月');done('上個月的在這。',3000)};
 return null}
export function run(q){const job=pick(q);if(!job)return false;if(busy)return true;busy=true;H.shut?.();(async()=>{await wait(450);try{await job()}catch(e){done('剛剛卡住了：'+String(e.message).slice(0,60))}finally{busy=false}})();return true}
export const isBusy=()=>busy;
