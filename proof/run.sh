#!/bin/bash
# One phase of the proof: fresh install, passcode, pick eight photos, leave, unlock.
# Every flow says when it starts and ends and is stopped after ten minutes, so a hang has a name.
set -uo pipefail
phase=$1
log="maestro-$phase.log"
m() {
  echo "$(date -u +%T) $phase: $1 start"
  perl -e 'alarm 600; exec @ARGV or die' maestro --device "$UDID" test -e PHASE="$phase" "../proof/$1.yaml" >> "$log" 2>&1
  local s=$?
  tail -25 "$log"
  echo "$(date -u +%T) $phase: $1 end, exit $s"
  return "$s"
}
shot() { perl -e 'alarm 60; exec @ARGV or die' xcrun simctl io "$UDID" screenshot "../shots/$1.png" >/dev/null 2>&1 || true; }
xcrun simctl uninstall "$UDID" com.keepmyproof.app >/dev/null 2>&1 || true
xcrun simctl keychain "$UDID" reset >/dev/null 2>&1 || true
xcrun simctl install "$UDID" ../build/Build/Products/Release-iphonesimulator/KeepMyProof.app || { echo "NAMED STOP [PROOF_NOT_INSTALLED]"; exit 1; }
status=0
m setup && m "$phase" || status=1
shot "$phase-last-screen"
if [ "$phase" = after ] && [ "$status" = 0 ]; then m restart || status=1; fi
shot "$phase-end"
if [ "$phase" = after ] && [ "$status" = 0 ]; then
  xcrun simctl ui "$UDID" appearance dark; sleep 3
  shot after-8-dark
  xcrun simctl ui "$UDID" appearance light
fi
find . "$HOME/.maestro" -name "$phase-*.png" -newer .start -exec cp {} ../shots/ \; 2>/dev/null || true
exit $status
