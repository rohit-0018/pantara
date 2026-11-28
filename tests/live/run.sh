#!/bin/bash
# The Studio end to end (design/33) with the host's settings. Keys come from the environment (ANTHROPIC_API_KEY as an OpenRouter key,
# E2B_API_KEY); nothing is printed. Usage: tests/live/run.sh [playwright args]
set -e
cd "$(dirname "$0")/../.."
: "${ANTHROPIC_API_KEY:?set ANTHROPIC_API_KEY (an OpenRouter key)}"
export ANTHROPIC_BASE_URL="${ANTHROPIC_BASE_URL:-https://openrouter.ai/api}" ENGINE_ADAPTER=claude
export ENGINE_MODEL="${ENGINE_MODEL:-anthropic/claude-sonnet-5.5}" ENGINE_MODEL_CHAT="${ENGINE_MODEL_CHAT:-anthropic/claude-haiku-5.5}" ENGINE_MODEL_CHEAP="${ENGINE_MODEL_CHEAP:-anthropic/claude-haiku-5.5}"
export ENGINE_WEB_SEARCH=true ENGINE_THINKING=true ENGINE_PLANNING_SKILL=true
npx playwright test -c playwright.live.config.ts "$@"
