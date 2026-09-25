/* ─── ROUND 24 · H2 · THE FIVE TEMPLATES PANTARA WROTE UP ITSELF ────────────

   ⛔ **THIS FILE IS AN INPUT TO `db:seed`. IT IS NEVER A READ PATH.** *His
   ruling is that a template is a ROW, and a module the cutter falls back to
   would make it a file with extra steps.* **`src/lib/db/templates.ts` reads the
   table and only the table; with the table empty the cutter refuses.**

   ⛔ **AND EVERY TYPE CODE HERE IS IN THE 44-CODE REGISTRY, which is checked by
   the compiler and again by `npm run cutter`.** *A template that emits a code
   the registry does not hold is a cut nobody can price.*

   > # ⛔ **THE REGISTRY IS ENTIRELY PROTOCOL WORK, AND THAT DECIDES WHICH SENTENCES CAN BE CUT AT ALL.**
   > *Driven before a template was written: the 44 codes across 12 domains are
   > protocol, security, front end, token, infrastructure, legal, research,
   > design, growth, compliance, capital and introductions — **there is no code
   > for a bakery, a registry of smallholder farms or a dog walk.***
   > **So `BRIEF-24`'s own checker sentences are three refusals and a refusal,
   > not four different cuts** — and that is the honest outcome rather than a
   > shortfall. A cutter that answered "open a vegan bakery in Lisbon" out of
   > this registry would be inventing, which is the one thing this product
   > refuses. `npm run cutter` asserts the refusals and names what each needs.

   ⚑ **THE FIRST ONE IS THE RECORD'S OWN ANSWER, MOVED.** *`content.ts`'s
   `ANALYST_OPENING` has carried these nine rows since round two as the one cut
   the product could do. It is a written-up trade and it was always a template;
   it just had nowhere to be a row.*                                           */
import type { Template } from "./types";

