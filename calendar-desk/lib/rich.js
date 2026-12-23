// 把阿照的回答排成最好讀的樣子（對話框和聊天都用這個）：
//  - 一項一行的清單（「- 」「• 」「1.」開頭），每行同樣的欄位；時間、數字上下對齊
//  - 「項目：內容」連續兩行以上 → 左右兩欄的資料表
//  - 一句話裡用「、」塞了三項以上的短東西（例如 13:16、13:46、14:01）→ 自動拆成一項一行
// 阿照忘了排也沒關係，畫面會排好。所有文字都先跳脫，不會被當成程式。
export const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const LI=/^\s*(?:[-•・*]|\d{1,2}[.、)）])\s+(.+)$/,KV=/^\s*([^：:\s][^：:]{0,7})[：:]\s*(.+)$/;
// 一行清單：開頭是時間或時間範圍的，時間另外一欄（上下對齊）
function row(t){const m=t.match(/^((?:\d{1,2}:\d{2})(?:\s*(?:→|-|–|~|到)\s*\d{1,2}:\d{2})?)\s*[，,、]?\s*(.*)$/);
 if(m)return`<div class="rr"><b>${esc(m[1].replace(/\s*(?:-|–|~|到)\s*/,' → '))}</b><span>${esc(m[2])}</span></div>`;
 const k=t.match(/^([^：:]{1,14})[：:]\s*(.+)$/);if(k)return`<div class="rr"><b>${esc(k[1])}</b><span>${esc(k[2])}</span></div>`;
 return`<div class="rr"><span>${esc(t)}</span></div>`}
// 一句話裡塞成一串的：「…有 6 班：13:16、13:46、14:01、…，最快 47 分鐘。」
const SERIES=/([^。！？\n]{0,40}?)[：:]\s*((?:[^、，,。！？\n]{1,18}、){2,}[^、，,。！？\n]{1,18})([，,。！？]?)/;
function para(t){const m=t.match(SERIES);if(!m)return`<div class="rp">${esc(t)}</div>`;
 const before=t.slice(0,m.index),after=t.slice(m.index+m[0].length).replace(/^[，,]\s*/,'');
 return`${before.trim()?`<div class="rp">${esc(before)}</div>`:''}${m[1].trim()?`<div class="rp rh">${esc(m[1].trim())}</div>`:''}<div class="rl">${m[2].split('、').map(x=>row(x.trim())).join('')}</div>${after.trim()?para(after):''}`}
export function rich(text){const L=String(text||'').replace(/\r/g,'').split('\n');let out='',i=0;
 while(i<L.length){const l=L[i];if(!l.trim()){i++;continue}
  if(LI.test(l)){const it=[];while(i<L.length&&LI.test(L[i]))it.push(L[i++].match(LI)[1]);out+=`<div class="rl">${it.map(row).join('')}</div>`;continue}
  if(KV.test(l)&&KV.test(L[i+1]||'')){const it=[];while(i<L.length&&KV.test(L[i]))it.push(L[i++].match(KV));out+=`<dl class="rk">${it.map(m=>`<dt>${esc(m[1])}</dt><dd>${esc(m[2])}</dd>`).join('')}</dl>`;continue}
  out+=para(l.trim());i++}
 return out}
