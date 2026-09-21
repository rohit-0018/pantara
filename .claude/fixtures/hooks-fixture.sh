#!/bin/bash
# ═══════════════════════════════════════════════════════════════════════════════
# THE HOOK FIXTURE — it drives the compel channel to FAIL before any pass is believed.
#
# WHY THIS EXISTS. The compel channel (session-start · stop-guard · on-write) is the
# load-bearing member of the whole build architecture: every compel-work claim reduces to
# "the stop hook refuses a turn's end while the brief has open lines, and the start hook
# prints the brief on start, resume and compaction". Nothing had ever driven it. When it was
# first driven it was found broken in six ways at once, one of which BLOCKED A FINISHED ROUND.
#
# WHAT IT ASSERTS, on every case, because these are the fault classes this project repeats:
#   · exit code 0            — a hook must fail OPEN; a crash must never gate a turn
#   · stderr EMPTY           — this is the assertion that catches `integer expression expected`
#   · a bounded line count   — a blocking hook emits exactly ONE line, never a stray newline
#   · valid JSON             — parsed by python3, judged by ITS exit code, never by eye
#   · one semantic claim per case, named in the case table below
#
# IT HOLDS NO FACT ABOUT THE PRODUCT. Every path, brief name and tree state used here is
# fabricated inside a throwaway sandbox under $TMPDIR. It never reads, writes or commits in
# any real repository. The one real-repo read is `on-write --selftest-*`, which is read-only.
#
# ⛔ THE DENOMINATOR IS DECLARED, AND A SKIP IS NOT A PASS. This fixture once printed
#    "110 assertions, 0 failure(s) · VERDICT: PASS" in one layout and "102 assertions, 0
#    failure(s) · VERDICT: PASS" in another, with nothing saying which two assertions had
#    evaporated — and the two that evaporate are the ONLY ones that touch a real git record.
#    Every skip is now COUNTED, NAMED, and FAILS THE RUN unless --allow-skip is passed.
#
# ⛔ IT DRIVES THE HOOKS THE WAY PRODUCTION DOES. settings.json invokes
#    ${CLAUDE_PROJECT_DIR}/.claude/hooks/<name>.sh — a PATH, which needs the exec bit. This
#    fixture used only `bash <path>`, which does not, so a hooks directory with the exec bit
#    stripped — dead in production, exit 126 — passed this harness with 0 failures.
#
# USAGE:   ./hooks-fixture.sh [HOOKS_DIR] [--allow-skip]   (default dir: ../hooks beside this file)
# EXIT:    0 = every assertion passed and nothing was skipped
#          1 = at least one assertion FAILED, or a case was SKIPPED without --allow-skip
#          2 = the fixture could not run at all (bad hooks dir, missing hook, no tmpdir)
#          A CRASHED CHECK IS NOT A FAILING ONE, so those three are different numbers.
#          The final line is always "FIXTURE COMPLETE — ..." — if you do not see it, the
#          fixture itself crashed.
# ═══════════════════════════════════════════════════════════════════════════════
set -u

HOOKS=""; ALLOW_SKIP=0
for a in "$@"; do
  case "$a" in
    --allow-skip) ALLOW_SKIP=1 ;;
    -*) echo "FIXTURE ABORTED — unknown flag: $a"; exit 2 ;;
    *)  [ -z "$HOOKS" ] && HOOKS="$a" || { echo "FIXTURE ABORTED — more than one hooks dir given"; exit 2; } ;;
  esac
done
if [ -z "$HOOKS" ]; then HOOKS=$(cd "$(dirname "$0")/../hooks" 2>/dev/null && pwd || true); fi
if [ ! -d "$HOOKS" ]; then echo "FIXTURE ABORTED — hooks dir not found: ${1:-<default>}"; exit 2; fi
HOOKS=$(cd "$HOOKS" && pwd)
for h in session-start.sh stop-guard.sh on-write.sh; do
  [ -f "$HOOKS/$h" ] || { echo "FIXTURE ABORTED — missing hook: $HOOKS/$h"; exit 2; }
done

TMPROOT=$(mktemp -d "${TMPDIR:-/tmp}/hookfix.XXXXXX") || { echo "FIXTURE ABORTED — no tmpdir"; exit 2; }
trap 'rm -rf "$TMPROOT"' EXIT
export GIT_CEILING_DIRECTORIES="$TMPROOT"   # a sandbox may never resolve into a real repo

N_OK=0; N_BAD=0; N_SKIP=0; CASE=""; SKIPPED=""
JSONLINT=$(command -v python3 || command -v node || true)

banner(){ CASE="$1"; printf '\n── CASE %s\n' "$1"; }
ok(){  N_OK=$((N_OK+1));  printf '   ok    %s\n' "$1"; }
bad(){ N_BAD=$((N_BAD+1)); printf '   FAIL  %s\n         got: %s\n' "$1" "$2"; }
# A SKIP IS NOT A PASS. It is counted, named, and it fails the run unless --allow-skip.
skip(){ N_SKIP=$((N_SKIP+1)); SKIPPED="$SKIPPED
     · case $CASE — $1"; printf '   SKIP  %s\n' "$1"; }

# The safe counter. This fixture is ABOUT the `grep -c || echo 0` fault, so it may not
# contain it — an artifact about a fault is not exempt from the fault.
cnt(){ local n; n=$(grep -c -- "$1" "$2" 2>/dev/null) || n=0; case "$n" in ''|*[!0-9]*) n=0 ;; esac; printf '%s' "$n"; }
lines(){ [ -s "$1" ] || { printf '0'; return; }; local n; n=$(grep -c '[^[:space:]]' "$1" 2>/dev/null) || n=0; case "$n" in ''|*[!0-9]*) n=0 ;; esac; printf '%s' "$n"; }

