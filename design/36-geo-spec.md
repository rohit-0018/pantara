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
| Coverage, narratives, experiments, first-party data (§20, §21, §25, §26) | first-party data built 2026-12-13 (G11), hidden | coverage and narratives missing |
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
- ~~OpenRouter's web plugin for the other models, or direct OpenAI, Gemini and Perplexity keys?~~ **OpenRouter** (client, 2026-12-13:
  "keep openrouter"). DEVIATIONS 2026-12-13.
- The spec's "projects" are brand projects. Pantara keeps one brand per company today; should a company track several brands (agencies)?
- The credit price per answer (1 credit today) once repeats and the classifier pass are added.

## Cycle log
- **G1, 2026-11-28: evidence first.**
  - **Drill-down:** every figure on a run has "See the N answers", which filters the answer list to exactly the answers behind it. So
    do each brand in "Who the engines name" and each cited site. Filters: words in the prompt, engine, names you or not, a competitor
    named, a site cited (spec §4.1, §29 section 13, §44). All in the browser, from the answers the page already holds.
  - **Metric definitions fixed** (`ai-metrics.ts`):
    - co-occurrence is over every eligible unbranded answer and is not capture (§15.11);
    - capture is given both ways: unconditional, and conditional on the business being absent (§15.12–13). Both are still "named";
      "recommended" waits for G2;
    - share of voice is among answers naming any tracked brand (§15.7);
    - the own-site citation figure counts only engines that returned citation data in that run (§15.8): an engine with none is left
      out, never a 0%.
  - **CSV:** `/seo/ai/runs/<id>/csv`, one row per ask (`ai-csv.ts`). Formula-like cells are written as text.
  - **Tested** in `seo/__tests__/ai-answers.test.ts`.
