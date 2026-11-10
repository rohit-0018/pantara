Vendored from Bklit UI (https://github.com/bklit/bklit-ui), packages/ui chart components, MIT licence (`LICENSE`).
Local changes, to re-apply after a re-pull:
- Only the files the app imports are kept (2026-11-10); the heatmap, ring, funnel, pattern and loading charts were never used and are
  not here. Re-pull a file from upstream when a screen needs it.
- `bar-y-axis.tsx` sizes a label to the chart's left margin (`Math.max(70, margin.left - 12)`); upstream caps it at 70px, which cut
  every label in the assistant's answer charts.
- `eslint.config.mjs` turns off two react-hooks rules for this folder, so the code stays as upstream wrote it.
