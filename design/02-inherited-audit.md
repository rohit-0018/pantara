# 02 · The inherited code, as it actually is

Everything here was verified on 2026-10-13 by (a) reading `legacy/` (the bundle at commit
`6ad7fff`, 792 commits, 2026-09-12 → 2026-09-25, 1,342 files, no remote ever), (b) the
previous team's own audit `legacy/audit/PANTARA_AUDIT.md` (2026-10-06), and (c) running the
app locally and driving it as a brand-new member. Where a claim is from (c) it says
"driven".

## Headline

A 72,709-line Next.js 16 / React 19 / TypeScript front end (43.7k code, ~25k comment
lines of round-by-round rhetoric) with a real but partial backend on **PGlite**, an
in-process WASM Postgres stored in a folder. It renders beautifully. It is built on a
13,808-row generated fixture with its clock pinned to 2026-09-12 (`legacy:src/lib/taxonomy.ts`),
and **the fixture and the database are merged in memory** on every request
(`legacy:src/lib/db/overlay.ts`, `hydrate*()` in `members.ts`, `jobs.ts`, `projects.ts`,
`settled.ts`, `societies.ts`, `standing.ts`). 32 of 44 pages import the generator.

The previous team's manifest says "287 of 292 objectives built". Their own definition of
"built" is "renders real rows at real volume" (`legacy:src/lib/manifest.ts`), i.e. it
renders, not that it writes. Their audit (§5.21) says the same.

## What we can rely on (keep or port)

| Thing | Evidence | Decision |
|-------|----------|----------|
| The visual system: colour as rooms, radii grammar, three faces, no shadows, drawn figures | `legacy/DESIGN.md`, `legacy/SYSTEM-9.md`, `legacy:src/app/globals.css` (5,327 lines), `legacy:src/lib/palette.ts`, `legacy:src/components/draw.tsx` (717), `prim.tsx` (477), `Room.tsx`, `Shell.tsx`, `Nav.tsx`, `Switcher.tsx` | Port into `src/ui/` (see 11). The client has seen and accepted this look. |
| Motion tokens | `legacy/motion.theme.ts` | Port as-is. |
| Copy voice | `legacy/VOICE.md` | Keep the rules. |
| The 12-field taxonomy and 44 registry job types | `legacy:src/lib/taxonomy.ts` | Becomes seed data for the `fields` and `job_types` tables. |
| Standing maths (Beta(2,2) posterior, 1/k repeat-counterparty weight) | `legacy:src/lib/standing.ts` | Port the function with unit tests. |
| Trust score shape (identity 20 + profile 30 + delivery 50 + paying 25, clamp 100, start at 0) | `legacy:src/lib/trust.ts`, founder ruling in `legacy/BRIEF-28.md` | Port; make `paying` real once money moves (08). |
| Password hashing, code hashing, same-answer sign-in | `legacy:src/lib/db/secret.ts` (scrypt, 16-byte salt, 64-byte key, timingSafeEqual), `credentials.ts:42` dummy-hash compare | Port the primitives. |
| Race boards (height/breadth/flow/chain), earned faces at 75/125/200 | `legacy:src/lib/race.ts` | Port the ranking functions onto real queries. |
| Premium tiers, caps, credit prices | `legacy:src/lib/pricing.ts`, `places.ts` | Port the constants as a `plans` table + `credit_prices`. |
| SEO & GEO surface and vocabulary | `legacy:src/app/seo`, `src/lib/geo/` | Port the surface; the data behind it is hardcoded (`geo/observe.ts`, 605 lines) and must be replaced by a real scan (09). |

## What cannot be kept (why the data layer is rebuilt)

