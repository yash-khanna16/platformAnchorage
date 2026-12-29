set -x; mkdir -p out
X=$(ls -d /Applications/Xcode_26*.app | sort -V | tail -1); [ -n "$X" ] && export DEVELOPER_DIR=$X/Contents/Developer; echo $X
xcrun simctl list runtimes; xcrun simctl list devices available | grep -E "^--|iPhone" | tee out/devices.txt
D=$(xcrun simctl list devices available -j | python3 -c "
import json,sys
d=json.load(sys.stdin)['devices'];r=sorted((k for k in d if 'iOS' in k and any('Pro Max' in x['name'] for x in d[k])),key=lambda k:[int(n) for n in k.split('iOS-')[1].split('-')])[-1]
print([x['udid'] for x in d[r] if 'Pro Max' in x['name']][0]);print(r,file=open('out/os.txt','w'))")
python3 -m http.server 8000 >/dev/null 2>&1 &
xcrun simctl boot $D; xcrun simctl bootstatus $D -b
xcrun simctl openurl $D "http://localhost:8000/page.html?snow=live"; sleep 25; xcrun simctl io $D screenshot out/00-first.png
while read n q; do case $n in *dark*) xcrun simctl ui $D appearance dark;; *) xcrun simctl ui $D appearance light;; esac
xcrun simctl openurl $D "http://localhost:8000/page.html?$q"; sleep 6; xcrun simctl io $D screenshot out/$n.png; done < cases.txt
sips -Z 1000 out/*.png >/dev/null
