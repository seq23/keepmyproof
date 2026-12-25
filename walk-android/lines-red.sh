#!/usr/bin/env bash
# Temporary: puts each fault back and expects the line-height test to go red, then green on the real code.
set -uo pipefail
RUN="npx tsx --test tests/line-height.test.ts"
BAD=0
expect_red() {
  if git diff --quiet; then echo "NAMED STOP [FAULT_NOT_APPLIED] $1"; exit 1; fi
  if $RUN > red.log 2>&1; then echo "STILL GREEN: $1"; BAD=1; else echo "RED as it should be: $1"; grep -E "✖|lineHeight" red.log | sort -u | head -14; fi
  git checkout -q HEAD -- app src
}
$RUN || { echo "NAMED STOP [NOT_GREEN_ON_THE_FIX]"; exit 1; }
git show 8410f48e9d7c76894d771f5db25bb049c98fb975:src/ui.tsx > src/ui.tsx; expect_red "src/ui.tsx as it was"
git show 8410f48e9d7c76894d771f5db25bb049c98fb975:app/index.tsx > app/index.tsx; expect_red "app/index.tsx as it was"
sed -i 's/lineHeight:line(20)/lineHeight:line(18)/' src/ui.tsx; expect_red "a 16 button on 18, under 1.2"
sed -i "s/ && fontScale > 1 ? undefined : height/ \&\& fontScale > 9 ? undefined : height/" src/core/screens.ts; expect_red "Android keeps its fixed height"
sed -i 's/<Text allowFontScaling={false} style={{ color: done/<Text style={{ color: done/' app/index.tsx; expect_red "the tick and the plus grow out of their box"
exit $BAD
