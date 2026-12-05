# 14 · Decisions (ADR log)

Format: context → decision → consequences. Status is `accepted` unless marked.

## ADR-001 · Rebuild the core in the same repo; port the surfaces; keep the prototype as reference

Context: 02 shows the inherited data layer blends a generated fixture with the database at
205 synchronous call sites, has no Postgres driver, no down-migrations, no tests, and two
posting paths; the SPEC's 142 "underneath" lines are almost all about that layer. The
visual system is accepted by the client (SCOPE Figures 5–9).
Decision: new `src/core` + `src/modules` + `src/ui` tree; `legacy/` holds the inherited
code (runnable, not deployed); each surface is ported onto the new core in the week SCOPE
names it. Same git repository, history kept via `git mv`.
Consequences: four weeks of build, not patching; the live link keeps serving the prototype
until week 2's journey works, then switches; nothing from `legacy/` is imported by `src/`
(lint rule).

## ADR-002 · Stack

Context: 03 §Stack. Alternatives considered: Drizzle (no down migrations; schema-as-code
fights SQL review), Prisma (same, plus a query engine we do not need), Supabase (auth/RLS
would duplicate the act contract), Auth.js (sessions as rows, device list, revoke-all and
2FA with recovery codes are all custom work under it), pg-boss/Inngest (fine, but a table
and `SKIP LOCKED` is the same guarantee with no new service; the signature is kept so either
can replace it).
Decision: Next.js 16 · Postgres 16 (Neon) · Kysely + `postgres` driver · SQL up/down
migrations with our runner · own auth · Postgres job queue + Vercel Cron · ports for mail,
storage, engine, rails, identity · Vitest + Playwright · pino.
Consequences: more hand-written SQL, all of it reviewed; every outside service is behind an
interface with a fake, so tests never call the network.

## ADR-003 · Motion+ (`motion-plus`) licence — DECIDED 2026-10-14: keep the shim

