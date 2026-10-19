#!/usr/bin/env bash
# Deploy to Render from rohit-0018/pantara (Rohit, 2026-10-19). The repo stays private; Render reads it through its GitHub App.
# NeowaveStudio is compromised: the script refuses to deploy unless every service builds from REPO, the repo is private,
# and origin/main is the commit we have here.
set -u
REPO=rohit-0018/pantara
BRANCH=main
SERVICES=(${RENDER_SERVICES:-srv-db8geuom7kps73foumlg crn-db8gf30m7kps73fov2kg}) # web, then the tick cron
die() { echo "!! $*" >&2; exit 1; }

[ "$(gh api repos/$REPO -q .visibility 2>/dev/null)" = private ] || die "$REPO is not private (or not reachable as the active gh account); not deploying"
local_sha=$(git rev-parse "$BRANCH") remote_sha=$(git ls-remote origin "refs/heads/$BRANCH" | cut -f1)
[ "$(git remote get-url origin)" = "https://github.com/$REPO.git" ] || die "origin is $(git remote get-url origin), expected $REPO"
[ "$local_sha" = "$remote_sha" ] || die "origin/$BRANCH is ${remote_sha:-missing}, local $BRANCH is $local_sha; push first"

repo_of() { render services --output json 2>/dev/null | python3 -c "import json,sys; ss=[x.get('service',x) for x in json.load(sys.stdin)]; s=next((s for s in ss if s.get('id')=='$1'),{}); print(s.get('repo') or '', s.get('branch') or '')"; }
for s in "${SERVICES[@]}"; do
  read -r r b <<<"$(repo_of "$s")"
  [ "$r" = "https://github.com/$REPO" ] && [ "$b" = "$BRANCH" ] || die "$s builds from '${r:-?}' '${b:-?}', expected $REPO $BRANCH; repoint it in Render first"
done

declare -A DEP
for s in "${SERVICES[@]}"; do
  out=$(render deploys create "$s" --commit "$local_sha" --confirm --output json 2>&1); id=$(printf '%s' "$out" | grep -o '"id": *"dep-[^"]*"' | head -1 | grep -o 'dep-[^"]*')
  [ -n "$id" ] || die "deploy of $s refused: $out"
  DEP[$s]=$id; echo "$s → $id (${local_sha:0:8})"
done
status() { render deploys list "$1" --output json 2>/dev/null | python3 -c "import json,sys; ds=[x.get('deploy',x) for x in json.load(sys.stdin)]; print(next((d['status'] for d in ds if d['id']=='$2'), 'unknown'))"; }
rc=0
for s in "${SERVICES[@]}"; do
  for i in $(seq 1 90); do st=$(status "$s" "${DEP[$s]}"); case "$st" in live|deactivated|*failed*|canceled) break;; esac; sleep 10; done
  echo "$s ${DEP[$s]}: $st"; [ "$st" = live ] || rc=1
done
exit $rc
