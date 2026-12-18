// 阿照的聊天視窗：一個永遠浮在所有視窗最上面的小視窗（Mac 內建的 JavaScript for Automation 做的原生視窗）。
// 裡面放的是桌面工具自己的聊天頁（float.html）。有「編輯」選單，所以 ⌘C、⌘V（含貼上截圖）、⌘A、⌘Z 都能用。
// 用法：osascript -l JavaScript float.jxa.js <x> <y> <網址>
ObjC.import('Cocoa');
ObjC.import('WebKit');
function run(argv) {
  const x = Number(argv[0]) || 200, y = Number(argv[1]) || 200, url = argv[2];
  const app = $.NSApplication.sharedApplication;
  app.setActivationPolicy($.NSApplicationActivationPolicyAccessory);
  // 選單：沒有它，網頁裡的 ⌘V 貼上不會動
  const bar = $.NSMenu.alloc.init;
  const appItem = $.NSMenuItem.alloc.init; bar.addItem(appItem);
  const appMenu = $.NSMenu.alloc.init;
  appMenu.addItemWithTitleActionKeyEquivalent('關閉', 'terminate:', 'q');
  appMenu.addItemWithTitleActionKeyEquivalent('關閉視窗', 'terminate:', 'w');
  appItem.setSubmenu(appMenu);
  const editItem = $.NSMenuItem.alloc.init; bar.addItem(editItem);
  const edit = $.NSMenu.alloc.initWithTitle('編輯');
  [['復原', 'undo:', 'z'], ['重做', 'redo:', 'Z'], ['剪下', 'cut:', 'x'], ['拷貝', 'copy:', 'c'], ['貼上', 'paste:', 'v'], ['全選', 'selectAll:', 'a']]
    .forEach(([t, a, k]) => edit.addItemWithTitleActionKeyEquivalent(t, a, k));
  editItem.setSubmenu(edit);
  app.mainMenu = bar;
  // 視窗：透明標題列、可拖可縮放、浮在最上面、每個桌面都看得到
  const W = 420, H = 640;
  const scr = $.NSScreen.mainScreen.frame;
  const fx = Math.max(0, Math.min(x, scr.size.width - W)), fy = Math.max(0, Math.min(scr.size.height - y - H, scr.size.height - H));
  const mask = $.NSWindowStyleMaskTitled | $.NSWindowStyleMaskClosable | $.NSWindowStyleMaskResizable | $.NSWindowStyleMaskFullSizeContentView;
  const win = $.NSWindow.alloc.initWithContentRectStyleMaskBackingDefer($.NSMakeRect(fx, fy, W, H), mask, $.NSBackingStoreBuffered, false);
  win.titlebarAppearsTransparent = true;
  win.titleVisibility = $.NSWindowTitleHidden;
  win.movableByWindowBackground = true;
  win.opaque = false;
  win.backgroundColor = $.NSColor.clearColor;
  win.hasShadow = true;
  win.level = $.NSFloatingWindowLevel;
  win.collectionBehavior = $.NSWindowCollectionBehaviorCanJoinAllSpaces | $.NSWindowCollectionBehaviorFullScreenAuxiliary;
  win.minSize = $.NSMakeSize(340, 420);
  win.releasedWhenClosed = false;
  const cfg = $.WKWebViewConfiguration.alloc.init;
  const wv = $.WKWebView.alloc.initWithFrameConfiguration(win.contentView.bounds, cfg);
  wv.setValueForKey(false, 'drawsBackground');
  wv.autoresizingMask = $.NSViewWidthSizable | $.NSViewHeightSizable;
  wv.loadRequest($.NSURLRequest.requestWithURL($.NSURL.URLWithString(url)));
  win.contentView.addSubview(wv);
  // 關掉視窗就結束這個小程式
  ObjC.registerSubclass({ name: 'CDFloatDelegate', protocols: ['NSWindowDelegate'], methods: { 'windowWillClose:': { types: ['void', ['id']], implementation: () => { $.NSApplication.sharedApplication.terminate(null); } } } });
  const del = $.CDFloatDelegate.alloc.init; win.delegate = del;
  win.makeKeyAndOrderFront(null);
  app.activateIgnoringOtherApps(true);
  win.makeFirstResponder(wv);
  app.run;
}
