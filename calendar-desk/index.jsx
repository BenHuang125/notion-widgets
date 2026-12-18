// 日曆紙書桌：在 Übersicht 的桌面層顯示（永遠在其他視窗後面、可以點）。整個桌面都給它用。
// 真正的畫面在 lib/ 裡。這裡只負責：鋪滿整個桌面、把 Mac 的定位交給它、把「滑鼠在不在畫面上」轉告 Übersicht。
export const command = undefined;
export const refreshFrequency = false;
export const className = { left: 0, top: 0, width: '100%', height: '100%' };
const ID = 'calendar-desk-frame';
export const render = () => (
  <iframe id={ID} src="/calendar-desk.widget/lib/index.html" allowtransparency="true"
    style={{ position: 'fixed', left: 0, top: 0, width: '100vw', height: '100vh', border: 0, background: 'transparent', colorScheme: 'light' }} />
);
export const init = () => {
  const frame = () => document.getElementById(ID);
  const where = () => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition((p) => {
      const f = frame(); if (!f || !f.contentWindow) return;
      f.contentWindow.postMessage({ ub: 'loc', loc: { ll: [p.coords.longitude, p.coords.latitude], acc: p.coords.accuracy || 50 } }, '*');
    }, () => {}, { enableHighAccuracy: true, timeout: 20000, maximumAge: 300000 });
  };
  window.addEventListener('message', (e) => {
    const d = e.data || {};
    if (d.ub === 'ready') where();
    if (d.ub === 'booted') { clearTimeout(window.__cdDog); window.__cdDog = null; }
    // 畫面裡的滑鼠 Übersicht 看不到（它只看外層），所以由畫面告訴它：在行事曆、阿照、資料夾、按鈕上 → 可以點；在透明的地方 → 讓給桌面
    if (d.ub === 'hover') { try { window.webkit.messageHandlers.uebersicht.postMessage(d.solid ? 'widgetEnter' : 'widgetLeave'); } catch (err) {} }
  });
  // 看門狗：畫面每次載入後 60 秒內要回報「我好了」。如果是阿照剛改過程式（或剛更新）才打不開，就自動還原到改之前的備份再重開
  const RESTORE = 'D="$HOME/Library/Application Support/CalendarDesk"; [ -f "$D/editing" ] || exit 0; t=$(ls -1t "$D/backups" | head -1); [ -n "$t" ] && /bin/cp -R "$D/backups/$t/." "$HOME/Library/Application Support/Übersicht/widgets/calendar-desk.widget/lib/" && /bin/rm -f "$D/editing" && echo restored';
  const arm = () => { clearTimeout(window.__cdDog); window.__cdDog = setTimeout(async () => {
    try { const r = await fetch('/run/', { method: 'POST', body: RESTORE }); const t = await r.text(); if (/restored/.test(t)) { const f = frame(); if (f) f.src = f.src.split('?')[0] + '?r=' + Date.now(); } } catch (err) {}
  }, 60000); };
  const hook = () => { const f = frame(); if (f && !f.__cd) { f.__cd = 1; f.addEventListener('load', arm); arm(); } else if (!f) setTimeout(hook, 500); };
  hook();
  setTimeout(where, 1500);
  setInterval(where, 10 * 60 * 1000);
};
