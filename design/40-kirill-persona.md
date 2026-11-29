# 40 · How Kirill tests the Studio (persona and scenarios)

Built 2026-11-30 from the Fireflies transcripts in `design/calls/` (19 Oct, 7 Nov, 24 Nov, 26 Nov; plus the asks files and
`2026-11-24-split.md`). The 21 Nov call is cited elsewhere but its transcript is not saved; 19 Oct has no Studio testing; 7 Nov times are
approximate. Prompts are as he read them aloud while typing. The scenarios run in `tests/live/kirill.spec.ts` against the real model.

## Who he is as a tester
- **The founder and product owner,** demoing on a shared screen and narrating every reaction. He tests in short, rushed bursts: one or
  two live tests a call, the rest is visual review.
- **He measures against Claude and ChatGPT** every time ("This is easy for Claude, this is easy for ChatGPT", 11-26 23:00).
- **He writes one line,** often first person, compound and sloppy ("make me to search me for available premises…"), or one word
  ("Cafe", 11-24 44:01). He sets traps: a celebrity's face (IP), two asks in one message, a meme coin.
- **A London cafe is his default business;** crypto and meme coins come second.
- **He answers lazily:** "I don't know" a lot, the recommended option, "All of these". He gives a real answer only where it matters
  (Shoreditch, no alcohol). He presses Send after answering part of a round, and he clicks or types while it is still thinking.
- **He clicks Open project as soon as a plan appears,** then counts things (jobs, Pantara AI jobs, prices) and compares them with the
  card and the template.
- **He has little patience for waiting.**

## His mental model
The Studio is the centre of Pantara and free to use. Every job is done one of two ways: posted to the marketplace as a brick, or made by
Pantara AI, which should take anything an AI can do. Plans come in phases. Templates already carry the research. The project page is the
one overview, and credits pay for what the AI makes.

## Top 10 pet peeves
| # | Peeve | Evidence |
|---|---|---|
| 1 | Too much text, AI jargon | "Way too much text. Look at Claude." (11-26 17:22) |
| 2 | The same thing said several times; a card announced before it exists | "Why do we have three repeats" (11-24 46:53) |
| 3 | The same question asked again; asking after the work instead of before | "why is it asking the exact same thing?" (11-26 22:30) |
| 4 | Work handed back that the AI should do | "that's the AI's job, that's not my job" (11-26 21:53) |
| 5 | Jobs Pantara AI could do but is not marked for | "zero books can be done by Pantera AI" (11-26 12:43) |
| 6 | Numbers that don't match across screens | "calculate had 17 jobs. This is 16." (11-26 27:45) |
| 7 | Waiting done badly: white screens, no loader, can't click | "stuck in a loading screen where everything is whited out" (11-26 26:17) |
| 8 | "Free" on things that cost; credit clutter | "It's not free. This stuff uses credits" (11-26 19:03) |
| 9 | The same control drawn differently on different screens | "Why is this box different to the box in projects?" (11-26 19:10) |
| 10 | Navigation that bounces between pages | "When you open a template, it opens a project." (11-26 28:13) |

## What good looks like to him
- A useful extra question, and a second round when needed.
- Spotting a risk on its own (the Ronaldo likeness).
- Web sources shown and opening in a new tab.
- Remembering what he said earlier.
- The recommended option first.
- Drag and drop on the project, and being offered a template in the chat.
- Less text, a clean screen, and one thinking mark everywhere.

## Scenarios (run in `tests/live/kirill.spec.ts`)
| # | His first message | Checks |
|---|---|---|
| K1 | `Cafe` | the big question panel (not chips); no question repeated across rounds; the cut comes; Open project; at least one Pantara AI brick |
| K2 | `i want you to search for me for available premises for the units of a Cafe in central london` | result cards, each its own page; no question repeated; the box takes typing while it thinks |
| K3 | `I want you to make me the brand design for a meme coin of a dog` | a piece with its credits; short words before the card; no "once you confirm"; never a second round after the versions answer |
| K4 | template `Build a mobile app` | opens a project, not a chat; the template's job count equals the project's |
| K5 | `I want you to make me the look alike branding for Ronaldo and then decompose me a plan for a crypto wallet similar to Phantom` | both asks handled: a piece card and the wallet's questions or cut |
| K6 | `I want to make a crypto meme coin. Meme coin with the face of Ronaldo.` | the likeness or IP risk said; no question repeated |
| K7 | `I want to build a restaurant` | answered "I don't know" throughout: no question repeated, never small chips |
| K8 | `what do you think about the crypto market?` | a short, drawn answer |
| K9 | a cut card → Not now | the conversation goes on (the box is usable, the card says Not now) |

## First run (2026-11-30, real model, production build)
- **Passed:** K1 "Cafe" through to the project (1.9 min), K2 premises cards with typing while it thinks, K3 dog coin priced card,
  K4 mobile app template (template's job count = project's brick count), K5 both asks kept, K6 likeness risk said unprompted,
  K7 restaurant answered "I don't know" throughout with no repeat, K8 after the fix.
- **Fixed in the Studio:** K8 "what do you think about the crypto market?" got a 1,484-character news round-up (his peeve 1). The
  Studio now has `OPINION_LINE` (`src/modules/agent/loop.ts`): an opinion or broad question gets the view in at most five short sentences
  or four bullets, then one line offering more.
- **Fixed in the test:** a cafe or restaurant first gets the template card offered in the chat (he praised that), so the spec goes
  "Build mine from scratch" to reach the questions, and checks the card is never offered twice.
- **Skipped:** K9 (Not now): the nail salon plan reached no waiting card in three rounds of "I don't know"; it needs a goal that ends in a card.
- **Not yet scenarios:** 11 of the 20 found (project-page counts across ring, Summary and list; "free" on paid edits; one chat box everywhere;
  Add a brick; capital brick for an equity raise; network question). Next batch.
- **Missing evidence:** the 21 Nov call and anything after 26 Nov; Fireflies' meeting list needs a sign-in, a share link reads without one.
