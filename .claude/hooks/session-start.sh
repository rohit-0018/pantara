#!/bin/bash
# Prints which brief is LIVE and how far through it we are. Fires on start, resume and compaction.
# Its stdout is ADDED TO CONTEXT, so this is the one place a recovering session is told where it is.
set -u
cd "${CLAUDE_PROJECT_DIR:-.}" 2>/dev/null || exit 0
[ -f CLAUDE.md ] || exit 0
LIVEROW=$(grep -m1 "LIVE — START HERE" CLAUDE.md 2>/dev/null || true)
BRIEF=$(printf '%s' "$LIVEROW" | grep -oE 'BRIEF-[0-9A-Za-z]+\.md' | head -1 || true)
echo ""
echo "════════════════════════════════════════════════════════════════"
if [ -z "$BRIEF" ]; then
  echo "⛔ NO BRIEF IS MARKED LIVE in CLAUDE.md. Do not invent one."
  echo "   Read THE-ORDER.md §① and ask the desk before starting anything."
else
  OPEN=$(grep -c '^- \[ \]' "$BRIEF" 2>/dev/null || echo 0)
  DONE=$(grep -c '^- \[x\]' "$BRIEF" 2>/dev/null || echo 0)
  echo "⛔ LIVE BRIEF: $BRIEF — $DONE done, $OPEN open."
  [ "$OPEN" -gt 0 ] && echo "   A line is not a stopping point. This file finishing is."
fi
N=$(grep -c "LIVE — START HERE" CLAUDE.md 2>/dev/null || echo 0)
[ "$N" -gt 1 ] && echo "⛔⛔ $N ROWS CLAIM TO BE LIVE. The table is wrong — fix it before working."
DIRTY=$(git status --short 2>/dev/null | grep -v playwright-mcp | wc -l | tr -d ' ')
[ "$DIRTY" != "0" ] && echo "⚑ $DIRTY uncommitted file(s) — that is your in-progress row. Read the diff."
echo "   Orient from the repo, never from a summary: git status --short · git log --oneline -8"
echo "════════════════════════════════════════════════════════════════"
exit 0
