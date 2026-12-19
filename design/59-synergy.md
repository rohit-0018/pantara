# 59 · Synergy: who you could work with, and why

Checklist Part 6, items 89-95. Migration `0168_synergy`. Module `src/modules/synergy`, the shared reads in `src/core/synergy.ts`.

Synergy finds links between businesses and people on Pantara: who could supply whom, who could do whose work, who sells to the same
customers, which investor backs which raise, who could be a co-founder, a mentor or a collaborator, which two people a member knows
should meet, and what ground two members share. Each link says which way it runs, its three strongest reasons in plain words, and how
strong it is out of 100.

## What it reads (89)

Per company, in one bulk load (`facts.ts` `factsOf`), as members may see it:

| Fact | From |
|---|---|
| Industry | `company_industries` (sub-brackets) and their `industry_brackets` (core/industries) |
| Fields of work | `company_fields` kind worked; `person_preferences.sectors`; settled jobs it delivered |
| What it sells | `work_offers` of its people whose `work_cards.shown` lets members read them |
| What it is working on | its open public and members jobs (not capital, not direct), its open raise (capital brick), its project plans' unposted rows (private), its projects' open ideas (private) |
| What it needs | the same open jobs, plan rows and ideas; `company_fields` kind wanted; the field needs of its industry (`industry_field_needs`); "looking for" on social cards |
| Who it buys from and sells to | receipts: settled jobs between two companies, by industry, which move the supply map (below) |
| Who it knows | settled jobs together, vouches either way (confirmations and recommendations, the 0165 shape; ended or proven false ones left out), people it added (`synergy_added`), contacts it kept (`crm_contacts` linked to a company), companies it follows; shared societies and past companies are shared ground, not "knowing" |
| Recommendations | live recommendations by field: they count in Synergy (a reason, and the `recommended` factor); they add no points to the score |
| Proof | confirmed jobs and the trust score as the record shows them to members (`score_audience`) |
| Size, stage, place | smallest job (`person_preferences.min_job_*`), a raise's stage from its words, its cheque band; city on the record, time zone |

Never read: age, birth date, gender, ethnicity, religion, nationality, photos, or any plan, credits or payment. `FACT_NAMES` lists what is
read and a test holds it to `PROTECTED`; another test reads the loader's source for those columns.

Investor focus (industries, stages, cheque band from `person_preferences.fund_*`) is used only for a company that is an accepted investor:
`trustOf(...).investorPassed` and an investor plan (`investorTier`).

## Stored as data (90, 95.8)

| Table | What | Seeded from |
|---|---|---|
| `supply_map` | seller industry, buyer industry, weight 0-10, `hand_weight`, `receipts`, why, source hand/receipts/operator | `db/seed/system/synergy.ts` `SUPPLY`: 152 lines across the 20 brackets, including farm → food maker → wholesaler → café |
| `industry_field_needs` | industry, field of work, weight, `hand_weight`, `receipts`, source hand/receipts/operator | `NEEDS`: the fields each bracket usually needs |
| `complement_pairs` | two industries with the same customers (a < b), weight, why | `COMPLEMENTS`: 21 pairs (gym and physio, venue and caterer...) |
| `synergy_factors` | each factor's weight 0-100, label, what it means | `FACTORS` in `modules/synergy/factors.ts` (the seed imports it) |

seed:system writes all four with `on conflict do nothing`, so a release never overwrites an operator's change or what receipts taught.
An operator changes any of them at `/ops/synergy` (acts `synergy.setFactor`, `setSupply`, `setComplement`, `setNeed`, operator only).

`synergy.learnSupply` (nightly, 03:40) moves each supply line toward what members actually pay: per pair of industries with settled jobs
between them, the weight moves from `hand_weight` by `receipts_learn`% per receipt (capped at 10), and a pair with receipts but no line
gets one (source `receipts`). The fields each industry buys learn the same way (`industry_field_needs`). Idempotent: it recomputes from the
receipt count, never adds to the last value, and skips a row whose count did not change. A row an operator set (source `operator`) keeps
the operator's value. Migration 0170 gave each existing need its current weight as `hand_weight`, so a need receipts had already moved
starts from there, one step above its true hand weight.

## The links (91, 92)

