#!/usr/bin/env bash
# Walks a release APK on the running emulator. The app marks its window secure (screenshots from inside the
# device are black), so pictures are taken from the host side of the emulator every two seconds.
set -uo pipefail
APK="$1"; OUT="$2"
mkdir -p "$OUT/shots"
adb install -r "$APK" || exit 1
adb logcat -c
FAILED=""

shoot() {
  local n=0 d f
  while true; do
    n=$((n+1)); d=$(mktemp -d)
    adb emu screenrecord screenshot "$d" >/dev/null 2>&1
    f=$(ls "$d"/*.png 2>/dev/null | head -1)
    [ -n "$f" ] && mv "$f" "$OUT/shots/$1-$(printf '%04d' "$n").png"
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

adb shell settings put system font_scale 1.0
phase a-first first-run.yaml
phase b-use use.yaml
adb shell settings put system font_scale 2.0
phase c-large-first first-run.yaml
phase d-large-use use.yaml

adb logcat -d > "$OUT/logcat.txt"
echo "crash lines:"; grep -c "FATAL EXCEPTION" "$OUT/logcat.txt"
grep -A12 "FATAL EXCEPTION" "$OUT/logcat.txt" | head -40
echo "pictures: $(ls "$OUT/shots" | wc -l), larger than 20 KB: $(find "$OUT/shots" -size +20k | wc -l)"
[ "$(find "$OUT/shots" -size +20k | wc -l)" -gt 4 ] || { echo "NAMED STOP [BLANK_PICTURES]"; exit 1; }
grep -q "FATAL EXCEPTION" "$OUT/logcat.txt" && { echo "NAMED STOP [CRASH]"; exit 1; }
[ -z "$FAILED" ] || { echo "NAMED STOP [WALK_FAILED]$FAILED"; exit 1; }
echo "walk passed"
