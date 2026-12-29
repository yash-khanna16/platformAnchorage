set -x; mkdir -p out; python3 -m http.server 8000 >/dev/null 2>&1 &
dev() { xcrun simctl list devices available -j | python3 -c "
import json,sys
d=json.load(sys.stdin)['devices']
print([x['udid'] for k in d if k.endswith('iOS-'+sys.argv[1]) for x in d[k] if x['name']==sys.argv[2]][0])" "$1" "$2"; }
run() { D=$(dev "$1" "$2"); T=$3; F=$4; xcrun simctl boot $D; xcrun simctl bootstatus $D -b
 xcrun simctl openurl $D "http://localhost:8000/$(head -1 cases.txt | cut -d' ' -f2)"; sleep 40
 while read n q; do echo "$n" | grep -qE "$F" || continue; case $n in *dark*) M=dark;; *) M=light;; esac; xcrun simctl ui $D appearance $M
 xcrun simctl openurl $D "http://localhost:8000/$q"; sleep 13; xcrun simctl io $D screenshot out/$T-$n.png; done < cases.txt; xcrun simctl shutdown $D; }
run 26-5 "iPhone 17 Pro Max" max .
run 26-5 "iPhone Air" air "^(03|06|08|10)"
run 26-5 "iPhone 17e" 17e "^(03|06|08|10)"
run 26-2 "iPhone 17 Pro" pro262 "^(02|03|04|06|10)"
sips -Z 1000 out/*.png >/dev/null