`factors.ts` is pure: `skillsLink`, `supplyLink`, `complementLink`, `moneyLink`, `peopleLinks`, `introLinks`, `groundOf`, `pairLinks`.
`compute.ts` `buildLinks` runs them over candidate pairs (`candidatesFor`: same rooms, workers of what it needs, needers of what it does,
supply-map neighbours, pairs, investors and raisers, people cards; bounded), applies learning, keeps links at or above strength 12, at
most 40 per company and kind and 8 introductions per company.

| Kind | Direction | Reasons |
|---|---|---|
| supply | seller → buyer | the supply-map line's why; what the seller sells; receipts between their industries |
| skills | doer → needer | the open job, plan row, idea or wanted field it needs, with its title; size fit with its smallest job; recommendations in that field; proof |
| complement | both ways | the pair's why |
| money | investor → raiser | the raise's industry, stage and amount against what the investor backs; shown only to accepted investors, only in the Capital tab |
| people | role co-founder, mentor or collaborator, person → person | the card lines that match (looking for a co-founder and open to co-founding; mentor wanted and can offer; collaborators), as each line's audience allows ("Only me" is never used) |
| intro | for a member, between two companies it knows | why they should meet (one could do the other's work, supply it); or "X can introduce you to Y": a route through a company the member knows, never through one that hid its connections |
| shared | both ways | same society, same past company, same place, same field, when two or more of these hold and nothing else links them |

Strength is `100 × (1 − e^(−Σpoints × learn / 45))`: more reasons add less each time, never past 100. Each reason's points are the factor's
weight times how well it holds. A link stores its top three reasons only (`reasons` jsonb, checked ≤ 3).

### Stored and refreshed (efficiency)

`synergy_links` holds every link with a unique `key` (`kind:from:to:via:for[:role]`); `writeLinks` upserts on it, keeping `first_seen_at`,
`notified_at`, `revealed_at` and `led_to`, and deletes the subjects' links that no longer hold. Indexed on from, to, for, via, private, and
(strength, id) for the list's cursor.

- Incremental: `events.ts` watches what changes a company's facts (company, fields, industries, record, cards, offers, societies, jobs,
  vouches, plans, projects, adding someone) and queues `synergy.refresh` for the companies touched, merged into one waiting run a minute
  out (`queueRefresh`), so a busy minute costs one run.
- Nightly: `synergy.nightly` (04:10) recomputes everything and marks results. A release with no links yet queues one at once
  (`scripts/seed-system.ts`), so a new database does not wait for 04:10.
- Reads: every page reads stored links through `linkSeen(viewer, investor)` in SQL; nothing is computed on a page.

## Rules (95)

- **Explains itself.** Every link carries its reasons in plain words, and the card says which way it runs and its strength.
- **Privacy.** `linkSeen` is the one rule: a link is seen by its two sides; an introduction by the member it is for; a "through someone"
  link by that member only if the middle company does not hide its connections; money only by the investor, if accepted; a link marked
  not useful is hidden from that company. Each card says who sees it ("You and them", "Only you see this"...). A link found from a private
  plan row or idea is `private_to_company_id` the owner's, shown first to the owner (Links page, project panel), and reaches the other side
  only when the owner presses "Show this to them" (`synergy.reveal`, which tells the other side). `connectionWith` shows mutual companies
  only when the other side does not hide its connections. The "met at" note is the adder's alone.
- **Fair.** No protected trait is a fact or a factor (two tests).
- **Not for sale.** No plan, credit or payment is an input (a source test, and a database test: a House company and a Free company with
  the same facts get the same strength).
- **Learns from results.** `synergy.markLink` (useful, not useful) per company: a useful mark adds the `useful_bonus` reason to links of
  that kind for it, a not-useful mark hides the link from it and lowers that kind's `learn`. `markResults` records what a link led to
  (`led_to`: an accepted introduction, a paid job between the two, a deal, meaning an investor moved the matched raise to Backed in its pipeline) and those count more next
  time (`result_bonus`, and `learn` up to 1.6).
- **Quiet.** Only a link at or above `strong_at` (60) sends a notification, category "Links worth a look", at most 3 a company a run,
  once per link (`notified_at`); the rest wait on `/network/links`.
- **Options outside Pantara.** Supply and skills cards show plain searches (DuckDuckGo, OpenStreetMap, the UK companies register) for the
  field or industry and the member's place. No paid API, nothing about the member is sent.

## Where it shows (93)

