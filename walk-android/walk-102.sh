#!/usr/bin/env bash
# walk-102.sh <apk> <out> <side>: side is en, es, zh, ko, en-dark or en-large.
# Walks the release APK and keeps every picture. The app marks its window secure, so pictures are taken from
# the host side of the emulator. Nothing is bought: no flow taps the buy or the Restore button.
set -uo pipefail
APK="$1"; OUT="$2"; SIDE="$3"
mkdir -p "$OUT/named" "$OUT/jpg" "$OUT/sheets"
case "$SIDE" in
  es) LANG_RE='.*Espa.*' ;;
  zh) LANG_RE='.*中.*文.*' ;;
  ko) LANG_RE='.*한.*국.*어.*' ;;
  *) LANG_RE='' ;;
esac
FAILED=""; SHORT=""

for t in 1 2 3 4 5 6; do adb install -r "$APK" && break; [ "$t" = 6 ] && { echo "NAMED STOP [INSTALL_FAILED]"; exit 1; }; sleep 15; done
adb logcat -c
adb shell settings put global hide_error_dialogs 1
BOX=1
for try in 1 2 3 4 5 6; do
  adb shell am force-stop com.google.android.apps.nexuslauncher
  sleep 5
  adb shell rm -f /sdcard/box.xml
  adb shell uiautomator dump /sdcard/box.xml >/dev/null 2>&1
  SEEN="$(adb shell cat /sdcard/box.xml 2>/dev/null)"
  echo "system box check $try: read ${#SEEN} characters"
  if [ -n "$SEEN" ] && ! printf '%s' "$SEEN" | grep -q 'aerr_'; then BOX=0; break; fi
done
[ "$BOX" = 0 ] || { echo "NAMED STOP [SYSTEM_BOX_IN_THE_WAY]"; exit 1; }

grab() {
  local d f
  d=$(mktemp -d)
  adb emu screenrecord screenshot "$d" >/dev/null 2>&1
  f=$(ls "$d"/*.png 2>/dev/null | head -1)
  [ -n "$f" ] && mv "$f" "$1"
}

phase() {
  echo "== $1"
  maestro test -e "LANG_RE=$LANG_RE" "walk-android/$2" || { FAILED="$FAILED $1"; grab "$OUT/named/$1-FAILED.png"; }
  sleep 2
}

# Same picture, apart from the clock at the top and a blinking cursor.
same() {
  local n
  convert "$1" -crop 1080x2240+0+140 +repage "$OUT/cmp-a.png" || return 1
  convert "$2" -crop 1080x2240+0+140 +repage "$OUT/cmp-b.png" || return 1
  n=$(compare -metric AE -fuzz 8% "$OUT/cmp-a.png" "$OUT/cmp-b.png" null: 2>&1 | awk '$1 ~ /^[0-9]/ {printf "%d", $1}')
  [ "${n:-999999}" -lt 600 ]
}

# pages <name> <most>: every page down to the real bottom (two different swipes move nothing), then back up.
pages() {
  local name="$1" most="$2" i=1 bottom=0 k
  sleep 2; grab "$OUT/named/$name-01.png"
  while [ "$i" -lt "$most" ]; do
    local prev next
    prev="$OUT/named/$name-$(printf '%02d' "$i").png"
    next="$OUT/named/$name-$(printf '%02d' $((i+1))).png"
    adb shell input swipe 540 1450 540 550 900; sleep 2; grab "$next"
    if same "$prev" "$next"; then
      adb shell input swipe 25 1300 25 500 900; sleep 2; grab "$next"
      if same "$prev" "$next"; then mv "$next" "$OUT/last-same.png"; bottom=1; break; fi
    fi
    i=$((i+1))
  done
  echo "$name: $i pages, bottom reached: $bottom"
  [ "$bottom" = 1 ] || SHORT="$SHORT $name"
  for k in $(seq 1 $((i+1))); do adb shell input swipe 25 600 25 1700 200; done
  sleep 1
}

MOST=14
adb shell settings put system font_scale 1.0
if [ "$SIDE" = en-dark ]; then adb shell cmd uimode night yes; else adb shell cmd uimode night no; fi
phase setup first-a.yaml
phase words first-b.yaml
[ -z "$LANG_RE" ] || phase language w-language.yaml
if [ "$SIDE" = en-large ]; then adb shell settings put system font_scale 2.0; MOST=30; fi

phase home w-open.yaml; pages home "$MOST"
phase plus w-plus.yaml; pages plus "$MOST"
phase plus-buttons w-plus-buttons.yaml; grab "$OUT/named/plus-restore.png"
phase settings w-settings.yaml; pages settings "$MOST"
phase backup w-backup.yaml; pages backup "$MOST"
phase folder w-folder.yaml; pages folder "$MOST"
phase add w-add.yaml; pages add "$MOST"
phase add-locked w-form-lock.yaml; pages add-after-lock "$MOST"
phase add-saved w-form-save.yaml; pages add-saved "$MOST"
phase home-with-item w-open.yaml; pages home-with-item "$MOST"

adb logcat -d > "$OUT/logcat.txt"
for f in "$OUT"/named/*.png; do
  convert "$f" -resize 540x -quality 72 "$OUT/jpg/$(basename "$f" .png).jpg"
done
for s in home plus settings backup folder add add-after-lock add-saved home-with-item; do
  ls "$OUT"/jpg/"$s"-[0-9][0-9].jpg >/dev/null 2>&1 || continue
  montage "$OUT"/jpg/"$s"-[0-9][0-9].jpg -tile 5x -geometry 400x+8+8 -background '#888' -quality 75 "$OUT/sheets/$SIDE-$s.jpg"
done
{
  echo "side: $SIDE"
  echo "font_scale: $(adb shell settings get system font_scale)  night: $(adb shell cmd uimode night)"
  echo "crash lines: $(grep -c 'FATAL EXCEPTION' "$OUT/logcat.txt")"
  echo "failed steps:${FAILED:- none}"
  echo "bottom not reached:${SHORT:- none}"
  echo "pictures: $(ls "$OUT/named" | wc -l), under 20 KB: $(find "$OUT/named" -name '*.png' -size -20k | wc -l)"
} | tee "$OUT/jpg/result.txt"
[ "$(ls "$OUT/named" | wc -l)" -gt 9 ] || { echo "NAMED STOP [TOO_FEW_PICTURES]"; exit 1; }
[ "$(find "$OUT/named" -name '*.png' -size -20k | wc -l)" = 0 ] || { echo "NAMED STOP [BLANK_PICTURES]"; exit 1; }
if grep -q "FATAL EXCEPTION" "$OUT/logcat.txt"; then grep -A12 "FATAL EXCEPTION" "$OUT/logcat.txt" | head -40; echo "NAMED STOP [CRASH]"; exit 1; fi
if grep -q "ANR in com.keepmyproof.app" "$OUT/logcat.txt"; then echo "NAMED STOP [APP_NOT_RESPONDING]"; exit 1; fi
[ -z "$FAILED" ] || { echo "NAMED STOP [WALK_FAILED]$FAILED"; exit 1; }
[ -z "$SHORT" ] || { echo "NAMED STOP [BOTTOM_NOT_REACHED]$SHORT"; exit 1; }
echo "walk passed: $SIDE"
