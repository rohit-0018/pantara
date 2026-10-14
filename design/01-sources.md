# 01 · Sources of truth and the scope boundary

## The documents, in order of authority

| Rank | Document | Where | Who wrote it | Role |
|------|----------|-------|--------------|------|
| 1 | **Scope and Timeline (final)** | `docs/Pantara_Scope_and_Timelinefinal.pdf` (11 pages, WeasyPrint, "Delivery plan · October 2026") | Us, agreed with the client | Defines WHAT is in the month, the four weekly stages, the scope agreements (§08) and the inputs we need from the client (§09). |
| 2 | **Spec Document Demo** | `docs/Spec Document Demo.pdf` (18 pages, Google Docs) | The client | Defines HOW each area must behave: 28 sections, each with "A member should be able to" and "Underneath, these must work". This is what the client will test against. |
| 3 | **The live prototype** | https://pantara1.vercel.app and the inherited code (`legacy/`) | Previous team | Defines the look, the vocabulary, and the behaviour of Race, SEO & GEO and Premium, which SCOPE §08.1 says are "based on how they work in the prototype today". |
| 4 | Handover notes | `legacy/*.md`, `legacy/audit/` | Previous team | Background. Their status claims are NOT trusted (see 02). Their design lock IS kept (see 11). |

Rule of precedence when two disagree: SCOPE wins on *whether* something is in the month;
SPEC wins on *how* it behaves; the prototype wins on *how it looks* and on the three
prototype-only areas. Anything the SPEC excludes but SCOPE includes is in (payments is the
case: SPEC ends "Not in this specification: Money movement…", SCOPE p4 adds "Payments and
trust, as shared since the specification").

## What is in the month (SCOPE p4, Figure 3 — six areas)

| Area | Sections | SPEC coverage | Ready |
|------|----------|---------------|-------|
| Accounts & companies | Account and access · People in a company · Settings · Terms and consent · Signed-out pages | SPEC §Account and access (14+7), §People inside a company (8+5), §Settings (8+4), §Terms and consent (5+3), §Signed out (7+5) | Week 1 |
| Work | Posting work · The Studio · The market · My Work · Projects | SPEC §Posting work, §The Studio, §The market, §A job, §The work list, §Projects | Week 2 |
| Money | Held funds · Crypto payments · Neobank payments · Money dashboard · Invoices | Not in SPEC. SCOPE p4 table: "Funds held against posted work and released when both sides confirm"; "Crypto and neobank payment options, including the platform fee" | Week 2 |
| Reputation | My Record · How a record looks · Trust score · Vouches · The Race | SPEC §A company record, §How a record looks to other people, §Vouches. Trust score: SCOPE p4 "built from verification and confirmed work, designed to resist gaming". Race: prototype. | Week 3 |
| People & network | Finding a company · Messages and feed · Societies · The network · Two companies together | SPEC §Finding a company, §Messages, §The feed, §Societies, §The network, §Two companies together | Week 3 |
| Intelligence & operations | The assistant · SEO & GEO · Premium and credits · Notifications and search · Administration and support | SPEC §The assistant, §Prices and market data, §Notifications, §Search, §Administration, §Help and support. SEO & GEO and Premium: prototype (SCOPE §08.1). | Week 4 |

Underneath every area (SCOPE p4 footer): SPEC §Security and access control, §The platform
underneath, §What every screen owes.

Also in (SCOPE p4 "Payments and trust"): **Verification** — "Identity checks before work,
and an investor check for capital bricks".

## What is NOT in the month (SCOPE §08.3)

Pantara Flows · The Consensus · The Clerk · AI legal assistant. These exist in the
prototype (`/flows`, `/consensus`, `/clerk`). They are not built; their routes are removed
from navigation in the new build and the "Later stage" note is recorded in the deviations
log. (Price references — "Typical prices in the market and suggested prices in the Studio",
SCOPE p9 — ARE in, as SPEC §Prices and market data; that is the part of the Consensus that
survives.)

## Flexibility clause (SCOPE §08.4)

"Slight deviations in either direction are allowed within the agreed tabs … A simple
running list of these adjustments is kept so both sides have visibility." That list is
`design/DEVIATIONS.md`. Every deviation gets a row: date, what, why, which side raised it.

## Inputs we still need from the client (SCOPE §09)

| Input | Blocks | Our default until answered |
|-------|--------|----------------------------|
| Payment preferences: currencies, providers and fees | 08-payments: rail adapters, fee constant | GBP + USDC; Stripe Connect for fiat; fee 2.5% (the prototype's displayed constant, `legacy:src/lib/money.ts`) shown as "proposed" |
| Preferred identity-check provider | 06 §Verification | Port with a manual-review adapter; Sumsub/Veriff/Persona adapters are a one-file addition |
| How held funds are handled when the two sides disagree | 08 §Disputes | Funds stay held; an operator decision releases/refunds/splits; recorded with reason (SPEC §Administration · U3) |
| Launch focus across industries | 04 §Fields | Fields are data, seeded with the prototype's 12 crypto-protocol fields; adding a field is a row, not code |
| Notes from the legal team | Terms, data policy, client-money boundary | Terms v1 is a placeholder marked "awaiting counsel" |

## The spec as a checklist

The SPEC has 29 sections. Counted from the extracted text: 268 "should be able to" lines and
142 "underneath" lines, 410 in all (§The platform underneath has its 9 "team should" lines
and then 12 more that restate them; both are counted; §What every screen owes has no
"underneath" list). `06-modules.md` maps every one of them to a module, an act or a query, and a
test. The traceability table is generated into `design/TRACE.tsv` by `npm run trace` once
the modules exist; until then it is maintained by hand in 06.