1. **Adding someone** (93.1). `/network/links#add`: by @handle or record address (on Pantara), or by name with an email (one invitation,
   mail `synergy-invite`) or a link; a "met at" note only the adder sees. One tap from a profile (the Together panel's Add button), or a
   scan of the member's own QR code (`addMeCode`, landing at `/network/add?h=&p=`). Right after adding, the act goes to
   `/network/links?with=<handle>#together`: "What you could do together", both ways, read again on every render. An email never says who
   is behind it (QA 18 Dec H4): it is always kept as a name and an email with one invitation, the same reply either way. Someone added by
   email who later joins is linked by `company.created`; a member already on Pantara is linked once they add the adder back (the mail's
   button, `synergy.claimByAddBack`); either way `synergy_added.claimed_at` is set and the adder is told. The hidden contacts module stays hidden:
   this is `synergy_added`, not `crm_contacts`.
2. **Every profile** (93.2). Company record (side card, compact) and a person's profile: "How you're connected, and how you could help each
   other": work done, vouches, recommendations, societies, who added whom, companies in common; then the links both ways.
3. **Projects** (93.3). Project page fold "People you know who could do it" (`helpersForProject` + the project's private links); the plan
   page's own section. One tap: "Offer it to them first" sets the row's route to that company (`studio.setRoute`, chosen), "Invite them" on
   an open job (`jobs.invite`). Ideas: `projects.readIdeas` adds `synergy:<company>:<field>` ideas for fields the project has no piece in
   yet (`ideasFromSynergy`, three at most, strength ≥ 40).
4. **Societies** (93.4). A job posted in a society: members with a link of strength ≥ `strong_at` to the poster (not intro, money or shared
   ground, never a link private to someone) are written to `synergy_first_looks` and told at once; the poster sees "Who in X saw it first"
   on the job page.
5. **Market** (93.5). The shortlist reads `knownThrough`: "You added them; you met at …" and a strong link's first reason are reasons with
   points. Routing step 5 (`knownFor`) counts companies the owner added and companies Synergy found able to do work it needs in the field;
   `linksTo` names them "you added them".
6. **Capital** (93.6). `/capital#matched`, accepted investors only: raises matched to what they back.
7. **Pantara Life** (93.7). `/life#matches`: co-founder, mentor and collaborator links for the reader's card.
8. **Weekly brief** (93.8). Section "People worth knowing": the week's new links, strongest first, three at most.

One-tap actions on a card (94): Message (`/inbox?with=`), Introduce them (`synergy.introduce`, tells both, marks `led_to` intro), Ask X
to introduce you (`network.askIntroduction`, its own monthly allowance), Invite to the job (`jobs.invite`), Add to the plan
(`studio.setRoute`), Useful / Not useful. Each is the existing act with the owner's limits; a viewer reads the reason instead.

## Acts and tiers

| Act | Tier |
|---|---|
| `synergy.addSomeone`, `synergy.removeAdded`, `synergy.reveal`, `synergy.introduce` | commit |
| `synergy.markLink` | draft |
| `synergy.setFactor`, `setSupply`, `setComplement`, `setNeed` | never (operator) |

## Tests

`src/modules/synergy/__tests__/synergy.test.ts` (real Postgres): every kind, direction and reasons; capital only for accepted investors;
"Only me" lines unused; hidden connections; private reveal; not for sale; learning; quiet alerts; operator data; receipts; add someone
(both ways, met-at privacy, email invite and join); project helpers; society first looks; the merged refresh; the shortlist, routing,
Ideas and the brief. `rules.test.ts`: seed data on the real lists, fairness, not for sale, strength, outside options, Ideas, shortlist,
brief. `ui.test.tsx`: the card, the Together panel, the add form, the helpers panel.

## The Links page, redrawn (the user 2026-12-19: "make it more interactive, remove the AI description at the top")

The links come first. The head is the name and **Add someone**, which opens one panel (On Pantara, Invite, Your code); `#add` opens it from
anywhere, and it starts open for a company with no link and nobody added. The kinds are tiles with their counts (`KindTiles`), the people you
added a side card (`Added`). A card (`LinkCard`) draws the two marks with a line whose beads run the way the help does, the strength as a
ring, who sees it as a chip ("Only you", "You and them": 95.2), and its reasons; its actions are one row (`LinkActions`), one filled, the
rest opening in place one at a time, with Useful and Not useful as two thumbs. A private link stands only in its own section, and Show them
asks first. A reader who may not act reads why once a card. The same card serves profiles, Capital, Pantara Life and a project.
