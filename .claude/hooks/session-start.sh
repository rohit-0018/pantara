#!/bin/bash
# ═══════════════════════════════════════════════════════════════════════════════
# THE START HOOK — the one place a recovering session is told where the work is.
# Fires on start, resume AND compaction. Its stdout is ADDED TO CONTEXT.
#
# IT STORES NOTHING. Every number below is re-derived at the moment of injection, which is
# the only reason it survives a compaction that eats the transcript it was printed into.
#
# SIX DRIVEN FAULTS THIS FILE ONCE CARRIED, each covered by .claude/fixtures/hooks-fixture.sh:
#   · `VAL=$(grep -c P F || echo 0)` — grep -c PRINTS 0 and EXITS 1 on a no-match file, so the
#     substitution is the three-byte string "0\n0" and `[ "$VAL" -gt 0 ]` throws
#     `integer expression expected` INTO THE BUILDER'S CONTEXT. Fixed by cnt() below.
#   · A MISSING BRIEF READ AS A FINISHED ONE — a law row naming an absent file printed
#     "0 done, 0 open", byte-identical to completion. Absence is now said out loud.
#   · BYTE-IDENTICAL OUTPUT ACROSS RUNS — the harness fingerprints start-hook output already
#     present in a loaded transcript and drops a fresh injection that matches, so on a resume
#     the freshest statement of where the work is could be suppressed in favour of a stale
#     identical copy buried in history. The run stamp on the status line makes every
#     injection unique.
#   · ⛔ IT CONTRADICTED ITSELF IN A SINGLE INJECTION. The extractor took `grep -m1` on a bare
#     phrase and the duplicate counter counted every line carrying it — two different sets of
#     lines — so a law file that QUOTED its own convention in prose printed BOTH
#     "⛔ NO BRIEF IS MARKED LIVE" and "⛔⛔ 2 ROWS CLAIM TO BE LIVE", four lines apart, into
#     the builder's context. A COUNT AND A NAME THAT DISAGREE IS A FAILED READ, NOT A PASS.
#   · ⛔ THE BRIEF-NAME PATTERN REFUSED A SECOND HYPHEN, so `BRIEF-19-DRAFT.md` — which exists
#     on the desk today — printed the FALSE statement "NO BRIEF IS MARKED LIVE".
#   · ⛔ `-z "$BRIEF"` MEANT TWO DIFFERENT THINGS AT ONCE: "no row is marked live" and "a row
#     is marked live and I could not read a filename out of it". They print differently now.
# ═══════════════════════════════════════════════════════════════════════════════
set -u
SELFDIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "${CLAUDE_PROJECT_DIR:-.}" 2>/dev/null || exit 0

# THE SAFE COUNTER. Always prints an integer, whatever grep does with its exit code.
cnt(){ local n; n=$(grep -c -- "$1" "$2" 2>/dev/null) || n=0; case "$n" in ''|*[!0-9]*) n=0 ;; esac; printf '%s' "$n"; }

RULE='════════════════════════════════════════════════════════════════'
# THE RUN STAMP — short HEAD sha, the time, and this hook process. Defeats the transcript
# dedupe: no two injections can be byte-identical, so the freshest one is never dropped.
SHA=$(git rev-parse --short HEAD 2>/dev/null || true); [ -n "$SHA" ] || SHA='no-commit'
STAMP="[$SHA · $(date +%H:%M:%S) · run $$]"

echo ""
echo "$RULE"

if [ ! -f CLAUDE.md ]; then
  echo "⛔ THE LAW FILE THIS SESSION READS FIRST DOES NOT EXIST in $(pwd). $STAMP"
  echo "   Do not invent one and do not start work. Ask the desk."
  echo "$RULE"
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
N=$(live_count CLAUDE.md)
BRIEF=$(brief_of "$LIVEROW")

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

if [ -z "$LIVEROW" ]; then
  echo "⛔ NO ROW IS MARKED LIVE in CLAUDE.md. Do not invent one. $STAMP"
  echo "   Read THE-ORDER.md §① and ask the desk before starting anything."
  STRAY=$(stray_marks CLAUDE.md | head -1)
  if [ -n "$STRAY" ]; then
    # ⚑ NOT THE SAME STATEMENT. The marker IS in the file, on a line naming a brief, and this
    #    read takes pointers from table rows only — so the channel is OFF and says so.
    echo "   ⚑ BUT THE LIVE MARKER IS IN THE FILE, off-table, on: $STRAY"
    echo "     A pointer is read from a TABLE ROW whose first cell names the brief. Fix the row."
  fi
elif [ -z "$BRIEF" ]; then
  # ⛔ AN UNREADABLE POINTER IS NOT AN ABSENT ONE. These two used to print the same way.
  echo "⛔ A ROW IS MARKED LIVE AND I COULD NOT READ A BRIEF FILENAME OUT OF IT. $STAMP"
  echo "   The row, verbatim: $LIVEROW"
  echo "   That is an unreadable pointer, not a finished round. Fix its first cell; do not invent the brief."
elif [ ! -f "$BRIEF" ]; then
  # ⛔ NOT a finished round. A broken pointer. These must never print the same way.
  echo "⛔ CLAUDE.md marks $BRIEF LIVE AND THAT FILE DOES NOT EXIST — a broken pointer, NOT a finished round. $STAMP"
  echo "   Do not read this as 'nothing to do'. Say so to the desk; do not invent the brief."
