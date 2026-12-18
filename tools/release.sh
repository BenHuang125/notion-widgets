#!/bin/bash
# 把 /home/claude/v2 做成桌面層（Übersicht）的新版本，推到 notion-widgets 的 calendar-desk 分支。
# 用法：release.sh "這次改了什麼（給 Ben 看的白話）"
set -e
NOTES="$1"; [ -n "$NOTES" ] || { echo "要寫這次改了什麼"; exit 1; }
SRC=/home/claude/v2; R=/home/claude/cd-release
V=$(grep -oE "const VERSION=[0-9]+" $SRC/app.js | grep -oE "[0-9]+$")
rm -rf $R/calendar-desk; mkdir -p $R/calendar-desk/lib/img
cp $SRC/ub/index.jsx $R/calendar-desk/index.jsx
for f in index.html app.js art.js brain.js mac.js panel.js parse.js zhao.js map.js agent.js forms.js ub.js float.html float.js float.jxa.js; do cp $SRC/$f $R/calendar-desk/lib/$f; done
cp $SRC/img/*.webp $R/calendar-desk/lib/img/
cp -R $SRC/brain $R/calendar-desk/lib/brain
cd $R/calendar-desk
python3 - "$V" "$NOTES" <<'P'
import json,os,sys
files=sorted(['index.jsx']+[os.path.join(d,f) for d,_,fs in os.walk('lib') for f in fs])
json.dump({'v':int(sys.argv[1]),'notes':sys.argv[2],'files':files},open('version.json','w'),ensure_ascii=False,indent=1)
print(len(files),'files, version',sys.argv[1])
P
cd $R && git add -A && git commit -qm "日曆紙書桌 第 $V 版：$NOTES" && git -c push.negotiate=true push -q origin calendar-desk && git log --oneline -1
