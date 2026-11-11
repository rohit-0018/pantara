# Kirill's money documents — 2026-10-26

Source: the client's dev-chat messages of 2026-10-26 (12:15–3:39 AM) and five PDFs in `docs/`:
`Pantara-Plans.pdf`, `Pantara-Take-Rate.pdf`, `Pantara-Money-Services.pdf`, `Pantara-Capital-Tab.pdf`,
`Pantara-Financial-Incentivisations-Part-1.pdf`. Read in full and checked against the code on branch `hospitality`
the same day. These documents **supersede** the prototype figures in `08-payments.md` and the open money rows in
`DEVIATIONS.md` (see §6). Where this file and a PDF disagree, the PDF wins.

Vocabulary: **brick** = a job; **block** = bricks posted together, in order (our project); **poster/buyer** = payer;
**worker** = holder/payee; **held** = kept by the payment company; **paid out** = sent to the worker after approval.

---

## 1. What the messages say

| # | Revenue stream | Document | State |
|---|---|---|---|
| 1 | Plans (Free / Operator / House) | Plans | Final. Explicit ask: *"make sure that the elements unlocked at the tiers are present in the platform if not already"* |
| 2 | Take rate on 9 of 10 brick types | Take-Rate | Final |
| 3 | Capital tab (flat raise fee + Investor plans) | Capital-Tab | At 12:18 "being finalised with legal, likely its own tab later"; at 3:37 sent as **"the mechanism for launch"**, so build it |
| 4 | Paid societies (80/20) | Incentivisations Part 1 | Sent now because it ties to societies |
| 5 | Pantara tokens for AI | none | **To discuss on a call**: depends on our AI design (cheaper models for easy tasks); "good margin on top of token prices" |
| 6 | Referrals and other incentives | none | Near the end of development |

Money-Services is not a stream: it lists the outside services that make 1, 2 and 4 work.

Implied:
- "9/10 brick types" means there are **10 brick types**, capital being one. Money-Services names only 7 kinds (work,
  marketing, block, milestones/retainer, bounty, funded, crypto). On the 10-19 call Kirill asked whether our 12 fields
  are the brick types (`2026-10-19-kirlii-asks.md` §A2), and that was never answered. **Ask for the list.**
- For the AI-token call, bring our measured cost per AI action and per model (design/09 metering).

---

## 2. Plans (Pantara-Plans.pdf)

