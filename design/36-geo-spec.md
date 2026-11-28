# 36 · GEO / AI visibility: the client's specification against what Pantara has (2026-11-28)

Source: `docs/GEO_AI_Visibility_Builder_Specification.docx` (52 sections, dated 17 September 2026), sent by Kirill on 2026-11-28 with
"inspiration for SEO/GEO analysis… add all logical ecosystem integrations as discussed with insights… make logical changes to improve
where necessary". The linked Claude Doc could not be opened from this account; the docx is the source.

## What the client wants, in one line
Not a report generator: a measurement product that can defend every number. The six questions it must answer (§3) are: are AI systems
naming us, how are we positioned, who wins instead, which sources drive answers, what should we change, and did the change work. The
path is Monitor → Explain → Prioritize → Act → Measure impact.

## What Pantara has today (the AI answers and site scan pieces, `src/modules/seo/**`)
| Spec area | Today | Gap |
|---|---|---|
| Brand + aliases (§13) | `ai_vis_brands`: one target, domains, a flat alias list | no alias types, no market or language per brand, no onboarding wizard |
| Competitors (§22) | up to 8, typed by hand | no discovery from answers, no classes; the hub's Competitors card says "soon" |
| Prompts (§8) | `ai_vis_prompts` with frozen versions, branded/unbranded set automatically | no tags (topic, funnel, persona), no cohorts, no demand weights, provenance only "manual" |
| Engines (§9) | one adapter: up to 4 models through OpenRouter's web plugin, or Claude's own web search | no direct OpenAI Responses, Gemini or Perplexity adapters; every surface claims citations |
| Observations (§7, §11) | `ai_vis_observations` + citations (visible vs retrieved kept apart), repeats 1–3, cost in `engine_calls` | no request JSON, no cohort id, no quality flags, no retry policy |
| Classification (§14, §32) | rules only: name, alias or domain matches with offsets; list rank | no recommendation strength, no tone, no LLM classifier, no evidence check |
| Metrics (§15) | visibility (unbranded), top-1, top-3, own-domain citation, co-occurrence, capture; Wilson intervals | co-occurrence on the wrong denominator; capture counts "named" not "recommended"; no recommendation rate, share of voice, trends |
| Confidence (§16) | Wilson interval shown under 30 answers | no stability, volatility or volatility-aware alerts |
| Sources (§17) | top 10 cited domains per run | no taxonomy, concentration or citation gap |
| Site audit (§19) | home page only, 10 pass/fail checks, a 4xx/5xx fails the scan honestly | no robots or AI-crawler rules, sitemap, llms.txt or JSON-LD types; no "blocked" or "not tested" |
| Coverage, narratives, experiments, first-party data (§20, §21, §25, §26) | none | all missing |
| Actions (§23) | site scan fixes become market jobs (`seo.postProposed`) | no actions from AI answers, no evidence links, no scoring |
| Reports (§29, §34) | site scan report and email; the AI run page has "How this was measured" | no snapshots, CSV, share link or data-quality panel |
| UI (§30) | `/seo`, `/seo/site`, `/seo/ai`; tiles compute the ids of their answers | **no drill-down**: a figure does not open its answers |

## How the client wants it tied into Pantara (the "ecosystem integrations")
Pantara is not a standalone GEO tool. The spec's actions become work on Pantara's own rails:
1. **Actions become bricks.** An evidence-linked opportunity ("Competitor X is cited on 31 high-intent prompts where you are not")
   becomes a job, or a Pantara AI piece, with its evidence attached. Pantara AI makes the comparison page, the FAQ or the fact sheet; a
   developer fixes the crawl block; a PR company targets the cited publisher. This is the same path site scan fixes take today.
2. **Insights.** `/studio/insights` and a project's Insights show visibility, recommendation rate and own-domain citations with their
   samples, next to the project's other figures.
3. **The Studio reads results.** A read tool, so "how visible am I in ChatGPT?" is answered from the evidence with its denominator.
4. **Experiments close the loop.** A brick delivered and confirmed is the "implemented" date of an experiment; the next weekly run
   measures after it, in the spec's careful words ("associated improvement", never "caused").
5. **Shared reports.** A report snapshot opens at a share link (Block 8), private until shared.
6. **The hub's placeholders.** The Competitors card is filled from answer data; Supply chain and Verticals stay "soon" until scoped.

## Build order (cycles, each tested and deployed)
- **G1 Evidence first:** every tile opens its answers (filters by prompt, engine, brand present, competitor, cited domain). Fix the
  metric definitions: co-occurrence over eligible answers; capture both ways (§15.12, §15.13); a true per-surface citation flag; response
  share of voice. CSV export.
- **G2 Recommendations and tone:** an LLM classifier in strict JSON with evidence quotes validated against the answer (§32 layers 1–3).
  It gives recommendation rank and strength, tone only when the brand is named, and a stored classifier version. This adds
  recommendation rate and the real capture.
- **G3 Cohorts and history:** prompt sets with frozen versions, tags (topic, funnel, persona, market), and trend charts across runs.
  Same-cohort mode, change annotations, prompt stability and volatility.
- **G4 Sources and site audit:** source taxonomy, concentration and citation gap. Site audit with robots.txt and AI-crawler rules,
  sitemap, llms.txt (marked experimental), JSON-LD types, and pass / fail / warning / not tested / blocked.
- **G5 Actions into bricks and Insights:** opportunities with evidence and a visible score, posted as jobs or Pantara AI pieces;
  Insights; the Studio read tool; competitor discovery filling the Competitors card.
- **G6 Experiments and reports:** before/after from a confirmed brick; report snapshot JSON, share link, methodology generated from
  the real configuration; data-quality panel.
- **Later, needs the client:** first-party data (Search Console, GA4 need the customer's OAuth), direct OpenAI, Gemini and Perplexity
  keys (or a written yes to OpenRouter), consumer-app capture (the spec's own rules: only where permitted).

## Open questions for the client
- OpenRouter's web plugin for the other models, or direct OpenAI, Gemini and Perplexity keys (spec §9 wants native search per provider)?
- The spec's "projects" are brand projects. Pantara keeps one brand per company today; should a company track several brands (agencies)?
- The credit price per answer (1 credit today) once repeats and the classifier pass are added.
