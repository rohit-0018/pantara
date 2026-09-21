#!/bin/bash
# A turn may not END while the live brief has open lines and there is nothing uncommitted to explain
# why. Blocks on a MACHINE condition, never on prose. Honours stop_hook_active so it cannot deadlock.
set -u
cd "${CLAUDE_PROJECT_DIR:-.}" 2>/dev/null || exit 0
input=$(cat 2>/dev/null || echo '{}')
case "$input" in *'"stop_hook_active":true'*) exit 0 ;; esac
[ -f .claude/STOP-GUARD-OFF ] && exit 0
[ -f CLAUDE.md ] || exit 0
BRIEF=$(grep -m1 "LIVE — START HERE" CLAUDE.md 2>/dev/null | grep -oE 'BRIEF-[0-9A-Za-z]+\.md' | head -1 || true)
[ -n "$BRIEF" ] || exit 0
[ -f "$BRIEF" ] || exit 0
OPEN=$(grep -c '^- \[ \]' "$BRIEF" 2>/dev/null || echo 0)
[ "$OPEN" -eq 0 ] && exit 0
DIRTY=$(git status --short 2>/dev/null | grep -v playwright-mcp | wc -l | tr -d ' ')
[ "$DIRTY" != "0" ] && exit 0
printf '{"decision":"block","reason":"%s still has %s open lines and the tree is clean, so nothing explains the stop. A line is not a stopping point — this file finishing is. Continue at the first unticked line, or if you are genuinely blocked, say which decision you are waiting on and tick nothing."}\n' "$BRIEF" "$OPEN"
exit 0
