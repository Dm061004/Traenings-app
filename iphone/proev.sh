#!/bin/bash
# starter en måling, låser/skjuler appen, dræber den og tjekker, at punkterne bliver ved med at komme
set -uo pipefail
APP=$1; ID=dk.traeningslog.app; mkdir -p proeve
D=$(xcrun simctl list devices available -j | python3 -c "import json,sys;d=json.load(sys.stdin)['devices'];print([x['udid'] for k in sorted(d) if 'iOS' in k for x in d[k] if 'iPhone' in x['name']][-1])")
xcrun simctl boot "$D"; xcrun simctl bootstatus "$D" >/dev/null
xcrun simctl install "$D" "$APP" || exit 1
xcrun simctl privacy "$D" grant location "$ID"
xcrun simctl location "$D" start --speed=3 --interval=1 56.1500,10.2000 56.1700,10.2000
xcrun simctl launch "$D" "$ID"; F="$(xcrun simctl get_app_container "$D" $ID data)"
sleep 45; xcrun simctl io "$D" screenshot proeve/1.png
T(){ cat "$F"/Library/Application\ Support/ture/*.csv 2>/dev/null | grep -c ,; }
a=$(T); echo "punkter fremme: $a"
xcrun simctl launch "$D" com.apple.Preferences; sleep 5; b=$(T); sleep 40; c=$(T); echo "punkter med en anden app fremme: $b -> $c"
xcrun simctl io "$D" screenshot proeve/2.png
xcrun simctl launch "$D" "$ID"; sleep 12; d=$(T); echo "fremme igen: $d"
xcrun simctl terminate "$D" "$ID"; xcrun simctl launch "$D" "$ID"; sleep 20; e=$(T); echo "lukket og åbnet: $e"
tail -12 "$F/Documents/proeve.txt"; cat "$F"/Library/Application\ Support/ture/*.csv | head -5
sips -s format jpeg -s formatOptions 45 -Z 700 proeve/1.png --out proeve/1.jpg >/dev/null; echo "BILLEDE:$(base64 -i proeve/1.jpg | tr -d "\n")"
ls "$F"/Library/Application\ Support/ture | wc -l
[ "$a" -gt 10 ] && [ $((c-b)) -gt 30 ] && [ "$e" -gt "$d" ] && [ "$d" -ge "$c" ]
