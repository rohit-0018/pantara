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

## Not yet

Nothing open. (Built 2026-11-28: the in-conversation offer opens the same questions; every template asks what the member has first.)
