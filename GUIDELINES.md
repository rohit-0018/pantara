# GUIDELINES — how code is written in this repository

Binding for every change, by a person or by an AI. The design behind these rules is in
`design/`; read `design/00-README.md` first. When a rule here and the design disagree, fix
the design in the same change and say so in `design/14-decisions.md`.

## 1. Where things go

- `src/app` — routes only. A page fetches through a module's `queries.ts` and renders
  `src/ui` components. No business logic, no SQL, no `process.env`.
- `src/core` — the kernel. Nothing in `core` imports from `modules` or `app`.
- `src/modules/<name>` — one bounded area. `schema.ts` (zod), `queries.ts` (reads),
  `acts/<verb>.ts` (writes), `events.ts`, `notify.ts`, `jobs.ts`, `ui/`, `__tests__/`.
  A module never imports another module, with one named exception: the *aggregator*
  modules `studio`, `assistant`, `search` and `seo` compose other modules' queries and
  the job writer (`writeJob`, `createProject`) because that is their whole job; nothing
  imports them back. Every other cross-module behaviour is an event handler in the
  listening module (`events.ts`) or a `core` service.
- `src/ui` — the design system. Imports only `core/tokens` and React/motion.
- `legacy/` — the prototype. Never imported by `src/`. Read it for reference; copy with
  care; strip its comments.
- `db/migrations` — `NNNN_name.up.sql` + `NNNN_name.down.sql`, always both.
- `design/` — kept current in the same PR as the code it describes.

## 2. Writing data

- Every member-initiated write is an act: `defineAct({ name, input, requires, rate?, run })` in
  `modules/<x>/acts/`. No `insertInto/updateTable/deleteFrom` anywhere else (a test greps),
  with three documented exceptions: `src/core`; a module's `jobs.ts` (background handlers,
  registered through `core/jobs`, idempotent, never called from a request); and a module's
  `events.ts` (in-transaction listeners registered through `core/events`, which is how one
  module reacts to another without importing it — e.g. money reacting to `job.confirmed`).
- Inside `run`: `may(actor, action, subject)` before the first write, always, even when the
  rule is "anyone signed in" (`may` has a rule for that too). Lock the row you are about to
  move (`forUpdate()`), re-check its state, then write.
- Write the event with `emit()` in the same transaction. The event name is the act name in
  past tense (`jobs.accept` → `job.accepted`).
- Return `did("<what happened, to somebody>", { href? , shows? })` or
  `refused("<what is missing and what would change it>", code)`. Never throw for a refusal.
  Never return a sentence about something you did not write.
- Acts that money or posting flow through accept `opId` and are idempotent on it.
- Public codes come from `core/ids.ts` (`sequences` locked). Never `max()+1`.

## 3. Reading data

- Every read lives in `queries.ts`, returns plain typed rows, and takes the `viewer` when
  visibility applies. Visibility goes in `WHERE`, from `core/visibility.ts` rules. A
  component never filters for permission.
- Lists page by cursor; never `SELECT *` without a limit on a user-facing path.
- A figure is `{ value, n, thin, source }`. Render it with `<Figure>`; never a bare number
  from an aggregate.
- No fixture, mock, or generated value in any query. The only demo data is the `demo`
  column.

## 4. Security

- `process.env` is read only in `src/core/env.ts`.
- Secrets, tokens, stacks never reach the client: error pages render fault codes.
- Every text input has a zod `max()`; every file has a size ceiling and a sniffed MIME.
- Rate limits fail closed.
- Public routes are listed once in `core/public-routes.ts`.
- Operator surfaces live under `app/(operator)/ops` and return 404 to non-operators.

## 5. Tests (a change without them is not done)

- Every act: a test for what it writes and one for each refusal. Tag the spec line:
  `// @spec §A job · U2`.
- Every query with visibility: a test with an outsider, a member and a counterparty.
- Anything concurrent (accept, confirm, sequences, last-owner): a parallel test on real
  Postgres.
- Every route: renders on an empty database with an `EmptyState`.
- Journeys: `tests/journeys` — the week's walkthrough is a Playwright spec that passes
  before the walkthrough (`npm run journeys`: production build on :3100, fresh database).
  Assert on what the next render shows (a pill, a list, a URL), not on the act's sentence:
  `ActForm` refreshes the route after a success, and a form that is no longer warranted
  disappears with its message.
- Fakes, not mocks, for ports: `FakeMailer` records; `FakeRail` moves state; tests never
  touch the network.

## 6. UI

- Follow `design/11-ui-system.md`: rooms, radii, three faces, no shadows, drawn figures,
  motion tokens, VOICE.
- Every screen: empty, loading, error states; keyboard reachable; `aria-live` for act
  results; phone layout at 390px.
- Controls render only when `may()` allows; otherwise `<WhyNot>` prints the reason.
- Copy is written to a person and cut by a third. No "we". No jargon the client has not
  used. State labels are nouns.

## 7. Code style

- TypeScript strict; no `any`; no `as unknown as`; no `@ts-ignore`.
- Small files: an act is one file; a page is under 200 lines; a component under 300.
- Comments say *why*, in one or two lines. No narrative, no round numbers, no markers.
  Delete a comment that restates the code.
- Names: acts `module.verb`, events `noun.past`, tables plural snake_case, columns
  snake_case, TS camelCase, components PascalCase, files kebab-case except components.
- Money is `bigint` minor units + currency; time is `timestamptz`; ids are uuidv7.
- No new dependency without a line in `design/14-decisions.md` saying why.

## 8. Process

- Branch per module or fix; PR with: what, why, which spec lines, tests added, design
  files touched. CI green before merge.
- Migrations: new file pair, `npm run migrate verify` locally, types regenerated and
  committed.
- A deviation from SPEC/SCOPE/prototype gets a row in `design/DEVIATIONS.md` in the same
  PR.
- Say what you verified and how. Never claim "works" without the test name or the
  command and its output.
