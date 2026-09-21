#!/bin/bash
# THE 24/7 AUDITOR. This is not an agent — it is a check that runs on EVERY file write, which is
# continuous by construction and costs nothing. Its stdout reaches the builder as feedback.
# It must stay FAST (milliseconds) and it must FAIL OPEN: any internal error exits 0 silently.
set -u
cd "${CLAUDE_PROJECT_DIR:-.}" 2>/dev/null || exit 0
input=$(cat 2>/dev/null || echo '{}')
F=$(printf '%s' "$input" | sed -n 's/.*"file_path"[[:space:]]*:[[:space:]]*"\([^"]*\)".*/\1/p' | head -1)
[ -n "$F" ] || exit 0
[ -f "$F" ] || exit 0
OUT=""

# ① CLAUDE.md may never claim two live briefs. It has done this FOUR times.
case "$F" in *CLAUDE.md)
  N=$(grep -c "LIVE — START HERE" "$F" 2>/dev/null || echo 0)
  [ "$N" -gt 1 ] && OUT="$OUT
⛔ CLAUDE.md now has $N rows saying LIVE — START HERE. Exactly one may. This file has contradicted itself four times and it is the first thing every session reads."
  ;;
esac

# ② An animation with no source named. walk rule 14 catches this at round end; here it is instant.
case "$F" in *.tsx|*.ts)
  if grep -qE 'animate\(|animate=\{|transition[:=]|whileHover=|whileTap=|keyframes|useScroll|useSpring|motionPath|offsetPath' "$F" 2>/dev/null; then
    grep -qiE 'motion://|MOTION SOURCE|motion-plus|refero' "$F" 2>/dev/null || OUT="$OUT
⚑ $F declares motion and names no source. Every animation names where it came from — walk rule 14 will fail this at round end."
  fi
  # ③ A hardcoded duration. The nine-rung ladder and motion.theme.ts exist for this.
  if grep -qE 'transition[a-z-]*:[^;"]*[0-9]+m?s|duration:[[:space:]]*[0-9.]+' "$F" 2>/dev/null; then
    grep -qE 'var\(--|prefers-reduced-motion' "$F" 2>/dev/null || OUT="$OUT
⚑ $F carries a hardcoded transition duration. Everything resolves from motion.theme.ts."
  fi
  ;;
esac

[ -n "$OUT" ] && printf '%s\n' "$OUT"
exit 0
