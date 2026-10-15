# Scope deliverables audit (2026-10-15) — what the client was promised, and the proof

A fresh agent read the scope-and-timing document bullet by bullet against the code and the tests,
at commit aab98bd. Of 83 deliverables: 68 proven (code plus a test or journey), 3 built but
unproven, 3 missing, 8 deferred by rows in DEVIATIONS, 1 client-side input. What changed since:

| Finding | State now |
|---|---|
| Missing: a shared live link, staging, production, CI never run | still blocked on Rohit's access (Vercel, Neon, Resend, R2); now a DEVIATIONS row, the release script and CI workflow are written |
| Missing: Content-Security-Policy | done (`next.config.ts`, with X-Frame-Options) |
| Missing: Figure 5 tallies (delivered, taken on, failed) on the record | done (`records/queries.ts` `tallies`, `RecordSections`) |
| Unproven: performance budget | measured and recorded in DEVIATIONS (p95 ≤ 393 ms on the five places, budget 600) |
| Unproven: the colleague invite form, inbox counters, market lenses and typical price, a money tile opening its rows | journeys extended (week-1, week-3, week-4, week-2) |
| Unproven: Stripe live calls, the Claude adapter live, CI on a host, nightly backup on a host | wait on keys and access |

The security review of the same afternoon is recorded in `design/07-security.md` (corrected to what
is true) and in DEVIATIONS; its fixes are the two "security review" commits after f65013c.
