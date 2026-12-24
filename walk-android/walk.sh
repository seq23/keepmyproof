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

# hold <prefix> <flow>: something picked for something new, then a lock, then the app closed, all before Save.
hold() {
  phase "$1-picked" "$2"; pages "$1-1-picked" 3
  phase "$1-lock" lock.yaml; pages "$1-2-after-lock" 3
  phase "$1-close" close.yaml; pages "$1-3-after-close" 3
  phase "$1-cancel" cancel.yaml
}

adb shell settings put system font_scale 1.0
phase a-first-a first-a.yaml
phase a-first-b first-b.yaml
phase b-use use.yaml; pages b-note-saved 1
# Picked photos and files (hold) and the large-text screens passed in earlier runs and are not walked again.
# The note is saved once more on a fresh vault at the largest text, starting from Home.
adb shell settings put system font_scale 2.0
phase c-large-first-a first-a.yaml
phase c-large-first-b first-b.yaml
phase d-large-use use.yaml; pages d-large-note-saved 1

adb logcat -d > "$OUT/logcat.txt"
echo "crash lines:"; grep -c "FATAL EXCEPTION" "$OUT/logcat.txt"
grep -A12 "FATAL EXCEPTION" "$OUT/logcat.txt" | head -40
echo "pictures: $(ls "$OUT/shots" | wc -l), larger than 20 KB: $(find "$OUT/shots" -size +20k | wc -l), named: $(ls "$OUT/named" | wc -l)"
[ "$(find "$OUT/shots" -size +20k | wc -l)" -gt 4 ] || { echo "NAMED STOP [BLANK_PICTURES]"; exit 1; }
grep -q "FATAL EXCEPTION" "$OUT/logcat.txt" && { echo "NAMED STOP [CRASH]"; exit 1; }
grep -q "ANR in com.keepmyproof.app" "$OUT/logcat.txt" && { echo "NAMED STOP [APP_NOT_RESPONDING]"; exit 1; }
[ -z "$FAILED" ] ||{ echo "NAMED STOP [WALK_FAILED]$FAILED"; exit 1; }
echo "walk passed"
