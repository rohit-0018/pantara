#!/bin/bash
# ═══════════════════════════════════════════════════════════════════════════════
# THE 24/7 AUDITOR. Not an agent — a check that runs on EVERY file write, which is continuous
# by construction and costs nothing. Its stdout reaches the builder as feedback.
# It must stay FAST and it must FAIL OPEN: any internal error exits 0 silently.
#
# IT HOLDS NO FACT. Every number it prints is derived at the moment of the write. The two
# constants below are PREDICATE thresholds with their reasons — not measurements of the world.
#
# ⛔ ONE DRIVEN FAULT IT CARRIED: its duplicate-live-row counter read a DIFFERENT set of lines
#    from the set the other two hooks extract a pointer from, so it announced a false
#    "CLAUDE.md now has 2 rows saying LIVE" on a law file that merely quoted its own
#    convention in prose. It reads the shared block below now, like the other two.
#
# SELF-TEST:  ./on-write.sh --selftest-cap <cur> <anchor|''>   -> prints WARN… or SILENT…
#   The cap arithmetic is drivable in both directions without fabricating a git history,
#   because a decision function nobody can make say FAIL is a decision function nobody tested.
# ═══════════════════════════════════════════════════════════════════════════════
set -u

# ── DECLARED PREDICATE CONSTANTS, each with the reason it is that number ──────────
# CUT_MIN — how many lines a commit must REMOVE from a law file before it counts as a cut
#   rather than an edit. Ten: below that you are rewording a sentence, not deciding the file
#   is too long. Re-derive what the record actually holds with:
#     git log --reverse --format= --numstat -- CLAUDE.md | awk 'NF==3&&$1~/^[0-9]+$/{d=$1-$2;s+=d;print d,s}'
CUT_MIN=10
# GROWTH — how far a law file may grow past its last deliberate reduction before the next one
#   is overdue. Two: a doubling is the point at which the file nobody re-read is no longer the
#   file that was agreed. NOTHING HERE IS THE CURRENT SIZE OF ANY FILE — that is derived below.
GROWTH=2

derive_record(){ # derive_record <path> -> "<reconstructed-size> <commits> <anchor|->"
  # ONE walk of the record. Reconstructs the size at HEAD, counts the commits that touched the
  # file, and finds the size immediately after the most recent DELIBERATE reduction.
  # NOTE: `--format=C` is NOT a valid pretty format — git FATALs on it and the walk returns
  # nothing, which the caller's self-check reads as a failed read. `--format=` is the empty one.
  git log --reverse --format= --numstat -- "$1" 2>/dev/null | awk -v cut="$CUT_MIN" '
    NF==3 && $1 ~ /^[0-9]+$/ { d=$1-$2; size+=d; c++; if (d <= -cut) anchor=size }
    END { printf "%d %d %s\n", size+0, c+0, (anchor==""?"-":anchor) }'
}

cap_verdict(){ # cap_verdict <cur> <anchor|''>   — the whole decision, in one drivable place
  local cur="${1:-}" anchor="${2:-}" cap
  case "$cur" in ''|*[!0-9]*) printf 'SILENT no-current-size\n'; return ;; esac
  if [ -z "$anchor" ] || [ "$anchor" = "-" ]; then printf 'WARN never-reduced cur=%s\n' "$cur"; return; fi
  case "$anchor" in *[!0-9]*) printf 'SILENT bad-anchor\n'; return ;; esac
  cap=$(( anchor * GROWTH ))
  if [ "$cur" -gt "$cap" ]; then printf 'WARN over-cap cur=%s cap=%s anchor=%s\n' "$cur" "$cap" "$anchor"
  else printf 'SILENT under-cap cur=%s cap=%s anchor=%s\n' "$cur" "$cap" "$anchor"; fi
}

# The self-test runs BEFORE stdin is read, or it would block waiting for a hook payload.
case "${1:-}" in
  --selftest-cap)    cap_verdict "${2:-}" "${3:-}"; exit 0 ;;
  # Drives the LIVE derivation against a real path, so the anchor-finding half is testable
  # against a real git record rather than only against numbers someone typed.
  --selftest-derive) cd "$(dirname "${2:-.}")" 2>/dev/null || exit 0; derive_record "${2:-}"; exit 0 ;;
