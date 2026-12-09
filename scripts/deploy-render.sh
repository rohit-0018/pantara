#!/usr/bin/env bash
# Deploy to Render from rohit-0018/pantara (Rohit, 2026-10-19). Render has no GitHub App access, so the repo is made public only
# for as long as Render needs to read it (deploy creation + clone), then private again; the trap makes it private on every exit path.
# NeowaveStudio is compromised: the script refuses to deploy unless every service builds from REPO, the repo starts private,
# and origin/main is the commit we have here.
set -u
REPO=rohit-0018/pantara
BRANCH=main
SERVICES=(${RENDER_SERVICES:-srv-db8geuom7kps73foumlg}) # the web service; the tick cron (crn-db8gf30m7kps73fov2kg) only curls it, and Render refuses a cron deploy by commit
die() { echo "!! $*" >&2; exit 1; }

# the type check Render's build skips for memory (next.config.ts): run here, on the commit being deployed, and nothing goes out on an error
npx tsc --noEmit -p . >/dev/null 2>&1 || die "the type check failed (npx tsc --noEmit -p .); not deploying"
[ "$(gh api repos/$REPO -q .visibility 2>/dev/null)" = private ] || die "$REPO is not private (or not reachable as the active gh account); not deploying"
local_sha=$(git rev-parse "$BRANCH") remote_sha=$(git ls-remote origin "refs/heads/$BRANCH" | cut -f1)
[ "$(git remote get-url origin)" = "https://github.com/$REPO.git" ] || die "origin is $(git remote get-url origin), expected $REPO"
[ "$local_sha" = "$remote_sha" ] || die "origin/$BRANCH is ${remote_sha:-missing}, local $BRANCH is $local_sha; push first"

repo_of() { render services --output json 2>/dev/null | python3 -c "import json,sys; ss=[x.get('service',x) for x in json.load(sys.stdin)]; s=next((s for s in ss if s.get('id')=='$1'),{}); print(s.get('repo') or '', s.get('branch') or '')"; }
for s in "${SERVICES[@]}"; do
  read -r r b <<<"$(repo_of "$s")"
  [ "$r" = "https://github.com/$REPO" ] && [ "$b" = "$BRANCH" ] || die "$s builds from '${r:-?}' '${b:-?}', expected $REPO $BRANCH; repoint it in Render first"
done

# retried for about five minutes (a network drop on 2026-11-29 left it public after three quick tries)
# the PATCH's own answer is not proof: on 2026-12-09 it said private and the repo stayed public, so a separate read, after a pause, decides
is_private() { [ "$(gh api repos/$REPO -q .visibility 2>/dev/null)" = private ]; }
private() { for i in 1 2 3 4 5 6 7 8 9 10 11 12 13 14 15 16 17 18 19 20; do gh api -X PATCH repos/$REPO -f visibility=private >/dev/null 2>&1; sleep 5; is_private && { sleep 10; is_private && { echo "repo: private (read back)"; return 0; }; }; sleep $(( i < 4 ? 3 : 15 )); done; echo "!! repo could NOT be made private, do it by hand: gh api -X PATCH repos/$REPO -f visibility=private" >&2; return 1; }
trap private EXIT INT TERM
[ "$(gh api -X PATCH repos/$REPO -f visibility=public -q .visibility)" = public ] || die "could not make the repo public"
echo "repo: public (for the clone only)"
# GitHub serves a repo made public to anonymous git only after a while (2026-11-02: two builds failed at the clone, 40s in);
# wait until an anonymous clone would work before Render tries one
for i in $(seq 1 36); do
  [ "$(curl -s -o /dev/null -w '%{http_code}' "https://github.com/$REPO.git/info/refs?service=git-upload-pack")" = 200 ] && { echo "repo: cloneable without credentials"; break; }
  [ "$i" = 36 ] && die "the repo did not become cloneable within 3 minutes"
  sleep 5
done
declare -A DEP
refused=0
for s in "${SERVICES[@]}"; do
  # Render deploys a cron job only from its branch head, never by commit; the head is local_sha (checked above)
  case "$s" in crn-*) by=();; *) by=(--commit "$local_sha");; esac
  out=$(render deploys create "$s" "${by[@]}" --confirm --output json 2>&1); id=$(printf '%s' "$out" | grep -o '"id": *"dep-[^"]*"' | head -1 | grep -o 'dep-[^"]*')
  # a refusal must not close the repo under a deploy already queued: note it, let the others clone, fail at the end
  [ -n "$id" ] || { echo "!! deploy of $s refused: $out" >&2; refused=1; continue; }
  DEP[$s]=$id; echo "$s → $id (${local_sha:0:8})"
done
[ ${#DEP[@]} -gt 0 ] || die "no deploy was accepted"
SERVICES=("${!DEP[@]}")
status() { render deploys list "$1" --output json 2>/dev/null | python3 -c "import json,sys; ds=[x.get('deploy',x) for x in json.load(sys.stdin)]; print(next((d['status'] for d in ds if d['id']=='$2'), 'unknown'))"; }
# private again as soon as every deploy is past the clone (Render reads the repo only while queued / at the start of the build)
for i in $(seq 1 80); do
  past=1; for s in "${SERVICES[@]}"; do st=$(status "$s" "${DEP[$s]}"); case "$st" in created|queued|unknown) past=0;; esac; done
  [ $past = 1 ] && break; sleep 5
done
sleep 75 # the clone is the first step of the build and Render retries it for up to a minute when a builder starts late (2026-10-23: closed at 20s, both clones failed); give it that minute before closing the door
private || exit 1; trap - EXIT INT TERM
rc=$refused
for s in "${SERVICES[@]}"; do
  for i in $(seq 1 90); do st=$(status "$s" "${DEP[$s]}"); case "$st" in live|deactivated|*failed*|canceled) break;; esac; sleep 10; done
  echo "$s ${DEP[$s]}: $st"; [ "$st" = live ] || rc=1
done
exit $rc
