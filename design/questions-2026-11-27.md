# Questions for the client and Rohit (2026-11-27)

One list of every decision still open from the money documents (`docs/Pantara-Take-Rate.pdf`,
`Pantara-Money-Services.pdf`, `Pantara-Capital-Tab.pdf`, `Pantara-Plans.pdf`,
`Pantara-Financial-Incentivisations-Part-1.pdf`) and the GEO spec
(`GEO_AI_Visibility_Builder_Specification`, 17 Sept 2026). Only what the documents and the code
leave open. Work that does not wait on an answer has gone ahead; the default taken is noted.

## Money

### 1. Trust penalty for withdrawing after requests (Take-Rate §5.4, §8)
- **Known:** the score drops and the record shows it. Upheld reports already cost −5 for 365 days.
- **Open:** how much, for how long, and whether one request is enough.
- **Question:** how many points does a withdrawal after N requests cost, and for how long?
- **Choices:** reuse −5 for 365 days; scale with the number of requests; only from the second withdrawal.
- **Blocks:** the withdrawal penalty.

### 2. The fee at posting, and Stripe's cost on a refund (Take-Rate §5.1, §5.3)
- **Known:** the fee is charged and held at posting, and refunded in full on withdrawal.
- **Open:** Stripe keeps its processing fee on a refund, and card refunds have time limits while a brick can stay open for months.
- **Question:** does Pantara absorb the processing cost on withdrawn bricks? Is the posting fee captured, or only authorised?
- **Choices:** absorb it; keep it on withdrawal; authorise only (7-day limit).
- **Blocks:** holding the fee at posting for every brick. Today it is held at acceptance unless the brick is funded.

### 3. Automatic approval after 3 days (Take-Rate §5.11)
- **Known:** the SPEC says both sides confirm; Take-Rate auto-approves delivered work after 3 days.
- **Question:** does 3-day auto-approval replace both-sides confirmation, milestones included?
- **Blocks:** the auto-approve job.
- **Built 2026-12-17 (design/53):** read as both: both sides still confirm, and a side that has not answered 3 days after delivery is confirmed for it, marked "no answer" (`jobs.autoApprove`). A dispute raised in time stops it.

### 4. Flags for repeated mutual cancellations and prices far below market (Take-Rate §8)
- **Question:** how many mutual cancellations between one pair, in what window, raise a flag? What share below the typical price counts as "far below"?
- **Blocks:** both flags.

### 5. The introduction rule (Take-Rate §5.5)
- **Open:**
  - who decides "seen by Pantara";
  - whether the account lock also stops in-flight jobs, payouts and messages;
  - whether the worker is invoiced too (the document says it "binds both").
- **Question:** who upholds a circumvention claim, and on what evidence? Does the lock stop payouts already due? Is the worker invoiced as well?
- **Blocks:** the introduction record, the account lock and the reporter's quarter.

### 6. Bounty deadline rules (Money-Services, "Bounties")
- **Open:** entries close at the deadline, so no time is left for the poster to pick.
- **Question:** how long after the deadline may the poster pick? Who decides which entries are valid for the split? Must judges hold Pantara accounts?
- **Blocks:** the split after the deadline, and the judges mode. Today a competition with entries waits for operators after 14 days.

### 7. Crypto bricks (Money-Services, Take-Rate)
- **Known:** the documents say wallet to wallet, the fee in ordinary money at posting, and Pantara never touches crypto. The code has a USDC escrow and treasury (ADR-016) and charges plan basis points on USDC.
- **Question:** retire the USDC escrow for wallet-to-wallet bricks with the fee in fiat at posting?
- **Choices:** retire it; keep the escrow as an option.
- **Blocks:** charging the same fee on stablecoin as on card and bank.

### 8. Who may browse the Capital tab (Capital Tab)
- **Known:** the document says "only accepted members see it" and also "free to browse every raise's card". The code needs a passed investor check and a paid plan to see any card.
- **Question:** may an accepted investor without a plan browse the cards, with a plan needed for a full view? Or does seeing anything need a plan?
- **Blocks:** free browsing, and the AI summary on each card.

