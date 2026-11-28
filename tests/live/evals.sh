#!/bin/bash
# The Studio's live evals (design/31 §Evals, design/33) with the host's settings. Keys come from the environment (ANTHROPIC_API_KEY as an
# OpenRouter key, E2B_API_KEY for run_code); nothing is printed. CHAT=<model id> scores another chat model (a private one needs its line in
# ENGINE_MODEL_CHOICES). Usage: tests/live/evals.sh [vitest args]; with none, both eval files.
set -e
cd "$(dirname "$0")/../.."
: "${ANTHROPIC_API_KEY:?set ANTHROPIC_API_KEY (an OpenRouter key)}"
export ANTHROPIC_BASE_URL="${ANTHROPIC_BASE_URL:-https://openrouter.ai/api}" ENGINE_ADAPTER=claude CLAUDE_LIVE_TEST=true
export ENGINE_MODEL="${ENGINE_MODEL:-anthropic/claude-sonnet-5.5}" ENGINE_MODEL_CHAT="${CHAT:-anthropic/claude-haiku-5.5}" ENGINE_MODEL_CHEAP="${ENGINE_MODEL_CHEAP:-anthropic/claude-haiku-5.5}"
export ENGINE_WEB_SEARCH=true ENGINE_THINKING=true ENGINE_PLANNING_SKILL=true
[ $# -eq 0 ] && set -- src/modules/agent/__tests__/studio-claude-live.test.ts src/modules/agent/__tests__/studio-evals-live.test.ts
npx vitest run --silent=false --reporter=verbose "$@"