else
  OPEN=$(cnt '^- \[ \]' "$BRIEF")
  DONE=$(cnt '^- \[x\]' "$BRIEF")
  echo "⛔ LIVE BRIEF: $BRIEF — $DONE done, $OPEN open. $STAMP"
  [ "$OPEN" -gt 0 ] && echo "   A line is not a stopping point. This file finishing is."
  ASCAN=$(audit_scan "$BRIEF")
  AOPEN=${ASCAN%%$'\t'*}
  AHEAD=${ASCAN#*$'\t'}
  case "$AOPEN" in ''|*[!0-9]*) AOPEN=0 ;; esac
  [ -n "$AHEAD" ] || AHEAD='(unnamed)'
  [ "$AOPEN" -gt 0 ] && echo "   ⚑ $AOPEN open § AUDIT line(s) under \"$AHEAD\". Those block a turn even with a dirty tree."
fi

# ⚑ THIS COUNT AND THE NAME ABOVE READ THE SAME SET OF LINES — see the shared block. They
#   used to read two different sets, and printed a contradiction into the builder's context.
[ "$N" -gt 1 ] && echo "⛔⛔ $N ROWS CLAIM TO BE LIVE. The table is wrong — fix it before working."

# NOTHING IS EXCLUDED. `grep -v playwright-mcp` named a tree that `ls -d` says is not here.
DIRTY=$(git status --short 2>/dev/null | grep -c '[^[:space:]]') || DIRTY=0
case "$DIRTY" in ''|*[!0-9]*) DIRTY=0 ;; esac
# ⛔ IT NO LONGER SAYS "THAT IS YOUR IN-PROGRESS ROW", AND A DRIVEN INCIDENT IS WHY: the
#    four uncommitted paths this line described belonged to FOUR DIFFERENT PARALLEL AGENTS,
#    two of them mid-write. A cold builder obeying "read the diff" would have read another
#    lane's half-finished work, and one `git add -A` away from committing it.
# ⚑ THE HOOK CANNOT KNOW WHOSE THEY ARE. So it states the count, which it can derive, and
#    REFUSES THE INFERENCE, which it cannot. An assertion a hook cannot support is the same
#    defect as a count that sounds like a verdict.
if [ "$DIRTY" -gt 0 ]; then
  echo "⚑ $DIRTY uncommitted file(s) — NOT NECESSARILY YOURS. Another lane may be mid-write in this tree."
  echo "   Name them before you touch them (git status --short), and commit BY PATHSPEC — never -A."
fi

# ── THE AUDIT TRIGGER, NAMED WHERE A BUILDER WILL SEE IT. Before this block, `grep -rn
#    audit-trigger` over the law files matched NOTHING: a commit could launch a detached
#    audit and the person being audited was never told it existed, where its log was, or
#    that `already-claimed` means that commit will not be read a second time.
# ⛔ EVERY VALUE HERE IS ASKED OF THE HOOK ITSELF — `--selftest-paths` for the log directory
#    and `--selftest-decide` for what it would do at this instant. A path retyped here would
#    be a second copy to go stale, which is the one thing that hook refuses to hold. Neither
#    self-test claims a commit and neither launches anything, so this costs a few git calls.
TRIGGER='.claude/hooks/audit-trigger.sh'
if [ -x "$TRIGGER" ]; then
  TPATHS=$("$TRIGGER" --selftest-paths "$(pwd)" 2>/dev/null) || TPATHS=""
  TRUNS=$(printf '%s\n' "$TPATHS" | awk '$1=="runs"{print $2}')
  TAUD=$(printf '%s\n' "$TPATHS" | awk '$1=="auditor"{print $2}')
  # ⛔ A TRIGGER THAT CANNOT RESOLVE ITS AUDITOR DECLINES EVERY COMMIT FOREVER, and it
  #    resolves by globbing the project's siblings — so ONE clone, backup or worktree of the
  #    desk turns the whole channel off. It is logged, but nothing reads that log, and
  #    "detectable" is not "detected". This is the one state that must be LOUD rather than
  #    suppressed: silence here is indistinguishable from a healthy trigger with nothing to do.
  if [ "$TAUD" = "AMBIGUOUS" ]; then
    echo "⛔ THE AUDIT TRIGGER CANNOT RESOLVE ITS AUDITOR — more than one candidate beside this project."
    echo "   It is declining EVERY commit until that is fixed. Nothing is being audited."
  elif [ -n "$TRUNS" ] && [ "$TRUNS" != "(none)" ]; then
    TDEC=$("$TRIGGER" --selftest-decide "$(pwd)" 2>/dev/null | head -1) || TDEC=""
    # ⛔ DERIVED, NEVER TYPED. This line said "DRY-RUN AUDIT" for hours after the write switch was
    #    turned on — a fact in prose disagreeing with the code three files away, which is the exact
    #    class this project has burned four rounds on. Ask the trigger what argv it actually passes.
    _mode=$("$SELFDIR/audit-trigger.sh" --selftest-argv 2>/dev/null | grep -q -- '--write' && echo "AUDIT THAT MAY APPEND TO YOUR BRIEF" || echo "DRY-RUN AUDIT")
    echo "⚑ A COMMIT THAT TICKS A ROW LAUNCHES AN $_mode, detached — your turn never waits."
    echo "   Log and per-commit receipts: $TRUNS · right now it would say: ${TDEC:-(could not decide)}"
  fi
fi

echo "   Orient from the repo, never from a summary: git status --short · git log --oneline -8"
echo "$RULE"
exit 0
