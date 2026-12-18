// 阿照的視窗：一個永遠浮在所有視窗最上面的原生視窗（Mac 內建的 JavaScript for Automation）。
// 裡面放的是桌面工具的阿照介面（index.html?panel=1）。
// 做法跟 Spotlight、Raycast 一樣：開機時就先開好、藏起來；按阿照只是「顯示／藏起來」＋淡入淡出，所以一按就出現。
// 用法：osascript -l JavaScript float.jxa.js <網址> <CalendarDesk 資料夾>
// 桌面那邊寫 float.cmd（「序號\tshow\tx\ty\t頁面\t話」或「序號\thide」），這裡每 0.1 秒看一次，做完寫 float.ack、float.state。
ObjC.import('Cocoa');
ObjC.import('WebKit');
var WIN = null, WV = null, APP = null, DIR = '', BASE = '', last = '', alpha = 0, want = 0, n = 0;
function rd(p) { const s = $.NSString.stringWithContentsOfFileEncodingError(p, $.NSUTF8StringEncoding, null); return (!s || s.isNil()) ? '' : s.js; }
function wr(p, t) { $(t).writeToFileAtomicallyEncodingError(p, true, $.NSUTF8StringEncoding, null); }
function place(x, y) {
  const scr = $.NSScreen.mainScreen.frame, f = WIN.frame, W = f.size.width, H = f.size.height;
  const fx = Math.max(0, Math.min(x, scr.size.width - W)), fy = Math.max(0, Math.min(scr.size.height - y - H, scr.size.height - H));
  WIN.setFrameOrigin($.NSMakePoint(fx, fy));
}
function handle(c) {
  const a = c.split('\t'), seq = a[0], kind = a[1];
  if (kind === 'show') {
    if (a[2] !== 'keep') place(Number(a[2]) || 200, Number(a[3]) || 200);
    // 要打開哪一頁、要說什麼：改網址 # 後面那段告訴畫面（同一頁不會重新載入）。
    // 不用 evaluateJavaScript：它在 JXA 裡會在回呼時把整個視窗程式弄當掉（float-err.log：null is not an object (evaluating 'APP.run')）。
    WV.loadRequest($.NSURLRequest.requestWithURL($.NSURL.URLWithString(BASE + '#cd=' + encodeURIComponent(JSON.stringify([seq, a[4] || 'home', a.slice(5).join('\t') || ''])))));
    if (want === 0) { WIN.alphaValue = alpha = 0; }
    WIN.orderFrontRegardless; WIN.makeKeyWindow; APP.activateIgnoringOtherApps(true); WIN.makeFirstResponder(WV);
    want = 1; wr(DIR + '/float.state', 'shown');
  } else if (kind === 'hide') { want = 0; wr(DIR + '/float.state', 'hidden'); }
  wr(DIR + '/float.ack', seq);
}
function tick() {
  if (++n % 6 === 0) { const c = rd(DIR + '/float.cmd'); if (c && c !== last) { last = c; handle(c); } }
  if (alpha !== want) {
    alpha = want > alpha ? Math.min(1, alpha + 0.16) : Math.max(0, alpha - 0.2);
    WIN.alphaValue = alpha;
    if (alpha === 0 && want === 0) WIN.orderOut(null);
  }
}
ObjC.registerSubclass({ name: 'CDTick', methods: { 'tick:': { types: ['void', ['id']], implementation: function () { tick(); } } } });
function run(argv) {
  const url = argv[0]; DIR = argv[1]; BASE = url.split('#')[0];
  APP = $.NSApplication.sharedApplication;
  APP.setActivationPolicy($.NSApplicationActivationPolicyAccessory);
  // 選單：沒有它，網頁裡的 ⌘V 貼上不會動
  const bar = $.NSMenu.alloc.init;
  const appItem = $.NSMenuItem.alloc.init; bar.addItem(appItem);
  const appMenu = $.NSMenu.alloc.init; appItem.setSubmenu(appMenu);
  const editItem = $.NSMenuItem.alloc.init; bar.addItem(editItem);
  const edit = $.NSMenu.alloc.initWithTitle('編輯');
  [['復原', 'undo:', 'z'], ['重做', 'redo:', 'Z'], ['剪下', 'cut:', 'x'], ['拷貝', 'copy:', 'c'], ['貼上', 'paste:', 'v'], ['全選', 'selectAll:', 'a']]
    .forEach(([t, a, k]) => edit.addItemWithTitleActionKeyEquivalent(t, a, k));
  editItem.setSubmenu(edit);
  APP.mainMenu = bar;
  // 視窗：透明標題列、可拖可縮放、浮在最上面、每個桌面都看得到；一開始藏著
  const W = 440, H = 660;
  const mask = $.NSWindowStyleMaskTitled | $.NSWindowStyleMaskResizable | $.NSWindowStyleMaskFullSizeContentView;
  WIN = $.NSWindow.alloc.initWithContentRectStyleMaskBackingDefer($.NSMakeRect(200, 200, W, H), mask, $.NSBackingStoreBuffered, false);
  WIN.titlebarAppearsTransparent = true;
  WIN.titleVisibility = $.NSWindowTitleHidden;
  WIN.movableByWindowBackground = true;
  WIN.opaque = false;
  WIN.backgroundColor = $.NSColor.clearColor;
  WIN.hasShadow = true;
  WIN.level = $.NSFloatingWindowLevel;
  WIN.collectionBehavior = $.NSWindowCollectionBehaviorCanJoinAllSpaces | $.NSWindowCollectionBehaviorFullScreenAuxiliary;
  WIN.minSize = $.NSMakeSize(340, 420);
  WIN.releasedWhenClosed = false;
  WIN.alphaValue = 0;
  // 藏起左上角紅黃綠三顆鈕（會蓋到阿照的頭像）；關視窗用介面右上的 × 或 Esc
  [$.NSWindowCloseButton, $.NSWindowMiniaturizeButton, $.NSWindowZoomButton].forEach(b => { const v = WIN.standardWindowButton(b); if (v && !v.isNil()) v.hidden = true; });
  const cfg = $.WKWebViewConfiguration.alloc.init;
  WV = $.WKWebView.alloc.initWithFrameConfiguration(WIN.contentView.bounds, cfg);
  WV.setValueForKey(false, 'drawsBackground');
  WV.autoresizingMask = $.NSViewWidthSizable | $.NSViewHeightSizable;
  WV.loadRequest($.NSURLRequest.requestWithURL($.NSURL.URLWithString(url)));
  WIN.contentView.addSubview(WV);
  last = rd(DIR + '/float.cmd'); // 開之前留下的舊指令不要再做一次
  wr(DIR + '/float.state', 'hidden');
  const tk = $.CDTick.alloc.init;
  $.NSTimer.scheduledTimerWithTimeIntervalTargetSelectorUserInfoRepeats(1 / 60, tk, 'tick:', null, true);
  APP.run;
}