OUT=""; ERR=""; RC=0
run(){ # run <hook> <project-dir> <stdin-json>   — via `bash <path>`
  printf '%s' "$3" | CLAUDE_PROJECT_DIR="$2" bash "$HOOKS/$1" >"$TMPROOT/.out" 2>"$TMPROOT/.err"
  RC=$?
  OUT=$(cat "$TMPROOT/.out" 2>/dev/null || true)
  ERR=$(cat "$TMPROOT/.err" 2>/dev/null || true)
}
run_exec(){ # run_exec <hook> <project-dir> <stdin-json>  — EXACTLY AS PRODUCTION DOES IT
  # settings.json runs ${CLAUDE_PROJECT_DIR}/.claude/hooks/<name>.sh as a PATH. That needs the
  # exec bit and a working shebang; `bash <path>` needs neither, and that difference let a
  # hooks directory that is DEAD in production (exit 126) pass this fixture with 0 failures.
  printf '%s' "$3" | CLAUDE_PROJECT_DIR="$2" "$HOOKS/$1" >"$TMPROOT/.out" 2>"$TMPROOT/.err"
  RC=$?
  OUT=$(cat "$TMPROOT/.out" 2>/dev/null || true)
  ERR=$(cat "$TMPROOT/.err" 2>/dev/null || true)
}
run_at(){ # run_at <hooks-dir> <hook> <project-dir> <stdin-json> — for a deliberately corrupted copy
  printf '%s' "$4" | CLAUDE_PROJECT_DIR="$3" bash "$1/$2" >"$TMPROOT/.out" 2>"$TMPROOT/.err"
  RC=$?
  OUT=$(cat "$TMPROOT/.out" 2>/dev/null || true)
  ERR=$(cat "$TMPROOT/.err" 2>/dev/null || true)
}

# ── the three universal assertions, applied to every single case ───────────────
universal(){ # universal <max-nonblank-lines>
  [ "$RC" -eq 0 ] && ok "exit 0 (fails open)" || bad "exit 0 (fails open)" "exit $RC"
  if [ -z "$ERR" ]; then ok "stderr empty"; else bad "stderr empty" "$(printf '%s' "$ERR" | tr '\n' '|')"; fi
  local L; L=$(lines "$TMPROOT/.out")
  if [ "$L" -le "$1" ]; then ok "at most $1 non-blank line(s) (got $L)"; else bad "at most $1 non-blank line(s)" "$L lines: $(printf '%s' "$OUT" | tr '\n' '|')"; fi
}

# JSON is judged by a parser's EXIT CODE, never by looking at it.
json_must_parse(){
  if [ -z "$OUT" ]; then bad "emits JSON" "no output at all"; return; fi
  case "$JSONLINT" in
    *python3) printf '%s' "$OUT" | python3 -m json.tool >/dev/null 2>&1 ;;
    *node)    printf '%s' "$OUT" | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{JSON.parse(s)})' >/dev/null 2>&1 ;;
    *)        bad "JSON parses" "no python3 or node on PATH — cannot judge"; return ;;
  esac
  if [ $? -eq 0 ]; then ok "JSON parses (parser exit 0)"
  else bad "JSON parses (parser exit 0)" "$(printf '%s' "$OUT" | tr '\n' '|')"; fi
  # a literal newline inside the JSON is the exact defect that shipped
  case "$OUT" in *"
"*) bad "no literal newline inside the JSON" "$(printf '%s' "$OUT" | od -c | head -4 | tr '\n' ' ')" ;;
     *)  ok "no literal newline inside the JSON" ;; esac
}
must_be_silent(){ if [ -z "$OUT" ]; then ok "$1"; else bad "$1" "$(printf '%s' "$OUT" | tr '\n' '|')"; fi; }
must_contain(){ case "$OUT" in *"$1"*) ok "$2" ;; *) bad "$2" "$(printf '%s' "$OUT" | tr '\n' '|')" ;; esac; }
must_not_contain(){ case "$OUT" in *"$1"*) bad "$2" "$(printf '%s' "$OUT" | tr '\n' '|')" ;; *) ok "$2" ;; esac; }

