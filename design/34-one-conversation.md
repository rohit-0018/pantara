# 34 · One conversation: every Studio and assistant screen on one component

2026-11-28. Asked by Rohit:
- Explore all the places where the Studio and chatbot screens are, and make them all look similar and equally capable, or create a
  common component for all.
- Every response and answer should be simple; a naive kid can use this.
- Super intuitive, with questions and recommended answers, best in class.
- Several loop cycles, TDD, proofs of concept, documented, and nothing broken.

## Where conversations are today (explored 2026-11-28)

| Surface | Where | Engine | Drawn by | What it lacks |
|---|---|---|---|---|
| **Studio** | `/studio`; a job's and a project's conversation in full width | Studio agent: `agent.say` → `/api/studio/turn`, streamed, all tools | `StudioChat` (≈600 lines) + shared `Turn`, `AskChips` | — (the reference) |
| **Project column** | `/projects/[code]` | the same Studio agent | `AskStudio`: its own copy of send and stream, `Turn` | Stop, reopening a running answer, Edit, Retry and versions, the typeahead, queueing an answer while a reply comes, the template card's button (`onTemplate` never passed: **Answer its questions does nothing there**), keeping a draft |
| **Dock** ("Ask about this page", every page) | `AssistantDock` | **the old assistant**: `assistant.ask` and `assistant.help`, read-only tools, not streamed | its own turn type and drawing | everything the Studio agent has: plans, cards, pieces, code, files, memory, question panels, templates, streaming, Stop |
| **Analyst** | `/assistant`, `/assistant/[id]` | the old assistant | server forms, its own `Turns` | the same |

Out of scope: `AiChange` (a change request box, already `ChatBox`) and `JobThreads` (people talking to people about a job).

## The target

```
                 useConversation (agent/ui/conversation.ts)       one state machine: send, stream, Stop, resume, Retry, Edit,
                         │                                        versions, queue an answer, a draft that survives a redraw
                         ▼
                 <Conversation> (agent/ui/Conversation.tsx)       one view: the member's bubbles (Edit, ‹ 1/2 ›), the Studio's turns
                         │                                        (Turn: text, cards, AI batch, sources, Retry), the wait, the
                         │                                        question panel, at most three chips, the composer
         ┌───────────────┼──────────────────┬───────────────────┐
         ▼               ▼                  ▼                   ▼
   Studio (wide)   Project column     Dock (any page)     /assistant → the Studio
   sidebar+canvas  narrow, project    narrow, the page    (kept threads readable)
   around it       scope              as context
```

- **One engine for answers: the Studio agent.** The Dock asks it with the page as context: the page's name and its guide
  (`screen_help`), so "what is this page?" stays a short free-feeling answer, and "post this job" works on any page.
  - The old `assistant.ask` and `assistant.help` stay for what still calls them: the inbox's `@pantara` is moved over too.
  - Old assistant threads stay readable.
- **One look**, sized by where it sits:
  - `variant: "wide" | "column"`: the column has smaller type, narrower bubbles and the composer's model picker folded.
  - Nothing else differs: the same bubbles, cards, panel, chips and composer.
- **Simple words** in every answer, as a rule the model reads on every surface (`PLAIN_LINE`):
  - short sentences and everyday words, no jargon without saying what it means;
  - one idea a line;
  - every question with a recommended answer marked;
  - the one thing worth doing now said as a suggestion, never labelled "next step".
  - It is scored by the live evals: a reading-ease figure and a length cap.

## The cycles

Each cycle is test first: the test fails, then the change, then the full check, the journeys and a live run where the model matters. It
is deployed when green, and this file says what it found.

| # | Cycle | Proof |
|---|---|---|
| 1 | The project column's answers made clear: Pantara AI's jobs as one card, what it looked at as one line, three chips at most that never repeat a card, short answers in the column (`PANEL_LINE`), no "What's next" label | render tests; live S18 |
| 2 | `useConversation`: the state machine out of `StudioChat` and `AskStudio`, the column gaining Stop, resume, Retry, Edit, versions, queueing, the draft and the template card | hook tests (pure reducer); journeys for the column |
| 3 | `<Conversation>`: one view for both, `variant` wide or column | render tests; the journeys unchanged |
| 4 | One composer: the Studio's typeahead, files, dictation, model picker and Stop in `ChatBox`, used everywhere | journeys `studio-suggest`, `studio-versions` on the column too |
| 5 | The Dock on the Studio agent, the page as context, the same `<Conversation>` | unit (scope, page line); journey: Dock answers, makes a card |
| 6 | `/assistant` becomes the Studio, old threads readable | journey |
| 7 | Simple words everywhere (`PLAIN_LINE`), recommended answers on every question, the panel's skip said for what it skips | live evals: reading ease, length, a recommended option on every ask |
| 8 | The question panel never hides the answer it belongs to (it sits under it, the answer stays in view) | journey screenshot at column width |
| 9 | Phone width and keyboard for every surface | journeys at 390 px; keyboard walk |
| 10 | Everything live end to end on every surface, then deployed | `tests/live/studio.spec.ts` grown to every surface |

