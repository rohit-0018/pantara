# 22 · Verification, groups C and D (re-walk after the fixes)

Walked 2026-10-17, 17:35–18:15 UTC, against local http://localhost:3000 (ENGINE_ADAPTER=claude, worker running). I used headless Playwright with one context per account and read-only `psql`. Commits checked: `3fd1215..fe3e918`.
Scripts, logs and screenshots are in `SP/verify/CD/` (`shots/` holds the screenshots), where `SP` = `/tmp/claude-1000/-home-rohitp-Downloads-Telegram-Desktop-pantara-handover/8e94657e-7a4b-4e53-9194-23904191e7c0/scratchpad`.

I made these accounts through Join (password `Vc-Group-CD-2026!!`). dev-ops passed the identity checks for cd2–cd4 on /ops/checks.
- vc-cd1: VCD Poster Works, @vcd-poster, poster.
- vc-cd2: VCD Taker Alpha, @vcd-alpha, holder.
- vc-cd3: VCD Taker Beta, @vcd-beta, holder and the company given direct offers.
- vc-cd4: VCD Stranger Gamma, @vcd-gamma, a third member.

dev-owner was used for the assistant. Model use: 1 Studio model cut (the cake refusal) and 3 assistant questions (draft, owed/score, thin). The other 2 Studio cuts came from templates.

Jobs made: J-DSAAABC (split dispute), J-DSAAABK (refund dispute), J-RSAAABN (ticks), J-RSAAABR (counter-offer), J-RSAAABS (hand-back), J-RSAAABT/U (past deadline), J-RSAAABV/X (direct offers), J-RSAAABY/Z/2 (saved search), and project P-RJAAAAD (J-DSAAAB5 … J-PRAAACB) from plan 01a14b00….

