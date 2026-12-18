# 日曆紙書桌（桌面層版）

Ben 的 Mac 桌面行事曆和阿照，在 Übersicht 裡跑。阿照會從這個分支拿新版本。
只有程式碼；行程、資料夾、帳號都只存在 Ben 的 Mac 上，不會放進來。

## 怎麼出新版（給之後的 Claude）
- 原始碼在 Claude 的「日曆紙書桌」artifact（bfb6185b-5c9f-42e5-a102-ba3b5d6e4d5a）；改好後把 app.js 的 VERSION 加 1，跑 `tools/release.sh "白話說明"`，阿照就會在 Ben 的桌面問他要不要更新。
- 不要再靠 artifact 的 Reload 出新版：每個新版本都會讓 Mac 權限重問一次，桌面會壞掉。artifact 只負責第一次搬家。
- 桌面層的畫面在 iframe 裡，Übersicht 看不到 iframe 裡的滑鼠，所以由畫面送 hover 訊息、index.jsx 轉給 Übersicht（widgetEnter／widgetLeave）。

- 不要用「一直開著的接收線」（spawn 跑 tail -F 這種長時間串流）：在 Übersicht 裡會無聲無息斷掉，畫面收不到大腦回覆和收件匣指令（第 10 版卡 24 分鐘就是這樣）。改用每秒一次的短指令去讀新增的部分（brain.follow、watchInbox、float.js 都是）。測試要用 /tmp/ubt/nostream（伺服器不串流）跑，才抓得到這種問題。
- 等大腦時一定要有上限：安靜 20 秒起每 15 秒看 brain.pid 活著沒；5 分鐘完全沒動靜就停下來給「重新開始」。
