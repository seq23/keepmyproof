#!/usr/bin/env bash
# Walks a release APK on the running emulator. The app marks its window secure (screenshots from inside the
# device are black), so pictures are taken from the host side of the emulator: every two seconds during each
# flow, and by name at the moments that have to be read.
set -uo pipefail
APK="$1"; OUT="$2"
mkdir -p "$OUT/shots" "$OUT/named"
adb install -r "$APK" || exit 1
adb push walk-android/proof-photo.png /sdcard/Pictures/proof-photo.png
adb push walk-android/proof-file.txt /sdcard/Download/proof-file.txt
for f in /sdcard/Pictures/proof-photo.png /sdcard/Download/proof-file.txt; do
  adb shell am broadcast -a android.intent.action.MEDIA_SCANNER_SCAN_FILE -d "file://$f" >/dev/null
done
adb logcat -c
# The emulator's own launcher can stop answering after boot, and its system box then covers the app (run
# 51598601143). Such boxes are hidden; a crash or a hang of our app is still caught from the log below.
adb shell settings put global hide_error_dialogs 1
# A box that opened before that setting stays up and covers the app for the whole walk (run 51626375907).
# Closing the launcher closes its box; if a system box is still there, stop now rather than walk behind it.
BOX=1
for try in 1 2 3 4 5 6; do
  adb shell am force-stop com.google.android.apps.nexuslauncher
  sleep 5
  adb shell rm -f /sdcard/box.xml
  adb shell uiautomator dump /sdcard/box.xml >/dev/null 2>&1
  SEEN="$(adb shell cat /sdcard/box.xml 2>/dev/null)"
  echo "system box check $try: read ${#SEEN} characters, box $(printf '%s' "$SEEN" | grep -c 'aerr_')"
  if [ -n "$SEEN" ] && ! printf '%s' "$SEEN" | grep -q 'aerr_'; then BOX=0; break; fi
done
[ "$BOX" = 0 ] || { echo "NAMED STOP [SYSTEM_BOX_IN_THE_WAY]"; exit 1; }
FAILED=""

grab() {
  local d f
  d=$(mktemp -d)
  adb emu screenrecord screenshot "$d" >/dev/null 2>&1
  f=$(ls "$d"/*.png 2>/dev/null | head -1)
  [ -n "$f" ] && mv "$f" "$1"
}

shoot() {
  local n=0
  while true; do
    n=$((n+1)); grab "$OUT/shots/$1-$(printf '%04d' "$n").png"
    sleep 2
  done
}

phase() {
  local name="$1" flow="$2" loop
  shoot "$name" & loop=$!
  maestro test "walk-android/$flow" --debug-output "$OUT/debug-$name" || FAILED="$FAILED $name"
  sleep 3
  kill "$loop"; wait "$loop" 2>/dev/null
}

# pages <name> <count>: the screen as it stands, then each page below it, then back to the top.
pages() {
  local i
  for i in $(seq 1 "$2"); do
    sleep 2; grab "$OUT/named/$1-$i.png"
    adb shell input swipe 540 1700 540 700 800
  done
  for i in $(seq 1 "$2"); do adb shell input swipe 540 700 540 1900 200; done
  sleep 2
}

# large <language>: every main screen at the largest text, page by page.
large() {
  adb shell settings put system font_scale 2.0
  phase "$1-lock" korean-lock.yaml; pages "$1-lock" 2
  phase "$1-home" korean-unlock.yaml; pages "$1-home" 6
  phase "$1-add" l-add.yaml; pages "$1-add" 5
  phase "$1-backup" l-backup.yaml; pages "$1-backup" 5
  phase "$1-settings" l-settings.yaml; pages "$1-settings" 7
  phase "$1-plus" l-plus.yaml; pages "$1-plus" 7
  phase "$1-folder" l-folder.yaml; pages "$1-folder" 4
  adb shell settings put system font_scale 1.0
}

adb shell settings put system font_scale 2.0
phase a-first first-large.yaml; pages a-first 5
adb shell settings put system font_scale 1.0
phase b-setup first-a.yaml
phase b-words first-b.yaml; pages b-normal-home 3
large en
phase c-korean korean.yaml
large ko
adb shell settings put system font_scale 2.0
phase z-words words-large.yaml; pages z-words 4

adb logcat -d > "$OUT/logcat.txt"
echo "crash lines:"; grep -c "FATAL EXCEPTION" "$OUT/logcat.txt"
grep -A12 "FATAL EXCEPTION" "$OUT/logcat.txt" | head -40
echo "pictures: $(ls "$OUT/shots" | wc -l), larger than 20 KB: $(find "$OUT/shots" -size +20k | wc -l), named: $(ls "$OUT/named" | wc -l)"
[ "$(find "$OUT/shots" -size +20k | wc -l)" -gt 4 ] || { echo "NAMED STOP [BLANK_PICTURES]"; exit 1; }
grep -q "FATAL EXCEPTION" "$OUT/logcat.txt" && { echo "NAMED STOP [CRASH]"; exit 1; }
grep -q "ANR in com.keepmyproof.app" "$OUT/logcat.txt" && { echo "NAMED STOP [APP_NOT_RESPONDING]"; exit 1; }
[ -z "$FAILED" ] ||{ echo "NAMED STOP [WALK_FAILED]$FAILED"; exit 1; }
echo "walk passed"
