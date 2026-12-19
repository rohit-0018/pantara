# 32 · Templates: researched plans, used through their own questions

2026-11-27. Asked by Rohit: "when someone wants to use a template they just want to answer the predefined questions we have … templates
usage should be predefined and accurate with a set of questions to gather information from the user … nobody spends a lot of time because
a template is fully researched." The client's earlier rule stands with it: a template opens as a project with its jobs, never a chat of
questions (call 2026-11-26, 28:13).

## What was broken (found 2026-11-27)

- **The 19 starter templates had no questions.** These are the ones the Studio's Templates button shows (bakery, café, restaurant, online
  shop…), 15 to 23 jobs each. Picking one either opened the template as written (the Templates window) or left the model to improvise
  questions in the chat (the ideas carousel).
- **Answering a template's questions threw the template away.** The guided flow sent the answers as words appended to the title;
  `cutFromNamedTemplate` takes a template only when the objective is its exact title, so any answer sent the cut to a model (or to the
  rules, which refused) with the template gone. The answers never reached `tailor`.
- **Four general questions that changed nothing** (kind of business, how it runs, team size, place) came before every template's own.
- **The plan cap was silent.** A Free company's 23-job template opened as 9 jobs with no word on the other 14.
- **Three ways in, three behaviours:** the Templates window (as written, no questions), the templates page (questions → words → model),
  the ideas carousel (a chat). `TemplateShelf` was not drawn anywhere.

## The design

```
pick a template (Templates window · templates page · ideas carousel · the Studio's offer in a conversation)
  → its details (jobs by phase, what Pantara AI makes, the price)
  → its questions, one a step (TemplateFlow):
       the template's own (4–6, researched; "What do you already have?" first, several answers)
       where it will be · the budget
  → review: the jobs these answers leave, the cost and time, the plan's cap if it bites
  → Build my project → startTemplateAction
       decompose { objective: "Title.\nBased in X.", template, budget, __answers }   (no model: tailor by rule)
       → plan (template_label, template_answers) → project → its conversation opens on templateSummary
```

### A template

`cut_templates.rows` (the researched plan: every row's phase, scope, checks, the job type, a UK price, whether Pantara AI makes it) and
`cut_templates.questions`. A question is `{ id, ask, why, multi?, options }`; an option is `{ value, label, drop?: seq[], add?: CutRow[] }`.
The first option of a single question is the template as written. A multi question ("What do you already have?") takes several; its first
option ("Nothing yet, start from zero") stands alone. Added rows are numbered from 101.

The starters' questions live in `db/seed/system/cut-starter-questions.ts`, keyed by row id (`cuts-starters.ts` keeps each row's id in
`ids`), turned into seqs by `starter()`. The prototype's five keep theirs in `cut-questions.ts`, the base templates inline.

### Applying the answers

`core/engine/tailor.ts`: `answersFor` (an unknown answer is the first choice; a multi keeps only what it offers), `tailor` (every picked
choice's drops out, its adds in, then `normaliseCut`, which also drops a wait on a removed row), `tailorNotes` (each answer and the rows it
left out or added, for the summary). `cutFromNamedTemplate(req, label, answers)` cuts the template fitted to the answers whatever the
objective says; without answers only the exact title takes it as written. `startTemplateAction` always sends answers (none = as written).

### What the member sees

- **The questions** (`TemplateFlow`): the template's photo and title, one question a step with its why, numbered choices (square ticks for
  several), then where (typed or picked) and the budget (bands, or I don't know).
- **The founder's words first, about five asked** (`fitFlow`, Checklist 26 and 27): what the founder already said (this conversation's
  words, then the business memory) answers its step and the step is not asked: the place, the budget from the money they have, how it is
  paid for (savings → "All my own money", a loan → investors or a loan) and who runs it (hands-off → the choice that hires, hands-on → the
  one with "me"), each only when exactly one choice fits. Of the rest, five are asked: where and the budget first when not said, then the
  template's own questions in order; any past five keep the template as written. The review shows every step, each said one marked "From
  your words" and each past five "Assumed: change it if it is not right", all with Change.
