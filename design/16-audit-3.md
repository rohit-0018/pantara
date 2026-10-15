# Third adversarial SPEC audit (2026-10-15) — findings and what was done

A fresh agent read the sections the first two audits left thin (the work list, a job, posting,
two companies, finding a company, messages, notifications and search, settings, administration,
every screen, premium, prices, SEO), citing file:line for each requirement and trying to break it
(wrong actor, wrong state, foreign id, viewer, double submit, empty record). What it verified as
met is in its report; what it found is below with its state.

## MUST — done the same day, each with a test (see TRACE "third audit")

1. Deadlines parsed in the server's zone → `wallToInstant`/`instantToWall` in `core/when.ts`,
   `deadlineIn` in `modules/jobs/form.ts` used by every action that writes a deadline; the edit
   page shows it in the member's zone.
2. A hand-on could give a job to a company with no passed identity check → `modules/jobs/hold-gate.ts`
   `whyCannotHold`, judged at decision time.
3. One party could open the shared pair page alone → migration 0013: `pair_access.a_opens/b_opens`,
   the page opens as far as both allow; `stricter()` in `modules/pairs/queries.ts`.
4. A counter-offer skipped the room check and was accepted without judging the offerer again →
   room check in `counterOffer`, `whyCannotHold` in `decideCounterOffer`.
5. A direct offer on a room-only job pointed the invitee at a job it could not open → refused
   unless the invitee is in the room (`not-in-room`).
6. Accept drawn for members the act would refuse → `acceptGateFor` in `modules/jobs/queries.ts`,
   the controls take `acceptGate` and print the reason instead.

## SHOULD — state

| # | Finding | State |
|---|---|---|
| 1 | `jobs.post` accepted any `projectId` | done: refused unless the project is the poster's |
| 2 | removals said "Removed" regardless | done: template, shortlist, view, alert say what happened; a foreign draft id is refused |
| 3 | job history named offerers and invitees to third readers | done: those events show only to the parties, the actor and operators |
| 4 | a released held message arrived silently | done: migration 0014 `messages.delivered_at`; unread compares on it |
| 5 | pair figures mixed currencies | done: largest per currency, concentration per currency (highest share) |
| 6 | loading states missing on twelve list routes | partly: `loading.tsx` on the routes without a not-found child (requests, posting, shortlist, saved and the earlier ones). A loading boundary streams the page, and a `notFound()` beneath it then arrives with status 200; so inbox, projects, societies, wire, money, studio, assistant and the member root keep no loading state (found by tester round four) |
| 7 | security notifications cannot be switched off, undocumented | done: DEVIATIONS row |
| 8 | SEO fetch followed redirects without re-checking the host | done: hops followed by hand, each judged; loops stop |
| 9 | deletion sentence did not name what is kept | done |
| 10 | privacy setting showed no effect | done: the count of messages held under the rule |
| 11 | counter-offer not re-judged at acceptance | done (MUST 4) |
| 12 | a malformed draft body crashed the posting page | done: `safeValues` |
| 13 | expiry left invitations and offers open | done |
| 14 | search `?kind=` unvalidated | done |
| 15 | work rows link to the record, not the pair page | met as specified ("or"); left |
| 16 | export is person-scoped and the sentence did not say so | done: sentence |