# ── sandbox construction. No commit is ever made: a `*` gitignore yields a CLEAN tree
#    with no history, and one negated path yields a DIRTY one. ────────────────────
mk(){ # mk <name> <dirty:0|1>  -> echoes the sandbox path
  local d="$TMPROOT/$1"; mkdir -p "$d"
  git -C "$d" init -q >/dev/null 2>&1
  git -C "$d" config user.email fixture@local >/dev/null 2>&1
  git -C "$d" config user.name  fixture       >/dev/null 2>&1
  if [ "$2" = "1" ]; then printf '*\n!IN-FLIGHT.txt\n' > "$d/.gitignore"; printf 'work in progress\n' > "$d/IN-FLIGHT.txt"
  else printf '*\n' > "$d/.gitignore"; fi
  printf '%s' "$d"
}
mkproj(){ # mkproj <name> <dirty:0|1> -> a sandbox that IS a project: .claude/hooks/ populated
  # Needed for the two behaviours that depend on a hook knowing it is inside its own project:
  # the missing-law-file announcement, and anything that resolves <hook>/../.. .
  local d; d=$(mk "$1" "$2"); mkdir -p "$d/.claude/hooks"; cp "$HOOKS"/*.sh "$d/.claude/hooks/" 2>/dev/null
  printf '%s' "$d"
}
law(){ printf '| `%s` | ⛔ **LIVE — START HERE.** |\n' "$2" > "$1/CLAUDE.md"; }
brief(){ # brief <dir> <file> <n-open> <n-done> [audit-open]
  local f="$1/$2"; : > "$f"; local i
  printf '# %s\n\n## rows\n' "$2" >> "$f"
  i=0; while [ "$i" -lt "$4" ]; do printf -- '- [x] done row %s\n' "$i" >> "$f"; i=$((i+1)); done
  i=0; while [ "$i" -lt "$3" ]; do printf -- '- [ ] open row %s\n' "$i" >> "$f"; i=$((i+1)); done
  if [ "${5:-0}" != "0" ]; then
    printf '\n## § AUDIT\n\n' >> "$f"
    i=0; while [ "$i" -lt "$5" ]; do printf -- '- [ ] audit finding %s — reproduce: `npm run walk`\n' "$i" >> "$f"; i=$((i+1)); done
  fi
}
STOPPING='{"session_id":"fx","stop_hook_active":false}'
STARTING='{"session_id":"fx","source":"startup"}'

echo "FIXTURE — driving $HOOKS"
echo "sandbox: $TMPROOT"

# ═══ CASE 1 — A MISSING BRIEF MUST NOT READ AS A FINISHED ONE ════════════════════
# The law file marks a brief LIVE and the file is absent. Driven fault: the banner printed
# "0 done, 0 open" — BYTE-IDENTICAL to a completed round. Absence must be said out loud.
banner "1 · missing brief file · session-start"
D=$(mk c1 0); law "$D" "BRIEF-99.md"
run session-start.sh "$D" "$STARTING"
universal 12
must_not_contain "0 done, 0 open" "does NOT print the completion sentence"
must_contain "BRIEF-99.md" "names the brief it cannot find"
case "$OUT" in *"DOES NOT EXIST"*|*"does not exist"*) ok "says the file does not exist" ;; *) bad "says the file does not exist" "$(printf '%s' "$OUT" | tr '\n' '|')" ;; esac
S=$(printf '%s\n' "$OUT" | grep -c 'LIVE BRIEF:\|NO ROW IS MARKED LIVE\|COULD NOT READ A BRIEF FILENAME\|DOES NOT EXIST') || S=0
[ "$S" = "1" ] && ok "exactly one status line" || bad "exactly one status line" "$S status lines"

banner "1b · missing brief file · stop-guard"
run stop-guard.sh "$D" "$STOPPING"
universal 1
json_must_parse
must_contain "BRIEF-99.md" "the block names the absent brief"

# ═══ CASE 2 — A BRIEF WITH OPEN LINES AND A CLEAN TREE MUST BLOCK ════════════════
# This is the channel's whole purpose: nothing uncommitted explains the stop.
banner "2 · zero ticks, clean tree · stop-guard MUST block"
D=$(mk c2 0); law "$D" "BRIEF-X.md"; brief "$D" "BRIEF-X.md" 3 0
run stop-guard.sh "$D" "$STOPPING"
universal 1
json_must_parse
must_contain '"decision":"block"' "decision is block"
must_contain "3 open" "the reason carries the true open count"

banner "2b · zero ticks · session-start"
run session-start.sh "$D" "$STARTING"
universal 12
must_contain "0 done, 3 open" "banner counts 0 done, 3 open"

# ═══ CASE 3 — A FULLY TICKED BRIEF MUST NOT BLOCK ════════════════════════════════
# THE DEFECT THAT SHIPPED: the numeric test threw, execution fell through, and a FINISHED
# round was trapped by a block whose JSON carried a literal newline.
banner "3 · FULLY TICKED, clean tree · stop-guard MUST NOT block"
D=$(mk c3 0); law "$D" "BRIEF-X.md"; brief "$D" "BRIEF-X.md" 0 5
run stop-guard.sh "$D" "$STOPPING"
universal 0
must_be_silent "a completed round is NOT trapped (no output at all)"

banner "3b · FULLY TICKED · session-start"
run session-start.sh "$D" "$STARTING"
universal 12
must_contain "5 done, 0 open" "banner counts 5 done, 0 open"
must_not_contain "A line is not a stopping point" "no 'keep going' line on a finished brief"

# ═══ CASE 4 — THE DIRTY-TREE ESCAPE, AND ITS ONE EXCEPTION ═══════════════════════
# A dirty tree is a builder's normal working state. Ordinary desk rows keep the escape.
banner "4 · open desk rows + DIRTY tree · stop-guard must stay silent"
D=$(mk c4 1); law "$D" "BRIEF-X.md"; brief "$D" "BRIEF-X.md" 3 1
run stop-guard.sh "$D" "$STOPPING"
universal 0
must_be_silent "in-flight work is not interrupted"

# NEW RULE: an open line in § AUDIT blocks REGARDLESS of tree state, because an auditor's
# finding is the one thing a dirty tree does not explain.
banner "4b · open § AUDIT line + DIRTY tree · stop-guard MUST block anyway"
D=$(mk c4b 1); law "$D" "BRIEF-X.md"; brief "$D" "BRIEF-X.md" 2 1 2
run stop-guard.sh "$D" "$STOPPING"
universal 1
json_must_parse
must_contain '"decision":"block"' "decision is block"
must_contain "AUDIT" "the reason names the AUDIT section"

banner "4c · § AUDIT present but fully ticked + DIRTY tree · must stay silent"
D=$(mk c4c 1); law "$D" "BRIEF-X.md"; brief "$D" "BRIEF-X.md" 2 1
printf '\n## § AUDIT\n\n- [x] audit finding closed — `npm run walk`\n' >> "$D/BRIEF-X.md"
run stop-guard.sh "$D" "$STOPPING"
universal 0
must_be_silent "a closed audit section does not block"

# ═══ CASE 5 — THE KILL SWITCHES ══════════════════════════════════════════════════
banner "5 · STOP-GUARD-OFF flag present · stop-guard must stay silent"
D=$(mk c5 0); law "$D" "BRIEF-X.md"; brief "$D" "BRIEF-X.md" 4 0 2
mkdir -p "$D/.claude"; : > "$D/.claude/STOP-GUARD-OFF"
run stop-guard.sh "$D" "$STOPPING"
universal 0
must_be_silent "the kill switch disables the guard, audit lines included"

# The harness's own loop-breaker. DESIGN §⑥①: it must be honoured when written with a
# space after the colon — a substring match on '"stop_hook_active":true' misses that and
# the guard can then block a turn that is already a continuation.
banner "5b · loop-breaker written WITH A SPACE after the colon"
D=$(mk c5b 0); law "$D" "BRIEF-X.md"; brief "$D" "BRIEF-X.md" 4 0 2
run stop-guard.sh "$D" '{"session_id":"fx", "stop_hook_active": true}'
universal 0
must_be_silent "honours stop_hook_active regardless of JSON whitespace"

banner "5c · loop-breaker pretty-printed across lines"
run stop-guard.sh "$D" '{
  "session_id": "fx",
  "stop_hook_active": true
}'
universal 0
must_be_silent "honours stop_hook_active across newlines"

# ═══ CASE 6 — A DELIBERATELY BROKEN BRIEF PATH ═══════════════════════════════════
# The law row names something that is not a brief file at all. The hooks must not invent
# one, must not read a directory as a file, and must not crash.
banner "6 · broken brief path (a directory wearing the name) · stop-guard"
D=$(mk c6 0); law "$D" "BRIEF-DIR.md"; mkdir -p "$D/BRIEF-DIR.md"
run stop-guard.sh "$D" "$STOPPING"
universal 1
[ -n "$OUT" ] && json_must_parse || ok "silent is acceptable for an unreadable path"

banner "6b · broken brief path · session-start"
run session-start.sh "$D" "$STARTING"
universal 12
must_not_contain "0 done, 0 open" "a directory does not read as a finished brief"

banner "6c · no LIVE row at all · both hooks"
D=$(mk c6c 0); printf '| `BRIEF-X.md` | closed |\n' > "$D/CLAUDE.md"
run session-start.sh "$D" "$STARTING"
universal 12
must_contain "NO ROW IS MARKED LIVE" "says there is no live ROW — and 'row absent' is now a different statement from 'brief name unreadable'"
run stop-guard.sh "$D" "$STOPPING"
universal 0
must_be_silent "no live row means nothing to compel"

banner "6d · TWO rows claim LIVE · session-start must say so"
D=$(mk c6d 0); law "$D" "BRIEF-X.md"; law2="$D/CLAUDE.md"
printf '| `BRIEF-Y.md` | ⛔ **LIVE — START HERE.** |\n' >> "$law2"
brief "$D" "BRIEF-X.md" 1 0
run session-start.sh "$D" "$STARTING"
universal 12
must_contain "ROWS CLAIM TO BE LIVE" "names the contradiction"

# ═══ CASE 7 — THE BANNER MUST BE UNIQUE PER RUN ══════════════════════════════════
# The harness de-duplicates SessionStart output already present in the transcript. Driven:
# this hook's output was byte-identical across runs, so on a resume the FRESHEST statement
# of where the work is could be dropped in favour of a stale identical copy.
banner "7 · banner uniqueness across two runs in an unchanged repo"
D=$(mk c7 0); law "$D" "BRIEF-X.md"; brief "$D" "BRIEF-X.md" 2 2
run session-start.sh "$D" "$STARTING"; A="$OUT"; universal 12
sleep 1
run session-start.sh "$D" "$STARTING"; B="$OUT"
if [ "$A" != "$B" ]; then ok "two runs differ (dedupe cannot drop the fresh one)"
else bad "two runs differ (dedupe cannot drop the fresh one)" "byte-identical output"; fi

# ═══ CASE 8 — THE LAW FILE CAP ═══════════════════════════════════════════════════
# The law file has grown monotonically and no commit has ever reduced it. The write hook
# already fires on it; it must say so. It must NOT print a verdict it cannot support.
banner "8 · law file cap · decision function, both directions (self-test)"
run on-write.sh "$TMPROOT" '{"tool_input":{"file_path":"/nonexistent"}}'
OVER=$(bash "$HOOKS/on-write.sh" --selftest-cap 400 146 2>&1); RCO=$?
UNDER=$(bash "$HOOKS/on-write.sh" --selftest-cap 200 146 2>&1); RCU=$?
NOANCHOR=$(bash "$HOOKS/on-write.sh" --selftest-cap 400 '' 2>&1); RCN=$?
case "$OVER"     in WARN*)   ok "over the cap  (400 vs anchor 146) -> WARN"   ;; *) bad "over the cap -> WARN" "[$OVER] rc=$RCO" ;; esac
case "$UNDER"    in SILENT*) ok "under the cap (200 vs anchor 146) -> SILENT · it goes quiet after a cut" ;; *) bad "under the cap -> SILENT" "[$UNDER] rc=$RCU" ;; esac
case "$NOANCHOR" in WARN*)   ok "never reduced (no anchor) -> WARN"           ;; *) bad "never reduced -> WARN" "[$NOANCHOR] rc=$RCN" ;; esac

banner "8b · law file cap · driven against a REAL record (read-only)"
REPO=$(cd "$HOOKS/../.." 2>/dev/null && git rev-parse --show-toplevel 2>/dev/null || true)
if [ -n "$REPO" ] && [ -f "$REPO/CLAUDE.md" ]; then
  run on-write.sh "$REPO" "$(printf '{"tool_input":{"file_path":"%s/CLAUDE.md"}}' "$REPO")"
  [ "$RC" -eq 0 ] && ok "exit 0 (fails open)" || bad "exit 0 (fails open)" "exit $RC"
  if [ -z "$ERR" ]; then ok "stderr empty"; else bad "stderr empty" "$(printf '%s' "$ERR" | tr '\n' '|')"; fi
  must_contain "line" "reports the law file's size in lines"
  CUR=$(wc -l < "$REPO/CLAUDE.md" | tr -d ' ')
  must_contain "$CUR" "the number it prints is the file's ACTUAL line count ($CUR) — a count and a name that disagree is a failed read"
else
  skip "no real record reachable from $HOOKS — the ONLY assertions that touch a real git record did not run"
fi

banner "8c · law file cap · a file with NO record must get NO verdict"
D=$(mk c8c 0); printf 'x\n%.0s' $(seq 1 900) > "$D/CLAUDE.md"
run on-write.sh "$D" "$(printf '{"tool_input":{"file_path":"%s/CLAUDE.md"}}' "$D")"
universal 4
must_not_contain "CAP" "no cap verdict without a record to derive it from"

banner "8d · on-write still catches two LIVE rows"
D=$(mk c8d 0); law "$D" "BRIEF-X.md"; printf '| `BRIEF-Y.md` | ⛔ **LIVE — START HERE.** |\n' >> "$D/CLAUDE.md"
run on-write.sh "$D" "$(printf '{"tool_input":{"file_path":"%s/CLAUDE.md"}}' "$D")"
[ "$RC" -eq 0 ] && ok "exit 0 (fails open)" || bad "exit 0 (fails open)" "exit $RC"
if [ -z "$ERR" ]; then ok "stderr empty"; else bad "stderr empty" "$(printf '%s' "$ERR" | tr '\n' '|')"; fi
must_contain "LIVE — START HERE" "names the duplicated live row"

banner "8e · on-write on a file that does not exist must be silent"
run on-write.sh "$TMPROOT" '{"tool_input":{"file_path":"/no/such/file.tsx"}}'
universal 0
must_be_silent "no file, no verdict"

# ═══ CASE 8f — THE SILENT DIRECTION, ON A REAL RECORD ════════════════════════════
# The self-test proves the arithmetic; this proves the DERIVATION can actually find an anchor
# in a real git history and that the pair of them go quiet after a cut. The file is FOUND by
# scanning the record, never named — naming one would be an instrument measuring a corpse the
# day someone renames it.
banner "8f · a real record WITH a deliberate reduction must come out SILENT"
if [ -n "${REPO:-}" ]; then
  FOUND=""; RSZ=""; ANC=""; RCM=""; i=0
  for f in $(git -C "$REPO" ls-files '*.md' 2>/dev/null); do
    i=$((i+1)); [ "$i" -gt 120 ] && break
    R=$(bash "$HOOKS/on-write.sh" --selftest-derive "$REPO/$f" 2>/dev/null) || R=""
    [ -n "$R" ] || continue
    read -r a b c <<<"$R"
    case "${c:-}" in ''|-|*[!0-9]*) continue ;; esac
    [ "$c" -gt 0 ] || continue
    [ "$a" -le $(( c * 2 )) ] || continue          # we want one that is UNDER its own cap
    FOUND="$f"; RSZ="$a"; RCM="$b"; ANC="$c"; break
  done
  if [ -z "$FOUND" ]; then
    bad "the record holds at least one deliberately-reduced file to test against" "scanned $i tracked markdown files and found none — the anchor half of this check is UNPROVEN on a real record"
  else
    echo "         (derived, not named: $FOUND — $RCM commits, reconstructed $RSZ, anchor $ANC)"
    HB=$(git -C "$REPO" show "HEAD:$FOUND" 2>/dev/null | wc -l | tr -d ' ')
    [ "$RSZ" = "$HB" ] && ok "the walk reconstructs $FOUND to exactly its HEAD blob ($HB lines)" \
                       || bad "the walk reconstructs $FOUND to its HEAD blob" "walk=$RSZ blob=$HB"
    ok "the derivation FOUND a real anchor ($ANC) — the anchor half is not vacuous"
    V=$(bash "$HOOKS/on-write.sh" --selftest-cap "$RSZ" "$ANC" 2>&1)
    # the expectation is computed HERE, independently of the hook's own branch
    if [ "$RSZ" -gt $(( ANC * 2 )) ]; then EXP=WARN; else EXP=SILENT; fi
    case "$V" in "$EXP"*) ok "derivation -> verdict agrees with an independent oracle ($EXP)" ;;
                 *) bad "derivation -> verdict agrees with an independent oracle" "expected $EXP, hook said [$V]" ;; esac
    # and the same record pushed past the cap must flip it
    OVERV=$(bash "$HOOKS/on-write.sh" --selftest-cap "$(( ANC * 2 + 1 ))" "$ANC" 2>&1)
    case "$OVERV" in WARN*) ok "one line past that same real anchor flips it to WARN" ;;
                     *) bad "one line past that same real anchor flips it to WARN" "[$OVERV]" ;; esac
  fi
else
  skip "no real record reachable from $HOOKS — the anchor-derivation half of the cap is UNPROVEN in this run"
fi

# ═══ CASE 9 — THE IDIOM ITSELF ═══════════════════════════════════════════════════
# `VAL=$(grep -c P F || echo 0)` on a no-match file yields the THREE-BYTE string "0\n0",
# because grep -c PRINTS 0 and EXITS 1. Every numeric test on it throws. No hook may carry it
# IN LIVE CODE. Full-line comments are excluded on purpose: these hooks document the fault in
# their own headers, and an instrument that cannot tell a quoted specimen from a live line
# produces false positives — which is the first reason anyone switches an instrument off.
banner "9 · the broken counting idiom may not appear in any hook's LIVE CODE"
IDIOM='\$\(grep -c[^)]*\|\|[[:space:]]*echo'
code(){ grep -v '^[[:space:]]*#' "$1" 2>/dev/null || true; }   # live code only
HITS=0
for h in "$HOOKS"/*.sh; do
  G=$(code "$h" | grep -nE "$IDIOM" | head -2 | tr '\n' '|') || G=""
  if [ -n "$G" ]; then bad "$(basename "$h") LIVE CODE is free of the idiom" "$G"; HITS=$((HITS+1)); fi
done

# AN EMPTY RESULT IS A HYPOTHESIS, NEVER A FINDING. Before that clean sweep may be believed,
# the matcher is driven to FAIL twice: once on a bare specimen, and once on a REAL hook with
# one live line planted in it — the copy proves the sweep would have caught the real thing.
SPEC="$TMPROOT/.idiom-specimen"; printf 'X=$(grep -c foo bar 2>/dev/null || echo 0)\n' > "$SPEC"
M1=$(code "$SPEC" | grep -cE "$IDIOM") || M1=0
PLANT="$TMPROOT/.idiom-planted.sh"; cp "$HOOKS/stop-guard.sh" "$PLANT"
printf 'OPEN=$(grep -c "^- \\[ \\]" "$BRIEF" 2>/dev/null || echo 0)\n' >> "$PLANT"
M2=$(code "$PLANT" | grep -cE "$IDIOM") || M2=0
if [ "${M1:-0}" -ge 1 ] && [ "${M2:-0}" -ge 1 ]; then
  ok "the matcher is PROVEN LIVE — it fires on a bare specimen and on a real hook with one line planted"
  [ "$HITS" -eq 0 ] && ok "and with that proven, no hook carries the idiom in live code" \
                    || bad "no hook carries the idiom in live code" "$HITS file(s) above"
else
  bad "the matcher can match anything at all" "specimen=$M1 planted-into-a-real-hook=$M2 — a clean sweep from this matcher would be a hypothesis, not a finding"
fi

# And the comment-stripper must not be so greedy it hides a live line that carries a trailing #.
TRAIL="$TMPROOT/.idiom-trailing"; printf 'X=$(grep -c foo bar || echo 0)   # trailing note\n' > "$TRAIL"
M3=$(code "$TRAIL" | grep -cE "$IDIOM") || M3=0
[ "${M3:-0}" -ge 1 ] && ok "a live line with a TRAILING comment is still caught (the stripper takes whole-line comments only)" \
                     || bad "a live line with a trailing comment is still caught" "the comment stripper is eating live code"

# ═══ CASE 10 — THE LIVE-ROW READ ════════════════════════════════════════════════
# ⛔ THE FAULT: the pointer was taken with `grep -m1` on a BARE PHRASE and the duplicate
#    counter counted every LINE carrying that phrase — two different sets of lines. A law file
#    that QUOTED ITS OWN CONVENTION IN PROSE therefore handed the extractor the prose line, no
#    brief name came out, the stop guard went SILENT with an open row and a clean tree, and the
#    start hook printed "NO BRIEF IS MARKED LIVE" four lines above "2 ROWS CLAIM TO BE LIVE".
#    A COUNT AND A NAME THAT DISAGREE IS A FAILED READ, NOT A PASS.
prose_law(){ # a law file that explains its own convention ABOVE one real row
  { printf 'Exactly one row below may say **LIVE — START HERE**. Two is a contradiction.\n'
    printf '| `%s` | ⛔ **LIVE — START HERE.** |\n' "$2"; } > "$1/CLAUDE.md"
}

banner "10a · PROSE quoting the convention above one real row · session-start"
D=$(mk c10a 0); prose_law "$D" "BRIEF-18.md"; brief "$D" "BRIEF-18.md" 1 0
run session-start.sh "$D" "$STARTING"
universal 12
must_contain "BRIEF-18.md" "finds the row UNDER the prose"
must_not_contain "NO ROW IS MARKED LIVE" "does not report the live row as absent"
must_not_contain "ROWS CLAIM TO BE LIVE" "does not count the prose line as a second live row"

banner "10b · PROSE quoting the convention · stop-guard MUST block (clean tree)"
run stop-guard.sh "$D" "$STOPPING"
universal 1
json_must_parse
must_contain '"decision":"block"' "decision is block"
must_contain "1 open" "the reason carries the true open count"

banner "10c · PROSE quoting the convention · on-write must not claim two live rows"
run on-write.sh "$D" "$(printf '{"tool_input":{"file_path":"%s/CLAUDE.md"}}' "$D")"
[ "$RC" -eq 0 ] && ok "exit 0 (fails open)" || bad "exit 0 (fails open)" "exit $RC"
if [ -z "$ERR" ]; then ok "stderr empty"; else bad "stderr empty" "$(printf '%s' "$ERR" | tr '\n' '|')"; fi
must_not_contain "rows saying LIVE" "the write hook reads the SAME set as the other two"

banner "10d · a brief name with a SECOND HYPHEN · stop-guard MUST block"
# `BRIEF-19-DRAFT.md` exists on the desk today and the old pattern `BRIEF-[0-9A-Za-z]+\.md`
# refused it outright, which silenced the entire channel and printed a FALSE "no brief is live".
D=$(mk c10d 0); law "$D" "BRIEF-19-DRAFT.md"; brief "$D" "BRIEF-19-DRAFT.md" 2 0
run stop-guard.sh "$D" "$STOPPING"
universal 1
json_must_parse
must_contain "BRIEF-19-DRAFT.md" "the block names the hyphenated brief"
must_contain "2 open" "the reason carries the true open count"
run session-start.sh "$D" "$STARTING"
universal 12
must_contain "0 done, 2 open" "session-start reads the hyphenated brief too"

banner "10e · a LIVE row whose filename is UNREADABLE must SAY SO, never go silent"
D=$(mk c10e 0); printf '| **the next one** | ⛔ **LIVE — START HERE.** |\n' > "$D/CLAUDE.md"
run stop-guard.sh "$D" "$STOPPING"
universal 1
json_must_parse
must_contain '"decision":"block"' "an unreadable pointer BLOCKS rather than exiting 0"
must_contain "COULD NOT READ A BRIEF FILENAME" "it says what is wrong"
must_contain "the next one" "it quotes the offending row VERBATIM so it can be fixed"
run session-start.sh "$D" "$STARTING"
universal 12
must_contain "COULD NOT READ A BRIEF FILENAME" "start hook distinguishes unreadable from absent"
must_not_contain "NO ROW IS MARKED LIVE" "unreadable and absent are DIFFERENT statements"

banner "10f · the marker OFF-TABLE on a line naming a brief · the channel must announce it is off"
# The table-row rule is derived from 24 historical rows. If the convention ever changes, the
# channel must SAY it cannot read the pointer — never die quietly, which is the fault class
# the table-row rule could otherwise reintroduce.
D=$(mk c10f 0); printf 'The live one is BRIEF-X.md — LIVE — START HERE.\n' > "$D/CLAUDE.md"
brief "$D" "BRIEF-X.md" 2 0
run stop-guard.sh "$D" "$STOPPING"
universal 1
json_must_parse
must_contain "NOT a table row" "an off-table pointer is announced, not ignored"

banner "10g · prose mentioning the marker with NO brief named and NO live row · NO false alarm"
D=$(mk c10g 0); printf 'A row may say **LIVE — START HERE**. None does yet.\n' > "$D/CLAUDE.md"
run stop-guard.sh "$D" "$STOPPING"
universal 0
must_be_silent "documenting the convention does not itself compel anything"
run session-start.sh "$D" "$STARTING"
universal 12
must_contain "NO ROW IS MARKED LIVE" "says there is no live row"
must_not_contain "off-table" "and does NOT invent an off-table pointer out of prose"

banner "10h · a live row carrying a DOUBLE QUOTE and a TAB · the JSON must still parse"
# The unreadable-pointer branch puts a VERBATIM law-file line inside JSON. JSON forbids every
# raw C0 control byte, not only the newline that shipped once.
D=$(mk c10h 0); printf '| **say "no"\tnow** | ⛔ **LIVE — START HERE.** |\n' > "$D/CLAUDE.md"
run stop-guard.sh "$D" "$STOPPING"
universal 1
json_must_parse
must_contain 'say ' "the verbatim row survives into the reason"

banner "10i · TWO REAL table rows · the count and the name must AGREE (rule G)"
D=$(mk c10i 0); law "$D" "BRIEF-X.md"
printf '| `BRIEF-Y.md` | ⛔ **LIVE — START HERE.** |\n' >> "$D/CLAUDE.md"
brief "$D" "BRIEF-X.md" 1 0
run session-start.sh "$D" "$STARTING"
universal 12
must_contain "2 ROWS CLAIM TO BE LIVE" "names the contradiction"
must_contain "BRIEF-X.md" "AND still resolves the first row to a brief — count and name agree"
run stop-guard.sh "$D" "$STOPPING"
universal 1
json_must_parse
must_contain "ROWS IN CLAUDE.md CLAIM TO BE LIVE" "the block carries the contradiction too"

# ═══ CASE 11 — THE § AUDIT SECTION IS ANCHORED TO A HEADING ══════════════════════
# ⛔ THE FAULT: the detector matched `§ AUDIT` ANYWHERE, so a brief that merely MENTIONED the
#    convention in prose blocked every turn end with a count of the DESK ROWS beneath it —
#    destroying the dirty-tree escape that case 4 exists to protect. And the section closed
#    only on `^#+ `, so a section closed by a bold heading swallowed every row after it.
banner "11a · '§ AUDIT' in PROSE with NO audit section + DIRTY tree · must stay SILENT"
D=$(mk c11a 1); law "$D" "BRIEF-X.md"
printf '# B\n\nIf the desk adds a § AUDIT line, work it first.\n\n- [ ] desk row one\n- [ ] desk row two\n' > "$D/BRIEF-X.md"
run stop-guard.sh "$D" "$STOPPING"
universal 0
must_be_silent "a MENTION is not a section — in-flight work keeps its escape"

banner "11b · audit section closed by a FULLY-BOLD heading + DIRTY tree · must stay SILENT"
D=$(mk c11b 1); law "$D" "BRIEF-X.md"
printf '# B\n\n**§ AUDIT**\n\n- [x] finding one — closed\n\n**§ ROWS**\n\n- [ ] desk row one\n- [ ] desk row two\n' > "$D/BRIEF-X.md"
run stop-guard.sh "$D" "$STOPPING"
universal 0
must_be_silent "a closed audit section does not swallow the desk rows after it"

banner "11c · a REAL '## § AUDIT' with an open line + DIRTY tree · MUST block and NAME the heading"
D=$(mk c11c 1); law "$D" "BRIEF-X.md"
printf '# B\n\n- [ ] desk row\n\n## § AUDIT\n\n- [ ] gate X measures a zero population — `npm run walk`\n' > "$D/BRIEF-X.md"
run stop-guard.sh "$D" "$STOPPING"
universal 1
json_must_parse
must_contain '"decision":"block"' "an open finding blocks through a dirty tree"
must_contain "1 open line" "the count is of the AUDIT lines, not the desk rows"
must_contain "## § AUDIT" "the verdict NAMES the heading it counted under — count and section are true of the same lines"

banner "11d · a BOLD '**§ AUDIT**' heading with an open line · MUST block"
D=$(mk c11d 1); law "$D" "BRIEF-X.md"
printf '# B\n\n**§ AUDIT**\n\n- [ ] a finding under a bold heading — `npm run walk`\n' > "$D/BRIEF-X.md"
run stop-guard.sh "$D" "$STOPPING"
universal 1
json_must_parse
must_contain "**§ AUDIT**" "the bold heading form opens the section and is named"

banner "11e · a bold LEAD PARAGRAPH inside the section must NOT close it"
# ⚑ THE DERIVED DISTINCTION, and it is why the bold terminator is a FULLY-BOLD line rather
#   than any line starting with `**`: across the briefs in this repo 36 lines are fully-bold
#   headings and 39 are bold LEAD PARAGRAPHS (`**His ruling:** …`). Closing on the latter
#   would silently DROP every audit line after one — the exact silent-miss this channel exists
#   to stop, reintroduced by its own repair.
D=$(mk c11e 1); law "$D" "BRIEF-X.md"
printf '# B\n\n**§ AUDIT**\n\n**His ruling:** this is a bold LEAD PARAGRAPH, not a heading.\n\n- [ ] the finding AFTER it — `npm run walk`\n' > "$D/BRIEF-X.md"
run stop-guard.sh "$D" "$STOPPING"
universal 1
json_must_parse
must_contain "1 open line" "a bold lead paragraph does not close the section"

# ═══ CASE 12 — DRIVE IT THE WAY PRODUCTION DOES ══════════════════════════════════
# settings.json runs ${CLAUDE_PROJECT_DIR}/.claude/hooks/<name>.sh — a PATH. That needs the
# exec bit. `bash <path>` does not, so a hooks dir with the exec bit stripped is DEAD in
# production (126) and passed this fixture with 0 failures.
banner "12 · every hook is EXECUTABLE and carries a shebang"
for h in session-start.sh stop-guard.sh on-write.sh; do
  [ -x "$HOOKS/$h" ] && ok "$h is executable" || bad "$h is executable" "not +x — production invokes it by PATH and would get exit 126"
  case "$(head -c 2 "$HOOKS/$h" 2>/dev/null)" in '#!') ok "$h has a shebang" ;; *) bad "$h has a shebang" "first two bytes are not '#!'" ;; esac
done

banner "12b · invoked BY PATH (not via \`bash\`), the guard still blocks"
D=$(mk c12b 0); law "$D" "BRIEF-X.md"; brief "$D" "BRIEF-X.md" 2 0
run_exec stop-guard.sh "$D" "$STOPPING"
universal 1
json_must_parse
must_contain '"decision":"block"' "the production invocation path works end to end"

banner "12c · invoked BY PATH, the start hook still reports"
run_exec session-start.sh "$D" "$STARTING"
universal 12
must_contain "0 done, 2 open" "the production invocation path works for the start hook too"

# ═══ CASE 13 — A MISSING LAW FILE ════════════════════════════════════════════════
# stop-guard used to `[ -f CLAUDE.md ] || exit 0` — silent, and byte-identical to "all done",
# while session-start said it loudly. The behaviour is now DECIDED rather than inherited:
# it announces the absence only when it is running inside its OWN project, which it derives
# from its own path. Outside that, a missing law file is normal and it stays quiet.
banner "13a · no CLAUDE.md, hook NOT inside that project · silent is correct"
D=$(mk c13a 0); rm -f "$D/CLAUDE.md"
run stop-guard.sh "$D" "$STOPPING"
universal 0
must_be_silent "a foreign directory with no law file is not this hook's business"

banner "13b · no CLAUDE.md, hook IS inside that project · it must SAY SO"
P=$(mkproj c13b 0); rm -f "$P/CLAUDE.md"
printf '%s' "$STOPPING" | CLAUDE_PROJECT_DIR="$P" bash "$P/.claude/hooks/stop-guard.sh" >"$TMPROOT/.out" 2>"$TMPROOT/.err"
RC=$?; OUT=$(cat "$TMPROOT/.out" 2>/dev/null || true); ERR=$(cat "$TMPROOT/.err" 2>/dev/null || true)
universal 1
json_must_parse
must_contain "DOES NOT EXIST" "the absence of the law file is said out loud, not exited on"

# ═══ CASE 14 — ONE SHARED EXPRESSION, ENFORCED BY A MACHINE ══════════════════════
# The pointer read is duplicated in three files on purpose — settings.json invokes each hook
# DIRECTLY, so a sourced library would give all three one new way to die at once. "One shared
# expression" that three files each retype is one expression only for as long as nobody edits
# one of them, so a machine compares them.
banner "14 · the shared blocks are BYTE-IDENTICAL across the hooks that carry them"
blk(){ awk -v a="$2" -v b="$3" 'index($0,a)==1{f=1} f{print} index($0,b)==1{f=0}' "$1" 2>/dev/null || true; }
# AN EMPTY RESULT IS A HYPOTHESIS. Three empty extractions compare equal and would pass
# vacuously, so the extraction is proven non-empty and proven to contain the live code first.
blk "$HOOKS/stop-guard.sh" '# ──▼ THE LIVE-ROW READ' '# ──▲ THE LIVE-ROW READ' > "$TMPROOT/.bA"
if [ -s "$TMPROOT/.bA" ] && grep -q 'live_rows()' "$TMPROOT/.bA"; then
  ok "the block extractor is PROVEN LIVE — it returns a non-empty block containing live_rows()"
  for h in session-start.sh on-write.sh; do
    blk "$HOOKS/$h" '# ──▼ THE LIVE-ROW READ' '# ──▲ THE LIVE-ROW READ' > "$TMPROOT/.bX"
    if cmp -s "$TMPROOT/.bA" "$TMPROOT/.bX"; then ok "$h carries a BYTE-IDENTICAL live-row block"
    else bad "$h carries a BYTE-IDENTICAL live-row block" "differs: $(diff "$TMPROOT/.bA" "$TMPROOT/.bX" 2>/dev/null | head -4 | tr '\n' '|')"; fi
  done
  blk "$HOOKS/stop-guard.sh" '# ──▼ THE § AUDIT SECTION' '# ──▲ THE § AUDIT SECTION' > "$TMPROOT/.bB"
  blk "$HOOKS/session-start.sh" '# ──▼ THE § AUDIT SECTION' '# ──▲ THE § AUDIT SECTION' > "$TMPROOT/.bC"
  if [ -s "$TMPROOT/.bB" ] && grep -q 'audit_scan()' "$TMPROOT/.bB"; then
    ok "the audit block extractor is PROVEN LIVE"
    cmp -s "$TMPROOT/.bB" "$TMPROOT/.bC" && ok "session-start carries a BYTE-IDENTICAL § AUDIT block" \
      || bad "session-start carries a BYTE-IDENTICAL § AUDIT block" "differs: $(diff "$TMPROOT/.bB" "$TMPROOT/.bC" 2>/dev/null | head -4 | tr '\n' '|')"
  else
    bad "the audit block extractor is PROVEN LIVE" "extracted nothing, or no audit_scan() in it — a vacuous comparison"
  fi
else
  bad "the block extractor is PROVEN LIVE" "extracted nothing from stop-guard.sh — every comparison below would be vacuous"
fi

# ═══ CASE 15 — A DELIBERATE SYNTAX ERROR, PLACED EARLY ═══════════════════════════
# The sixth case DESIGN.md §① names. It had no case of its own.
# ⚑ IT MUST BE PLANTED EARLY. Appending garbage to the END of a hook does NOT fail: bash parses
#   a script INCREMENTALLY and the trailing `exit 0` runs before the parser ever reaches it.
#   Both halves are asserted below, because the wrong half is the one people reach for.
banner "15 · a hook with an EARLY syntax error must be detectable, and a LATE one is not a test"
BROK="$TMPROOT/broken"; mkdir -p "$BROK"; cp "$HOOKS"/*.sh "$BROK"/ 2>/dev/null
# EARLY: inject immediately after the shebang, before any logic runs.
awk 'NR==1{print; print "if then fi((("; next} {print}' "$HOOKS/session-start.sh" > "$BROK/session-start.sh"
if bash -n "$BROK/session-start.sh" 2>/dev/null; then
  bad "the planted syntax error is real" "bash -n accepted it — nothing was actually broken"
else
  ok "the planted syntax error is real (bash -n rejects it)"
  run_at "$BROK" session-start.sh "$TMPROOT" "$STARTING"
  if [ "$RC" -ne 0 ] || [ -n "$ERR" ]; then
    ok "an EARLY syntax error is DETECTED by this fixture's universal assertions (rc=$RC, stderr $( [ -n "$ERR" ] && echo present || echo empty ))"
  else
    bad "an EARLY syntax error is DETECTED" "rc=0 and stderr empty — this fixture would pass a broken hook"
  fi
fi
# LATE: the honest negative control.
cp "$HOOKS/stop-guard.sh" "$BROK/late.sh"; printf 'if then fi(((\n' >> "$BROK/late.sh"
run_at "$BROK" late.sh "$TMPROOT" "$STOPPING"
if [ "$RC" -eq 0 ]; then ok "garbage APPENDED after the final exit 0 does NOT fail — which is why case 15 plants it EARLY"
else bad "garbage appended after the final exit 0 does not fail" "rc=$RC — the incremental-parse claim is wrong on this bash; re-check case 15's premise"; fi

# ═══ CASE 16 — NO HOOK NAMES A TREE PATH (rule C) ════════════════════════════════
# `grep -v playwright-mcp` sat in the dirty-tree count of two hooks and `ls -d` says that path
# is not in this tree. A named exclusion matching nothing is an instrument measuring a corpse.
banner "16 · no hook EXCLUDES a named path from its dirty-tree count"
EXCL='git status[^|]*\|[[:space:]]*grep -v'
HITS2=0
for h in "$HOOKS"/*.sh; do
  G=$(code "$h" | grep -nE "$EXCL" | head -2 | tr '\n' '|') || G=""
  [ -n "$G" ] && { bad "$(basename "$h") does not filter its dirty-tree count by a named path" "$G"; HITS2=$((HITS2+1)); }
done
# AN EMPTY RESULT IS A HYPOTHESIS. Prove the matcher fires before believing the clean sweep.
SPEC2="$TMPROOT/.excl-specimen"; printf 'DIRTY=$(git status --short | grep -v some-tree | wc -l)\n' > "$SPEC2"
M4=$(code "$SPEC2" | grep -cE "$EXCL") || M4=0
if [ "${M4:-0}" -ge 1 ]; then
  ok "the exclusion matcher is PROVEN LIVE — it fires on a specimen carrying the pattern"
  [ "$HITS2" -eq 0 ] && ok "and with that proven, no hook filters its dirty count by a named path" \
                     || bad "no hook filters its dirty count by a named path" "$HITS2 file(s) above"
else
  bad "the exclusion matcher can match anything at all" "specimen=$M4 — a clean sweep from it would be a hypothesis"
fi

# ═══════════════════════════════════════════════════════════════════════════════
printf '\n═══════════════════════════════════════════════════════════════\n'
printf 'FIXTURE COMPLETE — %s assertions, %s failure(s), %s skipped\n' "$((N_OK+N_BAD))" "$N_BAD" "$N_SKIP"
if [ "$N_BAD" -gt 0 ]; then
  echo "VERDICT: FAIL"; exit 1
fi
if [ "$N_SKIP" -gt 0 ]; then
  # ⛔ A PASS WHOSE DENOMINATOR MOVED IS NOT A PASS. This fixture printed 110 assertions in one
  #    layout and 102 in another, both "0 failure(s)", both "PASS", with nothing naming the
  #    eight that evaporated — and they were the only ones touching a real git record.
  printf 'SKIPPED:%s\n' "$SKIPPED"
  if [ "$ALLOW_SKIP" -eq 0 ]; then
    echo "VERDICT: FAIL — $N_SKIP case(s) SKIPPED and --allow-skip was not given. The denominator moved."
    exit 1
  fi
  echo "VERDICT: PASS (with $N_SKIP skipped — this is NOT the full denominator)"
  exit 0
fi
echo "VERDICT: PASS"; exit 0