| Fact | Evidence | Consequence under the SPEC |
|------|----------|----------------------------|
| Fixture and DB rows are blended in memory; 205 synchronous call sites read fixture maps | `legacy:src/lib/db/members.ts:3-36` explains it | SPEC §The platform underneath · 1, 2, 3 ("no generated data … loads as a separate, named step — never as a fallback inside a query … labelled as a demonstration") cannot be met by patching. |
| `PANTARA_DATABASE_URL` is not Postgres; it is an HTTP server (`scripts/store.mjs`) with no auth that runs any SQL it is sent and serves a gzip of the whole DB at `/copy` | `legacy:src/lib/db/pg.ts:128-204`, `legacy/scripts/store.mjs:162-196`; no `pg`/`postgres` driver in `package.json` | No production path exists. |
| No down-migrations, migrations run at boot inside the web process | `legacy:src/lib/db/pg.ts:229-250`; no rollback files | SPEC §Platform · 4 "forwards and backwards, repeatably" unmet. |
| No test framework; ~143 node scripts (87 Playwright walks) with their own chain already red (`walk` rule 11 red since round 27, `loop` red 18/219) | `legacy/package.json`, `legacy/FOUND-NOT-FIXED.md` | SPEC §Platform · 8 "test suite covering every act … blocks a broken deploy" unmet. |
| Job labels minted with `max(label)+7` in two places | `legacy:src/server/acts/postBrick.ts:93-117`, `agreeCut.ts:87,109-124` | Two concurrent posts collide; SPEC §Studio · U1 "one posting act … no second path" unmet. |
| Role checks are inline SQL per act; no shared authorisation helper; writes also happen outside acts | `legacy:src/server/acts/_shape.ts` (verified-email only), writes in `lib/db/session.ts:118,151`, `limit.ts:96`, `reset.ts:71-142`, `instrumentation.ts:54` | SPEC §Security · U1 "one authorisation helper that every act calls, and no act that skips it" unmet. |
| `/api/verify` has no rate limit; limiter fails open on DB error; source is first `X-Forwarded-For` (spoofable); session tokens stored in plain text; cookie never sets `secure` | `legacy:src/lib/db/limit.ts:120-136`, `session.ts:117`, `api/join/route.ts:47` | 6-digit code brute-forceable inside its 10-minute window. |
| Tier gates read the fixture; no real account can ever be Operator/House; `?preview=1` bypasses gates on `/clerk`, `/seo`, `/flows`, `/life` | `legacy:src/lib/house.ts:849-860`; audit §6.3 | SPEC §Security · 2 "no query parameter … opens a paid or private page" unmet; Premium cannot be purchased. |
| The Analyst's "Post the block" is a mock that sets React state and prints "They are in the Market now" | `legacy:src/components/AnalystChat.tsx:307`; audit §6.2a | SPEC §What every screen owes · 6 "never print a confirmation for something it did not write" violated. |
| Reprice history fabricated from `hash(code)` | `legacy:src/lib/market.ts` `repriceOf`/`changesOf`; audit §6.4a | — |
| 23 no-op controls (Workroom accept/decline, Society admit/refuse, Trust "File it", "Hand it on", "Book a call", "Cut a job from this", "Ask for an introduction", …) | audit §2.5 | — |
| Nothing can reach `settled` or `expired`; no scheduler; no hold is written on posting; no fee; payouts stop at `asked` | audit §5.2, §5.8 | Money area starts from the ledger design, not from this. |
| Not present at all: vouches, seats/roles, sessions list, 2FA, settings page, search, notification preferences/digest, saved searches, shortlists, counter-offers, job questions thread, job history events, templates/drafts for posting, project membership, moderation queue, admin audit log, account export/deletion jobs, invoices, KYC, crypto, neobank | audit §5.15 and a route/act inventory of `legacy/src` | Roughly 60% of the SPEC's "underneath" lines have no code behind them. |

## Driven on local, 2026-10-13 (fresh account, no fixture persona)

1. `POST /api/join` with handle `testco1` → member + credentials + session written, code logged
   (no mail provider). Real. ✔
2. `POST /api/verify` with the code → `{"verified":true}`. Real. ✔
3. Sign in at `/enter` → home renders for `@testco1` — **showing the fixture's figures
   ("£62.9m settled and paid", "60 people with a record", "807 confirmed working
   relationships") to a real member with an empty record.** SPEC §Signed out · U4 and
   §Platform · 3 violated on the first screen a real member sees.
4. `/make` (the Studio): typed an objective, pressed "Cut it into jobs" → **page crash**
   ("Something on this page failed"). Server log:
   `TypeError: Cannot read properties of undefined (reading 'filter') at MakeDesk (src/components/MakeDesk.tsx:311:22)`.
   Reproduced with an objective that matches a template and with one that does not.
   Cause: `pick`/`rows` state is initialised from the first (empty) render
   (`MakeDesk.tsx:181-182`) and is not re-keyed when the server returns the cut, so
   `rows[pick]` is undefined. **The Studio does not work for a real member.** Week-2
   deliverable per SCOPE p7.
5. The live Vercel deployment auto-signs everyone in as the fixture persona "ines"
   (`legacy:src/lib/db/session.ts:102-111` falls back to `ME = "ines"`), has no database,
   and 404s on `/studio`, `/settings`, `/login`, `/admin`. It is a different build from the
   bundle: it shows "20 places / 276 objectives" where `RUN.md` says 17 / 224 and the bundle
   says 22 / 292.
6. `/welcome` on the live site renders as a 60px-wide column (layout broken at 1400px
   width). Locally the same page renders correctly, so this is a deployment-specific fault
   on the live build.

## Dependencies and licensing

- `motion-plus` (`@motionplus/core@2.12.0`) is a **paid Motion+ licence** pulled from
  `https://api.motion.dev/npm/` with `MOTION_TOKEN` (`legacy/.npmrc`). Without the token
  `npm install` fails with HTTP 400. 24 components import it. To run locally we wrote an
  open shim on the free `motion` package (`vendor/motion-plus-shim`, 11 exports). Decision
  pending: buy the licence (one-time, keeps the exact animations) or keep the shim and own
  the animations. ADR-003.
- `.claude/` in the legacy tree carries hooks that enforce the previous developer's
  BRIEF/ROUND workflow (`stop-guard.sh` blocks ending a turn while a brief has open lines).
  Not adopted. The design/motion skills are reusable and are kept under `legacy/.claude/skills`.
- No SDK for mail, LLM, payments, KYC, storage or analytics is installed. Each integration
  is a raw `fetch` with a bearer token and none is configured.

## Verdict

Keep the visual system, the vocabulary, the maths, and the three prototype-only areas'
behaviour as reference. Rebuild the core (data, acts, auth, jobs, notifications, search)
from the SPEC's "underneath" lines, in the same repo, and port each surface onto it. The
reasoning and the alternatives considered are in `03-architecture.md` and ADR-001.
