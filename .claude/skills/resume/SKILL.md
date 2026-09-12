---
name: carry-on
description: Resume the active commission from its row ledger after a pause, a compaction, or a restart. Manual only — the SessionStart hook does this automatically; this is the fallback a human types.
disable-model-invocation: true
---
# /carry-on — resume the active commission from disk, not from memory

*Target: `pantara-next/.claude/skills/carry-on/SKILL.md` (the built-in `/resume` is the session picker;
this is deliberately not called that).*

1. Run `cat docs/desk/ACTIVE` and `node docs/desk/check-contract.mjs`. If it fails, fix the ledger first —
   the row that is `in_progress` gets a `next_action` or a terminal state.
2. Read, in this order and in full: the brief file named in CONTRACT.json · CONTRACT.json ·
   `git log -8 --oneline` · `tail -60 docs/log/$(date +%F).md` · the newest entry in
   `docs/log/compactions/` if one exists (what the summariser kept — treat it as a hint, never a fact).
3. Start the dev server if it is not running and drive ONE cold load of the surface the next row
   touches; record `href`, `title` and the git rev.
4. Continue at the row check-contract names, from its `next_action`. Do not touch rows that hold
   evidence. Do not re-run the external signal for a row that already has a verdict.
5. Print `CARRYING ON <C>/<row> — <next_action>` as the first line of your reply.