- **The review**: the jobs these answers leave (`jobsAfter`, from each option's row numbers: the page never gets the rows), the template's
  cost and time, and the plan's cap when it bites ("Free plans up to 9 jobs at a time, so the first 9 of these 21 open now and the other 12
  are listed for later. Operator plans all of them").
- **The project**: named by the template's title; the Studio column opens on the summary: the template and where, each answer in bold,
  what that changed (left out / added), the jobs by phase, what is listed for later under the plan's cap, how many Pantara AI makes, next.

### The offer in a conversation

A new objective typed in the Studio is looked up with `find_template`; when one fits, the model calls `offer_template` (label and
objective; only a template `find_template` gives for those words, so it cannot offer one that does not fit) and stops. The turn draws a
`template` part: the template's title, its jobs and how many questions fit it, with **Answer its questions** (fetches the card,
`templateCardAction`, and opens the same `TemplateFlow` as the Templates window, then Build my project) and **Build mine from scratch**
(sent as the member's words; the model then asks as for any new objective and never offers a template again in that conversation). No
chips or next card are drawn beside it. The turn's words keep "(Offered the template …)" for the next turn. Not in a project's
conversation. A template with no questions is taken in words ("Start from the … template"), cut as written.

### Asked again on the plan page

`TailorPlan` ("Fit this plan to you") draws a several-answer question as ticks; `formAnswers` reads a ticked question as a list and
`studio.tailorPlan` takes it. A plan started from the questions keeps them in `answers` as well as `template_answers`, so the page shows
them ticked as given.

## The content (2026-11-27)

All 40 templates ask "What do you already have?" first, several answers at once. All 19 starters: 4–6 questions each, researched for a UK founder: what exists already, how it is paid for, the state of the unit, who it
sells to, eat-in or takeaway, delivery apps, staff, own contract or a launch site, audio or video, own site or a marketplace, stock or
dropship, and so on. The prototype's five and the base sixteen keep their own 1–4 behind it; their
what-you-have question (`db/seed/system/cut-have.ts`, 2–4 answers each: the company, a legal opinion, the brand, the screens, monitoring, a
security team on call, the permit…) gathers the yes/no questions they asked one at a time ("Is the company already formed?"), which it
replaces (`folds`). The swimming pool gained heating and a safety cover, the front end designed screens and a phone app.

## Templates as data an operator keeps (Checklist 32, built 2026-12-17)

"Templates are stored as data, not code. Each template shows what the founder's answers changed. Templates get better as real projects
finish." Why: adding a new industry should need no developer time.

- **Kept on /ops/templates, not in code.** The release still writes the shipped templates (`scripts/seed-system.ts`), but never one an
  operator has changed (`cut_templates.edited_at`, 0155). The list shows every platform template: its field, jobs, questions, how many plans
  were cut from it and how many of their jobs finished. **A new industry**: the operator cuts the business in their own Studio (asking it to
  research the costs), checks the jobs, and pastes the plan's link with the name a founder would say (`studio.templateFromPlan`). It becomes
  `starter-<name>`, on the Studio's Templates row at once with its drawn picture, its jobs as cut and their prices as the template's
  estimate. Estimates are pounds: a job priced in another currency gets none (no exchange rate is guessed), and the act says how many were
  left for the operator to price (QA 17 Dec E3). Only the operator's own company's plans can be used. **Changing one** (`studio.editTemplate`, `/ops/templates/<label>`): the
  name, the words that find it, each job's title, phase, price and what is in and out, a job removed or added, and the questions.
- **Questions as plain lines** (`studio/template-text.ts`), not JSON: a question on its own line ("(several)" for ticks), "Why: …" and each
  answer as "- [short-name] Label", then "· drops 2, 3" or "· adds Title (FIELD/TYPE)". It reads back exactly what it writes (all 19 starters
  are checked), so changing one word changes only that word; a line it cannot read is refused with its number and why ("Questions, line 5:
  "drops 3": the template has no job 3.").
- **Stored as the cut reads it** (`studio/template-row.ts`): a price in whole units with the page it rests on, Pantara AI's marking as its
  kind and hours, the same loose shape the seed writes and `normaliseCut` reads.
- **What the answers changed, kept where the plan is.** The plan's Jobs tab and the project page have a "From a template" fold
  (`TemplateChanges`, from `templateChanges`): the template, each answer, and the jobs it left out or added; "as written" when nothing was
  answered. The conversation's opening summary says the same. What the member saw (the template's title, each question and the labels
  picked) is kept on the plan at the cut (`template_answers.saw`), so editing the template later changes no older plan (QA 17 Dec E4).
- **Better as projects finish** (`studio/template-learning.ts`). When a job posted from a plan cut from a template is confirmed
  (`studio.templateOutcome` on `job.confirmed`), its price and the days from taken to confirmed are kept against the template's job of that
  title (`cut_template_outcomes`; a job the template never had, such as one renamed by hand, is not). From the third, the next plan cut from
  the template prices that job at their middle, in the member's currency, and says where it came from ("Estimate, from 3 finished projects on
  this template"); settled work of the job type no longer replaces it, as with an official fee, which a learned price never replaces. The
  template's page shows each job's count, middle price and days. The wider outcomes library (who did it best, what result it got) is item 72.

## Tests

- `studio/__tests__/template-questions.test.ts`: every starter's questions are whole (4–6, what-you-have first and multi, a why on each,
  every drop names a row, added rows past 100 and in known fields, no single answer leaves under half the plan, answered every way it still
  plans work); the other templates' drops name rows; picking one opens a project fitted to the answers, keeps them, names it by its title and
  opens its conversation on the summary; a Free plan lists the rest for later; as written, nothing changed.
- `studio/__tests__/template-flow.test.ts`: the steps, toggling, the request sent, the job count.
- `tests/journeys/templates.spec.ts`: the whole of it in a browser, on a production build.
- `agent/__tests__/call-nov24-engine.test.ts`: the offer is drawn as a card with the template's counts, never one find_template would not
  give, never in a project, no chips beside it, kept in the turn's words.
- `studio/__tests__/tailor.test.ts`: the plan page's ticks read as a list and fit the plan.
- `studio/__tests__/templates-as-data.test.tsx` (Checklist 32): the question lines read back what they write for every starter and name a
  bad line; an operator makes a template from their own plan (not another company's; not a member) and changes its jobs and questions; the
  answers' changes on the plan and project; outcomes kept once per confirmed job, and the third prices the next cut; an official fee stands.

## Not yet

Nothing open. (Built 2026-11-28: the in-conversation offer opens the same questions; every template asks what the member has first.)