## Log

- **Cycle 1, 2026-11-28.** Built:
  - `TurnParts` `AiBatch` and `ToolTrail`, and `ProposalCard` `compact`;
  - the chips rule in `loop.ts`, `PANEL_LINE`;
  - `NextCard` without its label, and the template summary without "Next:".

  Tested in `studio-chat-ui.test.tsx` (3 new); live S18 passed. The live run also found the cycle 7 and 8 items: the question panel
  covers the answer above it in the column, and its skip reads "just break it into jobs" when it is about making one piece.
- **Cycle 2, 2026-11-28: the project's column is the Studio itself.**
  - Not a new hook beside two chats: `StudioChat` takes `column` (`agent/ui/StudioColumn` passes the project's props) and draws the
    conversation alone, with no sides, no page bleed, a compact intro with the project's own moves, and tighter spacing. After a turn it
    reads the project's page again instead of moving to `/studio?c=`.
  - The column gained everything `AskStudio` lacked: Stop, a turn followed after the tab closes, Edit, Retry and versions, the typeahead
    and `/`, answers queued while a reply comes, the kept draft, and the template card's button.
  - `AskStudio`'s chat is deleted; its frame stays.
  - Found on the way: with no model, a project with a plan but nothing posted was answered "This project has no jobs yet" beside eight
    planned jobs. It is now said from the plan (`planWords`): "Nothing is posted yet. The plan has 8 jobs, about £8,300 in all: Pantara AI
    makes 3, the other 5 go to the Market."
  - Tested in `tests/journeys/project-column.spec.ts` (new), `templates.spec.ts` and `agent/__tests__/plan-words.test.ts`.
- **Cycle 3, 2026-11-28: the Dock is the Studio.**
  - "Ask about this page", for anyone who may act for a company, opens the Studio itself (`agent/ui/StudioDock`: `StudioChat` as a
    column, `column.screen`), so the same conversation, cards, questions, memory, code, files and posting are on every page. Its empty start is passed as fixed values, so the refresh after a turn keeps the question and answer in the dock (QA 2026-12-14 #57).
  - The page reaches the model: `agent.say` keeps `screen` on a new conversation, the turn route sends `page`, and `pageLine` tells the
    model where it is asked from and to answer page questions from `screen_help`.
  - "What is this page?" / "What can I do here?" is answered at once from the page's own guide (`pageAnswer`: one sentence, then three
    short things to do), with no model and no credits (`by: "guide"`, owed 0), as the help always was. Anything more is a Studio turn.
  - With no model, a page or how-to question still gets the guide's answer.
  - On a page that has the Studio already (`/studio`, a project's column), the button focuses that box instead of opening a second one.
  - People without a company keep the free help Dock.
  - Found on the way: the guide's answer was one paragraph of every state and button. It is now a few plain lines; the box's words in a
    column without a project are "Ask anything, or type / for what I can do".
  - Tested in `agent/__tests__/dock-studio.test.ts` (6, including the route charging nothing for a page question and charging the
    model's answer) and `tests/journeys/assistant-panel.spec.ts`.
- **Cycle 4, 2026-11-28: plain words on every surface.**
  - Changed from the plan: `/assistant` stays. It is the Spec's own "The assistant" (answers that name their rows, refusals said by name,
    help about a screen; `week-4.spec.ts`), and the Dock already brings the Studio to every page.
  - `PLAIN_LINE`, read on every surface: everyday words, short sentences, a hard word explained the first time, one bold thing, no filler,
    every question's choices in the member's words with the best one marked recommended.
  - `agent/readability.ts` measures an answer: Flesch reading ease and words per sentence, over its prose only.
  - Live, Haiku 5.5, the same four questions without the line and then with it:

    | Question | Without | With |
    |---|---|---|
    | What is escrow? | ease 69, 19.7 words a sentence (fails) | ease 77, 12.7 |
    | Explain how raising money for a startup works | ease 66, 527 words | ease 77, 465 |
    | What does MVP mean for my app idea? | ease 79, 261 words | ease 90, 131 |
    | How does VAT work for a small shop? | ease 69, 464 words | ease 84, 209 |

    Easier by 8 to 15 points, and the shorter asks about half as long.
  - The eval (`studio-claude-live.test.ts`, "the Studio in plain words") holds every answer to ease ≥ 50 and ≤ 18 words a sentence.
  - Tested in `agent/__tests__/readability.test.ts`.
- **Cycle 5, 2026-11-28: the question panel in narrow spaces, and words that fit.**
  - In a project's column and the Dock the panel is compact (`AskChips` `compact`): tighter rows, a list held to 30% of the screen, and
    the own-answer box behind "Type my own answer". The answer and the cards above it stay in view (live S18 screenshot).
  - The skip says "Skip — go with what is usual", true for a plan and for a piece alike. The old "just break it into jobs" read wrong on
    questions about a website's look. A skip said in the old words still reads as a skip (`SKIP_BEFORE`).
  - Pantara AI's batch rows lead with what each makes; the job and its credits go under it ("Job 12 · 10 credits") instead of the card's
    title "Pantara AI makes job 12 for 10 credits", which hid it.
  - Tested in `ask-walk.test.tsx`, `brief.test.ts` and `studio-chat-ui.test.tsx`.
- **Cycle 6, 2026-11-28: phone width.**
  - `tests/journeys/studio-phone.spec.ts`: the Studio, a project's column and the Dock at 390 × 844. On each, nothing is wider than the
    screen, the box is in reach and a message is answered (screenshots read).
  - Found: an empty column (the Dock, a project with no conversation yet) drew no box at all. The full Studio's empty screen holds its
    box in the middle, and the column's intro left it out, so only the suggestions could be pressed. A column now always has its box
    at its foot.
- **Cycle 7, 2026-11-28: what a search found, as cards.** (Owner, on a premises search in prod: "a list without an image or anything; no
  links for these places, no photograph; how can I know which is the best?")
  - `show_results` (`agent/general/results.ts`): the model hands over what it found (2 to 8, each its own page, up to four facts, one
    line on why it fits, the best marked). Pantara reads each page for its preview picture (og:image) and returns a `results` part,
    drawn as cards (`TurnParts` `ResultCards`): picture or the site's letter, name linking to the page in a new tab, facts, note, and
    "Best match". The grid lays itself out by the room it has.
  - Pictures come through `/api/studio/img`. It serves only a link the Studio signed (`signFor`), only to a signed-in member, and only
    from a public address (`fetchPublic`: pinned, every redirect judged, 3 MB, 8 s). It serves the bytes only if they are a JPEG, PNG,
    WebP or GIF, never SVG. Nothing is kept. The page's own CSP stays `img-src 'self'`.
  - The rule: a search for things to pick from is shown with `show_results`, never as a list of names without links. When a search
    only finds a portal's results page, the Studio reads it for the listings' own links; when those cannot be reached, it shows the
    portal pages themselves as cards.
  - Live: the owner's exact ask went from words (0 cards) to 7 cards, 3 with a picture, the best marked (S19 screenshot). Honest limit:
    the big portals (Zoopla, Rightmove) often refuse automated reading, so some cards are a portal's search page, not one unit.
  - Tested in `agent/__tests__/results.test.ts`: the picture read, the signed link, a forged signature refused, SVG refused, a private
    address never fetched, signed-out refused. Also `studio-chat-ui.test.tsx` and the live eval and S19.
- **Cycle 8, 2026-11-28: Xeeno's three reports.**
  - **"Brand design for a dog meme coin" was refused** by Pantara AI's free check ("a written document rather than a single SVG
    drawing"), while the board said Pantara AI does it. The check now says no only for what is never possible here (a real photo, real
    code or a back end, a licence, physical work: `neverHere`). Any other no is the model being narrow about the form, and the rules'
    scope makes it (a brand identity becomes a brand board with its guide). Live: the exact flow now reaches its credits card.
  - **The best match should be first and clearly marked.** It goes first and spans the row, with its picture beside its facts, tinted,
    and "★ Best match".
  - **"Switch to another conversation and the reply does not come; in Claude it does."** Live S20 to S22 replay it every way: back,
    the sidebar, away before the answer begins, back after it finished. The reply is there each time. What was missing is any sign of
    it: a conversation still answering now says "Answering…" in the sidebar, and the page reads itself again every 5 s until it is done.
  - Tested in `core/engine/__tests__/scope-narrow.test.ts`, `results.test.ts`, `studio-chat-ui.test.tsx`, the live eval and S20 to S22.
- **Cycle 9, 2026-11-28: a website that is made whole.** (Owner: "why it can't make a website; E2B is enabled, check it".)
  - What happened in prod: an Apple-style product showcase failed twice ("Pantara AI could not finish this piece"). The page is made in
    one model call; a full showcase is about 14,000 to 17,000 output tokens, and the call allowed 16,000. Past it the model stops with
    `max_tokens`, the work loop called that "cut off", and the job failed. A live run here came to 14,406 tokens, a hair under.
  - Fixed: a website has room for 32,000 tokens, and any piece that still reaches its length carries on from where it stopped, twice at
    most, as its own words continued (`work.ts` `carried`). Live: the same showcase came back whole (26,558 bytes) in 92 s.
  - E2B was never involved. A website is HTML made by the model and shown in the panel's sandboxed preview, not run in E2B. The Studio
    had told the member "I can't run a live website in this chat"; the rules now say a made website opens as a working page beside the
    conversation and downloads as HTML.
  - Tested in `core/engine/__tests__/work-carry-on.test.ts` (carries on and comes back whole; stops after two) and the live
    `site-live.test.ts`.

## Cycle 10, 2026-11-28: one piece is not a project
The owner's showcase-site conversation had four problems:
- seven questions, one of them "What is your budget? Up to £100,000" for a 25-credit piece;
- "It's building" said before the card was pressed;
- "a page per product" picked, but the card said "one-page website";
- one paragraph said twice.

Fixes:
- `PIECE_ASKS`: one piece gets three questions at most, about what goes in it, never budget or upkeep, said once.
  A website also asks which email and phone visitors should use (`withContact` adds it when the model leaves it out; typed in the card's
  box, or "Add them later"); the site never makes a contact detail up, and with none given its email buttons go to #contact (owner 2026-12-03).
- `NOT_STARTED`: nothing is made until its card is pressed.
- `withBudget` skips one piece (`namesPiece`), as `withResearch` already did.
- A website asked for several pages makes each a real page inside the one file, switched by CSS `:target`.
- `saidOnce` drops a paragraph already said in other words (60% shared words).

Tested in `loop.test.ts`, `room-for.test.ts` and the live eval "one piece is not a project".

## Deep check, 2026-11-28: fixes found by walking the screens
- **Every member screen** (39 routes plus a sample of each detail page) returns 200 with no fault, rendered on the server in the owner's
  session.
- **A piece drew two cards in one turn:** the Studio quoted a logo twice, giving two identical "makes job 1 for 25 credits" cards.
  `callTool` now allows one card per piece per turn.
- **"How many versions?" never showed in the Studio:** the instant-quote path rebuilt the card from its title and lines and dropped
  `versions`. The card now carries it through (`Card.versions`).
- **The project banner said "0 open · 0 in progress"** for a project planned in full. It now says "N planned, none posted yet · Pantara
  AI made x of y" (`ProjectRows.planWords`).
- **Badges** (call 2026-11-26, 41:14): verified, plan, accredited raiser and Race face can be hidden on the record and the Wire
  (`premium.setBadgeShown`, `companies.hidden_badges`, 0111). They stay earned. The switches replace "Coming soon".
- **Profile picture** (41:14): the picker saves (`accounts.setPicture`, `persons.picture`, 0112). House pictures need House, and Race
  pictures need the face earned. The settings card wears the chosen picture.
- **Live Studio suite:** 20 of 22 passed on the first run. S14 was updated for the versions question and passes. S18 is skipped when S11
  opens no project, by design.
- **Live evals, 2026-11-28:** 43 of 45 passed on the first run. The two failures were real behaviour:
  - **A second question round for one piece:** a showcase site and a dog-coin brand asked again after the member answered. `callTool`
    now refuses a second `ask_member` on a piece conversation (the piece-or-plan question aside). The Studio quotes the piece from what
    was said and names what it assumed (23:54: "never the same question again").
  - **1,022 characters under six result cards:** `besideCards` keeps at most two paragraphs after the cards, each cut at a whole
    sentence within 320 characters.
  - Both pass live now. The brand eval allows its one round of the piece's own questions (directions, look) before the card.
- **Open-asks loop, 2026-11-29:** what waited on a number now needs only that number. The logo redraw charges `credit_prices.ai_edit`
  (none today, so still no credits) and says its price on Save. The GEO run's quote adds the classifier's price per ask, and suggested
  questions say theirs on the button. The map's "Coming soon" for a job dropped on an unposted brick now says to post the brick first.
- **"File not read, model out of reach", 2026-11-29:** the cause was Pantara's daily model budget, not the file. Prod's
  `ENGINE_DAILY_TOKENS` (5M units over 24 hours) was spent (5.5M), so every turn fell to the rules. Live tests read the same kind of file
  on every model on the picker (Claude, DeepSeek, Kimi, Qwen, GLM).
  - A spent day now says so, with when it frees up in the member's time; the file note says when to send it again.
  - Background model work (AI-answer runs, their readings, suggested questions) stops at 80% of the day, so conversations keep the
    last 20%. Operators get a Faults entry at 80%, at most once an hour (`core/engine/anthropic.ts`).
- **Loaders, 2026-11-29:**
  - The project's Bricks heading shows "Pantara AI making N" with a ring of the pieces' estimated progress while any is made.
  - Every Studio chat (the Studio, a project's Studio column, the Dock) draws a context ring by the composer: the next turn's share of
    the model's window, typed words and attached files included. The words say the share, and past 85% to start a new conversation.
    The server's meter now counts files too.
- **Large documents, 2026-11-29** (user: "make the large document reading good. chunking can be done in frontend?"):
  - **In the browser:** a PDF over 4.5 MB or about 90 pages is read by pdf.js (`agent/ui/pdf-text.ts`), each page marked `[Page n]`, and
    attached as its text. The chip says "text of 240 pages · 38 parts", and "Reading report.pdf: page 34 of 240" shows while it reads.
    Scanned PDFs with no text are refused in words. Long text files say their parts too.
  - **On the server:** a text file up to 2,000,000 characters (was 150,000) is accepted. One over 48,000 characters goes to the model
    as its opening and a map of its parts, with their headings and page ranges. `files_read` then reads a part or range (`part "7-9"`)
    or the parts that match words (`find`), up to 36,000 characters a read, in the same turn the file arrives or any later one
    (`core/doc-parts.ts`).
  - **Live:** a 300-page report with one fact on page 212 is answered in about 6 seconds from a search and one part, naming page 212.
    The journey `large-document.spec.ts` reads a 150-page PDF in the browser into 22 parts.
  - The note under attached files now says what is true: files are kept, sealed, with the conversation and never shown to anyone. It
    used to say they were dropped.
- **Side panel, 2026-11-29:** the Pantara AI work page's "Request a change" box moved into a right-hand **Changes** panel (the versions as a
  thread with the box at its foot). The Studio Dock docks on the right the full height and resizes. All three use one pattern
  (`agent/ui/SidePanel`, design/11).
- **Batch 2026-11-29 (from design/37):**
  - **Standard pieces:** those a project lacks (company set-up, legal and compliance, branding, website, accounts and payments,
    security) show greyed under its map, each with Add (an unposted brick, `studio.addBrick`) or "We have it" (24 Nov, 01:22:35).
  - **Template phases:** a template's jobs show in release phases. Phase 1, about 15 jobs, is open as the start; phases 2 and 3 are
    folded (26 Nov, 25:31). The plan keeps every job, so the count said is the count made.
  - **The rail's logo** folds the rail (24 Nov, 01:31:26). Home is the rail's first place.
- **A Pantara AI change that failed, 2026-11-29 (prod):** a remake of a research report failed after 143 s as "engine error".
  - **Cause:** the API refused the request, and the message was not logged. A research piece kept every page it read in full across up
    to 12 rounds, so a long one outgrew the request.
  - **Fix (`core/engine/work.ts`):** each page read is cut at 24,000 characters, and older rounds shrink once the research passes
    240,000. A refusal mid-research writes the piece once from what was read (`tool_choice: none`). The last round always writes the
    piece, and the API's refusal is logged.
  - **Page:** a failed change offers "Try this change again" (the ask put back in the box, priced first) and "Open version N". The
    Changes panel's box builds on the newest version that finished, so it is never "nothing to change" while version 1 stands.
- **Money (Plans "Data"):**
  - **History:** settled lists show the plan's history, 90 days on Free, 2 years on Operator, everything on House (0115), said under the
    list.
  - **Export:** House exports Money for its accounts at `/money/export` (Date, Amount, Payee, Description, Reference, plus currency and
    Pantara's fee).
- **Post many from a spreadsheet (House, Plans doc):** on Post a job, a CSV of up to 100 rows (title, description, field, price, currency,
  deadline, done) is read in the browser. Each row says "Ready" or what is wrong with it. The ready ones are posted one by one through
  `jobs.post`, so each meets every check, cap and fee, and the outcome of each comes back with a link (`jobs/bulk.ts`, 0115 `bulk_post`).
- **Capital, 2026-11-29 (Capital Tab):**
  - **Checked by Pantara:** raises carry the mark.
  - **Alerts:** "Tell me about new raises" saves a raise search, instant on Investor Pro and in a weekly digest on Investor. Saved searches
    on the Capital field now read Capital.
  - **Documents:** a raise carries its documents (pitch deck, financials, cap table, others; 0116). They are served only to the raiser
    and to checked investors whose plan reads the raise. The card says "Documents N of 3".
- **Capital, 2026-11-30:**
  - **Monthly report:** checked investors get a notice on the 1st (new raises, closed, ratings and recommends, the most recommended),
    over the raises their plan reads. Capital shows the same figures for the last 30 days.
  - **Pipeline (Investor Pro):** "Your pipeline" on a raise keeps a stage (watching, talking, diligence, backed, passed), a private note
    and a reminder day. `/capital/pipeline` shows the raises by stage, with a CSV export, and a reminder tells the person who set it once
    it comes due (0118). Investor keeps the watch list as saved raises. The raiser never sees any of it.

## Plain or operator answers (2026-11-29)

Client feedback in writing (2026-11-29): plain answers suit a newcomer and put off a power user, so `PLAIN_LINE` becomes a person's choice,
not a rule for everyone. `persons.studio_style` (0120) is `plain` (the default, so nothing changes for anyone who does not choose) or
`operator`. Settings → How the Studio answers you, "Operator answers" (`agent.setStyle`, the person's own; never a tool). On every turn
`runTurn` reads `styleOf(person)` and `systemFor` puts `OPERATOR_LINE` (dense and exact, the field's terms unexplained, figures and tables over
prose, still the answer first and one recommended choice) where `PLAIN_LINE` was. Tests: `agent/__tests__/style.test.ts`.

## One chat, on every page (Checklist 33, built 2026-12-17)

"The Studio, the project, each plan and the Market all use the same Pantara AI chat, with the same memory and look as the main chat,
including its usage meter. The owner can ask about whatever is on the screen. The chat knows what has already happened in the project. If
the website already exists, it offers to improve it, not build it again. 'Best quality' is on by default. One credit meter replaces asking
for credits on every message."

- **Already one chat.** The Studio, a project's column and the Dock are each `StudioChat` through `/api/studio/turn`, so they share the
  conversations, the business memory, the cards and the look. The Dock is told the page it is asked from (`screen`), and a project's
  conversation reads the project as it stands (`projectStateFor`: the venture brief, what was made and posted, every plan, checks, documents).
- **A door on every page.** "Ask Pantara AI" in the bar (`ui/AskPantara`), for one who may act for a company, opens the Dock about the page
  (the Market, a job, Money…). On the Studio and a project it goes to their own box (`#studio-box`). The bar's pills were taken out on
  2026-11-28 (owner); the checklist asks for the chat on every page, so this one door is back (DEVIATIONS).
- **Each plan.** The plan page names its own conversation (`data-dock-thread`, the thread the plan was cut in); the Dock opens on it with its
  turns and its meter (`dockStudioAction(threadId)`, read as the member may read it), so the plan's chat goes on where it left off. A plan
  cut with no conversation (a template picked by name) is still named: the Dock reads "About this plan" and starts a new chat about it.
- **One meter, credits in it.** The context ring shows in every chat from the first word, and its card ends with the credits
  (`creditsLine`): "1,240 credits left this month · a message costs 1 credit, nothing when it cannot answer" ("messages here are free" with
  the company's own key). The Studio page, the project and the Dock pass the balance; each turn's `done` carries the new one. No message asks
  for credits before it is sent; pieces, cuts and files still say their own price on their own button.
- **The website that exists.** `websiteOf` reads the business's website from the existing business's profile, else the first web address in
  the project's references, else the site the company's weekly check watches; `projectStateFor` opens with "The business's website already
  exists: …", and `PROJECT_STATE_LINE` tells the chat to offer to improve it, never to build a new one unless asked, and to cut a plan that
  says "improve the existing website".
- **Best quality** was already on by default (`persons.best_quality default true`, 0126; `bestSwitch` reads unset as on).
- Tests: `agent/__tests__/one-chat.test.tsx`.
