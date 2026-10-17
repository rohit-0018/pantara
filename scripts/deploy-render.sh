#!/usr/bin/env bash
# Deploy to Render while the repo is private (Rohit, 2026-10-17): Render has no GitHub App access, so the repo is made public only
# for as long as Render needs to read it (deploy creation + clone), then private again. The trap makes it private on every exit path.
set -u
REPO=NeowaveStudio/pantara
SERVICES=(${RENDER_SERVICES:-srv-db8geuom7kps73foumlg crn-db8gf30m7kps73fov2kg}) # web, then the tick cron
private() { for i in 1 2 3; do [ "$(gh api -X PATCH repos/$REPO -f visibility=private -q .visibility 2>/dev/null)" = private ] && { echo "repo: private"; return 0; }; sleep 3; done; echo "!! repo could NOT be made private, do it by hand: gh api -X PATCH repos/$REPO -f visibility=private" >&2; return 1; }
trap private EXIT INT TERM
[ "$(gh api -X PATCH repos/$REPO -f visibility=public -q .visibility)" = public ] || { echo "could not make the repo public" >&2; exit 1; }
echo "repo: public (for the clone only)"
declare -A DEP
for s in "${SERVICES[@]}"; do
  out=$(render deploys create "$s" --confirm --output json 2>&1); id=$(printf '%s' "$out" | grep -o '"id": *"dep-[^"]*"' | head -1 | grep -o 'dep-[^"]*')
  [ -n "$id" ] || { echo "deploy of $s refused: $out" >&2; exit 1; }
  DEP[$s]=$id; echo "$s → $id"
done
status() { render deploys list "$1" --output json 2>/dev/null | python3 -c "import json,sys; ds=[x.get('deploy',x) for x in json.load(sys.stdin)]; print(next((d['status'] for d in ds if d['id']=='$2'), 'unknown'))"; }
# private again as soon as every deploy is past the clone (Render reads the repo only while queued / at the start of the build)
for i in $(seq 1 80); do
  past=1; for s in "${SERVICES[@]}"; do st=$(status "$s" "${DEP[$s]}"); case "$st" in created|queued|unknown) past=0;; esac; done
  [ $past = 1 ] && break; sleep 5
done
sleep 20 # the clone is the first step of the build; give it time to finish before closing the door
private; trap - EXIT INT TERM
# then wait for the outcome
for s in "${SERVICES[@]}"; do
  for i in $(seq 1 90); do st=$(status "$s" "${DEP[$s]}"); case "$st" in live|deactivated|*failed*|canceled) break;; esac; sleep 10; done
  echo "$s ${DEP[$s]}: $st"
done