esac

cd "${CLAUDE_PROJECT_DIR:-.}" 2>/dev/null || exit 0
input=$(cat 2>/dev/null || true)
F=$(printf '%s' "${input:-}" | sed -n 's/.*"file_path"[[:space:]]*:[[:space:]]*"\([^"]*\)".*/\1/p' | head -1)
[ -n "$F" ] || exit 0
[ -f "$F" ] || exit 0
OUT=""

# THE SAFE COUNTER. `VAL=$(grep -c P F || echo 0)` yields the THREE-BYTE string "0\n0" on a
# no-match file, because grep -c PRINTS 0 and EXITS 1. Every numeric test on it throws.
cnt(){ local n; n=$(grep -c -- "$1" "$2" 2>/dev/null) || n=0; case "$n" in ''|*[!0-9]*) n=0 ;; esac; printf '%s' "$n"; }

# ──▼ THE LIVE-ROW READ — BYTE-IDENTICAL IN ALL THREE HOOKS ───────────────────────────────
# hooks-fixture.sh extracts this block from each hook and FAILS unless the three copies are
# byte-identical. "One shared expression" that three files each retype is one expression only
# for as long as nobody edits one of them — so a machine compares them. A sourced library was
# rejected for a reason: settings.json invokes each of these files DIRECTLY, so a shared file
# would give all three hooks one new way to die at once.
#
# WHY A POINTER IS A TABLE ROW, derived and not asserted: `git log -30 -- CLAUDE.md` with
# `git show <sha>:CLAUDE.md` returns 24 rows that have ever carried the marker and EVERY ONE
# starts with `|` and names its brief in the first cell. A line that merely QUOTES the
# convention in prose is not a pointer — and treating it as one is what killed this channel.
# ⚑ THE COUNT AND THE NAME READ THIS ONE SET, so "N rows claim LIVE" and "which row is live"
#   can never disagree again.
LIVE_MARK='LIVE — START HERE'
# INTERNAL HYPHENS ALLOWED — `BRIEF-19-DRAFT.md` exists on the desk today and the old pattern
# refused it. -w stops the `BRIEF.md` inside `DEBRIEF.md` matching.
BRIEF_PAT='BRIEF(-[0-9A-Za-z]+)*\.md'
live_rows(){ grep -- "$LIVE_MARK" "$1" 2>/dev/null | grep -E '^[[:space:]]*[|]' || true; }
live_count(){ local n; n=$(live_rows "$1" | grep -c '[^[:space:]]') || n=0; case "$n" in ''|*[!0-9]*) n=0 ;; esac; printf '%s' "$n"; }
brief_of(){ printf '%s' "${1:-}" | grep -owE "$BRIEF_PAT" | head -1 || true; }
# A STRAY is the marker on a line that NAMES A BRIEF but is not a table row — a pointer in a
# format this read does not recognise. It is reported, never silently ignored, because a
# selector that matches nothing is this project's signature fault and the one thing a
# table-row rule could reintroduce. Prose that names no brief is correctly not a stray.
stray_marks(){ grep -- "$LIVE_MARK" "$1" 2>/dev/null | grep -Ev '^[[:space:]]*[|]' | grep -wE "$BRIEF_PAT" || true; }
# ──▲ THE LIVE-ROW READ ───────────────────────────────────────────────────────────────────

# ── ① THE LAW FILE MAY NEVER CLAIM TWO LIVE BRIEFS. It has done this FOUR times. ──
# The suffix glob matches the law file wherever it lives; it names no tree.
case "$F" in *CLAUDE.md)
  # ⚑ READS THE SHARED SET. This counter used to count every LINE carrying the phrase while
  #   the other two hooks extracted a pointer from a different set — so on a law file that
  #   quoted its own convention in prose this printed "2 rows saying LIVE" while the start
  #   hook printed "NO BRIEF IS MARKED LIVE". A count and a name that disagree is a FAILED READ.
  N=$(live_count "$F")
  [ "$N" -gt 1 ] && OUT="$OUT
