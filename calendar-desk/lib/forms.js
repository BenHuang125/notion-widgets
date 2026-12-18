// 按 Enter 或按鈕送出：自己送，不靠瀏覽器的表單（有些地方會擋表單，字就送不出去）
(()=>{const send=f=>f.dispatchEvent(new Event('submit',{bubbles:true,cancelable:true}));
addEventListener('keydown',e=>{const t=e.target;if(e.key!='Enter'||e.isComposing||e.keyCode==229||e.shiftKey||t.tagName!='INPUT'||!t.form)return;e.preventDefault();send(t.form)},true);
addEventListener('click',e=>{const b=e.target.closest('button,input[type=submit]');if(!b||!b.form||(b.type&&b.type!='submit'))return;e.preventDefault();send(b.form)},true)})();
