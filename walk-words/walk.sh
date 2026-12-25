#!/usr/bin/env bash
# The app marks its window secure, so pictures are taken from the host side of the emulator.
set -uo pipefail
APK="$1"; OUT="$2"
mkdir -p "$OUT/named"
adb install -r "$APK" || exit 1
adb shell settings put global hide_error_dialogs 1
adb shell am force-stop com.google.android.apps.nexuslauncher
# A 320 dp wide phone: 720 px at 360 dpi.
adb shell wm size 720x1280
adb shell wm density 360
sleep 8
adb logcat -c
FAILED=""
grab() {
  local d f
  d=$(mktemp -d)
  adb emu screenrecord screenshot "$d" >/dev/null 2>&1
  f=$(ls "$d"/*.png 2>/dev/null | head -1)
  [ -n "$f" ] && mv "$f" "$1"
}
# pages <name> <count>: the screen and each page below it (picture and words), then back to the top.
pages() {
  local i
  for i in $(seq 1 "$2"); do
    sleep 2; grab "$OUT/named/$1-$i.png"
    adb shell rm -f /sdcard/ui.xml
    adb shell uiautomator dump /sdcard/ui.xml >/dev/null 2>&1
    adb shell cat /sdcard/ui.xml > "$OUT/named/$1-$i.xml" 2>/dev/null
    adb shell input swipe 360 900 360 420 900
  done
  for i in $(seq 1 "$2"); do adb shell input swipe 360 420 360 1000 200; done
  sleep 2
}
phase() {
  maestro test "walk-words/$2.yaml" --debug-output "$OUT/debug-$1" || { FAILED="$FAILED $1"; grab "$OUT/named/FAILED-$1.png"; }
  sleep 2
}
screens() {
  phase "$1-home" home; pages "$1-home" "$2"
  phase "$1-folder" folder; pages "$1-folder" "$2"
  phase "$1-add" add; pages "$1-add" 2
  phase "$1-backup" backup; pages "$1-backup" "$2"
}
phase setup setup
screens normal 3
adb shell settings put system font_scale 2.0
phase large-unlock unlock
screens large 6

adb logcat -d > "$OUT/logcat.txt"
echo "pictures: $(ls "$OUT"/named/*.png | wc -l)"
cat "$OUT"/named/normal-backup-*.xml | grep -q "en su Google Drive con" || { echo "NAMED STOP [BACKUP_LINE_NOT_SEEN normal]"; exit 1; }
cat "$OUT"/named/large-backup-*.xml | grep -q "Google Drive" || { echo "NAMED STOP [BACKUP_LINE_NOT_SEEN large]"; exit 1; }
grep -l "iCloud" "$OUT"/named/*.xml && { echo "NAMED STOP [ICLOUD_ON_ANDROID]"; exit 1; }
grep -liE "(^|[^[:alpha:]])añad(ir|a|e)" "$OUT"/named/*.xml && { echo "NAMED STOP [OLD_SPANISH_VERB]"; exit 1; }
grep -q "FATAL EXCEPTION" "$OUT/logcat.txt" && { echo "NAMED STOP [CRASH]"; exit 1; }
[ -z "$FAILED" ] || { echo "NAMED STOP [WALK_FAILED]$FAILED"; exit 1; }
echo "walk passed"
