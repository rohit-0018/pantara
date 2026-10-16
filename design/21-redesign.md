# 21 · The friendliness pass (2026-10-17)

Rohit, after using the host: "currently you have made it worse than actual pantara … make it user friendly and awesome".
The client's prototype (https://pantara1.vercel.app, source in `legacy/`, screenshots in `.data/proto/*.png`) is the bar.
This pass keeps every act, query, rule and test; it changes what a person sees and how few steps it takes.

## What made ours worse (measured on the host, 2026-10-17)

- **Duplicated controls.** Market cards carried two "More moves" buttons each.
- **Filler text.** "typical price: too few settled jobs to say (0 so far)" sat on every card. Descriptions repeated the title. A sentence of explanation sat above every list.
- **Forms where the prototype has chips.** The Market filter was a row of native inputs, a raw `mm/dd/yyyy` box and an Apply button.
- **Everything at one volume.** Small grey text everywhere, so nothing leads. The prototype has one big figure, one bold title and one bright button per thing.
- **Dead ends.** An empty list named what was missing but offered no button to fix it.

## The rules (every screen)

1. **The first screenful answers three questions.** What is this place? What is waiting on me? What is the one thing to do?
   That one thing is the only filled brand button in view.
2. **Say a thing once.** No sentence repeats a heading, a title or a label beside it. If a value is unknown, leave the line out.
   Don't print "too few to say" on every card; say it once where the figure would be.
3. **One primary action per card.** Everything else goes behind a single quiet control ("More", or a ⋯ menu that is a `<details>`).
   A control never appears twice.
4. **The prototype's grammar,** from `src/ui/proto.tsx`:
   - rooms of one colour with 40px corners;
   - big figures with small units;
   - field colour as the card's left rule or header;
   - state marks in the eight-state palette;
   - `H` headings with a one-line claim.
5. **Filters are chips.** Lenses and states are links that apply at once. Rarely used inputs (price range, deadline) sit in one collapsible "More filters" `<details>`. No Apply button for chip choices.
6. **Empty states hand you the next step.** Each says, in one line, why it is empty and gives a button that fixes it (post a job, browse the market, complete your record…).
7. **Plain words.** Words a member would say ("You owe", "Waiting on you", "Paid"), not system words ("hold pending", "rail"). Keep the glossary in `modules/assistant/guide.ts` true: if a screen's words change, change its guide entry.
8. **Works at 390px with no sideways scroll.** It passes axe at WCAG 2 AA:
   - no text at reduced opacity;
   - white text only on a colour's deep shade, never on its solid;
   - `role="group"` around link clusters.
9. **No invented data.** Every figure comes from a query. Where the record is thin, say so once.

## Who owns what

| Owner | Screens and files |
|---|---|
| A | Market, saved, job cards (`src/ui/proto.tsx` JobCard only), `src/modules/jobs/ui/market/` |
| B | My Work, Inbox and rooms, Wire, Notifications |
| C | Money and invoices, Premium, Prices, Race |
| D | Record and history, Network, Directory and shortlist, Societies, Projects, pair pages (`/with`) |
| E | Post a job and edit, Studio, SEO, Settings, Join, Enter, Verify, Forgot, Welcome, Help |
| Lead | Frame (Shell, rail, ScreenNote), Home, Assistant, Operator screens, the job page |

Shared kit files (`src/ui/prim.tsx`, `src/ui/proto.tsx` apart from JobCard, `src/ui/Shell.tsx`, `RailNav.tsx`) belong to the lead.
An owner who needs a new piece makes it in their own `ui/` folder.

## What changed (2026-10-17 night, all gated: unit tests + 29 journeys + axe at 1280 and 390, deployed)

| Area | Before | After |
|---|---|---|
| Frame | two rows of chrome on every page; two doors to the assistant; Money behind "All" | one line (place · company · role); "What is this page?" opens the notes under the bar; one "Ask about this page"; Money is rail place 06 |
| Fields | grey fill, invisible on grey cards | white with a 3:1 border everywhere (`inputClass`) |
| Forms | a refused submit wiped every field (React's reset) | ActForm puts the values back after a refusal; passwords still clear; act replies wrap at 52ch so they never squeeze a grid row |
| Market | two "More moves" per card; filler per card; native filter row + Apply | one action + one More; price → title → code; chips that apply at once; rare filters folded; typical price said once |
| My Work | "0 overdue" hero; duplicated moves | the next move as the one button; bands; one primary per card |
| Inbox, Wire, Notifications | lists of rows | messenger list + chat room; one-line composer; grouped by day with categories |
| Money | 5,000px, net figure, waterfall | You owe (with Fund it) → the money's road (you owe → held → paid → in your bank) → lists; payouts, invoices and how-it-works in tabs |
| Job page | — | "Where the money is": five steps (promised → paid in → held → released → reached) with whose move it is |
| Record | score dial and system words | "How the score of N is made": one bar of the three sources, four part cards with what would raise each, the score.ts formula unchanged |
| Companies | text filters | chips; cards with delivered and score; Shortlist as the action; "How companies and jobs meet" |
| Post a job | one long form | four numbered steps with a live market card and the typical price |
| Studio, Settings, entry screens | long pages | plan by phase; settings in tabs (the tab follows `#section`); centred entry cards; verify is one big code box |
| Assistant | big box, long button | chat thread with "Where that came from"; one Ask button, the cost said once |
| Operator | six grey tiles; a money queue with invisible fields | a board (what waits on a person, the money's road with Your move, the job strip, every queue in a line, newest faults); the money queue as amount · who → whom · to do · form |

Also fixed on the way: the job crumb said "Edit a job"; the platform page showed a stored drill note with a database password (redacted on read now); the restore drill failed on pg_dump 17 vs Postgres 16; the USDC sample job was 1.5m, not 1,500; a foreign invoice link was shown to non-parties; the shortlist added currencies together; the assistant's matcher took one shared word for a match.

## Walkthroughs and verification (same night)

Two tester agents (a poster, and a newcomer or supplier) ran full journeys on a local production build. A third agent verified the fixes: 11 of 14 checks passed first time, and the rest are fixed in 40c8c22.

Fixed:
- **Money:** exact amounts under £10,000 (and `Money exact` for amounts someone sends); whose move after one tick; the pay line; no "Deliver it now" before funding; the release-versus-payout wording (design/08); USDC wording.
- **Forms:** values kept after a refusal, repeated fields restored by position, saved settings shown.
- **Newcomers:** the identity check named before Accept; "Do these first" on Home; score counted at email confirmation.
- **Frame:** a company switcher; "You work as" for individuals.
- **Wording:** "Taken" for the accepted state; one day count everywhere; schema refusals in words.

Known and left:
- Joining with an address that is already registered is still distinguishable from a new join. A new join is signed in at once and the other is not; making them identical would mean not signing anyone in until the code is confirmed. That is a product decision.
- The holder ticks twice: Mark delivered, then the tick. That is per SPEC (two ticks close a job).

Local lesson: `npm run journeys` rebuilds `.next`. Restart a `next start` server after every journey run, or its CSS chunks return 500.
