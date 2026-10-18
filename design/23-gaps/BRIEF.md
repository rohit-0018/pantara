# Fixer brief (round 23)

Repo ~/Desktop/code/pantara (main). Make your own worktree:
  cd ~/Desktop/code/pantara && git worktree add ../pantara-wt-<x> -b fix-23-<x> HEAD && cp -al node_modules ../pantara-wt-<x>/ && cp .env.local ../pantara-wt-<x>/
Work ONLY in your worktree. `source ~/.nvm/nvm.sh && nvm use 24`.

Rules:
- NEVER run vitest / `npm run check` / `npm run journeys` (vitest global setup kills other runs' test DBs). You MAY run `npx tsc --noEmit` and `npx eslint <files>`.
- Write or extend vitest tests for each behavioural fix in the module's __tests__ (the lead runs them). Mirror existing test style.
- DML only inside acts (contract test). Routes/pages don't query the DB directly; use module queries.
- If you add a migration, use ONLY the number assigned to you, with up+down files, and hand-edit src/core/db/types.ts.
- Match surrounding code style (dense one-liners, short comments citing SPEC §/gap id).
- Never put foreign company names or the internal support address in anything (see project memory).
- Commit on your branch in small commits (message ends naming the gap ids). Don't merge, don't push, don't deploy.
- If a gap is really a client decision or too big, skip it and say why.
Finish with: branch name, commits, gaps fixed / skipped (why), tests added, anything the lead must know (migrations, renamed exports).
Gap details: design/23-gaps/part1..5.md.
