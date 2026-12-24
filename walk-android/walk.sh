#!/usr/bin/env bash
# Walks a release APK on the running emulator. The app marks its window secure (screenshots from inside the
# device are black), so pictures are taken from the host side of the emulator: every two seconds during each
# flow, and by name at the moments that have to be read.
set -uo pipefail
APK="$1"; OUT="$2"
mkdir -p "$OUT/shots" "$OUT/named"
adb install -r "$APK" || exit 1
adb logcat -c
# The emulator's own launcher can stop answering after boot, and its system box then covers the app (runs
# 51598601143, 51605851992). Hide new boxes, and stop the launcher so one already on screen goes away. A crash
# or a hang of our app is still caught from the log below.
adb shell settings put global hide_error_dialogs 1
adb shell am force-stop com.google.android.apps.nexuslauncher
# One invented picture in the shared pictures folder, for the photo picker.
adb push walk-android/proof-photo.png /sdcard/Pictures/proof-photo.png
adb shell am broadcast -a android.intent.action.MEDIA_SCANNER_SCAN_FILE -d file:///sdcard/Pictures/proof-photo.png >/dev/null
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

# kb <name>: a picture that only counts if the keyboard is really up.
kb() {
  sleep 3; grab "$OUT/named/$1.png"
  if adb shell dumpsys input_method | grep -q 'mInputShown=true'; then echo "keyboard up: $1"
  else echo "keyboard NOT up: $1"; FAILED="$FAILED keyboard-$1"; fi
  both "$1"
}

# both <name>: the same screen again in dark, then back to light.
both() {
  adb shell cmd uimode night yes; sleep 4; grab "$OUT/named/$1-dark.png"; adb shell cmd uimode night no; sleep 3
}

# One whole pass at the current text size.
pass() {
  local p="$1"
  phase "$p-first-a0" first-a0.yaml; kb "$p-kb-passcode"
  phase "$p-first-a1" first-a1.yaml
  phase "$p-first-b" first-b.yaml; kb "$p-kb-words"
  phase "$p-first-b-end" first-b-end.yaml; grab "$OUT/named/$p-home.png"
  phase "$p-kb-name" kb-name.yaml; kb "$p-kb-name"
  phase "$p-kb-note" kb-note.yaml; kb "$p-kb-note"
  phase "$p-save" kb-save.yaml; sleep 2; grab "$OUT/named/$p-saved.png"
  phase "$p-photo" photo.yaml
  phase "$p-zoom-open" zoom-open.yaml; grab "$OUT/named/$p-zoom.png"; both "$p-zoom"
  phase "$p-zoom-close" zoom-close.yaml
  phase "$p-use" use.yaml; grab "$OUT/named/$p-end.png"
}

adb shell settings put system font_scale 1.0
pass a-normal
both a-normal-end
adb shell settings put system font_scale 2.0
pass c-large

adb logcat -d > "$OUT/logcat.txt"
echo "crash lines:"; grep -c "FATAL EXCEPTION" "$OUT/logcat.txt"
grep -A12 "FATAL EXCEPTION" "$OUT/logcat.txt" | head -40
echo "pictures: $(ls "$OUT/shots" | wc -l), larger than 20 KB: $(find "$OUT/shots" -size +20k | wc -l), named: $(ls "$OUT/named" | wc -l)"
[ "$(find "$OUT/shots" -size +20k | wc -l)" -gt 4 ] || { echo "NAMED STOP [BLANK_PICTURES]"; exit 1; }
grep -q "FATAL EXCEPTION" "$OUT/logcat.txt" && { echo "NAMED STOP [CRASH]"; exit 1; }
grep -q "ANR in com.keepmyproof.app" "$OUT/logcat.txt" && { echo "NAMED STOP [APP_NOT_RESPONDING]"; exit 1; }
[ -z "$FAILED" ] ||{ echo "NAMED STOP [WALK_FAILED]$FAILED"; exit 1; }
echo "walk passed"
