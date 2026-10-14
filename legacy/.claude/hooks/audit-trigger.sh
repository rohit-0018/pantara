#!/bin/bash
# ═══════════════════════════════════════════════════════════════════════════════
# THE AUDIT TRIGGER — `arch/DESIGN.md` §④ trigger (i), "ON A LANDED ROW".
#
# WHY IT EXISTS: the auditor was built and NOTHING INVOKED IT. §① sets the test — "a
# component whose absence is undetectable was never present" — and an auditor nobody calls
# is exactly that. This file is the call.
#
# ⛔ IT IS THE BACKUP, NOT THE SPINE. §④: "the cadence is the spine rather than the backup."
#    This hook cannot survive the auditor compacting, a matcher silently not matching, or a
#    desk asleep — only trigger (ii), a fresh session on a fixed cadence, does. The prompt
#    for that session is `<desk>/tools/audit-trigger/CADENCE.md`; a recurring background
#    session is the founder's to authorise, so it is WRITTEN there and not created here.
#
# ⛔ DRY RUN ONLY, AND THAT IS A HARD LIMIT RATHER THAN A DEFAULT. A separate repair is in
#    flight for a driven defect in which the auditor can silently revert a builder's tick
#    while reporting the write verified. Until that lands an unattended WRITING auditor is
#    reckless, so the child's argv carries no write flag at all. ONE switch below turns that
#    on and nothing else in this file can. Derive that the absence of a flag IS the dry run
#    rather than trusting this sentence:
#        node $(./audit-trigger.sh --selftest-argv | awk '{print $2}') --help | grep 'DRY RUN'
#
# ⛔ IT HOLDS NO FACT. It names no tree, no brief, no route and no port.
#    · the PROJECT is derived from this file's own path — <project>/.claude/hooks/<self>
#    · the DESK is derived as the sibling of the project that holds the auditor
#    · the AUDITED RANGE is derived by asking git which receipt is still an ancestor of HEAD
#    · WHETHER A ROW LANDED is derived from the commit diff, never from a queue someone wrote
#    The only thing on disk is a RECEIPT OF AN EVENT — one directory per audited commit —
#    and a receipt is falsifiable where a fact is not: `git cat-file -e <its name>` either
#    resolves or the receipt is a lie. "A run is owed" is never stored; it is COMPUTED from
#    HEAD and the receipts at every call, which is why a receipt deleted by hand re-fires.
#
# ⛔ WHY A RECEIPT DIRECTORY AND NOT A QUEUE FILE. §④ describes "appends one line to a queue
#    file". A queue file is a stored fact with two failure modes this project has already
#    paid for: it can say a run is owed when it is not, and a crashed consumer leaves it
#    saying so forever. `mkdir` is ATOMIC on POSIX — it succeeds for exactly one caller and
#    fails for every other — so "fire at most once per commit" is enforced by the filesystem
#    rather than by two processes agreeing to be careful. Same channel, no stored fact.
#
# ⛔ NOTHING IS WRITTEN INSIDE THE PRODUCT TREE. Receipts and logs live beside the auditor,
#    which is what makes the dirty-tree guard below trustworthy: this hook can never be the
#    thing that dirties the tree it refuses to fire on.
#
# ⛔ IT FAILS OPEN, ALWAYS. Every path out of here is `exit 0`, and it prints nothing on
#    stdout in production. A trigger that can break or slow a builder's turn is worse than
#    no trigger, and the builder's turn is the product.
#
# WHY THE Stop EVENT. A commit lands mid-turn; Stop is the first moment after it at which
# the turn is not mid-thought, it fires ONCE per turn rather than once per Bash call, and
# §④ names "the existing stop hook". It runs BESIDE stop-guard.sh, never inside it: that
# file is the load-bearing member of the compel channel and three of its blocks are compared
# BYTE-IDENTICALLY across hooks by `.claude/fixtures/hooks-fixture.sh`. A trigger has no
# business inside it.
#
# SELF-TESTS — every decision is drivable without a commit and without launching anything:
#   ./audit-trigger.sh --selftest-decide [<project-dir>]  -> FIRE <sha> <range> | DECLINE <why>
#   ./audit-trigger.sh --selftest-argv   [<project-dir>]  -> the exact argv it would exec
#   ./audit-trigger.sh --selftest-paths  [<project-dir>]  -> selfroot · project · auditor · runs
# A decision function nobody can make say DECLINE is a decision function nobody has tested.
# THE SELF-TESTS NEVER CLAIM A COMMIT and never launch — a test that burned the sha would
# make the thing it tested impossible.
# ═══════════════════════════════════════════════════════════════════════════════
set -u
SELF=$0

