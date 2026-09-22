#!/bin/bash
# ═══════════════════════════════════════════════════════════════════════════════
# THE STOP GUARD — the compel channel. A turn may not END while the live brief has open
# lines and there is nothing uncommitted to explain why. It blocks on a MACHINE condition,
# never on prose, and it honours the harness's own loop-breaker so it cannot deadlock.
#
# THIS IS THE LOAD-BEARING MEMBER. Every compel-work claim in the architecture reduces to
# this file refusing a turn's end plus the start hook printing the brief on start, resume and
# compaction. Take it away and the design degrades to a polite suggestion.
#
# SEVEN DRIVEN FAULTS IT ONCE CARRIED — every case lives in .claude/fixtures/hooks-fixture.sh:
#   · IT FIRED ON SUCCESS. `OPEN=$(grep -c ... || echo 0)` made OPEN the three-byte string
#     "0\n0" on a fully-ticked brief; `[ "$OPEN" -eq 0 ]` THREW instead of exiting; execution
#     fell through to the printf; and a FINISHED ROUND was trapped by a block whose JSON
#     carried a LITERAL NEWLINE. A completed round could not end its turn.
#   · THE DIRTY-TREE ESCAPE WAS TOO BROAD. A dirty tree is a builder's normal working state,
#     so the only compel-work mechanism in the system switched itself off exactly when work
#     was in flight. Desk rows keep the escape; an open § AUDIT line no longer gets it.
#   · A MISSING BRIEF EXITED SILENTLY, which reads identically to a finished one.
#   · THE LOOP-BREAKER WAS A SUBSTRING MATCH on '"stop_hook_active":true' and therefore
#     MISSED `"stop_hook_active": true` — one space, and the guard can block a turn that is
#     already a continuation. Whitespace is now stripped before the match.
#   · ⛔ THE LIVE ROW WAS READ WITH `grep -m1` ON A BARE PHRASE, so a law file that QUOTED its
#     own convention in prose above the real row handed the extractor the PROSE line. No brief
#     name came out of it, the guard exited 0, AND THE WHOLE CHANNEL WENT SILENT with an open
#     row and a clean tree — while the duplicate counter, reading a different set of lines,
#     announced two live rows. A count and a name that disagree is a FAILED READ, not a pass.
#   · ⛔ THE BRIEF-NAME PATTERN REFUSED A SECOND HYPHEN. `BRIEF-19-DRAFT.md` exists on the desk
#     today; the guard read it as "no brief is marked live" and said nothing at all.
#   · ⛔ THE § AUDIT DETECTOR MATCHED THE PHRASE ANYWHERE, so a brief that merely MENTIONED the
#     convention in prose blocked every turn end with a count of the desk rows beneath it —
#     destroying the dirty-tree escape for in-flight work. It is anchored to a HEADING now.
# ═══════════════════════════════════════════════════════════════════════════════
set -u
SELF=$0
cd "${CLAUDE_PROJECT_DIR:-.}" 2>/dev/null || exit 0
input=$(cat 2>/dev/null || true)

# ── THE LOOP-BREAKER, whitespace-proof. Read the JSON's SHAPE, not its formatting.
flat=$(printf '%s' "${input:-}" | tr -d ' \t\r\n')
case "$flat" in *'"stop_hook_active":true'*) exit 0 ;; esac

# ── THE KILL SWITCH. Present = the guard is off, with no announcement, by design.
[ -f .claude/STOP-GUARD-OFF ] && exit 0

# THE SAFE COUNTER. Always prints an integer, whatever grep does with its exit code.
cnt(){ local n; n=$(grep -c -- "$1" "$2" 2>/dev/null) || n=0; case "$n" in ''|*[!0-9]*) n=0 ;; esac; printf '%s' "$n"; }