- **G2, 2026-11-28: recommendation and tone.**
  - **Classifier** (`core/engine/assess.ts`, version `llm-1:<model>` on the cheap model): reads each kept answer in strict JSON. For
    every tracked brand it gives named or not, recommendation rank and strength (§14's eight values), brand tone and recommendation tone
    (§15.15), and a quote as evidence.
  - **Validation layer** (`seo/ai-assess.ts`, §32 layer 3): a quote not found in the answer, tone or strength for an absent brand, a rank
    out of range, or a name the rules found but the classifier missed all flag the item. A flagged reading counts in no figure but stays
    visible on its answer.
  - **Storage:** `ai_vis_assessments`, keyed by answer, brand and classifier. History is never rewritten (§33). The run records
    `rules-1+llm-1`.
  - **New figures, marked "Derived by the classifier":**
    - **Recommended:** top pick, strong, or an alternative, among answers read (§15.3).
    - **Competitor recommended instead:** a competitor recommended while the business is absent (§15.12).
    - **Tone:** only in answers that name the business (§15.14).
  - **Failure:** an answer the classifier could not read stays counted by the rules and is left out of these figures. The pass is
    unpriced for now (credits later).
  - **Live check:** Haiku read a three-café answer correctly, and every quote passed validation.
  - **Tested** in `ai-assess.test.ts`, `ai-answers.test.ts` and `assess-live.test.ts`.
- **G3a, 2026-11-28: several brands per company** (owner: "yes we should track several brands").
  - **Brand projects:** `ai_vis_projects`, up to 10 per company. Each holds its own business, competitors, prompts, runs and weekly
    schedule; brands, prompts, runs and schedules carry `project_id`, and there is one business per project.
  - **Migration 0107:** moves each company's existing data into one project named after its business, so every past run keeps its
    figures.
  - **Acts** take an optional `projectId`; without one they use the company's first project, made on first use. So the Studio's tools
    and old links keep working. New act: `seo.createBrandProject`.
  - **Page:** `/seo/ai` shows the brands as tabs, with "+ Track another brand". A run opens in its own project. Weekly runs go per
    project.
  - **Tested** in `ai-answers.test.ts` ("several brands per company"): projects kept apart, a name used once, another company
    refused.
- **G3b, 2026-11-28: like-for-like trends, topics, stability.**
  - **Cohort key** (migration 0108, `ai-trends.cohortKey`): each run keeps the key of the exact prompt versions it asked (§4.5, §8.3);
    old runs are backfilled with the same key.
  - **Snapshot:** a run stores its headline figures as it closes (§34), so a later classifier or brand edit never changes history.
  - **Over time:** visibility and recommendation as lines, run by run. A red dash marks a run where the prompts, the classifier or the
    engines changed (§27). "Same prompts only" keeps one cohort.
  - **Prompts** take a topic and a buying stage (§8.2). A run shows visibility by topic (§29 section 5).
  - **Stability** (§16.2, §16.4): when prompts were asked more than once, the average agreement between repeats and the volatility. A
    move smaller than the volatility is noise. Nothing repeated reads "not tested".
  - **Tested** in `ai-trends.test.ts` and `ai-answers.test.ts` ("runs over time").
- **G4, 2026-11-28: sources and the AI-readiness audit.**
  - **Source taxonomy** (`ai-sources.ts`, §17.1):
    - a cited site is your site or a competitor's (by their domains), or one of the known families: reference, community, video,
      reviews, news, government, academic, marketplace, social, directory;
    - anything else is "Other", never guessed.
  - **On a run:**
    - each cited site carries its kind and opens its answers;
    - citations are counted by kind;
    - the top-5 share (§17.4) is shown;
    - a citation-gap list (§17.5) names sites cited with a competitor more than with you, with both counts. It is labelled an
      association, not a cause (§36).
  - **Site scan** (`audit-ai.ts`, §19.2–19.5):
    - robots.txt is read per crawler (RFC 9309 groups, longest rule wins), listing Google, Bing, OpenAI, Perplexity and Anthropic search
      crawlers apart from training crawlers;
    - JSON-LD types are read through `@graph`, with unreadable blocks counted;
    - sitemap.xml and llms.txt are looked for; llms.txt is recorded as experimental and never scored;
    - a file the scan could not fetch is "Not tested", never a fail;
    - none of it is in the score.
  - **Tested** in `ai-sources.test.ts`, `seo.test.ts` and `ai-answers.test.ts`.
- **G5, 2026-11-28: into Pantara (the client's "ecosystem integrations … with insights").**
  - **What to do about it** (`ai-opportunities.ts`, §23–24, §35): opportunities built only from a run's evidence, each with the answers
    behind it, its score parts and a confidence. There are four kinds:
    - a question where competitors are named or recommended and you are absent: Pantara AI writes the page;
    - a site cited with competitors and not with you: a specialist job, framed as an association;
    - named but never cited: Pantara AI writes a facts page and FAQ;
    - a search or AI-search crawler blocked by robots.txt: measured on the site, so high confidence. Blocking a training crawler is a
      choice, not an opportunity.
  - **Do this:** "Have Pantara AI make it" or "Plan it as a job" opens the Studio with the request written and its evidence in it
    (`/studio?new=1&ask=`). It only fills the box; nothing is sent or made until the member confirms. No generic advice is produced.
  - **Competitors:**
    - brands the answers keep naming, untracked, are suggested on the run (§22.1);
    - the Business analytics hub's "Competitors" placeholder is now a live card, with the competitors and brands tracked.
  - **Studio read tool `ai_visibility`:** the latest run of each brand, each figure with its count, the cited sites and what to do.
    "How visible am I in AI?" is answered from evidence.
  - **Insights:** an "AI answers" card per brand, built from the frozen snapshots, with the change since the run before.
  - **Tested** in `ai-opportunities.test.ts` and `ai-answers.test.ts`.
- **G6, 2026-11-28: trust, experiments, shared reports.**
  - **"How far to trust this run"** (`ai-quality.ts`, §37) shows six parts, each with its level and its sentence, and no single grade:
    answers that came back, prompts × engines, repeat asks, agreement between repeats, answers with citation data, and answers read by the
    classifier.
  - **"How this was measured"** is generated from the run's own engines, method, repeats, prompt mix and classifier version (§44). It
    is no longer fixed text.
  - **Experiments** (`ai_vis_experiments`, `ai-experiments.ts`, §6.5, §25): "I've done this" on an opportunity records the run it came
    from. Each later finished run is compared with it on the prompts it aims at, with counts, in the spec's words ("an associated
    improvement, not proof it caused it"), and flagged when the prompts or engines changed.
  - **Shared report** (`seo.shareRun`, `/r/<handle>/<id>`): private until shared. It shows the frozen figures with counts, the cited
    sites, the quality panel and the methodology; the answers' own words stay private. Stopping closes the link.
  - **Tested** in `ai-quality.test.ts`, `ai-experiments.test.ts` and `ai-answers.test.ts`.
- **G7, 2026-11-28: alerts, one-click Track, and fixes from prod.**
  - **Alerts** (`ai-alerts.ts`, §16.5, §28, §42): when a run closes it is compared with the brand's last finished run on the same
    prompts (same cohort). One notice (`seo.ai_alert`) lists real moves only: your visibility or recommendation moving, your own-site
    citations falling, a competitor surging. A move counts with at least 6 answers and beyond both 15 points and the run's volatility.
    Nothing is sent when 20% or more of the asks failed, since an outage is not the market. The snapshot now keeps each competitor's
    share for this.
  - **Track:** a suggested competitor is added in one press (`seo.trackCompetitor`); the others stay.
  - **Fixes from looking at prod:**
    - "Square Mile" was suggested beside a tracked "Square Mile Coffee"; a shorter or longer form of a tracked name is now the same
      brand;
    - the competitor filter listed an old untracked brand; it lists only brands the run names;
    - the citation-gap list showed tiny gaps; it keeps gaps of 25 points or more with at least 2 citations;
    - a run made before the classifier showed "classifier: Weak 0%"; it is now "Not tested".
  - **Tested** in `ai-alerts.test.ts`, `ai-opportunities.test.ts`, `ai-quality.test.ts` and `ai-answers.test.ts`.
- **G8, 2026-11-28: what AI says about you** (§21).
  - **Facts:** the business writes down its facts (prices, hours, what it offers) per brand ("Your facts", `seo.setFacts`,
    `ai_vis_projects.facts`).
  - **Classifier `llm-2`:** in the same call as before, so at no extra cost, it lists the claims an answer makes about the business,
    each with a topic, a quote and its accuracy against the facts: accurate, outdated, incomplete, incorrect, unsupported, subjective, or
    cannot_verify.
  - **Validation:** a claim counts only when its quote is in the answer. Without facts, no claim can be accurate or incorrect; it
    becomes cannot_verify. Claims are kept per answer and classifier in `ai_vis_claims`.
  - **On a run:** "What AI says about you" lists the claims, wrong ones first, with their quotes. An incorrect or outdated claim becomes
    an opportunity: Pantara AI writes the correction.
  - **Validation fix, found by the live check:** a recommendation rank counts among everything the answer lists, so an untracked brand
    can sit between two tracked ones. The old cap (tracked brands ranked) wrongly rejected a correct "third". This also fixes G2 on
    prod.
  - **Live check:** Haiku marked "opens at 10am" incorrect against "opens at 7am", and "limited seating" incorrect against "seating for
    40".
  - **Tested** in `ai-assess.test.ts`, `ai-answers.test.ts` and `assess-live.test.ts`.
- **G9, 2026-11-28: suggested questions** (§6.1 "generates an initial prompt universe", §8.1 provenance).
  - **Suggest questions for me** reads the brand's home page (the scan's address-safe fetch), its facts, market and competitors. The
    cheap model proposes up to 12 customer questions in strict JSON, each with a topic, buying stage and branded flag. Questions already
    tracked are dropped (`core/engine/suggest-prompts.ts`, `seo/ai-suggest.ts`).
  - **Nothing is saved by suggesting.** "Add" stores the question with provenance `ai_suggested`, shown as "Suggested by Pantara AI".
    The screen says plainly that these are guesses, not search volumes (§8: "do not treat LLM-generated prompts as actual demand").
  - **Cost:** unpriced for now (credits later).
  - **Live check:** natural, mostly category questions for a London roaster, plus a comparison and a branded one, none duplicating the
    tracked prompt.
  - **Tested** in `ai-answers.test.ts` ("suggested questions") and `suggest-live.test.ts`.

## G10 · audit fixes (2026-11-29, `design/37-coverage-audit.md`)
- **Ranks:** "Ranked first" and "top three" use the classifier's recommendation rank where it read the answer (§15.4-15.5).
- **New figures:** "When you are absent, a competitor is recommended" (§15.13), mention share (§15.7), own site read (§15.9), and named
  but not cited (§15.10).
- **Frozen brands:** a run's brands are frozen at close (0113), and the run page and shared report read them (§34).
- **One classifier version per answer** (§33).
- **Per-engine table** (§29 section 4). "How far to trust this run" comes first (§6.1).
- **Experiments** show named, recommended and own-site-cited before and after (§25).
- **The answers explorer** filters by topic and by the tone about the business (§29 section 13).
- **Retries:** a rate limit, server error or timeout is asked again after 30 s and 2 min, at most twice (0113 attempts, retry_at, §39).
  Each failed try's credit comes back.
- **Alerts** on what a run found: a claim the facts mark wrong, a site newly cited in two or more answers, and a blocked search crawler
  (§28).
- **"Since the last run on these prompts"** (§6.3): the prompts that flipped per engine, competitors named more, sites cited now and not
  before, and whether the move is past the run-to-run variation.

## G11 · first-party outcome data (2026-12-13, §9.6, §26; hidden until `first_party` is on)
- **What it reads.** The company's own Google account, connected once on AI answers → **First-party** by an owner or manager (House
  only), read-only (`webmasters.readonly`, `analytics.readonly`), a grant of its own on the sign-in OAuth client, apart from the
  member's Gmail connector (`core/ports/google-data.ts`, return address `/api/connectors/google-data/callback`).
  - **Google first-party visibility** (§9.6, §26.1): Search Console's `searchAnalytics.query` with `scope: "generativeAi"` (Google's
    AI Overviews and AI Mode; data from 2026-05-18) by date, page, country and device, and `scope: "overall"` daily totals as the
    denominator ("of all your Search impressions"). An API, so no CSV import and no scraping (§9.6).
  - **Visits from AI assistants** (§26.2): GA4 `runReport` by date, `sessionSource` and `landingPage`, with `sessions`, `keyEvents`
    and `totalRevenue`, filtered to AI sources. GA4 has no AI channel of its own, so the sources are Pantara's list
    (`seo/first-party.ts AI_SOURCES`: ChatGPT, Perplexity, Gemini, Copilot, Claude, DeepSeek, Meta AI, Grok, Mistral, You.com), and the
    page says a visit an assistant does not mark is not counted.