| Feature | Free | Operator | House |
|---|---|---|---|
| Price | £0 | £49/mo or £269/6 mo (save 8%) | £199/mo or £1,099/6 mo (save 8%) |
| AI credits | 50 once, to try | 1,000/mo | 5,000/mo |
| Open bricks at once | 3 | 20 | no limit |
| Open blocks at once | 1 | 3 | no limit |
| Market filters | field, price, deadline | + poster's score, payment terms, society, posters who pay on time, new posters only | every filter, saved as views |
| Saved searches/alerts | 3, daily | 20, instant | no limit, instant |
| How many are viewing a brick (yours and others') | — | yes | yes |
| Studio: jobs one brief breaks into | 9 | 40 | no limit |
| Templates and drafts | 3 templates | no limit | no limit + bulk posting from a spreadsheet |
| Brick card designs | — | — | a set to choose from |
| Who viewed you, your views/searches over time | — | count + profiles, 30 days | count + profiles, 365 days, personal or company profile |
| Browse privately | — | yes; while private your own "who viewed you" shows only the count | yes, and you still see who viewed you |
| Plan badge + profile effects (e.g. animations) | — | Operator badge/effects | House badge/effects |
| Pantara Life (co-founders, mentors, investors, hires, collaborators, introductions) | — | full, filters, matches from your record and social profiles | full |
| See who wants to match with you | — | yes | yes |
| Undo a pass | — | yes | yes |
| Network reach | people you have worked with | one introduction out | two introductions out |
| "How do I reach this person?" | — | within one introduction | within two |
| Introduction requests and matches a month | — | 10 | no limit |
| Societies you belong to (joined **or** created) | 1 | 7 | no limit |
| SEO & GEO | — | — | yes |
| Business analytics on plugged-in data (company details, financial model, balance sheet, reviews, supply chain); daily/weekly/monthly, with suggestions | — | — | yes |
| Semi-automation: findings become bricks/blocks, within preferences (e.g. bad reviews → athlete-partnership/marketing block; weak supply link → sourcing brick) | — | — | yes |
| Activity and statement history | 90 days | 2 years | everything + accounting export |
| Export lists and relationships | — | yes | yes |
| New features early | — | yes | yes |
| Support | help centre + a person | priority | priority, answered within a business day |

The business engine uses credits.

**"How do I reach this person?"**
- Type a name in Pantara Life. Routes are drawn through things that really happened, strongest first: work done
  together, then vouches, then shared societies, then follows.
- Each route shows who to ask first, what you have in common, and whether they accept messages from someone like you.
- No route: suggest the society or the kind of brick that would put you in the same room.
- One press sends an intro request to the first link, counted against the month's allowance.
- Never route through someone who has hidden their connections.

**Browsing privately**
- Modes: Visible (default) / Partly private ("a member in your field and city") / Fully private (adds only to the count).
- Acting always reveals you: messaging, asking to take a brick, asking for an intro, offering a vouch.
- Being blocked still applies.
- Viewing many profiles is limited and flagged, private or not (scraping and stalking).
- Pantara keeps the view record for safety. View records are deleted after 365 days.
- In Pantara Life, looking never signals interest; only a match or an intro request does.

---

## 3. Take rate (Pantara-Take-Rate.pdf)

**The fee:**
- **12% on the first 10,000 of a brick, 6% on the rest, at least 5, at most 50,000.** Per brick.
- Paid by the **buyer**, inside one all-in price. The worker keeps 100% of the posted price.
- Card and bank costs come out of the fee, never on top. Same fee for card, bank or stablecoin.
- Bands are nominal in each currency (£, €, $), so the fee never moves with FX.
- Milestones: the fee follows the brick's running total, so the first 10,000 always carries 12%.
- A price change in the resolution centre recalculates the fee on the new total.
- Cap reached at about 823,333.
- One rate from launch, with no intro discount. The only lower rate is an **Enterprise** contract (over about $1M a year
  with a yearly minimum; a shortfall is paid).
- Display: "Worker receives $1,000 · you pay $1,120 including Pantara's fee".
- VAT on the fee: inside the price for consumers, added on top for businesses.

**Test vectors** (all checked):

| Case | Fee |
|---|---|
| $500 | $60 |
| $1,000 | $120 |
| $10,000 | $1,200 |
| $25,000 | $2,100 |
| $100,000 | $6,600 |
| $500,000 | $30,600 |
| $1M | $50,000 (cap) |
| $25k in milestones $5k / $10k / $10k | $600 / $900 / $600 |
| $25k, 30% up front | $7,500 → $900 at once; $17,500 → $1,200 |
| $25k → raised to $30k | +$300 (total $2,400) |
| $1,000 bonus after a $25k brick | +$60 |
| $25k dispute split 60/40 | $15k released → $1,500 kept; the rest refunded |
| $25k, buyer cancels alone after approval | Pantara $1,050, worker $1,050 |
| $25k, both cancel after approval | Pantara $2,100 |
| $25k, worker cancels or fails | $0 |
| $25k introduction-rule invoice | Pantara $1,575, reporter $525 |

**When money moves:**
1. At **posting**, the full fee is charged and held. The money tab shows it as held.
2. Taking a brick is a **request**. The poster is notified and approves one requester. Later: rules so Pantara picks.
3. Withdrawn before any approval: the fee comes back at once in full, or moves to a new brick.
4. Withdrawn after people asked: the fee is still returned, but the poster's **trust score drops** and the record shows it.
5. Outside work with someone who asked, within **24 months** (reported, or seen by Pantara): the fee is owed.
   - Pantara sends an **invoice**. Until it is paid, the account can do **nothing** (post, ask, approve, anything).
   - The reporter gets **a quarter**.
6. At approval, the buyer pays the first payment: the whole job, the first milestone, or the up-front part. The
   payment partner holds it.
7. The fee is kept on each part as it is released. An up-front part is released at once.
8. The fee is on the full price however it is paid. Parts paid outside (crypto, tokens, shares) are stated on the brick.
9. Money refunded to the buyer takes its fee with it, **except** cancellation after approval by the buyer alone or by
   both. Then the fee is kept on what was paid in, half to the worker if the buyer cancelled alone.
   (Rationale: the introduction is made. Repeat mutual cancellations by the same pair are flagged.)
10. Worker cancels or fails to deliver: everything goes back, fee included.
11. Delivered work **not answered within 3 days is auto-approved**, released, and the fee kept.

**Funded bricks:**
- The buyer may pay the whole job in at posting. The fee is held at posting either way.
- A public **"Funded" badge** that workers can filter on. It never moves rank.
- Up to $50k, Stripe holds it from posting (holding limit about 90 days).
- Over $50k, the job money goes to **Escrow.com at approval** (escrow needs both parties named).

**Anti-circumvention:**
- The fee is held from posting, and the introduction is recorded.
- A 24-month conversion fee binds **both** sides (cf. Upwork 24 mo / 13.5%, Freelancer.com 30%).
- Score and record count only what was paid on Pantara.
- Prices far below the market are flagged.
- Splitting a job costs more (each brick pays its own 12% band and the $5 minimum).
- A brick has one worker, one approval and one "done" set, so bundling unrelated work doesn't work.
- The fee follows the money actually released.
- One verified identity before money moves; a new account starts at score 0.
- Jobs over $5k are paid by bank transfer (no card chargeback); card disputes are answered with the brick's record.
- Watched metrics: withdrawals after requests, cancellations after approval, contact details shared before approval,
  pairs whose work stops. Two months high in one size band tightens that band only.

**Terms of service:** all 14 rules (PDF §9) go in the ToS, shown before posting or asking. Counsel must check that
later invoicing, the account lock, and keeping the fee on cancellation are fair for UK/EU consumers.

---

## 4. Money services (Pantara-Money-Services.pdf)

| Service | Use |
|---|---|
| Stripe Billing | Operator/House monthly or 6-monthly; webhooks turn limits and credits on/off |
| Stripe Payments | Fee at posting (refund on withdrawal); job money at approval: **card ≤ $5,000, bank transfer above**; funded brick at posting |
| Stripe Connect | Worker onboarding (Stripe's form); payouts; the half-fee to the worker on a buyer cancel; the reporter's quarter |
| Stripe Invoicing | Outside-work invoices (unpaid → account locked; paid → restored); enterprise contracts |
| Stripe Tax | VAT/sales tax: included for individuals, on top for businesses |
| Stripe Identity + Radar | ID check on a buyer before their first payment; fraud screening on every payment |
| Escrow.com | Job money for bricks over $50k, from approval; the fee still goes through Stripe |
| Resend | Every money email: fee held, refunded, account stopped, account restored, receipts, invoices |
| Xero or QuickBooks | Pantara's own books, closed monthly |

**Regions:** US, UK and EU are all covered by Stripe (UK entity; Irish entity for the EU).
- Register for US sales tax by state, UK VAT, and the EU OSS VAT.
- Report sellers' earnings each year: HMRC in the UK, one EU country for the EU.
- Stripe sends US workers their tax forms.
- **No money licence is needed because Stripe and Escrow.com hold the money.**

**Brick kinds:**

| Kind | How the fee works |
|---|---|
| Work | Standard |
| Marketing (creators/KOLs) | Same fee; the promoter is responsible for paid-promotion disclosure (in the terms, Pantara doesn't check) |
| Block | Each brick has its own fee, approval and payout |
| Milestones / monthly retainer | Each payment paid out separately; running-total bands |
| Bounty/contest | Pool + fee paid in at posting; each winner paid out separately with its fee; pools ≤ $50k at launch |
| Funded | Job money at posting (Stripe ≤ $50k; Escrow.com at approval above) |
| Crypto (wallet to wallet) | **Fee in ordinary money at posting; Pantara never touches the crypto**; the brick shows "paid directly, not held by Pantara" |

**Bounties:**
- Pool + fee paid at posting. Once a valid entry is in, the poster can't take the pool back.
- No winner by the deadline: the rule set at posting applies (split equally among qualifying entries, or the named
  judges decide).
- Refunded only if no entry qualifies, and that can be challenged in the resolution centre.
- Free to enter and judged on skill, so it is not gambling.

| Winner selection | Use |
|---|---|
| Fixed criteria table | e.g. critical bug $10k, serious bug $3k |
| First valid entry | A clear problem with one right answer |
| Poster chooses | Against the written criteria; no choice by the deadline → split among valid entries |
| Named judges | 2–3 named at posting |

---

## 5. Capital tab (Pantara-Capital-Tab.pdf): the launch mechanism

**Entry:**
- By **application** for raisers and investors; only accepted members see the tab.
- Capital bricks only inside the tab, only by accepted raisers. A founder's block containing a capital brick can be
  posted only by an accepted raiser, and that brick appears only in the tab.
- **Raisers:** company verification, the founder's ID, documents (financials, cap table, pitch), not barred from raising,
  based where Pantara can list them.
- **Investors:** ID checks, plus by region:
  - US: accredited. A $200k (person) / $1M (company) minimum investment plus a written statement counts as proof.
  - UK: signed HNW statement (£100k income or £250k assets) or sophisticated-investor statement, renewed every
    12 months.
  - EU: per country.

**Raiser fees:**
- **£1,000 per raise**, flat, paid at posting, never refunded.
- **House includes 2 free raises for life**; the third onwards costs £1,000. Other plans pay for every raise.

**Accredited raiser badge:** for a raiser who has closed a raise, shown by proof (US Form D-type filing, UK share-issue
record). Shown across Pantara.

**Investor plans:**

| | Investor (silver) | Investor Pro (gold) |
|---|---|---|
| Price | £199/mo or £1,099/6 mo | £499/mo or £2,749/6 mo |
| Raises visible and investable | ≤ 50,000 | all |
| Raises viewed in full | unlimited | unlimited |
| Rate and comment on viewed raises | yes | yes |
| See rating counts and comments | anonymous | with names |
| Raise view counts | — | yes |
| Open calls ("we back climate start-ups in London: apply") | — | yes |
| Match alerts | weekly digest | instant |
| Monthly Capital report | yes | yes |
| History/analytics (followed, met, backed) | — | yes |
| Past-investments section on the work card (opt-in) | yes | yes |
| Thesis matching by the Studio, monthly list | yes | yes |
| Alerts when a backed company posts or raises | — | yes |
| Notes / watch list / pipeline | basic watch list | full: notes, stages, reminders |
| Investor-only societies | silver+gold ones | all, including gold-only |
| Export notes and history | — | yes |

- The badge shows only after KYC, and only if the investor chooses.
- AI analysis of a raise uses credits.
- **No plan buys list position.**

**Viewing a raise:**
- Free to browse the cards: company, field, amount and terms, team, use of funds, key numbers, raiser badges and trust
  score, document completeness, ratings, and an AI summary of the documents.
- Full view opens the documents and credentials, Q&A and messages. No fee per view.
- Only accepted raises are listed: verified company, founder ID, every required document.

**Ratings:**
- Recommend / neutral / reject, plus a comment, by investors who viewed the raise in full.
- List position follows the record and ratings, never payment.
- Reports of deceiving raises: Pantara reviews; a deceiving raise is taken down and hits the raiser's trust score.

**Investor-only societies:** silver+gold or gold-only. **No society may pool money to invest** (that would be a fund).

**Pitches outside the tab:**
- At the sender's own responsibility; Pantara is not a party (like X).
- Members choose who can message them, Instagram-style; reports count against the sender's trust score.
- Raises inside the tab are marked as checked.

**Flat-fee rules (hard):**
- Never: a success fee, a % of the raise, any per-investment fee (even fixed), a fee on later money, a profit share,
  or interest.
- Fees are fixed in advance.
- Pantara never advises on, values, recommends or negotiates a raise, and never pays staff by results.
- Pantara never holds investors' money.
- No public crowdfunding:
  - US: accredited only (the company verifies).
  - UK: signed statement from the last 12 months plus a set warning on every raise; Pantara only lets the sides talk.
  - EU: a listing is probably outside ECSP.
- Fees go through Stripe Billing (plans) and Payments (raise fee). The investment itself happens off-platform.
- References: Angel Investment Network, Fundable, Gust.

---

## 6. Paid societies (Financial Incentivisations Part 1)

**Who and how:**
- Anyone creates free societies. **Only House** members can make one paid.
- Price set by the owner: one-off or monthly, shown before joining.
- The owner first onboards to Stripe Connect (ID, bank, tax).
- Members pay by card. Monthly can be cancelled at any time and keeps access to the end of the paid month.
- **No refunds**, shown before paying and agreed at checkout. The EU/UK 14-day withdrawal right is waived only if
  the checkout wording gets consent to immediate access.
- A price change applies to new members now and to existing members at their next renewal.
- A failed payment is retried by Stripe, then the membership pauses until paid.
- The owner sees members, income and payouts in the society's settings.

**Split:** owner **80%**, Pantara **20%**, taken before payout. Stripe's costs come from the owner's 80%: card about
1.5% + 20p UK or 2.9% + 30¢ US, about 0.7% more for Billing, plus a per-payout charge.

**VAT:** Pantara is likely treated as the seller, so VAT may fall on the whole fee. The accountant confirms.

**Entry filters:** free or paid. Investors-only (Investor + Pro, or Pro only) is one filter; minimum trust score is
another. No pooling money.

**Services:** Billing (monthly, retries), Payments (one-off), Connect (owner 80%), Tax, Resend.

**UI copy ask:** a line where members see House and where an owner turns on a paid society: "A paid society can pay
for your House plan: 30 members at £10 a month covers it."

**Still to decide (client):** what happens to a paid society when its owner leaves House.

---

## 7. Against the build (2026-10-26)

> **Correction, 2026-10-26 (later):** §7 and §7a were checked against the `hospitality` branch, which was 113 commits
> behind `main`. `main` already has the work card and social card (per person, Settings → Your cards, migration
> `0046_social_cards`; `Sides` at the top of the record = the Halves port; flipping `PersonCard`; `/start` onboarding). Every
> "not built" below must be re-checked against `main` before it is planned.


### Plans: `db/migrations/0007_prices.up.sql`, `src/core/plan-shape.ts`

| | Built | Client |
|---|---|---|
| Names | Standard/Operator/House | Free/Operator/House |
| Price | £0/£48/£320 | £0/£49/£199 + 6-month prices |
| Credits | 360/2,000/12,000 a month | 50 once / 1,000 / 5,000 |
| `open_jobs` | 10/50/500 | 3/20/∞ |
| `projects` (= blocks) | 3/20/200 | 1/3/∞ |
| `rooms` | societies **run**: 2/10/100 | societies **joined or created**: 1/7/∞ |
| Studio rows | global `LIMITS.rows = 24` (`core/engine/cut.ts:15`) | per plan 9/40/∞ |
| `seo_scan` | Operator + House | House only |
| `reach_depth` | 2/3/3 | worked-with / +1 intro / +2 intros |
| `fee_bps` | per plan, 2.5% | not a plan feature |
| Renewal | 30 days, no auto-renew (DEVIATIONS row 29) | Stripe Billing auto-renews |

### Fee: `money/events.ts:36`, design/08

| Built | Client |
|---|---|
| Flat bps by the payer's plan, deducted from the payee (DEVIATIONS row 21) | Tiered 12/6, min 5, cap 50,000, buyer pays on top, worker keeps 100% |
| Charged at release | Charged and held at **posting**, kept per released part |
| `payment_terms.hold = none` → no fee | Fee covers parts paid outside too |
| `INV-F-…` invoiced to the payee | Invoiced to the buyer, VAT by Stripe Tax |

### Flow: `jobs/acts/accept.ts takeJob`

| Built | Client |
|---|---|
| First Accept takes the job | **Request → poster approves one** (built 2026-11-11, 0082) |
| No trust penalty for withdrawing | Trust score drops on withdrawal after requests |
| Buyer cancels → full refund, no fee | Buyer cancels alone → fee kept, half to the worker; both cancel → fee kept |
| No auto-approve found | Auto-approve 3 days after delivery |
| — | 24-month introduction rule, owed-fee invoice, full account lock, reporter's quarter |
| "Funded" shown to the two sides only (DEVIATIONS rows 65, 72) | Public Funded badge and filter |
| — | Card ≤ $5k / bank above; Escrow.com > $50k; Stripe Identity before a buyer's first payment |

### Rails: `core/ports/rail.ts`

- **USDC rail (treasury address) contradicts "Pantara never touches the crypto".** Crypto bricks become
  wallet-to-wallet with the fee in fiat.
- **The manual bank rail ("sits with Pantara") contradicts "no money licence because Stripe/Escrow.com hold it".**
  It is a demo-only fallback and must not be used in production.

### Not built (or partial)

- **Plans:** who viewed you (there is only `record_view_opt.show_viewers`); browse privately; brick viewer counts;
  plan-gated market filters; saved-search caps and alert cadence; template/draft caps; bulk spreadsheet posting; card
  designs; plan badges/effects; history windows + accounting export; export of lists/relationships; early features;
  support response times.
- **Pantara Life:** matching, who wants to match, undo a pass, monthly intro caps, the route finder. Network and pairs
  exist; these pieces don't.
- **House business engine:** analytics on plugged-in data; semi-automation.
- **Brick kinds:** bounty/contest, retainer, marketing-brick terms.
- **Capital tab:** all of §5. Today Capital is only field `CP` with an investor check (`core/authz.ts:78`).
- **Paid societies:** all of §6, plus a new investors-only entry filter. Today's filters (`societies/doors.ts`) are
  open, score_min, field, invite and vote.

### DEVIATIONS / OPEN-ASKS rows these documents answer

- DEVIATIONS 12, 21, 23, 25: rail, fee, who bears it, plan prices.
- DEVIATIONS 14, 60: VAT.
- DEVIATIONS 65, 72: funded is public.
- DEVIATIONS 29: auto-renew.
- OPEN-ASKS: who holds the money (Stripe Connect + Escrow.com), fee and plan prices.

Update those rows when the matching build lands.

---

## 7a. Profile cards: work card and social card (10-19 call + these docs)

**Agreed on 2026-10-19** (`2026-10-19-kirlii-asks.md` §D, items 12–17):
1. The profile becomes two visual cards:
   - a **work card**: completed bricks, industry expertise; the member chooses how it's displayed;
   - a **social card**: the Pantara Life profile.
2. Social card contents: hobbies, interests (books, authors), causes, charities, preferences, social links. Companies
   have one too (e.g. sustainability goals).
3. Opening someone's profile shows both cards with a flip between them, the social card only if they made it public.
4. Editable like the profile, with public/private per item and a choice of how the card looks to the public.
5. Inactive at signup, pre-filled from onboarding answers; the member finishes it and posts it. Kirill promised to
   send onboarding questions.
6. Feeds Pantara Life matching (e.g. "a high-level art collector") and later society matching (wine, art).
7. Simple enough for older, less tech-savvy users.

**What the 2026-10-26 documents add:**

| Doc | On the cards |
|---|---|
| Plans | Pantara Life (Operator and House) matches "from your record **and your social profiles**": the social card is matching's input |
| Plans | Plan badge + profile effects (animations) next to the name, on both cards |
| Plans | Who viewed you and browse privately apply to opening someone's cards. In Pantara Life, looking never signals interest; only a match or an intro request does |
| Plans | "How do I reach this person?" shows what you have in common, partly from the social card |
| Capital | Investor section on the work card (companies backed, opt-in). Silver/gold investor badges (after KYC, opt-in) and the accredited-raiser badge on the card |
| Take-Rate | Profiles show "verified socials" |
| Paid societies | Entry filters and society recommendations can read social-card interests |

**Update, later on 2026-10-26:** the two cards and the social card are now built (design/06 §5, DEVIATIONS rows of
2026-10-26): `/record/[handle]` and `/record/[handle]/life` carry the cards; the owner fills, re-aims and posts the card.
Compact cards elsewhere (item 3 below) and `/life` (item 4) wait on request-to-take and Pantara Life.

**Built (before that, 2026-10-26):** neither profile card exists in `src`. (`jobs/ui/work/Card.tsx` is the card for one job on My
Work, not a profile card.) The work profile is the record page (`/record/[handle]` public, `/record` your own), and
`social_links` holds plain kind + url, unverified. Pantara Life and `/life` were cut from the month (DEVIATIONS row 10,
`11-ui-system.md` route table). The Plans doc puts Pantara Life in the Operator plan, so it is back in scope.

**Where the prototype shows them** (`legacy/BRIEF-10.md` §AI, `legacy/BRIEF-3.md` §L, `legacy/src/components/Halves.tsx`):
- **Top of both profile pages** (`/record/[handle]` = work half, `/life/[handle]` = life half): two named cards, the
  current half open in its own hue, the other closed to an edge. Pressing the closed one turns the page into it with a
  shared-element animation (Motion `AnimateView`); with JS off they are two links.
- **The Pantara Life tab** (`/life`): a matching place, browse like the market or swipe (`LifeSwipe`, `TheMeeting`).
  Swiping right can request a call.
- **Already settled by the prototype brief:** *"Both customisable and editable FOR FREE … The cards are free; the
  place is paid"* (BRIEF-3 L1, L2). That answers question 11 and matches the Plans doc.

**Where they would show in this app (proposal):**
1. `/record/[handle]`: port `Halves`; the social half as `/record/[handle]/life`.
2. `/record` (your own): edit both cards, per-item visibility, "post" the social card.
3. Compact cards wherever a member is named: the request-to-take list (the poster picks a worker from these, so it
   matters most), directory, network, society members, inbox requests.
4. `/life` (Operator and House): social cards in the match stack.

**Plan rule:** every plan can fill in and show both cards; only the Pantara Life tab (matching) is paid. The
prototype brief already set this (BRIEF-3 L1–L2).

## 8. Questions for Kirill (not yet sent)

1. The list of the **10 brick types**. Are they our 12 fields?
2. **Are plans held by a person or a company?** We bill per company. Investor plans read as personal, and House mentions
   "personal or company profile".
3. **Stripe processing fees on refunds.** The fee is charged at posting and refunded in full on withdrawal, but Stripe
   keeps its processing fee, so Pantara loses about 1.5–2.9% per withdrawn brick. Card refunds also have time limits,
   and bricks can stay open for months.
4. **Funded bricks over $50k.** The job money only reaches Escrow.com at approval. Do they get the "Funded" badge?
5. **Auto-approve after 3 days** overrides the spec's "both sides confirm". Confirm it as a ruling.
6. **Free = 1 society, counting joined ones.** What happens to members already in more?
7. **A paid society whose owner leaves House.** The doc itself marks this undecided.
8. **Credits vs AI tokens.** For the AI-pricing call.
9. **Currency.** Plans are in £, fee examples in $, the Investor tier's "50,000" has no currency.
10. **The plan named "Operator"** clashes with our ops role (DEVIATIONS row 98). Keep it?
11. ~~Can Free members have a social card?~~ Settled in the prototype brief (BRIEF-3 L1–L2): the cards are free, the
    Pantara Life tab is paid. Confirm only that it still holds.
12. **The onboarding questions** promised on 10-19 haven't arrived. The social card's fields depend on them.
13. **Verified socials:** which platforms, and how is ownership proved?
14. **Company social cards:** the same fields as a person's, or their own set (sustainability goals, causes)?

## 9. Proposed build order (not yet agreed with the user)

1. A pure `feeFor` function plus the §3 test vectors.
2. Plan reseed + new caps/features in `plan-shape.ts`.
3. Request-to-take + approval.
4. Fee at posting, cancellation rules, auto-approve.
5. Rail clean-up (USDC → direct; manual = demo only); Stripe Billing/Connect/Tax/Identity.
6. Bounties.
7. Paid societies.
8. Capital tab.
9. The other plan features (§7 "Not built").
