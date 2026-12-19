# 56 · The Trust Score in four parts, claims and vouches

Checklist Part 5 items 69-71 and Part 6 items 84-88. Migration `0165_trust_claims_vouches`. Score rules 6
(`SCORE_RULES` in `src/modules/records/score.ts`); rules 1-5 are kept in `score-v5.ts` so history rows written
under them still explain themselves, and the first recount under rules 6 writes one "rules changed" row.

## The score

Four parts, then points off. Nothing a member says about themselves adds a point until something confirms it.

| Part | Max | What counts |
|------|-----|-------------|
| Checked officially | 25 | email confirmed 5; identity check 10 for an individual, 6 for a company plus 4 for the company register; a work email at the company's own domain (the website's domain, never a personal mailbox) 4; a licence the register shows 3; a closed raise (the `raise_closed` check, or a claim an operator marked from the raise) 3 |
| Confirmed by clients | 40 (60 for a member who only takes work) | paid jobs the client ticked done, the client verified; a repeat client's 1st job counts 1, the 2nd 1/2, the 3rd 1/3 (α = 2 + Σ 1/k); failures (handed back after starting, a dispute refunded) count fully (β); the part is the lower 5% of Beta(α, β), scaled |
| Confirmed by people | 15 | each live claim on the record confirmed by someone with a checkable link counts once, at 3 × the strongest voucher's weight; weight = 0 for an account with no identity check, else 0.25 + 0.75 × their score / 100; a register-only claim never counts here |
| Paying on time | 20 | for a member who posted 3 or more confirmed jobs: the share paid within 3 days of confirming. Under 3, the member only takes work and the clients part counts to 60 |

Points off (`DEDUCT`, `CONDUCT`), each for a year from when it happened:

| What | Each | Most |
|------|------|------|
| A report upheld (about a message or a claim; one conversation once; an upheld appeal gives it back) | 5 | 20 |
| A job withdrawn after another company asked to take it (a counter-offer before the withdrawal) | 3 | 15 |
| A job cancelled by the poster alone after approving a worker (cancelled together: nothing) | 5 | 15 |
| An invoice to the company past its due date and unpaid (counts while unpaid; paid or voided, it stops) | 5 | 15 |
| A raise taken down by Pantara for deceiving investors (in place of the upheld report's 5) | 10 | 20 |
| Vouching for a line proven false: the points that line gave through this voucher | as given | none |

Recounts: the events that move a part recount it in the same transaction (`records/events.ts`: `job.withdrawn`,
`job.cancelled`, `job.taken_down`, `invoice.paid`, `invoice.voided`, `vouch.given`, `vouch.withdrawn`, `vouch.linked`,
`claim.*`, `claim.proven_false` for the record and every voucher). An invoice falling due and a deduction ageing out are
caught by the daily `records.reportsAge` job.

**One score everywhere.** Home, the project head, Settings, the record, the directory and the credential all read
`companies.score` through `core/score-read.ts` (`trustScoreOf`) or the record query; nothing recomputes a number of its own.
The record's score panel shows each part, its facts, the jobs behind the clients part (with the 1/k each counts), the
lines behind the people part with who confirmed them, and, to the company itself, each deduction with the job or invoice.
The shareable credential prints the same score with the four parts in its source line.

## Claims

`claims`: one line (3-200 characters) on a work card, a social card or a company page, with a kind (role, work,
investment, education, licence, directorship, other), an optional company it names (`org_name`, `org_company_id`,
`org_domain`) and years. Its mark is the strongest of:

1. **Checked officially**: `official_by` register, work_email or raise, with the reference. Only an operator sets
   register or raise (`vouches.checkClaim`, at `/ops/claims`); a work email marks a current role or work line itself
   when the member's confirmed email is at the domain of the website of the company on Pantara the line names (a typed
   domain never counts; a company not on Pantara gives no such mark). A licence or a directorship is register-only: a
   vouch can't mark it, and the database refuses any other official mark.
2. **Proven on Pantara**: `receipt_job_id`, a job both sides confirmed that the member points the line at.
3. **Confirmed by people**: one confirmation with a checkable link.
4. **Said by them**: grey, never scored. An imported line (LinkedIn, a CV, a website) arrives here like any other.

Each line shows its mark and who gave it ("the register (FCA 123456)", "Ana Ruiz and 2 others", "a job both sides
confirmed: J-PR…"). For a line at a named company, `suggestionsFor` finds people on Pantara with their own line at the
same company in overlapping years, or on that company's account: "3 people on Pantara worked at Acme when you did. Ask
them to confirm?"

A line can be reported as false (`vouches.reportClaim`, the one moderation queue). Upheld, it comes off (`state =
false`), and every confirmation of it is marked `proven_false_at` with `points_lost` (what it gave, 0 for a contact).
Each voucher loses those points and can't vouch for a year; an upheld appeal gives both back. While a report on a line
is open, no confirmation of it can be taken back.

## Vouches

Two kinds on the existing `vouches` table:

- **Confirmation** (`claim_id`, `how_known` required). The link is worked out when given, strongest first: `receipt`
  (a confirmed job between the two companies), `at_company` (the voucher checked at the company the line names),
  `same_company` (both checked at the same company, outside the claim's own). No link: shown as "a contact says" and the
  mark stays. A job confirmed later upgrades a contact's confirmation to `receipt` (`vouch.linked`). No limit on
  confirmations; one person confirms one line once.
- **Recommendation** (`field_id`, `body`). Only with a link. At most 3 live a field on one record, on every plan; a new
  one replaces the voucher's own earlier one, then the oldest, which reads Replaced. Shown on the card and counted in
  Synergy; no points.

Asking (`vouch_asks`): the member picks one of their lines and a person; the ask arrives filled in at `/vouches`; that
person confirms (with how they know), corrects (their wording, which the asker can take: the line changes and their
confirmation is given), or declines. A decline is private: the asker reads it as still waiting, and can take it back.

Always refused: vouching for yourself, for your own company (anyone on its account), while barred, and confirming a
register-only line. A voucher is always named. A vouch is taken back by the person who gave it, by someone who
may act for the company that gave it (not a viewer), or by the record it is on.

## Pages

- `/vouches`: asks waiting on you, your lines with their marks and suggestions, your company's lines, what you asked,
  what you vouched.
- `/ops/claims`: register checks for licence, directorship and raise lines.
- `/record/:handle#claims`: "What they say, and how it's known"; the Vouch menu offers Recommend when you have a link,
  and says why not otherwise.
- `/record/:handle/people/:id`: the person's lines as their track record, recommendations, Ask to confirm.

## The vouches already given

0165 moves each old vouch: where the two companies settled work together it becomes a live recommendation with link
`receipt` (one superseded by that work comes back live); elsewhere one that was accepted becomes the fact it implied, a claim on the
receiving record ("Worked with X in Field, Year"), confirmed by the voucher with no link yet. A recommendation field
keeps its newest 3. An offer still waiting is answered from Requests as before, and makes no line. The down migration
reverses it. 0169 takes off the lines live 0165 made from vouches never accepted (offered, ignored, withdrawn), unless
the record has since proven, checked or changed them; its down puts them back.
