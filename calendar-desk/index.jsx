// 日曆紙書桌：在 Übersicht 的桌面層顯示（永遠在其他視窗後面、可以點）。
// 真正的畫面在 lib/ 裡，跟 Claude App 版是同一套。這裡只負責：擺位置、把 Mac 的定位交給它。
export const command = undefined;
export const refreshFrequency = false;
export const className = { left: 0, top: 0 };
const ID = 'calendar-desk-frame';
const saved = () => { try { return JSON.parse(localStorage.getItem('cdBox')) } catch (e) { return null } };
export const render = () => {
  const b = saved() || { x: 0, y: 25, width: Math.round(window.innerWidth * 0.8), height: window.innerHeight - 25 };
  return <iframe id={ID} src="/calendar-desk.widget/lib/index.html" allowtransparency="true"
    style={{ position: 'fixed', left: b.x, top: b.y, width: b.width, height: b.height, border: 0, background: 'transparent', colorScheme: 'light' }} />;
};
export const init = () => {
  const frame = () => document.getElementById(ID);
  const sendBox = () => { const f = frame(); if (!f) return; const r = f.getBoundingClientRect(); f.contentWindow && f.contentWindow.postMessage({ ub: 'box', box: { x: r.left, y: r.top, width: r.width, height: r.height } }, '*'); };
  window.addEventListener('message', (e) => {
    const d = e.data || {};
    if (d.ub === 'bounds' && frame()) {
      const b = d.box, f = frame();
      Object.assign(f.style, { left: b.x + 'px', top: b.y + 'px', width: b.width + 'px', height: b.height + 'px' });
      localStorage.setItem('cdBox', JSON.stringify(b)); sendBox();
    }
    if (d.ub === 'ready') { sendBox(); where(); }
    // 畫面裡的滑鼠 Übersicht 看不到（它只看外層），所以由畫面告訴它：在按鈕、行事曆、阿照上 → 可以點；在透明的地方 → 讓給桌面
    if (d.ub === 'hover') { try { window.webkit.messageHandlers.uebersicht.postMessage(d.solid ? 'widgetEnter' : 'widgetLeave'); } catch (err) {} }
  });
  // Mac 的定位（Übersicht 會問一次能不能用）；拿到就交給畫面
  const where = () => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition((p) => {
      const f = frame(); if (!f || !f.contentWindow) return;
      f.contentWindow.postMessage({ ub: 'loc', loc: { ll: [p.coords.longitude, p.coords.latitude], acc: p.coords.accuracy || 50 } }, '*');
    }, () => {}, { enableHighAccuracy: true, timeout: 20000, maximumAge: 300000 });
  };
  setTimeout(() => { sendBox(); where(); }, 1500);
  setInterval(where, 10 * 60 * 1000);
};