- **Kept apart** (§26.1 "not merged invisibly"): table `seo_first_party` (0142) by dataset `google_ai`, `google_all`, `ai_referral`;
  its own tab and two labelled panels; the AI answers figures never read it. The footnote says a rise in both "does not prove one
  caused the other" (§46).
- **Sync.** `seo.firstPartyDaily` (05:20) and `seo.firstPartySync` (on choosing, on "Read now", at most every 15 minutes) read the last 90
  days and replace that window in one transaction, so a revised day is read again and a sync twice is the same. Google's refusal is
  kept on the link in words (403: API off on the project, or access lost); a refused refresh marks it to reconnect.
- **Figures** go through `<Figure>` with their base: days with data, impressions or sessions; under 7 days a figure is "too few to say";
  a change against the 28 days before is said only on a base of 20 or more (§46 no fake precision).
- **Acts:** `seo.connectGoogleData`, `seo.chooseGoogleData` (only a site or property the account can read; changing one deletes what
  was read for the old), `seo.syncGoogleData`, `seo.disconnectGoogleData` (deletes the link and every row, revokes the grant). The Studio
  may only ask for a read; connecting, choosing and disconnecting are never through a conversation.
- **Not built:** Adobe Analytics and warehouses (§26.3 P2), GA4 conversions by event name, the experiment ledger reading first-party
  change (§25), and a Studio read tool for these figures.
- **To switch on:** the Search Console API and the Google Analytics Admin and Data APIs enabled on the production Google project, the
  return address added to the OAuth client, the two scopes on the consent screen (Google verification with the Gmail scopes, OPEN-ASKS
  A13), then `first_party` into `ON` in `core/features.ts`.