### 9. When the raise fee is paid (Capital Tab)
- **Known:** the document says "paid when the raise is posted". The code lists the raise at once and sends a 14-day invoice.
- **Question:**
  - Does a raise go live only once the £1,000 is paid?
  - Is the fee kept when a raise is taken down as deceiving?
- **Blocks:** the posting flow for a raise.

### 10. Paid societies (Financial Incentivisations, Part 1)
- **Question:**
  - When the owner leaves House, does the society become free, stop taking new members, or keep billing to the end of the period?
  - What are the minimum and maximum prices, and in which currencies?
- **Blocks:** paid societies. The 80/20 split can be built on the stand-in rail once these are answered.

### 11. The ten brick types (open since the 19 Oct call)
- **Known:** Money-Services names 7 kinds, plus capital.
- **Question:** name all ten.
- **Blocks:** the retainer and marketing kinds.

### 12. The Enterprise rate (Take-Rate §2)
- **Question:** what rate, what yearly minimum, and is it set per buyer company?

### 13. Escrow.com above $50,000 (Money-Services, Take-Rate §6)
- **Question:**
  - Does a funded brick over $50,000 still carry the Funded badge, when its money arrives only at approval?
  - Who opens the Escrow.com account?
- **Default taken:** none yet; capping funded bricks and bounty pools at 50,000 until Escrow.com exists is ready to build.

## AI answers (GEO)

### 14. Which engines
- **Built:** each model's API with web search, through OpenRouter, labelled an API surface.
- **Question:** is that acceptable as the spec's "at least three adapters"? Or must OpenAI Responses with web search, Gemini with Google Search grounding and Perplexity be called directly? Calling them directly needs three keys and three billing accounts.

### 15. Credits and cadence
- **Default taken:** a run is one-off, and each answer costs 1 credit (`credit_prices.ai_visibility`), returned if it fails.
- **Built 2026-11-28, opt-in:** "Every week" on `/seo/ai` (`seo.setWeekly`, 0102 `ai_vis_schedules`, the hourly `seo.weekly` job).
  - A member of a House company switches it on. The same prompts are asked each week, charged as a run they started.
  - A week that cannot run (no credits, no longer House, no prompts) is skipped. The member is told why, and nothing is charged.
  - It ends when they switch it off or leave the company.
- **Question:** what should an answer cost? Is weekly tracking wanted? Weekly tracking needs a per-company budget, because a House plan's 5,000 credits cannot carry daily runs of the spec's size.

### 16. One score
- **Known:** the client asked for one score; the spec forbids opaque scores.
- **Default taken:** each figure is shown with its count, its rule and a range.
- **Question:** is a derived score, with its formula shown, wanted on top?

### 17. Search Console and GA4
- **Question:** are they in scope? Each member would connect with Google OAuth, which needs a Google Cloud project and possibly app verification. Or should CSV import come first?

### 18. Consumer apps
- **Question:** confirm that collecting answers from the ChatGPT, Gemini, Copilot or Perplexity apps stays out (their terms; spec P2).

### 19. Classifier
- **Default taken:** brands are found by rules, so tone and recommendation strength show as not tested.
- **Question:** should a classifier model read tone? If so, which one? It should not be one of the models measured.

### 20. Samples and markets
- **Question:** please send the Air France sample reports, and name the first markets and languages (India came up on the call).

### 21. Retention
- **Open:** the spec says raw answers are "never thrown away" (§12) and also "deletion by project" (§39).
- **Question:** which wins when a company closes?

## From the call of 2026-11-26

### 22. Edits to a made piece
- **Known:** colour and name edits to a logo are free (decision 2026-11-08). On the call: "Why is it free? It's not free. This stuff uses credits" (19:03).
- **Question:** what does one edit cost, and do the free "Use this" switches between versions stay free?

### 23. Models in the picker
- **Known:** the picker lists `ENGINE_MODEL_CHOICES`, a Render setting (19:34: "Opus and the others, where are they?").
- **Question:** which models should it list? Opus costs more per credit, so its price per answer needs confirming.