| ref | verdict | evidence | cause file:line |
|---|---|---|---|
| C6 / C-SHOULD-3 direct offer open to all | VERIFIED | J-RSAAABV was posted with `?invite=<beta>` and stored as members + `direct=t`. Alpha (a member, not invited) gets 404 on the job page; a stranger is sent to sign in. The job is not on the market or in /search for alpha or the stranger. Beta reads "offered this job to you directly; it is not on the market, and nobody else can take it" and accepts. | — |
| C7(1) / C-SHOULD-5 saved-search link | VERIFIED | Saved q=wombatprice, £100–300, fiat. The 18:01 notification "1 new job match" links to `/market?q=wombatprice&pay=fiat&cur=GBP&min=100&max=300`, which lists only the £200 GBP job (not £900 GBP or $200). | — |
| C7(2) / C-COULD-10 currencies mixed | VERIFIED | `sort=price_asc` lists £200, £900, then $200. A range with no currency reads GBP only. | — |
| C8 / C-MUST-2 directory demo leak | VERIFIED | `/directory?field=FE` with demo off: Tessellate Design (demo) is not listed. | — |
| C8 COULD "delivered" is only a count | VERIFIED | Results say "Delivered lately: Sequencer status page". | — |
| C10 / C-SHOULD-7 history actor after counter-offer | VERIFIED | J-RSAAABR, Beta's £1,350 accepted: history reads "Accepted · VCD Taker Beta (Person 3)". | — |
| C11 / C-SHOULD-6 hand-back "held by" | VERIFIED | J-RSAAABS after hand-back: "handed back by VCD Taker Alpha"; the room line says "they no longer hold the job". Alpha's "You are doing" went from 2 to 1 and the job left the list. The CSV export has no row for it. | — |
| C14(1) / C-SHOULD-9 work "to" date | VERIFIED | `/work?from=today&to=today` lists today's jobs; `from=to=2026-10-16` gives "Nothing matches". | — |
| C14(2) COULD counterparty exact handle only | VERIFIED | `with=VCD%20Taker` returns 7 jobs, `with=vcd-beta` returns 4, `zzznomatch` returns "Nothing matches". | — |
| C14(3) / C-SHOULD-8 moves on work list | VERIFIED | On /work, an open job's More holds Edit, Offer directly and Withdraw. Offer gave "VCD Taker Alpha was offered the job directly" and wrote a `job_invitations` row (sent). Withdraw gave "Withdrawn…" and the state is withdrawn. | — |
| C16 / C-MUST-1 decided dispute reads "both ticked" | STILL BROKEN (partly) | **Fixed on the job page for split:** both sides read "An operator decided the dispute: split. You get £351 after the fee; £240 is credited to … Pantara balance. Reason: …". It shows "CLOSED BY · An operator's decision on the dispute", the money road says "split by an operator", it shows "0 of 3 met by both sides", and nothing says "Both confirmed". **Still wrong:** (a) a refund decision still marks the job handed back, and its reason shows to everybody (new MUST-1 below); (b) the split job is on the holder's record wall as a confirmed delivery "counter-signed by VCD Poster Works", and it is a £600 "settled" Design job on /prices and in Studio samples (new MUST-2); (c) the "things left" list asks both sides to tick (new SHOULD-1). | `src/modules/money/acts/settle.ts:142,145`; see the new defects |
| C17 / C-SHOULD-4 accept after deadline | VERIFIED | J-RSAAABT and J-RSAAABU, 15 s past the deadline: no Accept and no counter-offer form. The page says "Its deadline has passed, so it can no longer be taken. The poster can re-post it…". The direct offer keeps only Decline. Neither is on the market. DB: still open, no holder. | — |
| C15 / C-COULD-11 payout offered before operator confirms | NOT CHECKED | — | — |
| C-COULD-12 invitee never told "offered to you" | VERIFIED | See C6. | — |
| C-COULD-12 society job "It is on the market now" | VERIFIED | "Posted as J-RSAAABW to the room. Only its members see it; it is not on the market." | — |
| C-COULD-12 edit history names company only | VERIFIED | History rows read "VCD Poster Works (Person 1)". | — |
| D-MUST-1 assistant cannot draft a job | VERIFIED | "Draft a job for a security review of our staking contract" wrote a `job_drafts` row and cost 1 credit. The source links to `/jobs/new?draft=…`. The form opens filled: title, field SC, type SEC.AUDIT.FULL, 4 checkable criteria, price empty. | — |
| D-MUST-2 Studio split / merge | VERIFIED | Plan 01a14b00: "Row 1 is split in two: #1 and #7, which waits on it. Saved: 7 jobs, £8,100." (prices 550+550, dependents moved to #7). Merge of #2 and #3 gave "Rows 2 and 3 are merged into #2. Saved: 6 jobs, £8,100." (£2,500; #4 now waits on #2). | — |
| D-MUST-3 save message raw minor units | VERIFIED | "Saved: 6 jobs, £8,100." | — |
| D-SHOULD-4 blocked step not said | VERIFIED | Before Accept, J-FEAAAB6 says "This is step 2 of 7 in a project, and it waits on J-DSAAACA "…(part 2)", not confirmed yet. You can accept it now, but the work cannot start…". After Accept it says "Hold it, but…" and "Part of VCD project". See new COULD-2 for the hero sentence. | — |
| D-SHOULD-5 /projects misses held steps | VERIFIED | Alpha holds one step and never joined: /projects lists P-RJAAAAD under "You are in · Projects another company runs, where you … hold a step". | — |
| D-SHOULD-6 Studio sample not named / type only | VERIFIED | Thin rows say "2 settled jobs in Design (J-DSAAABC, J-DSAAAAR): too few to suggest a price" (field fallback, codes linked). Empty fields say "No settled job of this type or in Front End yet". I did not see a priced row: none of the plan's fields had 3 or more settled jobs. | — |
| D-SHOULD-7 assistant raw markdown | STILL BROKEN (partly) | The thread body now renders (bold headings and lists; `shots/ask-1.png`). But the green status line at the top of the thread repeats the whole answer as raw markdown: "\*\*What you're owed\*\* - Halide Audits owes you £950 … \*\*Why your score is 41/100\*\* …". | `src/modules/assistant/acts/ask.ts:61` (the `did()` message is the full `result.text`, which ActForm shows as plain text) |
| D-SHOULD-8 thin refusals charged | VERIFIED | "What does Protocol Engineering pay?" got "only 1 settled job… I won't estimate one". `credit_ledger` shows spend −1 then refund +1. | — |
| D-SHOULD-9 bare job codes in projects | VERIFIED | "What blocks what", the Waits-on select and the timeline all carry titles: "J-FEAAAB6 "The components…" cannot start until J-DSAAACA "…(part 2)" is confirmed". | — |
| D-SHOULD-10 Post panel stale after Save | VERIFIED | After adding row #8 and saving, with no reload, it shows "Posting 7 of 7 · £8,600" with 7 of 7 ticked. | — |
| D-COULD-1 model cuts add rows | NOT CHECKED | Not re-run, to save model spend. | — |
| D-COULD-2 cut cost not shown | VERIFIED | The hint reads "…drafting a job 1 credit, a cut (cut: …) 4 credits." | — |
| D-COULD-3 raw identifiers | STILL BROKEN (partly) | Assistant chips are in words ("held funds · J-…", "score history · score 41", "company · your record"). Studio still prints template slugs: "Cut into 6 jobs from app-surface · picked as written up" and "Based on a written-up trade: audit-and-ship · the sentence used 7 of its 14 match terms" ("lines" is now fixed). | `src/modules/studio/ui/hue.ts:14`, `src/core/engine/rules.ts:73` |
| D-COULD-4 no "needs a supplier" mark | VERIFIED | Each row says "needs a supplier" or "you could do it". | — |
| D-COULD-5 self-dependency message | VERIFIED | "Row 2 waits on itself; take its own number out of "Waits on"." | — |
| D-COULD-6 prices wording | VERIFIED | "under 1 h until somebody takes it". The alert reads "Front End median price below £1,000". Movement dated 17 Oct 2026. "Price a job from this" shows only when a figure exists (RS → `/jobs/new?price=650.00&field=RS`). | — |
| D-COULD-7 audit-and-ship assumes a past audit | STILL BROKEN | A first audit sentence still cuts row #1 "Review of what changed since the last audit". | `db/seed/system/cuts.ts` |
| D-COULD-8 refusal says it twice | VERIFIED | The cake refusal is one paragraph with no repeated base sentence, costs 0 credits, and `engine_calls` shows claude/refused. | — |
| D11 price alert firing | NOT CHECKED | The worker now runs `alerts.evaluate`, but neither stored alert's field has a median (FE and SC are thin), so nothing could cross. | — |
| Lead: criterion ticks | VERIFIED | The holder gets "Tick on my side" while the job is accepted (3 buttons); the poster gets none until delivery, then 3. Each tick shows the person and date. After the holder confirms: "1 of 3 met by both sides" and the holder's buttons are gone. DB: the confirm ticked criteria 1 and 2 on the holder's side. After the poster confirms: "3 of 3 met by both sides", "CLOSED BY · Both parties ticked it". | — |
| Lead: decided dispute reads as the operator's (split) | VERIFIED | See C16. "Both confirmed" and "both parties ticked" are absent for the poster, holder, a third member, a stranger and an operator. | — |
| Lead: decision amounts/reason only to sides and operators (split) | VERIFIED | A third member and a signed-out stranger read only "Closed by an operator's decision on a dispute between the two sides." The reason and £360/£240 are absent and there is no money road ("How the money stands is shown to the two sides"). The operator sees the reason and amounts. | — |
| Lead: same, for a **refund** decision | STILL BROKEN | J-DSAAABK, as a stranger (signed out) and as a third member: "Handed back: Dispute decided: SECRETREASON six of ten icons delivered" and "Posted by VCD Poster Works · handed back by VCD Taker Alpha". See new MUST-1. | `src/modules/money/acts/settle.ts:142`; `src/app/(member)/jobs/[code]/page.tsx:199,203` |
| Lead: direct offers invisible | VERIFIED | Market, /search and the society page (alpha and stranger): absent. The Wire composer's job list leaves out QUOKKADIRECT (J-RSAAABX). A direct offer posted to a society the invitee is not in is refused in words. | — |
| Lead: accept after deadline refused | VERIFIED | See C17. | — |
| Lead: Studio split and merge | VERIFIED | See D-MUST-2. | — |
| Lead: written-up trade buttons cut from template | VERIFIED | The "A front end over something that already runs" button fills the box and `template=app-surface`. The cut came back in under 1 s with "picked as written up" and `engine_calls` = templates/answered, at 4 credits. | — |

**Counts: 35 VERIFIED · 5 STILL BROKEN · 0 REGRESSED · 3 NOT CHECKED.**

## New defects

### MUST

1. **A refund decision makes the job read "Handed back by the holder" and shows the operator's reason to everyone, signed-out strangers included.**
   - Repro: held job → deliver → poster Disputes → /ops/money, decide **refund** with a reason → open /jobs/J-… signed out or as any member.
   - Actual: "Handed back: Dispute decided: <reason>" and "Posted by … · handed back by <holder>" (J-DSAAABK; `shots/disp-refund-decided-stranger.png`).
   - Expected: the holder did not hand it back. The reason is the two sides' and operators' business only, which the lead's change promises.
   - Cause: `src/modules/money/acts/settle.ts:142` sets `state: handed_back` and writes the reason into `withdrawn_reason`. `src/app/(member)/jobs/[code]/page.tsx:199` prints `withdrawn_reason` to every viewer, and `:203` prints "handed back by".
2. **A split (or release) decision still counts as a confirmed, counter-signed delivery and as a settled price.**
   - Repro: decide J-DSAAABC as a split £360/£240 on £600 → /record/vcd-alpha and /prices?field=DS.
   - Actual: the holder's wall shows "Deliveries · 1 confirmed … Every row was ticked by the company that posted the job", with "VCD dispute split · Settled · accepted by VCD Poster Works · counter-signed by VCD Poster Works". The poster never ticked; they disputed. /prices lists J-DSAAABC as "£600 cheapest settled" in Design. The Studio prices Design rows from it ("2 settled jobs in Design (J-DSAAABC, …)").
   - This is the rest of the first-round C16 MUST.
   - Cause: `src/modules/money/acts/settle.ts:145` (job set to `confirmed`, as if both ticked); `src/modules/records/ui/record/Wall.tsx:32,47`; `src/modules/prices/queries.ts:10,32,48,74` (`state in (confirmed, paid)` with no check for a dispute decision).

### SHOULD

1. **After a decided dispute, "N things left before this pays" tells both sides, and the public, to tick.**
   - Repro: decide a split → open the job before the operator confirms the release.
   - Actual: "4 things left before this pays":
     - "Criteria met by both sides · 0 of 3 · waits on VCD Taker Alpha"
     - "The holder ticks that it was delivered as agreed · waits on VCD Taker Alpha"
     - "The poster ticks that it is done · waits on VCD Poster Works"
   - Nobody can or needs to tick: the operator closed it.
   - Cause: `src/app/(member)/jobs/[code]/page.tsx:103` (`listLeft` is true for `confirmed` with held funds) and `:110-116` (the rows take no account of `decided`).
2. **The assistant's status line repeats the whole answer as raw markdown** ("\*\*What you're owed\*\* - … \*\*Why your score is 41/100\*\* …"), above the properly rendered thread. Repro: /assistant as dev-owner → "What am I owed, and why is my score what it is?". `shots/ask-1.png`. Cause: `src/modules/assistant/acts/ask.ts:61`.

### COULD

1. While a decided dispute waits for the operator's release confirmation (state `confirmed`), the job's road strip marks **"Both ticked"** as the current step. Cause: `src/modules/jobs/ui/StateStrip.tsx:7-12`, used at `src/app/(member)/jobs/[code]/page.tsx:187`. I read this from the code and the strip text; once paid it reads Settled.
2. A held project step that is blocked shows the bright **"Your move: Deliver, then press Mark delivered."** while the note under it says "the work cannot start until that is confirmed" (J-FEAAAB6 as alpha). Cause: `src/modules/jobs/ui/JobSituation.tsx:40`; primary "Deliver it" at `src/app/(member)/jobs/[code]/page.tsx:126`.
3. The **invitee's own Market lists the direct offer with Accept** (QUOKKADIRECT on beta's `/market?q=quokkadirect`), while its job page tells them "it is not on the market". Cause: `src/modules/jobs/queries.ts:17-33` (`visibleTo` includes invitees, and the market uses it).
4. The **Wire composer offers an open job that is past its deadline** (J-RSAAABT "VCD late two" was listed after its deadline), though nobody can take it. Cause: `src/modules/feed/ui/wire/Composer.tsx:11` and `src/modules/feed/acts/feed.ts:30` check `state === open` only, not `takeable()`.
5. **Plan posting cap message**
   - What happened: with 8 open jobs, posting a 7-row plan was refused with "Standard allows 10 open jobs at once; you have 10. A bigger plan lifts the cap: /premium."
   - What is wrong: "10" counts the plan's own first two jobs, which were rolled back. It does not say the plan needs 7 slots. "/premium" is a raw path in text. On the plan page the refusal also does not appear in the usual status line.
   - Cause: `src/core/plans.ts:21`; per-job check at `src/modules/jobs/acts/post.ts:16-17`.
6. The **assistant's drafted job speaks of "the member"**: "A full security review of the member's staking contract … unless the member adds them" and "Fixes from the member's team re-checked". The poster would publish this. Cause: drafter prompt `src/core/engine/claude.ts:118` ("from a member's description").
