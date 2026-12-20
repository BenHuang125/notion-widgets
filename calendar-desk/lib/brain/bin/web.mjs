// bin/web 的另一半：把指令交給背景的看不見瀏覽器（webd.mjs），還沒開就先叫醒它
import net from 'node:net';import fs from 'node:fs';import path from 'node:path';import os from 'node:os';import {spawn} from 'node:child_process';import {fileURLToPath} from 'node:url';
const CD=process.env.DESK_DIR||path.join(os.homedir(),'Library/Application Support/CalendarDesk'),SOCK=path.join(CD,'web.sock');
const [cmd,...args]=process.argv.slice(2);
if(!cmd){console.log(`用法（每個動作都會經過安全規則）：
  web open 網址            在背後打開網頁
  web snap [關鍵字]        列出頁面上能按、能填的東西（有編號）
  web text [關鍵字]        讀頁面上的字
  web click 編號|定位      按下去（定位例：'{"role":"button","name":"送出"}'、'{"text":"28"}'）
  web fill 編號|定位 值    填欄位；姓名寫 @name、手機寫 @phone（只准填這兩種個人資料）
  web select 編號|定位 選項 / web check 編號|定位 [off] / web press Enter / web back / web shot
  web do '[步驟…]'                  一次做一整串步驟（跟 save 的步驟格式一樣），只等一次
  web run 網站名 '{"參數":"值"}'     照學會的步驟直接跑
  web save 網站名 '[步驟…]' '說明'   成功後把步驟記下來
  web sites / web forget 網站名 / web stop`);process.exit(0)}
const send=()=>new Promise((ok,no)=>{const c=net.createConnection(SOCK);let out='';c.on('connect',()=>c.write(JSON.stringify({cmd,args})+'\n'));c.on('data',d=>out+=d);c.on('end',()=>ok(out));c.on('error',no)});
const up=()=>new Promise(ok=>{const c=net.createConnection(SOCK);c.on('connect',()=>{c.end();ok(true)});c.on('error',()=>ok(false))});
setTimeout(()=>{console.log('✗ 超過 100 秒沒有回應，網頁可能卡住了；可以 web stop 再重來，或換一個網站');process.exit(1)},100000).unref();
let r;
try{r=await send()}catch{
 const d=path.join(path.dirname(fileURLToPath(import.meta.url)),'webd.mjs');
 const lg=fs.openSync(path.join(CD,'webd.log'),'a');spawn(process.execPath,[d],{detached:true,stdio:['ignore',lg,lg],env:process.env}).unref();
 for(let i=0;i<60&&!await up();i++)await new Promise(z=>setTimeout(z,250));
 try{r=await send()}catch(e){console.log('✗ 看不見的瀏覽器沒有啟動：'+String(e.message).slice(0,120));process.exit(1)}}
process.stdout.write(r);process.exit(/^✗/.test(r)?1:0)
