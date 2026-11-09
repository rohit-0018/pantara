Vendored from Bklit UI (https://github.com/bklit/bklit-ui), packages/ui chart components, MIT licence.
Copied from the shadcn registry at https://ui.bklit.com/r/bar-chart.json and its registry dependencies on 2026-11-09;
two changes: the `@/lib/utils` import, pointed at `@/ui/bklit/lib/utils`; and `bar-y-axis.tsx` sizes a label to the chart's left margin
(upstream caps it at 70px, which cut every label in the assistant's charts). Update by re-fetching, then re-apply both.
