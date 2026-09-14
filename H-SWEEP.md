# H · THE VERIFICATION SWEEP

**Third-party verification is removed from the platform and replaced by both
parties ticking.** This file exists because a half-applied verification model is
worse than the old one: the product would state two different rules on two
different screens. It is deleted in the commit that finishes the sweep.

## The model, before and after

| | before | after |
|---|---|---|
| who closes a job | a third party who never held it | **the issuer and the holder, both** |
| the row | `Verification { verifier, subject }` | `Approval { brick, by: "issuer" \| "holder", handle, at, note }` |
| when it closes | one verification | **two approvals, one from each side** |
| the confidence signal | distinct verifiers | **distinct counterparties** |
| a Network edge | a job a third party confirmed | **a job both parties approved** |
| a dispute | Trust decides | **Operator tier AND a signed contract, or it is a report** |

## Files

- [ ] `src/lib/types.ts` — `Brick.verifier` out, `Brick.approvals` in; `Verification` → `Approval`
- [ ] `src/lib/seed.ts` — generation: both ticks, not one verifier
- [ ] `src/lib/standing.ts` — the band reads distinct counterparties
- [ ] `src/lib/race.ts` — the tie-break column
- [ ] `src/lib/network.ts` — an edge is a mutual approval
- [ ] `src/lib/money.ts` — the cascade loses its verifier share
- [ ] `src/lib/social.ts` — "confirmations given" is now "approvals given"
- [ ] `src/lib/consensus.ts` — the conflict-of-interest refusal
- [ ] `src/lib/content.ts` — posts, quotes, report reasons, the audit table
- [ ] `src/lib/escalation.ts` — NEW: the gate and the report path
- [ ] `src/components/brick.tsx`, `Standing.tsx`, `Wall.tsx`, `Credential.tsx`
- [ ] `src/app/brick/[code]` — the approve control, both sides, and the gate
- [ ] `src/app/work`, `/record/[handle]`, `/race`, `/network`, `/trust`, `/wire`, `/`
- [ ] `SPEC.md` — the rule itself
- [ ] `MANIFEST.tsv` — every objective that named a verifier