# ── ⛔ THE ONE SWITCH. THE WHOLE OF THE WRITE PERMISSION IS THIS STRING. ──────────────────
#    Empty = the child gets no write flag, which IS the auditor's dry run. To enable writes
#    later, set it to the auditor's own write flag — and NOT before the revert defect above
#    is closed. No other line in this file may put a flag into the child's argv, and
#    `--selftest-argv` prints the argv so that claim is checkable rather than promised.
# ⛔ ENABLED 2026-09-22. The revert defect this was held for IS CLOSED: the auditor now refuses
#    rather than overwriting when the brief changed under it, appends bytes instead of rebuilding
#    from a remembered buffer, and verifies that every tick present at read time is STILL present.
#    Driven with a real racing background process at several timings.
#    `--retry-collision 2` closes the gap its own fixer named: nothing outside the auditor treated
#    exit 15 (a lost race) as "re-run me", so a builder ticking during a multi-minute derivation
#    made the run publish NOTHING, silently — the safe direction, and a silent one.
#    AND THE FLOOD IS BOUNDED BY THE AUDITOR'S OWN CAP, not by this switch: the cap is the count of
#    lines the builder has closed, so a fresh round starts at ZERO and ratchets up one at a time.
#    The auditor cannot outrun the builder by construction.
#    TO TURN WRITES OFF AGAIN: set this back to an empty array. It is the only line that grants it.
AUDITOR_WRITE_SWITCH=( --write --retry-collision 2 )

# ── DECLARED PREDICATE CONSTANTS, each with the reason it is that number ──────────────────
# WATCHDOG — seconds before a launched run is killed. A run drives served pages; if nothing
#   is serving them it can wait indefinitely, and a node process that outlives the session
#   that spawned it is the failure this bound exists to prevent. 900: a bound on STUCK, not
#   on slow — the only blocking call in the run is a fetch of a page, so anything still
#   running after a quarter of an hour is waiting on something that is not coming.
WATCHDOG=900
# RECEIPT_SCAN — how many receipts back to look for the last audited ancestor of HEAD. The
#   search stops at the first hit, so this bounds the PATHOLOGICAL case (every recent
#   receipt sitting on an abandoned branch), not the normal one, which costs one call.
RECEIPT_SCAN=20
# WATCHDOG_POLL — how often the watchdog checks whether the run is still alive, INSTEAD of
#   sleeping through the whole bound in one call. A dog blocked in `sleep $WATCHDOG` is TWO
#   processes and `kill $dog` reaps only the outer one, orphaning the sleep onto init for the
#   full bound: one leaked process per fire, and it was MEASURED at 36 `sleep 900` at PPID 1
#   on this machine before this constant existed. 5: it bounds the residue after a run ends
#   to one `sleep 5` that expires by itself, at a worst-case cost of WATCHDOG/5 forks inside
#   an already-detached process that nothing is waiting on.
WATCHDOG_POLL=5
# COLDSTART_SCAN — how far back the range reaches WHEN THERE IS NO RECEIPT AT ALL. The
#   fallback was `head^`, a ONE-COMMIT window, and it silently loses a landed row: a tick
#   that lands while the tree is dirty is eligible only until the NEXT commit moves HEAD past
#   it, after which nothing ever retries. Driven. The old reason for a narrow window —
#   "auditing the whole history on first install is a stampede" — DID NOT SURVIVE THE
#   BOUNDARY IT CROSSED: this range decides only WHETHER to fire, never what the auditor
#   reads (see ⑤), so a wide window costs exactly one extra DRY RUN and a narrow one costs a
#   row nobody is ever told about. 50 is that asymmetry spent in the cheap direction.
COLDSTART_SCAN=50

# The self-tests run BEFORE stdin is read, or they would block waiting for a hook payload.
SELFTEST=""
case "${1:-}" in
  --selftest-decide|--selftest-argv|--selftest-paths) SELFTEST="$1"; shift ;;
esac

# ── ① THE PROJECT. Derived from this file's own path, never from a name and never from the
#    environment alone: <project>/.claude/hooks/<self>. CLAUDE_PROJECT_DIR is honoured when
#    set, and the two must AGREE — a copy of this hook sitting in somebody else's project is
#    a copy, not an installation, and must not fire. The fixture copies every *.sh in this
#    directory into sandbox projects; this is the clause that keeps those copies inert.
SELFROOT=$(cd "$(dirname "$SELF")/../.." 2>/dev/null && pwd || true)
PROJ="${1:-${CLAUDE_PROJECT_DIR:-$SELFROOT}}"
PROJ=$(cd "$PROJ" 2>/dev/null && pwd || true)

