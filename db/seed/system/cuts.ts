// The five trades the prototype wrote up (legacy:src/lib/cut/starters.ts), as rows of cut_templates. Rows carry no prices: prices come from settled work.
export type CutRow = { seq: number; typeCode: string; field: string; title: string; dependsOn: number[]; gap?: boolean };
export type CutTemplate = { label: string; title: string; field: string; matches: string[]; confidence: number; rows: CutRow[] };

export const CUT_TEMPLATES: CutTemplate[] = [
  {
    label: "settlement-layer", title: "A settlement or exchange layer, taken to mainnet", field: "PR", confidence: 0.72,
    matches: ["settlement", "exchange", "mainnet", "protocol", "clearing", "amm", "perps", "orderbook", "bridge", "rollup", "zk", "sequencer", "mev", "stablecoin", "vault", "restaking", "oracle", "custody", "l2", "chain"],
    rows: [
      { seq: 1, typeCode: "PROTO.SOL.CORE", field: "PR", title: "Settlement core with partial-fill accounting", dependsOn: [] },
      { seq: 2, typeCode: "TOKEN.MECH", field: "TK", title: "Fee mechanism under adversarial ordering", dependsOn: [1] },
      { seq: 3, typeCode: "SEC.FUZZ", field: "SC", title: "Stateful invariant suite against the core", dependsOn: [1] },
      { seq: 4, typeCode: "SEC.AUDIT.FULL", field: "SC", title: "Full review of the settlement core", dependsOn: [1, 3] },
      { seq: 5, typeCode: "LEG.EW.TOKEN", field: "LE", title: "Token issuance opinion, England and Wales", dependsOn: [] },
      { seq: 6, typeCode: "PROTO.INDEX", field: "PR", title: "Reorg-tolerant indexer, depth 128", dependsOn: [1] },
      { seq: 7, typeCode: "FE.APP.SURFACE", field: "FE", title: "Position surface against the deployed core", dependsOn: [1, 6] },
      { seq: 8, typeCode: "INFRA.RELEASE", field: "IN", title: "Release pipeline with a stated rollback condition", dependsOn: [4] },
      { seq: 9, typeCode: "GAP.MEV.POLICY", field: "PR", title: "Ordering policy for the sequencer — no registry type fits", dependsOn: [2], gap: true },
    ],
  },
  {
    label: "token-launch", title: "A token, from schedule to launch", field: "TK", confidence: 0.6,
    matches: ["token", "launch", "tge", "airdrop", "emission", "tokenomics", "distribution"],
    rows: [
      { seq: 1, typeCode: "TOKEN.SCHED", field: "TK", title: "Emission and unlock schedule", dependsOn: [] },
      { seq: 2, typeCode: "TOKEN.MECH", field: "TK", title: "The mechanism the schedule serves", dependsOn: [1] },
      { seq: 3, typeCode: "TOKEN.SIM", field: "TK", title: "Agent simulation of the schedule under stress", dependsOn: [2] },
      { seq: 4, typeCode: "LEG.EW.TOKEN", field: "LE", title: "Issuance opinion, England and Wales", dependsOn: [1] },
      { seq: 5, typeCode: "CMP.FCA", field: "CM", title: "Financial-promotions review of the launch material", dependsOn: [4] },
      { seq: 6, typeCode: "TOKEN.LAUNCH", field: "TK", title: "The launch itself, against the simulated schedule", dependsOn: [3, 5] },
    ],
  },
  {
    label: "audit-and-ship", title: "An existing codebase reviewed and put into production", field: "SC", confidence: 0.64,
    matches: ["audit", "review", "ship", "production", "harden", "security", "release", "deploy", "contract", "contracts", "codebase", "invariant", "fuzz", "pentest"],
    rows: [
      { seq: 1, typeCode: "SEC.AUDIT.DIFF", field: "SC", title: "Review of what changed since the last audit", dependsOn: [] },
      { seq: 2, typeCode: "SEC.FUZZ", field: "SC", title: "Invariant suite over the paths the diff touched", dependsOn: [1] },
      { seq: 3, typeCode: "SEC.AUDIT.FULL", field: "SC", title: "Full review, against the invariants", dependsOn: [1, 2] },
      { seq: 4, typeCode: "INFRA.OBS", field: "IN", title: "What is watched, and what pages somebody", dependsOn: [] },
      { seq: 5, typeCode: "INFRA.RELEASE", field: "IN", title: "Release pipeline with a stated rollback condition", dependsOn: [3, 4] },
    ],
  },
  {
    label: "app-surface", title: "A front end over something that already runs", field: "FE", confidence: 0.55,
    matches: ["app", "front", "frontend", "interface", "dashboard", "ui", "design", "website", "surface"],
    rows: [
      { seq: 1, typeCode: "DES.IDENT", field: "DS", title: "The mark, the palette and the type", dependsOn: [] },
      { seq: 2, typeCode: "FE.DESIGN.SYS", field: "FE", title: "The components the surfaces are built from", dependsOn: [1] },
      { seq: 3, typeCode: "DES.UI", field: "DS", title: "The screens themselves", dependsOn: [1] },
      { seq: 4, typeCode: "FE.APP.SURFACE", field: "FE", title: "The surface, against the live system", dependsOn: [2, 3] },
      { seq: 5, typeCode: "FE.A11Y", field: "FE", title: "Keyboard, contrast and screen reader, measured", dependsOn: [4] },
      { seq: 6, typeCode: "FE.PERF", field: "FE", title: "What it costs to load, with a stated budget", dependsOn: [4] },
    ],
  },
  {
    label: "raise", title: "Raising money, and the paperwork under it", field: "CP", confidence: 0.42,
    matches: ["raise", "round", "investor", "safe", "equity", "fundraise", "seed", "diligence"],
    rows: [
      { seq: 1, typeCode: "LEG.EW.ENTITY", field: "LE", title: "The entity the money goes into", dependsOn: [] },
      { seq: 2, typeCode: "CAP.SAFE", field: "CP", title: "The instrument, and what converts when", dependsOn: [1] },
      { seq: 3, typeCode: "INT.WARM", field: "IT", title: "Introductions to people who have done this round", dependsOn: [2] },
      { seq: 4, typeCode: "INT.DILIGENCE", field: "IT", title: "Answering what they ask, with rows behind it", dependsOn: [3] },
      { seq: 5, typeCode: "CAP.EQUITY", field: "CP", title: "The priced round, if the instrument converts", dependsOn: [4] },
    ],
  },
];