export const STARTERS: Template[] = [
  {
    label: "settlement-layer",
    title: "A settlement or exchange layer, taken to mainnet",
    domain: "PR",
    matches: ["settlement", "exchange", "mainnet", "protocol", "clearing", "amm", "perps", "orderbook",
      /* ⛔ ROUND 36 · N1 · THE TRADE'S OWN WORDS, WHICH WERE MISSING. *Driven: "a
         cross-chain bridge", "a zero knowledge rollup", "an MEV-resistant
         sequencer" and "a liquid restaking vault" scored ZERO against all forty
         terms — not one, not a near miss — so `refuse()` could not even name a
         nearest trade.* **These are the vocabulary of the registry this library
         is written against, and their absence was the fault, not the floor.** */
      "bridge", "rollup", "zk", "sequencer", "mev", "stablecoin", "vault", "restaking",
      "oracle", "custody", "l2", "chain"],
    source: "platform",
    /* ⛔ 0.72, AND IT IS NOT A ROUND NUMBER BY ACCIDENT. This is the cut the
       record itself is made of — most of the 1,470 jobs sit in these types —
       so it is the best-evidenced template in the library and still not a
       certainty about any particular member's sentence. */
    confidence: 0.72,
    rows: [
      { seq: 1, typeCode: "PROTO.SOL.CORE", domain: "PR", title: "Settlement core with partial-fill accounting", dependsOn: [] },
      { seq: 2, typeCode: "TOKEN.MECH", domain: "TK", title: "Fee mechanism under adversarial ordering", dependsOn: [1] },
      { seq: 3, typeCode: "SEC.FUZZ", domain: "SC", title: "Stateful invariant suite against the core", dependsOn: [1] },
      { seq: 4, typeCode: "SEC.AUDIT.FULL", domain: "SC", title: "Full review of the settlement core", dependsOn: [1, 3] },
      { seq: 5, typeCode: "LEG.EW.TOKEN", domain: "LE", title: "Token issuance opinion, England and Wales", dependsOn: [] },
      { seq: 6, typeCode: "PROTO.INDEX", domain: "PR", title: "Reorg-tolerant indexer, depth 128", dependsOn: [1] },
      { seq: 7, typeCode: "FE.APP.SURFACE", domain: "FE", title: "Position surface against the deployed core", dependsOn: [1, 6] },
      { seq: 8, typeCode: "INFRA.RELEASE", domain: "IN", title: "Release pipeline with a stated rollback condition", dependsOn: [4] },
      /* ⛔ THE GAP ROW SURVIVES THE MOVE. *Round two's Analyst wrote it rather
         than forcing the work into a type that does not fit, and a template
         that quietly dropped it would be a template that lies by tidying.* */
      { seq: 9, typeCode: "GAP.MEV.POLICY", domain: "PR", title: "Ordering policy for the sequencer — no registry type fits", dependsOn: [2], gap: true },
    ],
  },
  {
    label: "token-launch",
    title: "A token, from schedule to launch",
    domain: "TK",
    matches: ["token", "launch", "tge", "airdrop", "emission", "tokenomics", "distribution"],
    source: "platform",
    confidence: 0.6,
    rows: [
      { seq: 1, typeCode: "TOKEN.SCHED", domain: "TK", title: "Emission and unlock schedule", dependsOn: [] },
      { seq: 2, typeCode: "TOKEN.MECH", domain: "TK", title: "The mechanism the schedule serves", dependsOn: [1] },
      { seq: 3, typeCode: "TOKEN.SIM", domain: "TK", title: "Agent simulation of the schedule under stress", dependsOn: [2] },
      { seq: 4, typeCode: "LEG.EW.TOKEN", domain: "LE", title: "Issuance opinion, England and Wales", dependsOn: [1] },
      { seq: 5, typeCode: "CMP.FCA", domain: "CM", title: "Financial-promotions review of the launch material", dependsOn: [4] },
      { seq: 6, typeCode: "TOKEN.LAUNCH", domain: "TK", title: "The launch itself, against the simulated schedule", dependsOn: [3, 5] },
    ],
  },
  {
    label: "audit-and-ship",
    title: "An existing codebase reviewed and put into production",
    domain: "SC",
    matches: ["audit", "review", "ship", "production", "harden", "security", "release", "deploy",
      /* ⛔ AND THE THING BEING AUDITED. *"Get my smart contracts audited" scored
         zero: `audited` is not `audit` without stemming, and nothing in the list
         named a contract at all.* */
      "contract", "contracts", "codebase", "invariant", "fuzz", "pentest"],
    source: "platform",
    confidence: 0.64,
    rows: [
      { seq: 1, typeCode: "SEC.AUDIT.DIFF", domain: "SC", title: "Review of what changed since the last audit", dependsOn: [] },
      { seq: 2, typeCode: "SEC.FUZZ", domain: "SC", title: "Invariant suite over the paths the diff touched", dependsOn: [1] },
      { seq: 3, typeCode: "SEC.AUDIT.FULL", domain: "SC", title: "Full review, against the invariants", dependsOn: [1, 2] },
      { seq: 4, typeCode: "INFRA.OBS", domain: "IN", title: "What is watched, and what pages somebody", dependsOn: [] },
      { seq: 5, typeCode: "INFRA.RELEASE", domain: "IN", title: "Release pipeline with a stated rollback condition", dependsOn: [3, 4] },
    ],
  },
  {
    label: "app-surface",
    title: "A front end over something that already runs",
    domain: "FE",
    matches: ["app", "front", "frontend", "interface", "dashboard", "ui", "design", "website", "surface"],
    source: "platform",
    confidence: 0.55,
    rows: [
      { seq: 1, typeCode: "DES.IDENT", domain: "DS", title: "The mark, the palette and the type", dependsOn: [] },
      { seq: 2, typeCode: "FE.DESIGN.SYS", domain: "FE", title: "The components the surfaces are built from", dependsOn: [1] },
      { seq: 3, typeCode: "DES.UI", domain: "DS", title: "The screens themselves", dependsOn: [1] },
      { seq: 4, typeCode: "FE.APP.SURFACE", domain: "FE", title: "The surface, against the live system", dependsOn: [2, 3] },
      { seq: 5, typeCode: "FE.A11Y", domain: "FE", title: "Keyboard, contrast and screen reader, measured", dependsOn: [4] },
      { seq: 6, typeCode: "FE.PERF", domain: "FE", title: "What it costs to load, with a stated budget", dependsOn: [4] },
    ],
  },
  {
    label: "raise",
    title: "Raising money, and the paperwork under it",
    domain: "CP",
    matches: ["raise", "round", "investor", "safe", "equity", "fundraise", "seed", "diligence"],
    source: "platform",
    /* ⛔ THE LOWEST IN THE LIBRARY AND IT SAYS SO. Two of its five types have
       under a dozen settlements between them, so a member reading this cut is
       reading the thinnest evidence Pantara has. */
    confidence: 0.42,
    rows: [
      { seq: 1, typeCode: "LEG.EW.ENTITY", domain: "LE", title: "The entity the money goes into", dependsOn: [] },
      { seq: 2, typeCode: "CAP.SAFE", domain: "CP", title: "The instrument, and what converts when", dependsOn: [1] },
      { seq: 3, typeCode: "INT.WARM", domain: "IT", title: "Introductions to people who have done this round", dependsOn: [2] },
      { seq: 4, typeCode: "INT.DILIGENCE", domain: "IT", title: "Answering what they ask, with rows behind it", dependsOn: [3] },
      { seq: 5, typeCode: "CAP.EQUITY", domain: "CP", title: "The priced round, if the instrument converts", dependsOn: [4] },
    ],
  },
];
