# Site bench

A fixed quality benchmark for Studio websites. On demand only: it spends model credit, so it never runs in CI or on a PR.

- `briefs.json`: six fixed briefs (coffee roaster, family law firm, kids' climbing gym, electric car maker, Lisbon guesthouse, B2B SaaS).
- `rubric.json`: the items of the premium scorecard a rater can judge from stills, with weights, plus two gates. Motion, WebKit flicker,
  frame time, CLS, no-JS and page weight are not here; the capture harness measures those.
- `bench.mts`: the runner. `lib.ts`: its pure parts (tested in `tests/unit/site-bench.test.ts`).

## Run

```
npm run bench:sites                                 # make all six through the engine, then rate (~$3–6, mostly making)
npm run bench:sites -- --only law,saas              # some briefs
npm run bench:sites -- --rate-only <dir>            # rate stored pages (<dir>/*.html; a file named after a brief id gets that brief)
npm run bench:sites -- --save-baseline              # also write this run as scripts/site-bench/baseline.json
```

Flags: `--model <id>` (rater; default `ENGINE_MODEL_CHEAP`), `--passes 2`, `--out <dir>` (default `out/site-bench/<time>`),
`--baseline <file>`, `--photos` (make real photographs through `fillPhotos`; without it, photo slots become labelled panels and I1 scores low).

What it does for each brief:

1. **Make** (skipped with `--rate-only`): the site path of `modules/studio/jobs.ts` without the database: `workWithClaude` as a website on
   `ENGINE_MODEL_SITE`, the polish pass, the photo-slot ask, photos, a stand-in logo in the page's accent, the brand's ground, `sanitiseHtml`, `withKit`.
   A stored page (`studio_ai_works.html`) is rated as it is; a raw model page still holding `{{logo}}` or `{{photo}}` goes through photo panels, logo and kit first.
2. **Render** with `withRuntime` under the preview CSP in Chromium at 1440×900 and 390×844 (phone), scrolling once through the page so entrances
   have run, then three tiles per width (top, middle, end). Measured in code: sideways overflow per width, the worst card height spread in a row,
   labelled photo stand-ins, image and h1 counts.
3. **Rate**: one vision call per pass with the six tiles, the facts and the rubric as a strict JSON schema (each item 0 / 0.5 / 1 with evidence,
   gates, fixes), temperature 0, run twice and averaged; ⚠ marks passes more than 10 points apart.
4. **Report**: `report.md` and `summary.json` in the out folder, with each brief's score, item averages, the fixes named, the lowest brief and
   the comparison with the baseline. The run exits 1 when the lowest brief is more than 5 points under the baseline's lowest.

Rating alone costs about $0.003 a page with two passes on Haiku 5.5 (three stored pages, 2026-12-03: 64k input and 9.5k output tokens, $0.008).
