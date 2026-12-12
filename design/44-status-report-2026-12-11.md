# 44 · Status report of 2026-12-11 (a tester's run of the live site)

A tester ran the live build of `main` (`dd5cd68f`) as a poster, a builder, an operator and a signed-out visitor, and listed twenty
bugs. Each is below by its number in the report: the cause, the fix, the test. The last section is what cannot be fixed in this
repository.

## Studio and assistant

- **B04, B09. Offered the logo and website, then refused; one job of six for Pantara AI.** `aiOf` (`core/engine/cut.ts`) read the whole
  row, so the client's own trade ("a website for a bookkeeping service") matched the kinds of work a person must do, and the same piece
  was judged differently when offered and when cut. `withoutClient()` drops the "for …" that says who the work is for before a row is
  judged, and the offer and the plan use one rule. Test: `core/engine/__tests__/client-trade.test.ts`.
- **B02. An empty answer, charged.** The model spent its whole limit before writing. `claude.ts` gives the answer 4,000 tokens and asks
  once more when nothing was written; still nothing, `assistant/acts/ask.ts` says so and takes no credit. Tests:
  `answer-silent.test.ts`, `assistant.test.ts`.
- **B06. The project chat got the earlier chat's colours wrong and mixed in another project.** The digest of the conversation that made
  the project carried the member's words only. It now carries Pantara AI's replies too (700 characters each, `agent/context.ts`), the line
  above it asks for answers from those words or none, and a project's chat no longer reads the person's other conversations
  (`elsewhere`). Test: `agent/__tests__/project-talk.test.ts`.
- **B20. Company set-up posted as Legal.** Forming a company is not reserved legal work. `LEG.EW.ENTITY` moved to Other work (0131, with
  open untaken jobs, plan rows and drafts; taken and finished jobs keep their field), `normaliseCut` puts a filing there whatever the
  model said, and a row in a field that does need a licence says "Only a company with a confirmed SRA licence can take this." on the
  confirm sheet. Tests: `company-set-up.test.ts`, `company-set-up-move.test.ts`, `post-sheet.test.tsx`. A firm's own AML supervision
  registration, with HMRC or with its professional body (ICB, AAT, ACCA, ICAEW…), goes to Other work the same way; FCA work and AML work
  that is no registration stay in Compliance (`OWN_AML`; QA 2026-12-11 #6, 2026-12-12 #33, #46).

## Work and money

- **B03. No choice of when money is held from a project.** The confirm sheet has "When your money is held", kept for the jobs the run
  posts later. The other half of the report, a price changed once money is held, stays refused (`jobs/acts/accept.ts`): it is the
  client's rule to change.
- **B14. "Paid out" for money in a Pantara balance.** A released hold reads "Released", and the job says "in X's Pantara balance" (an
  escrow release pays the wallet, and says so).
- **B16. Nothing but a note on Declare done.** `jobs.deliver` takes a link and a file (PDF, picture or text, 10 MB), kept in
  `job_deliveries` (0133) and shown on the job. The file is read by the job's two sides and an operator. Test: `deliver-work.test.ts`.
- **B15. "3 wk 2 wk rough".** Now "2 wk rough, 3 wk without Pantara AI". The report's other two phrases were fixed before it (43 #11).

## Accounts, access and operators

- **B12. A person on no company could open another company's project.** A real leak: with no company to compare, the project read let them
  through. `projects/queries.ts` now refuses a reader with no company. Test: `projects.test.ts`.
- **B07. An unconfirmed account could not be named or closed.** The profile, closing and keeping an account no longer need a confirmed
  address. Test: `accounts/__tests__/unconfirmed.test.ts`.
- **B11. Nobody without a company could be found.** `/ops/people` lists every account (name or email; on no company, email not confirmed,
  suspended) and `/ops/people/[person]` shows one. `admin.setPersonState` suspends with a reason or restores (0132): sessions end, sign-in
  is refused with the reason, the person is told by mail, and it is in the audit log. An operator's account is refused. Test:
  `admin/__tests__/people.test.ts`.
- **B13. Plans behind sign in.** `/premium` reads signed out; each card joins. Tests: `proxy.test.ts`, `plans-ui.test.tsx`.
- **B17. No comparison.** The shortlist compares two to four companies; what a company hides reads "Private". Test: `compare.test.ts`.
- **B19.** `/support` goes to Help and `/ops/disputes` to the disputes in Money.

## Not a code change

- **B01** (payment provider): card payments work end to end on a Stripe sandbox of Pantara's own (2026-12-11, design/08 §A payee's Stripe
  account): paid on Stripe's page, held, released to the payee's Stripe account with the fee kept, refunded, split, and charged back. Two
  faults went with it: "Pay by card" never left for the payment page, and a payee had no way to set up an account. Not checked: a person
  filling in Stripe's own account form (it asks for a human check). Off on the host until the keys are set there (OPEN-ASKS). The bank
  details for transfers are still needed.
- **B05** (identity provider) and **B18** (final terms): the client's choice and counsel's text.
- **B08** (score parts read 0 once): not reproduced by the tester or here.
- **B10** (502s): the host's logs and metrics are needed; the repository shows one web instance on the starter plan.

## Where the report was out of date or mistaken

Bricks do drag between Pantara AI and the Market (W4, under Edit on "Run this project") and can be edited (W11); effort levels are in the
model menu (W13); a drafted policy gets a legal review brick (W14); a website can be checked weekly (W7, on the SEO page).

## Checked on the live site (2026-12-11, evening)

Signed in as the tester's poster, builder and operator. Card payments work through Stripe's test mode, read from ten jobs the tester ran:
paid and released (£112 in, £100 to the builder's Stripe account, £12 fee), cancelled, split, refunded and charged back, each with the right
amounts. B02, B04 (the offer), B11, B13 and B19 are fixed there. What was still wrong, and is fixed here:

- **"Prepaid" with no money behind it.** A job held from posting said "Prepaid, held from posting" from its terms alone, so a builder read it
  on a job never paid for, and on one whose payment the bank had taken back. An open job now says "Not paid in yet" unless its money is held
  (`paysWords`). A chargeback on an open job takes it off the market (`jobs/events.ts` `jobs.offTheMarket`; re-posting asks for the money
  again), and a job whose money went back cannot be taken (`accept.ts`, `money-returned`). A competition with entries in stays for an operator.
- **B06 again.** The project's chat still named the wrong logo colours: the reply that suggested navy and green was cut at 700 characters,
  just before the colours, after the same refusal four times over. A reply is kept to 1,600 characters with each sentence once, and a cut is
  told to write choices already suggested into its goal (the plan had assumed navy and white).
- **The assistant's count.** Asked how many jobs were posted it said 104, the ongoing ones; the record said 167. `my_jobs` now gives every
  job posted, by state.
- **A split on a card job** said the buyer's share was credited to its Pantara balance. It goes back to the card, and says so.

Seen, not fixed here: three "Minified React error #441" faults on `/studio` between 12:41 and 12:59 UTC, whose cause needs the Render log;
and the faults "webhook names hold … which does not exist", which come from tests run against the same Stripe sandbox as the live site.