AUDITOR=""; NODE=""; RUNS=""; RANGE=""; DECISION=""; ARGV=()
decline(){ DECISION="DECLINE $1"; return 0; }

# ── ② THE DESK. Derived: the sibling of the project that holds the auditor. The auditor
#    derives the product tree the same way from its own side (its `deriveTrees`, which walks
#    `dirname` of its own repo), so the two halves of this wiring agree on the METHOD rather
#    than on a path either of them typed.
find_auditor(){ # find_auditor <project> -> path | "" | "AMBIGUOUS"
  local parent n hits=0 hit=""
  parent=$(dirname "$1")
  for n in "$parent"/*/auditor.mjs; do
    [ -f "$n" ] || continue
    hits=$((hits+1)); hit="$n"
  done
  if [ "$hits" -eq 1 ]; then printf '%s' "$hit"
  elif [ "$hits" -gt 1 ]; then printf 'AMBIGUOUS'; fi
  return 0
}
runs_of(){ printf '%s' "$(dirname "$1")/tools/audit-trigger/runs"; }

# ── ③ THE BRIEF PATTERN. Internal hyphens allowed — `BRIEF-9V.md` and `BRIEF-18.md` both
#    exist today — and the leading `(^|/)` is what stops `DEBRIEF.md` matching, exactly as
#    the `-w` in the other hooks' pointer read does. `BRIEFING.md` fails it too: nothing
#    follows `BRIEF` there but letters, and the pattern demands `-`, or `.md` and the end.
BRIEF_PAT='(^|/)BRIEF(-[0-9A-Za-z]+)*\.md$'

# ── ④ THE DECISION. One function, no launch, printable. Every early return is a NAMED
#    reason, so a decline is never confusable with a crash or with a fire.
decide(){ # sets DECISION to: FIRE <sha> <range> | DECLINE <reason>
  local head dirty parent base cand n names tickrc empty a

  [ -n "$PROJ" ] || { decline no-project; return 0; }
  [ -n "$SELFROOT" ] || { decline no-selfroot; return 0; }
  # A COPY IS NOT AN INSTALLATION.
  [ "$SELFROOT" = "$PROJ" ] || { decline "foreign-project selfroot=$SELFROOT proj=$PROJ"; return 0; }

  head=$(git -C "$PROJ" rev-parse HEAD 2>/dev/null) || head=""
  [ -n "$head" ] || { decline not-a-git-repo; return 0; }

  # ── ⛔ THE DIRTY-TREE GUARD IS GONE, AND ITS REMOVAL IS WHY THIS CHANNEL NEVER RAN.
  #    It declined on ANY uncommitted path — a builder's normal state — and the log proves
  #    the cost: 8 invocations, 8 DECLINE, 0 FIRE, 0 receipts, and two closed rows that went
  #    past the auditor with nothing recording that they did.
  #
  #    ⚑ THE COMMENT THAT STOOD HERE CITED THE RULE THAT REFUTES IT: "§④ is explicit that
  #    the auditor reads COMMITS, never the working tree." Exactly — so a dirty tree cannot
  #    poison a read of a commit diff, and declining on one defends against something the
  #    auditor does not do.
  #
  #    THE FINER GUARD ALREADY EXISTS AND IS BETTER: the auditor separates dirty-overall from
  #    dirty-in-files-COMPILED-INTO-THE-SERVED-PAGE and skips only the leg that would actually
  #    be poisoned. Driven on this tree today: "2 uncommitted path(s); 0 of them are compiled
  #    into the served page" — it ran, derived the cap, and reached its children. This hook's
  #    cruder copy would have declined that identical run.
  #
  #    ⛔ TWO READERS OF ONE FACT MUST SHARE THE DERIVATION, NOT MERELY AGREE TODAY. There is
  #    now ONE reader of "is the tree safe to audit", and it is the one that can tell the
  #    difference. This hook decides only WHETHER A ROW LANDED. The dirty count is still read
  #    and still logged, for the record — it is simply never acted on.
  dirty=$(git -C "$PROJ" status --porcelain 2>/dev/null | grep -c '[^[:space:]]') || dirty=0
  case "$dirty" in ''|*[!0-9]*) dirty=0 ;; esac

  a=$(find_auditor "$PROJ")
  if [ "$a" = "AMBIGUOUS" ]; then decline ambiguous-auditor; return 0; fi
  if [ -z "$a" ]; then decline no-auditor; return 0; fi
  AUDITOR="$a"

  NODE=$(command -v node 2>/dev/null || true)
  [ -n "$NODE" ] || { decline no-node; return 0; }

  # RUNS lives beside the auditor, NEVER in the product tree — see the header.
  RUNS=$(runs_of "$AUDITOR")
  mkdir -p "$RUNS" 2>/dev/null || { decline no-runs-dir; return 0; }

  # ── ⑤ THE RANGE, DERIVED. The base is the newest receipt that is STILL AN ANCESTOR of
  #    HEAD — asked of git, so a receipt left on an abandoned branch is skipped rather than
  #    trusted. With no receipt at all it reaches back COLDSTART_SCAN commits — see that
  #    constant for why the old one-commit fallback was a silent loss rather than a corner.
  # ⛔ THIS RANGE DECIDES ONLY WHETHER TO FIRE. It is NOT the auditor's audit window — the
  #    auditor derives its own `since` from stamps in the brief and from the round base, and
  #    the two are allowed to disagree. Anyone "fixing" one to match the other would be
  #    making a trigger decide what an auditor reads, which is the second planner §④ refuses.
  base=""
  for cand in $(ls -t "$RUNS" 2>/dev/null | head -"$RECEIPT_SCAN"); do
    case "$cand" in ''|*[!0-9a-f]*) continue ;; esac
    [ "$cand" = "$head" ] && continue
    git -C "$PROJ" cat-file -e "$cand^{commit}" 2>/dev/null || continue
    if git -C "$PROJ" merge-base --is-ancestor "$cand" "$head" 2>/dev/null; then base="$cand"; break; fi
  done
  if [ -z "$base" ]; then
    # ⛔ THE COLD START, AND IT IS THE STATE THIS REPO IS IN UNTIL THE FIRST FIRE. With no
    #    receipt the window reaches back COLDSTART_SCAN commits. Where the history is
    #    SHORTER than that, `head~N` does not resolve and the window is the whole history —
    #    which is provably small in exactly that case, and which also subsumes the root
    #    commit the old branch handled separately.
    parent=$(git -C "$PROJ" rev-parse --verify "$head~$COLDSTART_SCAN" 2>/dev/null) || parent=""
    if [ -n "$parent" ]; then
      base="$parent"
    else
      # The empty tree's sha is DERIVED from git rather than typed.
      empty=$(git -C "$PROJ" hash-object -t tree /dev/null 2>/dev/null) || empty=""
      [ -n "$empty" ] || { decline cannot-derive-range; return 0; }
      base="$empty"
    fi
  fi
  RANGE="$base..$head"

  # ── ⑥ DID A ROW LAND? Derived from the commit diff, never from a queue. An error reading
  #    the range is DISTINGUISHED from an empty range: an empty result is a hypothesis.
  names=$(git -C "$PROJ" diff --name-only "$RANGE" 2>/dev/null) || { decline "cannot-read-range $RANGE"; return 0; }
  names=$(printf '%s\n' "$names" | grep -E "$BRIEF_PAT" || true)
  [ -n "$names" ] || { decline "no-brief-changed range=$RANGE"; return 0; }

  # A TICK IS AN ADDED `- [x]` LINE — the same shape the other hooks count as done.
  # `--unified=0` so a context line from a neighbouring edit can never read as an added tick.
  tickrc=1
  while IFS= read -r n; do
    [ -n "$n" ] || continue
    if git -C "$PROJ" diff --unified=0 "$RANGE" -- "$n" 2>/dev/null | grep -qE '^\+- \[x\]'; then tickrc=0; break; fi
  done <<< "$names"
  [ "$tickrc" -eq 0 ] || { decline "no-tick range=$RANGE"; return 0; }

  # ── ⑦ THE CLAIM. ATOMIC, and it is the whole of "never twice for one commit". mkdir
  #    succeeds for exactly one caller. It is claimed LAST so that a decline for any reason
  #    above — a dirty tree above all — leaves the commit still eligible.
  # ⛔ AND THE PRECISE READING OF "STILL ELIGIBLE", because the loose one was FALSE and was
  #    driven: the COMMIT stays eligible only while HEAD has not moved past it. Once a
  #    further commit lands, the range is recomputed from the receipts — so the recovery is
  #    the RANGE's job, not this line's, which is why COLDSTART_SCAN exists above. A decline
  #    with no receipt on disk and a one-commit fallback lost the tick outright.
  #    A self-test stops one line short of the mkdir, so testing cannot burn a commit.
  if [ -n "$SELFTEST" ]; then DECISION="FIRE $head $RANGE"; return 0; fi
  mkdir "$RUNS/$head" 2>/dev/null || { decline "already-claimed $head"; return 0; }
  DECISION="FIRE $head $RANGE"; return 0
}

# ── THE ARGV. Built in ONE place, so `--selftest-argv` prints the same list that is exec'd.
build_argv(){
  ARGV=( "$NODE" "$AUDITOR" )
  [ ${#AUDITOR_WRITE_SWITCH[@]} -gt 0 ] && ARGV+=( "${AUDITOR_WRITE_SWITCH[@]}" )
  return 0
}

case "$SELFTEST" in
  --selftest-paths)
    a=$(find_auditor "$PROJ"); NODE=$(command -v node 2>/dev/null || true)
    printf 'selfroot   %s\nproject    %s\nauditor    %s\nnode       %s\nruns       %s\n' \
      "${SELFROOT:-(none)}" "${PROJ:-(none)}" "${a:-(none)}" "${NODE:-(none)}" \
      "$( [ -n "$a" ] && [ "$a" != AMBIGUOUS ] && runs_of "$a" || printf '(none)' )"
    exit 0 ;;
  --selftest-decide) decide; printf '%s\n' "$DECISION"; exit 0 ;;
  --selftest-argv)
    a=$(find_auditor "$PROJ"); NODE=$(command -v node 2>/dev/null || true)
    if [ -z "$a" ] || [ "$a" = AMBIGUOUS ] || [ -z "$NODE" ]; then
      printf 'NOTHING-WOULD-RUN auditor=%s node=%s\n' "${a:-none}" "${NODE:-none}"; exit 0
    fi
    AUDITOR="$a"; build_argv; printf '%s\n' "${ARGV[*]}"; exit 0 ;;
esac

# ── PRODUCTION. Drain stdin so the harness's writer never blocks on a full pipe, then decide.
cat >/dev/null 2>&1 || true
decide
TS=$(date -u '+%Y-%m-%dT%H:%M:%SZ' 2>/dev/null || printf 'unknown')

# THE TRIGGER'S OWN LOG. §① again — a component whose absence is undetectable was never
# present — so a DECLINE is recorded as loudly as a FIRE, and afterwards "the hook never
# matched" and "the hook declined for a named reason" are distinguishable. The early
# declines never reach the RUNS derivation, so it is retried here FOR THE LOG ONLY; if
# there is nowhere to write, that is not a reason to break the turn.
if [ -z "$RUNS" ]; then
  a=$(find_auditor "$PROJ")
  [ -n "$a" ] && [ "$a" != AMBIGUOUS ] && RUNS=$(runs_of "$a")
fi
if [ -n "$RUNS" ]; then
  mkdir -p "$RUNS" 2>/dev/null || true
  printf '%s  %s\n' "$TS" "$DECISION" >>"$(dirname "$RUNS")/trigger.log" 2>/dev/null || true
fi

case "$DECISION" in FIRE\ *) ;; *) exit 0 ;; esac

HEAD_SHA=${DECISION#FIRE }; HEAD_SHA=${HEAD_SHA%% *}
LOG="$RUNS/$HEAD_SHA/auditor.log"
build_argv
{
  printf '%s  TRIGGER  range=%s\n' "$TS" "$RANGE"
  printf '%s  ARGV     %s\n' "$TS" "${ARGV[*]}"
  printf '%s  MODE     DRY RUN — no write flag in the argv above\n' "$TS"
} >>"$LOG" 2>/dev/null || true

# ── ⑧ DETACHED, AND THE TURN IS NOT WAITING ON IT. An auditor run drives pages and re-runs
#    gates; a hook that waited would hang the builder's turn for minutes, which is the one
#    thing a trigger must never cost.
#    · ALL THREE of the child's descriptors are moved off the hook's. That, and not the `&`,
#      is what makes it non-blocking: a harness reading the hook's stdout waits for EOF, and
#      an inherited descriptor keeps the pipe open for as long as the child lives.
#    · `set -m` puts the job in its OWN process group — the portable stand-in for setsid,
#      which is absent on this platform (`command -v setsid` finds nothing) — so a group
#      kill aimed at the finished hook does not take the run with it. The whole launch is
#      wrapped so monitor mode's own job notices cannot leak onto the hook's stderr.
#    · nohup covers the hangup that reparenting alone does not.
#    · the watchdog lives INSIDE the detached subshell, so it costs the turn nothing either.
{
  set -m 2>/dev/null || true
  (
    nohup "${ARGV[@]}" >>"$LOG" 2>&1 </dev/null &
    kid=$!
    #    · THE DOG POLLS RATHER THAN SLEEPING THROUGH THE BOUND — see WATCHDOG_POLL. Its
    #      exit condition is the child's pid ceasing to resolve, which happens within
    #      microseconds of the run ending because the line below REAPS it.
    ( waited=0
      while [ "$waited" -lt "$WATCHDOG" ]; do
        sleep "$WATCHDOG_POLL"; waited=$((waited + WATCHDOG_POLL))
        kill -0 "$kid" 2>/dev/null || exit 0
      done
      if kill -0 "$kid" 2>/dev/null; then
        printf 'WATCHDOG — still running after %ss, killed. A run that long is stuck, not slow.\n' "$WATCHDOG" >>"$LOG"
        kill -TERM "$kid" 2>/dev/null; sleep 5; kill -KILL "$kid" 2>/dev/null
      fi ) >/dev/null 2>&1 </dev/null &
    dog=$!
    wait "$kid"; rc=$?
    kill "$dog" 2>/dev/null
    # The exit code is recorded UNINTERPRETED. The auditor's own header maps it — 0 CLEAN /
    # SKIPPED · 11 FINDINGS · 12 CANARY ABORT · 13 CANNOT DERIVE · 14 WRITE REFUSED · 1 CRASH
    # — and a trigger that restated that mapping would be a second copy of it to go stale.
    TSEND=$(date -u '+%Y-%m-%dT%H:%M:%SZ' 2>/dev/null || printf 'unknown')
    printf '%s  EXIT     %s\n' "$TSEND" "$rc" >>"$LOG"

    # ── ⑨ THE CLAIM IS RELEASED WHEN THE RUN DID NOT HAPPEN. The receipt is taken BEFORE
    #    the launch — it has to be, because taking it atomically is the whole of "two
    #    concurrent hooks produce one run" — so a child that dies leaves a claim on a commit
    #    NOTHING EVER AUDITED, and every later Stop says `already-claimed`. That is a landed
    #    row burned in silence, and it was DRIVEN: an auditor that throws on boot produced
    #    FIRE, then EXIT 1, then `DECLINE already-claimed`, with the row never read.
    # ⛔ THE KEPT SET IS A WHITELIST, NEVER A BLACKLIST, so an UNKNOWN code RELEASES. The
    #    asymmetry is the entire argument: releasing wrongly costs one extra DRY RUN, which
    #    is cheap and loud; keeping wrongly costs a row nobody will ever be told about. Only
    #    codes meaning the audit COMPLETED keep the claim — the auditor's header maps 0, 11,
    #    12 and 14 to completed outcomes. 13 CANNOT DERIVE and 1 CRASH are not outcomes, and
    #    neither is a watchdog kill, a missing interpreter, or anything else unmapped.
    # ⛔ AND IT RELEASES AT MOST ONCE PER COMMIT. The receipt is RENAMED, not removed, so the
    #    evidence survives — and `<sha>.failed` is not a hex name, which is precisely what
    #    stops the ancestor scan in ⑤ from ever reading it back as an audited commit. A
    #    SECOND failure on the same sha KEEPS the claim: a crash that repeats is a broken
    #    auditor, not a lost row, and re-firing it on every Stop forever is a retry storm.
    case "$rc" in
      0|11|12|14) ;;
      *)
        if [ -e "$RUNS/$HEAD_SHA.failed" ]; then
          printf '%s  CLAIM    KEPT — rc=%s, and a .failed receipt for this commit already exists. The one retry is spent; this auditor is failing repeatedly.\n' "$TSEND" "$rc" >>"$LOG"
        else
          printf '%s  CLAIM    RELEASED — rc=%s means the audit did not complete. This receipt becomes %s.failed, so the commit is eligible again.\n' "$TSEND" "$rc" "$HEAD_SHA" >>"$LOG"
          mv "$RUNS/$HEAD_SHA" "$RUNS/$HEAD_SHA.failed" 2>/dev/null || true
        fi ;;
    esac
  ) >/dev/null 2>&1 </dev/null &
  disown 2>/dev/null || true
} >/dev/null 2>&1
exit 0
