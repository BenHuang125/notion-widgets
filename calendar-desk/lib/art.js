// 資料夾的樣子：後片、白紙、前片三層疊起來，白紙才抽得出來。裡面沒東西就沒有白紙。
(()=>{const SYM={star:'星星',job:'公事包',shot:'截圖框',app:'四方塊',doc:'文字',old:'時鐘',sheet:'表格',pic:'圖片',slide:'長條圖',play:'播放',note:'音符',zip:'層疊',down:'箭頭',cube:'立體方塊',code:'程式'},TINT={0:'淡紫',330:'藍',300:'湖水藍',45:'粉',80:'蜜桃'};
const url=k=>`img/f_${k}.webp`,sym=o=>Object.hasOwn(SYM,o.s)?o.s:'star',hue=o=>Object.hasOwn(TINT,o.h)?+o.h:0;
function folder(o,has=true){if(o.img)return`<span class="fold own"><img src="${String(o.img).replace(/"/g,'')}" alt=""></span>`;const t=hue(o)?` style="filter:hue-rotate(${hue(o)}deg)"`:'';return`<span class="fold ${has?'has':''}"><img src="${url('back')}" alt=""${t}>${has?`<img class="pa" src="${url('paper')}" alt="">`:''}<img class="fr" src="${url(sym(o))}" alt=""${t}></span>`}
const load=async s=>{const i=new Image;i.src=s.startsWith('img/')?await fetch(s).then(r=>r.ok?r.blob():Promise.reject()).then(b=>URL.createObjectURL(b)).catch(()=>s):s;await i.decode();return i};
// 畫成一張圖，給 Mac 真正的資料夾用
async function png(o,has,sizes=[128,256]){const L=o.img?[[await load(o.img),0]]:[[await load(url('back')),hue(o)],...(has?[[await load(url('paper')),0]]:[]),[await load(url(sym(o))),hue(o)]];
 return sizes.map(z=>{const c=document.createElement('canvas');c.width=c.height=z;const g=c.getContext('2d');for(const[i,h]of L){const k=Math.min(z/i.width,z/i.height);g.filter=h?`hue-rotate(${h}deg)`:'none';g.drawImage(i,(z-i.width*k)/2,(z-i.height*k)/2,i.width*k,i.height*k)}return c.toDataURL('image/png').split(',')[1]})}
globalThis.Art={folder,png,SYM,TINT}})();
