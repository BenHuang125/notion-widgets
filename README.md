# 日曆紙書桌（桌面層版）

Ben 的 Mac 桌面行事曆和阿照，在 Übersicht 裡跑。阿照會從這個分支拿新版本。
只有程式碼；行程、資料夾、帳號都只存在 Ben 的 Mac 上，不會放進來。

## 怎麼出新版（給之後的 Claude）
- 原始碼在 Claude 的「日曆紙書桌」artifact（bfb6185b-5c9f-42e5-a102-ba3b5d6e4d5a）；改好後把 app.js 的 VERSION 加 1，跑 `tools/release.sh "白話說明"`，阿照就會在 Ben 的桌面問他要不要更新。
- 不要再靠 artifact 的 Reload 出新版：每個新版本都會讓 Mac 權限重問一次，桌面會壞掉。artifact 只負責第一次搬家。
- 桌面層的畫面在 iframe 裡，Übersicht 看不到 iframe 裡的滑鼠，所以由畫面送 hover 訊息、index.jsx 轉給 Übersicht（widgetEnter／widgetLeave）。