# ── THE EMITTER. Exactly one line, always valid JSON. A literal newline inside the reason
#    is the defect that shipped, so no newline can survive this function: it is scrubbed,
#    and if one somehow remained the hook would rather say NOTHING than emit broken JSON.
#    The reason now carries a VERBATIM LINE FROM THE LAW FILE in one branch, so every other
#    C0 control byte is stripped too — JSON forbids all of them raw, not just the newline.
#    LC_ALL=C tr works on BYTES; every UTF-8 byte is >= 0x80, so the em-dashes survive.
emit(){
  local r="$1"
  r=${r//$'\n'/ }; r=${r//$'\r'/ }; r=${r//$'\t'/ }
  r=$(printf '%s' "$r" | LC_ALL=C tr -d '\000-\037' 2>/dev/null || printf '%s' "$r")
  r=${r//\\/\\\\}; r=${r//\"/\\\"}
  case "$r" in *$'\n'*) exit 0 ;; esac   # $(printf) strips it to "" and would match EVERYTHING
  printf '{"decision":"block","reason":"%s"}\n' "$r"
  exit 0
}

# ── ③ A MISSING LAW FILE. The silent `exit 0` here was byte-identical to "everything is done".
#    It is now said out loud — but ONLY when this hook is running in the project it belongs to,
#    which is DERIVED from the hook's own path (<project>/.claude/hooks/<this file>), never
#    named. Outside that project a missing law file is normal and the guard stays quiet.
if [ ! -f CLAUDE.md ]; then
  SELFROOT=$(cd "$(dirname "$SELF")/../.." 2>/dev/null && pwd || true)
  if [ -n "$SELFROOT" ] && [ "$SELFROOT" = "$PWD" ]; then
    emit "THE LAW FILE THIS SESSION READS FIRST DOES NOT EXIST in $PWD, and this hook lives inside that project. That is a missing law file, NOT a finished round. Do not invent one and do not start work — ask the desk."
  fi
  exit 0
fi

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

LIVEROW=$(live_rows CLAUDE.md | head -1)
NLIVE=$(live_count CLAUDE.md)

if [ -z "$LIVEROW" ]; then
  STRAY=$(stray_marks CLAUDE.md | head -1)
  if [ -n "$STRAY" ]; then
    emit "CLAUDE.md carries the LIVE marker on a line that is NOT a table row, so this hook cannot read a pointer out of it and the compel channel is OFF. The line, verbatim: $STRAY — put the live marker in a table row whose first cell names the brief, or say to the desk that the convention changed. Do not read this silence as nothing-to-do."
  fi
  # ── ⛔ H308 · NOTHING USED TO WATCH FOR THE NEXT ROUND, AND THE LOOP DIED IN THIS BRANCH.
  #    Driven 2026-09-22 19:01: the builder closed a round, correctly ended a turn with no brief
  #    marked live, and went idle. The desk's marker landed two commits later and NOTHING WOKE IT.
  #    It sat in front of a live brief until a human noticed.
  #    ⚑ AND THE DOORBELL IS NOT A FIX: a cross-session message is HELD FOR APPROVAL when the desk
  #    and the builder run in different permission modes, which they now do. A loop whose only wake
  #    mechanism needs a human awake is not a loop.
  #    SO THE BUILDER ASKS FOR ITSELF. The desk's queue oracle says whether the next round is READY;
  #    READY means its brief was written AND survived a cold-read gauntlet AND names its refero and
  #    motion sources. If one is waiting, this turn does not end.
  #    FAIL-OPEN BY DESIGN: no desk, no oracle, a crash or a timeout all fall through to exit 0 —
  #    exactly today's behaviour. This branch may only ADD a stop, never remove one.
  DESK=""
  for _d in "$(cd .. 2>/dev/null && pwd)"/*; do
    [ -f "$_d/queue.mjs" ] && DESK="$_d" && break
  done
  if [ -n "$DESK" ] && command -v node >/dev/null 2>&1; then
    QOUT=$(cd "$DESK" && node queue.mjs 2>/dev/null); QCODE=$?
    case "$QCODE" in ''|*[!0-9]*) QCODE=99 ;; esac
    if [ "$QCODE" -eq 1 ]; then
      QNEXT=$(printf '%s' "$QOUT" | grep -m1 '^NEXT' | sed 's/^NEXT *//')
      emit "THE ROUND IS CLOSED AND THE NEXT ONE IS READY — this turn does not end here. The desk's queue says: $QNEXT. Read \$DESK/QUEUE.md for the row, add its marker row to CLAUDE.md's table exactly as the previous round's row was written, set that queue row to LIVE, commit both by pathspec, then read the brief and start at its first line. Derive everything: \`node \$DESK/queue.mjs\` names the brief and must exit 0 once you have promoted it. If you believe the queue is wrong, say so and tick nothing — do not invent a brief and do not promote anything that is not READY."
    fi
  fi
  exit 0
fi

BRIEF=$(brief_of "$LIVEROW")
# ── AN UNREADABLE POINTER IS NOT AN ABSENT ONE. `-z "$BRIEF"` used to mean BOTH and exit 0.
if [ -z "$BRIEF" ]; then
  emit "A row in CLAUDE.md is marked LIVE and I COULD NOT READ A BRIEF FILENAME OUT OF IT. The row, verbatim: $LIVEROW — that is an unreadable pointer, not a finished round. Fix the row's first cell or tell the desk. Do not invent the brief."
fi

# ── A MISSING BRIEF IS A BROKEN POINTER, NOT A FINISHED ROUND. It must not exit silently:
#    silence here is byte-identical to "everything is done". The harness's own loop-breaker
#    means this says its piece ONCE and then lets the turn end — a nudge, never a trap.
if [ ! -f "$BRIEF" ]; then
  emit "CLAUDE.md marks $BRIEF as LIVE and that file DOES NOT EXIST. This is a broken pointer, not a finished round — do not read it as nothing-to-do. Say so to the desk, or fix the row in CLAUDE.md. Do not invent the brief."
fi

OPEN=$(cnt '^- \[ \]' "$BRIEF")
DONE=$(cnt '^- \[x\]' "$BRIEF")
CONTRA=""
[ "$NLIVE" -gt 1 ] && CONTRA=" ⚑ AND $NLIVE ROWS IN CLAUDE.md CLAIM TO BE LIVE — exactly one may; this read took the first. Fix the table."

# ──▼ THE § AUDIT SECTION — BYTE-IDENTICAL IN THE TWO HOOKS THAT COUNT IT ─────────────────
# An auditor's finding is the one thing a dirty tree does not explain, so an open line here
# blocks REGARDLESS of tree state. Ordinary desk rows keep the dirty-tree escape.
#
# ⛔ THE SECTION IS ANCHORED TO A HEADING, NEVER TO THE PHRASE. Matching the phrase anywhere
#    meant a brief that merely MENTIONED the convention in prose blocked every turn end with
#    a count of the desk rows below it — which destroys the escape that protects work in
#    flight. The verdict names a count AND the heading it counted under, so both are true of
#    the same lines.
# ⚑ THE BOLD TERMINATOR IS A FULLY-BOLD LINE, NOT ANY LINE STARTING WITH `**`, and that is
#    DERIVED: across the briefs in this repo 36 lines are fully-bold headings and 39 are bold
#    LEAD PARAGRAPHS (`**His ruling:** …`). Closing the section on the latter would silently
#    DROP audit lines that follow one — the same silent-miss class this check exists to stop.
audit_scan(){ # audit_scan <brief>  ->  "<open-count><TAB><the heading that opened it>"
  awk '
    function trim(s){ sub(/^[[:space:]]+/,"",s); sub(/[[:space:]]+$/,"",s); return s }
    /^#+[[:space:]].*§[[:space:]]*[Aa][Uu][Dd][Ii][Tt]/ { ins=1; if(h=="")h=trim($0); next }
    /^\*\*[[:space:]]*§[[:space:]]*[Aa][Uu][Dd][Ii][Tt]/ { ins=1; if(h=="")h=trim($0); next }
    ins && /^#+[[:space:]]/           { ins=0 }
    ins && /^\*\*.*\*\*[[:space:]]*$/ { ins=0 }
    ins && /^- \[ \]/                 { n++ }
    END { printf "%d\t%s", n+0, h }' "$1" 2>/dev/null || true
}
# ──▲ THE § AUDIT SECTION ─────────────────────────────────────────────────────────────────

ASCAN=$(audit_scan "$BRIEF")
AUDIT_OPEN=${ASCAN%%$'\t'*}
AUDIT_HEAD=${ASCAN#*$'\t'}
case "$AUDIT_OPEN" in ''|*[!0-9]*) AUDIT_OPEN=0 ;; esac
[ -n "$AUDIT_HEAD" ] || AUDIT_HEAD='(unnamed)'

if [ "$AUDIT_OPEN" -gt 0 ]; then
  emit "$BRIEF has $AUDIT_OPEN open line(s) under the audit heading \"$AUDIT_HEAD\". An audit line blocks a turn whether the tree is clean or dirty, because uncommitted work does not explain an unanswered finding. Work it, or refute it IN PLACE with the command that refutes it — a refutation is a close, and it lands in the file, not in this transcript.$CONTRA"
fi

# ── ORDINARY DESK ROWS. A dirty tree is the builder mid-thought and explains the stop.
[ "$OPEN" -eq 0 ] && exit 0
# NOTHING IS EXCLUDED FROM THIS COUNT. It used to carry `grep -v playwright-mcp` — a named
# tree path that `ls -d playwright-mcp` says is not here. A named exclusion matching nothing
# is a rule-C smell and it is deleted rather than kept for luck.
DIRTY=$(git status --short 2>/dev/null | grep -c '[^[:space:]]') || DIRTY=0
case "$DIRTY" in ''|*[!0-9]*) DIRTY=0 ;; esac
[ "$DIRTY" -gt 0 ] && exit 0

emit "$BRIEF still has $OPEN open line(s) ($DONE done) and the tree is clean, so nothing explains the stop. A line is not a stopping point — this file finishing is. Continue at the first unticked line, or if you are genuinely blocked, say which decision you are waiting on and tick nothing.$CONTRA"
exit 0
