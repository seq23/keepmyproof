#!/usr/bin/env bash
# Temporary: puts each arrow fault back and expects the arrow test to go red, then green on the real code.
set -uo pipefail
RUN="npx tsx --test tests/plan-banner.test.ts"
BAD=0
expect_red() {
  if git diff --quiet; then echo "NAMED STOP [FAULT_NOT_APPLIED] $1"; exit 1; fi
  if $RUN > red.log 2>&1; then echo "STILL GREEN: $1"; BAD=1; else echo "RED as it should be: $1"; grep -E "✖" red.log | sort -u | head -6; fi
  git checkout -q HEAD -- src
}
$RUN || { echo "NAMED STOP [NOT_GREEN_ON_THE_FIX]"; exit 1; }
sed -i 's/{keepArrow(title)}/{title}/' src/ui.tsx; expect_red "the button draws the plain space again"
sed -i "s/'.u00a0›')/' ›')/" src/core/screens.ts; expect_red "the helper joins nothing"
sed -i 's/ accessibilityLabel={title} aria-selected/ aria-selected/' src/ui.tsx; expect_red "the button loses its plain name"
exit $BAD