⛔ CLAUDE.md now has $N rows saying LIVE — START HERE. Exactly one may. This file has contradicted itself four times and it is the first thing every session reads."

  # ── ④ THE CAP. A law file that is only ever appended to disagrees with itself. This runs
  #    only on writes to the law file, so its two git calls are not on the hot path.
  CUR=$(wc -l < "$F" 2>/dev/null | tr -d ' ') || CUR=""
  case "$CUR" in ''|*[!0-9]*) CUR="" ;; esac
  REL=$(git ls-files --full-name -- "$F" 2>/dev/null | head -1 || true)
  if [ -n "$CUR" ] && [ -n "$REL" ]; then
    REC=$(derive_record "$F" || true)
    set -- $REC
    RSIZE="${1:-}"; RCOMMITS="${2:-0}"; ANCHOR="${3:--}"
    HEADSIZE=$(git show "HEAD:$REL" 2>/dev/null | wc -l | tr -d ' ' || true)
    case "$HEADSIZE" in ''|*[!0-9]*) HEADSIZE="" ;; esac
    if [ -z "$HEADSIZE" ]; then
      : # tracked but no HEAD blob (a brand-new file): no record to judge, and no verdict either
    elif [ "$RSIZE" != "$HEADSIZE" ]; then
      # A COUNT AND A NAME THAT DISAGREE IS A FAILED READ, NOT A PASS. Say so rather than
      # print a verdict — and say it out loud, because an instrument that dies quietly is
      # the fault class this whole channel exists to stop.
      OUT="$OUT
⚑ THE LAW-FILE CAP IS NOT RUNNING: the record reconstructs to $RSIZE lines at HEAD and the HEAD blob is $HEADSIZE. Those must agree. Until they do this check publishes nothing — a gate that cannot run must never print a verdict."
    else
      V=$(cap_verdict "$CUR" "$ANCHOR")
      case "$V" in
        WARN\ never-reduced*)
          OUT="$OUT
⛔ THE LAW FILE IS $CUR LINES AND THE RECORD HOLDS NO DELIBERATE REDUCTION — in $RCOMMITS commits touching it, not one removed $CUT_MIN lines or more. It has only ever grown. SUBTRACT BEFORE YOU ADD: cut it in this pass. Re-derive with: git log --reverse --format= --numstat -- \"$REL\" | awk 'NF==3&&\$1~/^[0-9]+\$/{d=\$1-\$2;s+=d;print d,s}'" ;;
        WARN\ over-cap*)
          OUT="$OUT
⛔ THE LAW FILE IS $CUR LINES — past its cap. ${V#WARN over-cap }. It may grow to ${GROWTH}× the size it was at its last deliberate reduction; past that the file nobody re-read is no longer the file that was agreed. Cut it in this pass." ;;
      esac
    fi
  fi
  ;;
esac

case "$F" in *.tsx|*.ts)
  # ── ② An animation with no source named. walk rule 14 catches this at round end; here it is instant.
  if grep -qE 'animate\(|animate=\{|transition[:=]|whileHover=|whileTap=|keyframes|useScroll|useSpring|motionPath|offsetPath' "$F" 2>/dev/null; then
    grep -qiE 'motion://|MOTION SOURCE|motion-plus|refero' "$F" 2>/dev/null || OUT="$OUT
⚑ $F declares motion and names no source. Every animation names where it came from — walk rule 14 will fail this at round end."
  fi
  # ── ③ A hardcoded duration. The nine-rung ladder and motion.theme.ts exist for this.
  if grep -qE 'transition[a-z-]*:[^;"]*[0-9]+m?s|duration:[[:space:]]*[0-9.]+' "$F" 2>/dev/null; then
    grep -qE 'var\(--|prefers-reduced-motion' "$F" 2>/dev/null || OUT="$OUT
⚑ $F carries a hardcoded transition duration. Everything resolves from motion.theme.ts."
  fi
  ;;
esac

[ -n "$OUT" ] && printf '%s\n' "$OUT"
exit 0
