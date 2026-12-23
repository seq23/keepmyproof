#!/bin/bash
# One phase of the proof: fresh install, passcode, pick eight photos, leave, unlock.
set -uo pipefail
phase=$1
status=0
m() { maestro --device "$UDID" test -e PHASE="$phase" "$@" >> "maestro-$phase.log" 2>&1; }
xcrun simctl uninstall "$UDID" com.keepmyproof.app >/dev/null 2>&1 || true
xcrun simctl keychain "$UDID" reset >/dev/null 2>&1 || true
xcrun simctl install "$UDID" build/Build/Products/Release-iphonesimulator/KeepMyProof.app
m ../proof/setup.yaml || status=1
m "../proof/$phase.yaml" || status=1
xcrun simctl io "$UDID" screenshot "../shots/$phase-last-screen.png" >/dev/null 2>&1 || true
if [ "$phase" = after ] && [ "$status" = 0 ]; then m ../proof/restart.yaml || status=1; fi
xcrun simctl io "$UDID" screenshot "../shots/$phase-end.png" >/dev/null 2>&1 || true
if [ "$phase" = after ] && [ "$status" = 0 ]; then
  xcrun simctl ui "$UDID" appearance dark; sleep 3
  xcrun simctl io "$UDID" screenshot "../shots/after-8-dark.png" >/dev/null 2>&1 || true
  xcrun simctl ui "$UDID" appearance light
fi
find . "$HOME/.maestro" -name "$phase-*.png" -newer .start -exec cp {} ../shots/ \; 2>/dev/null || true
tail -30 "maestro-$phase.log"
exit $status