Context: 24 prototype components import the paid `@motionplus/core`; install fails
without `MOTION_TOKEN`. We wrote `vendor/motion-plus-shim` (11 exports on the free
`motion` package) so the prototype runs; the animations differ in detail (our ticker,
number spring, scramble, typewriter, carousel, cursor are simpler than Motion+'s).
Options: (a) buy a Motion+ licence (one-time, per developer; keeps the exact prototype
motion and the motion-reviewer tooling) and set `MOTION_TOKEN` in CI/Vercel; (b) keep the
shim and own the animations.
Decision (user, 2026-10-14): (b). `vendor/motion-plus-shim` is the dependency for both
`legacy/` and `src/ui`; we own the animations. `MOTION_TOKEN` is never needed in CI or
Vercel. The port list in 11 names the components affected.

## ADR-004 · Pantara never holds funds; rails are custodians; the ledger is a mirror

Context: 08 §Regulatory boundary; UK PSRs 2017 / EMRs 2011.
Decision: holds live inside Stripe Connect (fiat, neobank-funded) and a stablecoin route;
`manual` rail for operator-confirmed transfers; on-chain self-custody escrow is designed
for after the month.
Consequences: terms must state it; the client's Stripe platform account is a week-1
dependency; "crypto payments" in the month means USDC in via a provider, not a contract.

## ADR-005 · One act contract, one authorisation helper, visibility in SQL

Context: SPEC §Security · U1–U3, §How a record looks · U2, §Market · U1, §Search · U2.
Decision: `defineAct`, `may`, `visible` in `src/core`; grep tests enforce that no act skips
`may` and no DML exists outside acts; every list query applies the resolver's rules in
`WHERE`.
Consequences: a page can never decide visibility; new rules are table rows in `authz.ts`
with a test each.

## ADR-006 · Fields and door kinds are data

Context: SCOPE §09 "launch focus across industries"; SPEC §Societies · U1.
Decision: `fields`, `job_types`, `door_kinds`, `plans`, `credit_prices` are tables seeded
by `seed:system`; evaluators/hues are looked up by key.
Consequences: operators add rows; CSS hue variables are generated from `fields`.

## ADR-007 · The demonstration dataset is a named seed with a `demo` column

Context: SPEC §Platform · 1–3, 11–13.
Decision: no fixture import anywhere under `src/`; `seed:demo` writes rows with `demo=true`;
`DemoMark` renders on them; production never loads it.
Consequences: the prototype's generator is ported into `db/seed/demo/` as a script, not a
module.

## ADR-008 · Act tests run on real Postgres

Context: 13 A1 — PGlite is single-connection and cannot prove lock contention.
Decision: `tests/setup` creates a template database once per run and clones it per test
file (`CREATE DATABASE … TEMPLATE`), on Docker locally and the CI service container; PGlite
is used only for pure functions that take a `db` for convenience.
Consequences: Docker is a dev dependency; the test run takes seconds, not minutes.

## ADR-009 · Jobs are resumable steps

Context: 13 B3 — the cron handler has ~50 s.
Decision: a handler returns `{done: true}` or `{done: false, cursor}`; the runner
re-enqueues with the cursor; `max_attempts` counts errors only.

## ADR-010 · Later-stage areas are hidden, not deleted

Context: SCOPE §08.3; 13 D1.
Decision: the switcher keeps the group headings; later-stage places show "later stage"
and are not routable; DEVIATIONS lists them.

## ADR-011 · Sign-in with a provider through Arctic, on our own accounts

Context: the client's call of 2026-10-19 asked for free sign-up with Google, Outlook and the like, naming Clerk as an option.
Decision: add the `arctic` package (OAuth 2.0 clients for 50+ providers, no runtime dependencies beyond `@oslojs/*`) and keep accounts,
sessions, the second factor and every join rule our own. Google, Microsoft (work, school and personal) and LinkedIn first; Apple when an
iPhone app exists; Facebook not offered (a professional network, and Meta's review). Why not Clerk or another hosted service: it would
replace tested account code and keep users in sync with a second system, put personal data with a third party on a platform that holds money
and identity checks, and cost more as members grow; Arctic costs nothing at any size. How it works and what it refuses: design/07
§Sign-in with a provider.

**2026-10-23 · One rule for demonstration rows.** `core/settled.ts countsFor` / `countsForSql`: a real job counts in every figure; a demo
job counts only on a demo company's own figures (jobs it posted or holds), so a demo account's Home strip, Waiting on you and Money are its
own world. Market-wide figures (Home's four, the Market door, Prices, Welcome) are real only for everybody. Every place that draws demo
rows says how many are shown and not counted (`demoShown`, `demoShownLine`), and a "See all N" counts what it opens (the Market's own
`marketCount`, demo rows included). Money adds "Paid between you": agreed work with no hold, read from jobs, under the same rule.

## ADR-012 · My Work speaks the prototype's moves (2026-10-23)

Context: the pantara1 audit of /work. The holder's verb was "Mark delivered" / "Deliver it now" while the prototype says "Declare done";
a card's moves fired at once or sat behind "More"; nothing said what happens if a job is left alone.
Decision: the deliver act is "Declare done" everywhere (work card, job page, market card, situation line, guide). A work card shows its
moves as a row (Hand back · Hand on · Declare done; Confirm and Dispute once delivered; Edit · Offer directly · Withdraw · Take it back ·
Post it again for the poster); each opens an inline panel in plain words, and the form in it runs the same act. "If you do nothing" is
computed from the rules that run (jobs.expire for an open job; takeBackFrom and OVERDUE_GRACE_DAYS for a taken one), never a fixed
14 days as in the prototype. "Ask them to tick" opens the job room: there is no nudge act, so none is invented. The developer note
"Why there is no grouping by field or price" is gone. Keys: j/k, o, 1–9 (bands in drawn order), s, esc, ?.

## ADR-013 · A project reads by its order; a plan edits as a table

Context: pantara1 parity (2026-10-23). The project page listed jobs as cards with a "what blocks what" sentence and an ▲▼ + Save order list;
the Studio plan was a board of phase lanes with an Edit fold on each card.
Decision: the project page is order-led as in the prototype's block page: five figures from the rows (ready now, waiting, in hand, closed n of
m, worth and what of it is up front), "The order" drawn as a dependency graph (steps as columns, solid lines once what a job waited on has
closed), and "The steps" grouping jobs by depth (`modules/projects/steps.ts`), each saying what it frees and what it waits on. Reordering
moves rows in place and saves at once through the same `projects.reorder` act. A Studio plan shows the three ways it could be cut, the plan
drawn by step, and "The jobs" as one row each (title, kind, price, phase, waits on, Take it out); scope, checks, field and type fold under
the row. Phases stay a column, not lanes. "Put them in order" and "Take it out" are reshapes of the same save (`studio/reshape.ts`).

## ADR-014 · Home and the frame read like pantara1 (2026-10-23)

Context: pantara1 parity, round 3. Home's shelf "Waiting on you" held only the member's moves, so a member with one move saw one lone card;
the market line dropped to zero on a week that settled nothing; "Every job on Pantara" drew nothing at all with no real jobs; the phone's
top bar ran to two lines and its More sheet was a flat grid.
Decision: the shelf shows the moves first and then what is in play and waits on the other side (`workFigures().waiting`: accepted,
delivered or disputed, not this company's move, counted rows only), each card saying on whom. `Area` takes nulls: an empty week breaks the
line, and Home says the real low, the high and how many weeks settled nothing, as the prototype does. The state bar always draws, an empty
track at nought, with all nine states past a draft named (db 0002: the prototype's eight had no Withdrawn); the six the Market lists are
doors. On a phone the bar is one line (the lead-in and role give way, a long company name is cut, the two pills shrink to "?" and "Ask"),
and More opens the places grouped as Home's map groups them (modules/assistant/places.ts), then the account's doors. The bottom bar stays:
five places a thumb away beat the prototype's hamburger. Every member page ends with the prototype's foot: What we promise · Reach a person.

**2026-10-23 · The front door and the way in, to pantara1 (r3-front).** /welcome: "Get started" is the dark pill; the settled strip runs
edge to edge out through main's padding, repeated until one pass is wider than a screen so the loop has no gap (`modules/public/ui/
SettledStrip`); the field tiles lead with the money open and "N open" in figures, then the kinds of job (client call item 2); the dark
strip under them names the field you are now entering and, at its right, the biggest by money or what is on the table, and on the hiring
side the field with the most companies that finished work (`modules/public/door.ts entering`, which never says "more than any other field"
on a tie); the way a job travels sits in the prototype's peach room; the closing band is on the paper; the footer ends on the counts in
figures. The way in (`accounts/ui/EntryCard`): one column, display heading, pill fields, a back link where there is a step before.
/promises has a contents rail with each version's published date and the two ways out; /help is "Something is wrong" (no "we").

## ADR-015 · The Wire's tape is the Market's; its acts open in place

Context: pantara1 parity, round 3 (2026-10-23). pantara1's Wire has a tape of 90-day field medians against the 90 days before, a feed whose
reply, quote and offer open under the post, and a Notifications panel in its flank.
Decision: the Wire draws the Market's settled tape (`settledTape`, each price against its field's typical one where that exists, demo rows
marked) rather than a second, median tape: with too few real settled jobs a median tape would be empty everywhere today, and one tape
reads the same on both pages. On the list, reply, quote and offer open in place (`feed/ui/wire/Acts.tsx`), through the same acts and gates
as the post's own page. The flank lists the viewer's own Wire notices (post.replied, request.offer) for the company acting, from
`notifications.inbox` with a kinds filter. Settings keeps its full band and adds a slim one-line band, fixed at the top once the full one has
scrolled away (canvas board 2).

## ADR-016 · USDC is held by Pantara's own escrow contract on Arbitrum (2026-10-24)

Context: ADR-004 kept a self-custody contract for after the month and runs USDC as a manual rail (an operator confirms
each transfer by hash and sends releases, refunds and payouts by hand). Escrow.com was read as the fiat holder
(2026-10-24): it pays non-US sellers by international wire only and runs its own disputes, so Pantara's operator split
could not be carried out through it. For crypto users we chose an on-chain escrow on Arbitrum with Circle's native
USDC; the client is to confirm.
Decision: `contracts/PantaraEscrow.sol` (Foundry, apart from the Next app). One deal per hold, keyed by the hold id.
Money leaves only to that deal's payer, its payee or the fee treasury. Pantara's server key (the recorder) signs the
terms a payer may fund (EIP-712, so a deposit always matches its job) and starts the review clock at delivery; it cannot
move money. A Safe multisig (the arbiter) decides disputes, by dividing the deal between the two sides only, and rotates
the recorder. The payer confirms at any time; a delivered deal releases itself once its review period passes without a
dispute (14 days by default); the payee can hand the money back; the payer can take it back when nothing was delivered
by the deadline plus grace (27 S-2). Amounts are whole cents and the fee is feeFor()'s round half to even, so the ledger
mirror and the chain agree to the cent. A transfer USDC refuses (a frozen address) is kept as owed, to be withdrawn by
that address only. Not upgradeable; a new version is a new deployment for new holds.
Dependencies: OpenZeppelin Contracts 5.1.0 and forge-std 1.9.4 through soldeer (pinned in `contracts/soldeer.lock`),
used by the contract and its tests only; nothing is added to package.json.
Consequences: the `usdc` rail adapter, a chain watcher job and the wallet screens are still to build; an external audit
and a legal read of the arbiter's control (UK cryptoasset rules) come before any mainnet deployment.

Amended 2026-10-24 (v2, wired in). Pantara's flow decides on the server (release when both tick, refund on a hand-back,
the operator's split), so the server key became the agent: besides signing terms and recording delivery it may `settle`
a deal between its two fixed wallets and freeze it with `dispute`. It still cannot send money anywhere else; the arbiter
Safe replaces the agent and can settle in its place. Hand-on of a funded deal is refused, the payee's wallet being fixed.
The browser wallet and the server both use viem 2.57.4 (signing EIP-712 terms, reading receipts, the wallet's approve and
fund): one library for both sides, no wallet framework. Design/08 §The USDC escrow contract has the mapping.

## ADR-017 · Office files from the Studio: docx, exceljs, pptxgenjs (2026-11-26)

Context: the Studio as Claude hands back real Word, Excel and PowerPoint files, as Claude's web app does (client call 2026-11-24).
Decision: the model returns a small JSON spec and `core/engine/office.ts` renders it (pure, no network): docx 9.15.3 (MIT) for Word,
exceljs 4.4.0 (MIT) for Excel, live formulas and number formats, pptxgenjs 4.0.1 (MIT) for 16:9 decks; all plain JavaScript, no native
binaries. Each spec is zod with caps on every list and string. A formula must start with = and stay in its workbook (no [, |, \, URLs,
WEBSERVICE, HYPERLINK, CALL, REGISTER and the like) and use only allowlisted functions (`FORMULA_OK`); text starting = + - @ is stored as text.
Consequences: exceljs pulls archiver and unzipper (about 1,000 lockfile lines) and was last released 2023; its uuid advisory and
pptxgenjs's image-size advisory are on paths office.ts never calls (no uuid buffers, no images). Server-only: never import it from a client component.

## ADR-018 · Code runs in E2B's sandbox, behind our own tool (2026-11-27)

Context: the Studio as Claude (design/31 G1) needs to run the code its model writes: analyse a member's spreadsheet, do the sums,
draw charts, write real files. Prod reaches models through OpenRouter, where Anthropic's server-side code execution is not offered, and
a member may pick a model that is not Claude. Decision: our own `run_code` tool over `core/ports/sandbox.ts`, backed by E2B's code
interpreter (`@e2b/code-interpreter` 2.9.1, MIT): a Firecracker micro-VM per turn with Python and the data libraries, internet off
(`allowInternetAccess: false`), a 5-minute life, killed when the turn ends. Approved by the user 2026-11-27. Alternatives: Anthropic's
code execution tool (not through OpenRouter, Claude only), Pyodide in the server process (no isolation worth the name), our own
containers on Render (no nested virtualisation, and the isolation would be ours to get right). Consequences: a paid outside service
(E2B bills sandbox seconds, about $0.05 an hour for the default sandbox), `E2B_API_KEY` on the host, an operator switch to turn it
off; code and the member's attached files of that turn leave Pantara for E2B's VM and are gone when it dies.

## ADR-019 · The job cards' GIFs are shown from GIPHY, never copied here (2026-11-28)

Context: the client asked for popular GIFs, funny and mean, among the Premium card pictures (Kirill 2026-11-27, the user 2026-11-28:
"actual popular gifs"). They are scenes from films, shows and the internet that belong to their studios and people. Decision: link
eight of them from GIPHY's media host (`media.giphy.com`: GIPHY's MP4 of each, played as a video card is, over GIPHY's still), with
"Powered by GIPHY" in the picker; no file of them in this repository, and the CSP (src/proxy.ts) lets that host serve pictures and
video only. Alternatives: copying the GIFs into `public/` (hosting other people's work on Pantara's own server), emoji faces we may use
(rejected by the user: "I didn't ask for emojis"). Consequences: the cards depend on GIPHY staying up and keeping these ids; GIPHY's
terms do not let its GIFs be sold while card pictures are House's (a paid plan), which the client should settle before launch.
Update 2026-12-01: the picker no longer shows "Powered by GIPHY" (PR #46, a deliberate product decision recorded in
`src/modules/jobs/ui/card-bg/CREDITS.md`). GIPHY's terms ask for that credit where its GIFs are shown, so this widens the open terms
question above (design/OPEN-ASKS A8) rather than settling it.

- **2026-11-28 · The type check runs in the deploy script, not in Render's build.** Render's starter build machine ran out of memory in `next build`'s type check ("JavaScript heap out of memory … Failed to type check"). On Render (`RENDER=true`) `next.config.ts` skips it; `scripts/deploy-render.sh` runs the same full `tsc --noEmit` on the commit first and refuses to deploy on any error. Nothing reaches prod untyped.
| 2026-11-29 | `pdfjs-dist` (Mozilla pdf.js, Apache-2.0), browser only, loaded on demand | A PDF too large (over 4.5 MB) or too long (over 90 pages) to send to the model as a file is read in the member's browser and sent as its page-marked text, read by the model in parts (`core/doc-parts`). It runs in its own worker and loads only when such a PDF is picked; nothing on the server parses PDFs. | Server-side extraction (a parser on the web service, untrusted files parsed in our process); refusing large PDFs (the old limit). |

**2026-12-01 · lenis for the front door (user, Kirill: "a super smooth and clean 3D website").** `lenis` eases the page's scroll on /welcome
(public/ui/landing/LandingShell, off for reduced motion), and loads there alone. Every motion on the page is Motion, already in use, and
CSS 3D. A `three` WebGL mark was tried the same day and taken out with the redraw ("not clean"): the hero's film of the mark is plain
elements, and its zoom grows the mark's box so its edges stay sharp.
The opening room's ground is React Bits' Molten Metal (DavidHDev/react-bits, MIT with Commons Clause: free to use in a product, not to
resell as a component), copied into public/ui/landing/MoltenMetal with its shader kept and its settings fixed to Pantara's colours (the
user, 2026-12-01, after trying Neon Glyphs). It is code in the tree, not a package: plain WebGL2, drawn only while on screen, nothing
where WebGL2 is missing.

## ADR-020 · Website pieces stay script-free; their craft is a trusted CSS kit (2026-12-02)

Stored site html is served raw on Pantara's origin, so a script in a piece could run there. Decision (owner, 2026-12-02): pieces get the front
door's motion and depth as CSS (`core/engine/site-craft.ts`: scroll-driven animations, CSS 3D, keyframes), added after sanitising and never
through `cleanCss`; real Motion, Lenis and WebGL are built in the code workspace. No new dependency, no migration, `PREVIEW_CSP` unchanged.
Fonts: trusted `@font-face` rules carry Inter, Manrope, Fraunces and Bodoni Moda as `data:font/woff2` (`font-src data:` already allows it), added only
for the families a page names, two at most, never to a draft. They are the Latin subsets from Google Fonts in `core/engine/design-data/fonts/`, each under
the SIL Open Font License 1.1 (Inter: The Inter Project Authors, Rasmus Andersson); the licence allows embedding and redistribution with its notice
(`design-data/fonts/LICENSE.txt`, and this line). Not added: Bricolage Grotesque (87 KB) and Archivo (90 KB), over the page budget.

## ADR-021 · Photographs in website pieces: up to four a site, about $0.035 each (2026-12-02)

A website's photograph slots are made on `ENGINE_MODEL_IMAGE` (OpenRouter only) and embedded as data in the page, so it still loads nothing. Up to four a site,
about $0.035 each (about $0.14 a site at most), made together after the page is written. The cost is not billed to the member on top of the piece's credits
(logged per piece: `site photographs`); revisit with the credit prices if sites become common. A photograph that fails leaves a labelled panel, and the
member's next change sends the page back with its pictures as tokens, so a change never re-makes or loses them. No new dependency.

## ADR-022 · Website photographs come first from Openverse, public domain and CC0 only (2026-12-03)
Owner 2026-12-03. Each photograph slot first asks Openverse (`api.openverse.org`, no key) for a real photograph with `license=cc0,pdm`
and `mature=false`; anything else the API returns is dropped. It is fetched server-side (https only, 6 s, 350 KB cap, JPEG/PNG/WebP only)
and embedded as data like a generated one, so the page still loads nothing. No match falls back to the generated photograph (ADR-021),
then to the brand-colour plane. Each used photo's title, creator, licence and source go into a "Photo credits" line in the page footer
(not required for CC0/PDM, kept for honesty). GIPHY is excluded: its licence does not cover reuse on a member's site. Port
`src/core/ports/stock.ts`, `SITE_STOCK_PHOTOS=openverse|off`. No new dependency.
QA 2026-12-03 (a coffee site got corn on coals, a stranger's headshot and a salami board from keyword matches): a candidate must also name a word of the
business subject, every image host must resolve to public addresses only (DNS checked on each hop), and the cheap model looks at the photo
(`src/core/engine/photo-fit.ts`) and must answer yes to "does this show <the slot> for <the business>" before it is used; no key or a no means
the generated photograph instead.

## ADR-023 · Each website piece follows one style layer matched to its business (2026-12-03)
Owner 2026-12-03 ("we have design.md kind of selection files"; then: use getlayers.ai's layers). DESIGN.md (`google-labs-code/design.md`, Apache-2.0;
collection `VoltAgent/awesome-design-md`, MIT) is a plain-text design system an agent builds from; its collection describes real brands, so none is used.
getlayers.ai's terms license the OUTPUT for commercial use without credit but forbid copying, redistributing or extracting its prompts or library, and its
full prompts are paid, so nothing is vendored: `src/core/engine/design-refs.ts` holds ten short rule cards (type, colour, spacing, shape, imagery, motion,
components, a `ground` mood silk|fog|cells|none) written in our own words from the public layer pages, each credited "inspired by getlayers.ai/layer/<slug>",
and an index from business kind to close-fitting layers. `layerFor` picks among them by a hash of the company name, so two cafés need not look alike;
a site piece's brief carries the card after the venture brief, under the site craft, with the member's brand leading. No match adds nothing. No new dependency.

## ADR-024 · A new website gets one art-director pass before its photographs (2026-12-03)
Live Studio QA 2026-12-03: eight rounds of the same brief, each rated by a fresh independent reviewer, held at 6.5–7 of 10 once the kit's bugs
were fixed; what kept them there was the page's composition (half-empty rows, no photo band after the first screen, a thin footer,
section labels in two styles), which the model settles in one pass. A new site (not a member's change) is now sent back once with
`POLISH_ASK` (`site-craft.ts`, eight generic points), before photo slots are filled; the revision is kept only when it is a real page (at
least 60% of the first one's length, and it sanitises). Cost: one more site-model call (~1–2 min). `SITE_POLISH=on|off` (default on).

## ADR-025 · Studio websites' animated grounds: silk, and Vanta.js Fog and Cells (2026-12-03)
Owner 2026-12-03: every Studio site showed the same silk ground although each style card (ADR-023) names one. The runtime now draws the card's
ground: silk (as before), Fog or Cells, or none. Fog and Cells are ported from Vanta.js 0.5.24 (Teng Bao, MIT, which allows use in sold
products); their copyright and permission notice travel inside the runtime, whose size cap rises from 40 KB to 44 KB to hold it, and a copy
sits at `src/core/engine/site-runtime/VANTA-LICENSE.md`. They are fragment shaders only (no three.js), drawn in the brand's colour ramp,
with the same still frame under reduced motion and the same switch-off on a slow GPU as silk. React Bits backgrounds were not used for member
sites: their licence (MIT + Commons Clause) forbids redistributing the components or a ported version. Vanta's Clouds was left out
(about 115 raymarch steps a pixel, and an original whose licence could not be confirmed). The page carries `k-ground-<name>` (`withGround`).


## ADR-026 · A website's brief carries a page plan built from the kit's section layouts (2026-12-03)
Owner 2026-12-03: reviewers kept marking down the same composition faults (half-empty rows, cards of different heights, misaligned price lists,
uneven section spacing, thin footers), which a prompt can ask for but only CSS can guarantee. The kit gains a section frame (`k-sec`), one section
header (`k-head`) and seven layouts besides the existing photo hero (`k-film k-photo`): hero bleed (`k-hero`, words on a solid room scrim, under the
photo on a phone), photo band (`k-shot k-bleed`), feature split (`k-split`, `k-flip`, `k-even`; two children by construction), product cards
(`k-cards`, a subgrid so titles, prices and buttons share rows; a flex column where subgrid is missing), price list (`k-list`), facts strip
(`k-facts`) and footer (`k-foot`). All are our own CSS: Relume, Tailwind Plus, Aceternity and template marketplaces forbid use in a site builder,
and the MIT block libraries are React/Tailwind, so nothing is vendored. `src/core/engine/site-layouts.ts` `planFor` picks one recipe by business kind
(food, shop, service, rooms, firm, default) and its variants (hero, split side and ratio, card count and style, photo ratios) by a hash of the
company name, so a remake keeps its plan and two cafés differ; the plan (≤ 1,850 chars, at most 8 photo slots) goes in the site brief beside the
style layer, and SITE_CRAFT's Layout recipes shrink to one line pointing at it. The list's sticky aside photo and the other seven researched
layouts (mosaic, steps, offer band, visit, FAQ wrapper) wait for one round of reviewer scores. No new dependency.

## ADR-027 · A new website is checked from its own screenshots, and fixed by edits (2026-12-03)
The blind art-director pass (ADR-024) rewrites the page before its photographs, so it never sees the finished site. A port,
`core/ports/shot.ts`, renders raw HTML (fonts and photos are data, so no public URL) to PNG tiles at 1440 and 390 under reduced motion and
`SITE_KIT_STILL` (no WebGL, no GPU); `SITE_SHOTS=off|local|cloudflare|service`, default off. `local` uses this machine's Playwright, loaded at run
time only (a devDependency; the production build never imports it); tests use a fake (`setShotsForTests`). `SITE_POLISH` gains `vision`: with a
port, the critique and an edit-based fix (`site-critique.ts`) run on the finished page in place of the blind pass, in one metered call; `on`
stays the blind pass. First local run (Clay & Tide, Sonnet 5.5 both calls): shots 3.0 s, critique 11.0 s, edits 4.5 s, re-check ~2 s, about
27k input and 1k output tokens (~$0.06); the blind pass took 32–65 s on the same days. `POLISH_ASK` drops the four points the section layouts
now guarantee (ADR-026). No new dependency.
**Open for Rohit: where the browser runs in production.** Chromium does not fit the 512 MB web service. (1) Cloudflare Browser Rendering:
Workers Paid $5/mo with 10 browser-hours (~6,000 sites), then $0.09/h; accepts raw HTML; sends members' unpublished pages to Cloudflare, so it
needs a privacy line and a DPA. (2) A Render private service with the Playwright Docker image: 1 CPU / 2 GB, $25/mo; nothing leaves our
infrastructure, one more service to run. Until one is chosen and built (`cloudflare` and `service` give no port yet, so the blind pass runs),
production keeps `SITE_POLISH=on`.

## ADR-028 · Each Studio website has one main scroll moment mid-page, in CSS scroll timelines (2026-12-03)
Owner 2026-12-03: sites read as "not immersive beyond the hero" because the prompt called every piece after the first screen optional. SITE_CRAFT
now asks for ONE main scroll moment mid-page (k-pin, a gallery, a parallax band or a reveal) and at most one smaller one (k-room, k-stack, k-fill).
The kit gains three pieces in pure CSS (`animation-timeline` on named view timelines, inside the reduced-motion guard and `@supports
(animation-timeline:view())`; transform and clip-path only): `k-gallery`, a row of photos pinned and slid sideways by the scroll on screens 768px
and wider, otherwise (phones, reduced motion, no scroll timelines, drafts) a swipe row with snap points; `k-parallax` on the photo band, its photo
drifting slower than the page; `k-reveal` on one product photo, opening from an inset rounded frame. Chrome 115+ and Safari 26 move; older engines
get the finished still. The page plan names the moment per recipe, varied by the company-name seed: food and rooms a gallery or parallax band (the
food band moves after the cards so it sits mid-page), service a parallax band or gallery, shop a reveal or parallax band, firm a pinned story, the
default a reveal; a gallery takes the band's place with 3 photo slots, so no recipe passes 8. The runtime gains no moment code (0 bytes of motion);
it treats the bleed hero (`k-hero`) as a first screen for the bar's colour, the leaving drift of its words and the line rise, and leaves the
moments' photos out of its own scale-in. The WebGL ground stays off `k-hero`: its photograph fills the screen, so the ground would cost a context
and be hidden, or streak over the photo. GSAP was not used: its licence bars no-code animation builders. No new dependency.

## ADR-029 · Studio websites take the landing's pieces, and a business's pieces live in its project (2026-12-04)
Client 2026-12-04: the top bar after a website is made was "very boring" and there were "so many pages". The site kit gains the landing's
marked word, meter, rolling figure (the runtime rolls a k-odo and every k-facts figure from the written number, then puts the text back,
so a still page reads it; live E2E: the model kept its own facts row), plan card, a fourth
button hover, and a bar whose link underline draws in, keeps the section on screen and steps aside going down; the craft prompt names
them in one line (its budget 14,000 → 14,200 characters). A made piece in a project opens in the project; its own page redirects there.
The recipes and their sources are kept in a local skill (pantara-landing-kit), not in the repo.
Client 2026-12-04: React Bits' StarBorder, GlareHover, Magnet, ClickSpark, SpecularButton and BorderGlow are ported into the runtime as six more presses (a brand's ghosts take a second, different one), and its SplitText opens every page on the room; their MIT + Commons Clause notice ships in the runtime.
2026-12-05: each brand's coloured bands and footer take a curved, dipped, tilted or waved top edge (a mask, picked at serve, never straight);
separators written between links are dropped at serve; a brief with no contact gets example details (`.example` email, fictional phone, the
town alone), never "coming soon" (client 2026-12-05).

## ADR-030 · Twenty-one style layers matched to a business, and five more kit pieces (2026-12-05)
Owner 2026-12-05: the sites must look unique to each business. From the owner's style and motion references (2026-12-05), written in our
own words and code, `design-refs.ts` gains eleven layers: Folio (editorial, type-led: law, consultancies, publishers), Slab (neo-brutal with
curved corners: creative studios, streetwear, events), Plump (clay: kids, pets, parties), Bento (software, apps), Raster (Swiss: architects,
design studios), Carnival (maximal in one hue: festivals, street food, events), Noir (dark cinematic: hotels, bars, film, music), Hearth
(crafted: heritage, makers, craft drinks), Ledger (data-dense: finance, analytics, B2B), Hush (soft raised surfaces that keep a visible
3:1 edge on every control: wellness, spas, calm home brands) and Prism (two or three frosted panels over a photograph or the moving ground,
a solid fallback under reduced transparency: tech, events, nightlife, music). The index lists serious kinds first, so a law, finance or
health brief never reaches Carnival, Plump, Slab, Prism or Hush; a brief no kind fits picks among the calm layers only (never Carnival, Plump, Slab, Prism or Hush); the company name seeds the
pick, so two cafés differ and a remake keeps its layer. Left out: plain neumorphism (contrast fails WCAG), plain glass and visionOS spatial.
The kit gains k-rail (3 to 6 real steps sliding sideways on vertical scroll, a swipe row otherwise), k-spot (pointer-lit card edges; a still
edge on touch; the one runtime addition), k-flip (a checkbox card turned by hover, focus or tap, backface hidden), k-mesh (a CSS drift of the
hue's shades for light sites; the runtime then draws no WebGL ground) and k-orbit (a cycle of 4 to 8 points on a slow ring, a list on a
phone); the phone menu already opened from a circle. Each has a still in SITE_KIT_STILL and moves only with no reduced-motion preference.
The craft prompt's budget rises to 16,000 characters and the runtime's cap to 73 KB. No new dependency.

## ADR-031 · The side panel's Doc editor is Tiptap, loaded on Edit (2026-12-05)
Owner 2026-12-05: a member edits a Doc Pantara saved without asking the AI. `@tiptap/react`, `@tiptap/starter-kit`, `@tiptap/pm` (MIT,
ProseMirror underneath): toolbar commands, active states, undo history and the B/I/Z keys come built in, and its JSON maps one to one onto
Docs paragraphs, headings, lists and bold/italic runs. Smaller choices (contentEditable with execCommand, deprecated and uneven across
browsers; Lexical, no smaller once lists and history are added) cost more code for the same thing. It is a `next/dynamic` chunk of
`agent/ui/DocEditor`, fetched only when Edit is pressed, so the Studio's bundle does not grow.
