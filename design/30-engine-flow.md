# 30 · How the Studio turns a goal into jobs

Asked for on the client call of 2026-11-24 (53:42): a flowchart of the decomposition engine, in plain words, from the real code.

```mermaid
flowchart TD
  A["Member types a goal<br/>(or picks a template)"] --> B{"A plan already here?"}
  B -- yes --> B2["Work on that plan:<br/>change, price, post rows"]
  B -- no --> C{"One piece Pantara AI can make?<br/>(a logo, copy, a site)"}
  C -- yes --> C2["Make it in the chat<br/>(studio_makePiece)"]
  C -- no --> D["Look for a written-up template<br/>(find_template)"]
  D --> E["Ask the questions that change the jobs<br/>(ask_member, one round or more)<br/>template offered first when one fits"]
  E --> F{"Brief thin or member unsure?"}
  F -- yes --> G["Offer research first, with its credit cost<br/>web search only if they say yes"]
  F -- no --> H
  G --> H["Cut<br/>(studio.decompose)"]
  H --> H1{"Template picked?"}
  H1 -- yes --> H2["Template rows as written<br/>(rules, no model)"]
  H1 -- no --> H3["Model writes the rows<br/>from the answers and research"]
  H2 --> R
  H3 --> R["Rules on every row"]
  R --> R1["Fixed official fees<br/>(Companies House, ICO)"]
  R --> R2["Standard pieces: company, legal,<br/>brand, website, accounts, security"]
  R --> R3["Coverage: real job types only;<br/>no milestones, reserves or palette rows;<br/>order follows what waits on what"]
  R1 & R2 & R3 --> S["Prices: settled work on Pantara,<br/>else the template's or model's estimate,<br/>else the middle of the others"]
  S --> T["Split: Pantara AI makes desk work<br/>(minutes, paid in credits);<br/>the rest goes to the market"]
  T --> U["Canvas: the plan as bricks,<br/>total, weeks, what can start now"]
  U --> V["Member edits, then posts<br/>(studio.postPlan): market rows become jobs,<br/>AI rows are made"]
```

## The steps, in the code

| Step | What happens | Where |
|---|---|---|
| Ask | The conversation reads the goal; a single piece is made, not planned. | `src/modules/agent/loop.ts` `PIECE_LINE`, `systemFor` |
| Template match | A written-up template that fits is offered first, never forced. | `TEMPLATE_LINE`; `find_template` in `catalogue.ts`; `fittingTemplates` in `studio/template-queries.ts` |
| Questions | Only questions whose answers change the jobs or the price, as many rounds as needed. | `ask_member` in `catalogue.ts`; `AUDIENCE`, `FOLLOW_UP`, `PRICE_ASK` in `loop.ts` |
| Research | Offered before the first cut when the brief is thin or the member unsure, with its cost; never spent silently. | `RESEARCH_LINE` in `loop.ts`; `web_search` in `core/engine/converse.ts` |
| Cut | A picked template is cut by the rules as written; otherwise the model writes the rows, starting from the closest template. | `studio.decompose` in `modules/studio/acts/plan.ts`; `decompose` in `core/engine/claude.ts` |
| Rules | Rows are kept only with a real job type, ordered by what waits on what, milestones, reserves and spare palette rows dropped; official fees fixed. | `normaliseCut`, `fixedFees` in `core/engine/cut.ts` |
| Standard pieces | A new business always covers company set-up, legal, branding, the website, accounts and payments, and security. | `STANDARD_LINE` in `loop.ts`; the starters in `db/seed/system/cuts-starters.ts` |
| Prices and time | Settled work replaces an estimate; a bare row takes the middle of the others; weeks run along the longest chain. | `estimate`, `settledPrice`, `estimateGaps` in `acts/plan.ts`; `chainWeeks`, `sizedWeeks` in `studio/board.ts` |
| AI or market | Desk work (research, copy, branding, plans, models) is marked for Pantara AI; physical, legal, licensed, capital and relationship work goes to the market. | `aiMode`, `aiKindOf` in `core/engine/cut.ts`; `DO_IT_LINE` in `loop.ts` |
| Canvas | The plan shows as bricks with its total and weeks; the member edits rows. | `boardOf` in `studio/board.ts`; `studio_editRows` |
| Post | Market rows become priced jobs on the Market; AI rows are made. | `studio.postPlan` in `acts/plan.ts` |
