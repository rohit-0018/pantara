import type { Domain, DomainId, RegistryType } from "./types";

export const NOW = Date.UTC(2026, 8, 12, 9, 0, 0);
export const DAY = 86_400_000;

/* Bounded launch (Market objective 18): open where deliverables are objectively
   verifiable and demand already exists. Crypto protocol construction is among
   the first — development, launch contracts, front end design. */
export const DOMAINS: Domain[] = [
  { id: "PR", name: "Protocol Engineering", gloss: "Contracts, consensus clients, bridges, indexers", open: true },
  { id: "SC", name: "Security & Audit", gloss: "Review, formal methods, invariant testing", open: true, requiresCredential: "audit-firm" },
  { id: "FE", name: "Front End", gloss: "Application surfaces against a deployed contract", open: true },
  { id: "TK", name: "Mechanism & Tokenomics", gloss: "Supply schedules, incentive design, simulation", open: true },
  { id: "IN", name: "Infrastructure", gloss: "Nodes, relays, observability, release engineering", open: true },
  { id: "LE", name: "Legal", gloss: "England and Wales. German law excluded.", open: true, requiresCredential: "sra" },
  { id: "RS", name: "Research & Data", gloss: "Measurement, replication, datasets", open: true },
  { id: "DS", name: "Design", gloss: "Identity, interface, documentation craft", open: true },
  { id: "GR", name: "Growth", gloss: "Distribution against a measurable denominator", open: false },
  { id: "CM", name: "Compliance", gloss: "Licensing, registration, regulatory filings", open: false, requiresCredential: "fca" },
  { id: "CP", name: "Capital", gloss: "Investment settled through the same object as work", open: true },
  { id: "IT", name: "Introductions", gloss: "Priced, with a consenting subject", open: true },
];

export const DOMAIN_BY_ID: Record<DomainId, Domain> = Object.fromEntries(
  DOMAINS.map((d) => [d.id, d]),
) as Record<DomainId, Domain>;

const T = (
  code: string, domain: DomainId, name: string, requires: string[], gap = false,
): RegistryType => ({
  code, domain, name, requires,
  admittedAt: NOW - (400 + code.length * 11) * DAY,
  admittedBy: "pantara",
  ...(gap ? { gap: true } : {}),
});

export const REGISTRY: RegistryType[] = [
  T("PROTO.SOL.CORE", "PR", "Solidity core contract", ["target chain", "test coverage floor", "upgrade pattern"]),
  T("PROTO.SOL.PERIPH", "PR", "Solidity periphery contract", ["target chain", "interface spec"]),
  T("PROTO.RUST.CLIENT", "PR", "Rust consensus client work", ["spec version", "network"]),
  T("PROTO.BRIDGE", "PR", "Cross-chain bridge component", ["source chain", "target chain", "proof system"]),
  T("PROTO.INDEX", "PR", "Indexer or subgraph", ["chain", "entity schema", "reorg depth"]),
  T("PROTO.KEEPER", "PR", "Keeper or automation job", ["trigger condition", "gas ceiling"]),
  T("SEC.AUDIT.FULL", "SC", "Full audit engagement", ["scope hash", "firm licence", "report form"]),
  T("SEC.AUDIT.DIFF", "SC", "Differential audit of a change", ["base commit", "head commit"]),
  T("SEC.FORMAL", "SC", "Formal verification of an invariant", ["invariant statement", "prover"]),
  T("SEC.FUZZ", "SC", "Invariant and fuzz suite", ["invariant list", "run budget"]),
  T("SEC.INCIDENT", "SC", "Incident response retainer", ["response window", "escalation path"]),
  T("FE.APP.SURFACE", "FE", "Application surface", ["contract address", "network", "wallet set"]),
  T("FE.DESIGN.SYS", "FE", "Interface system implementation", ["token source", "framework"]),
  T("FE.PERF", "FE", "Front end performance work", ["measured baseline", "target metric"]),
  T("FE.A11Y", "FE", "Accessibility remediation", ["conformance target", "audit source"]),
  T("TOKEN.SCHED", "TK", "Supply schedule and vesting design", ["total supply", "unlock horizon"]),
  T("TOKEN.MECH", "TK", "Mechanism design", ["objective function", "adversary model"]),
  T("TOKEN.SIM", "TK", "Agent simulation of a mechanism", ["agent classes", "run count"]),
  T("TOKEN.LAUNCH", "TK", "Launch contract and distribution", ["distribution form", "jurisdiction"]),
  T("INFRA.NODE", "IN", "Node operation", ["network", "uptime floor", "region"]),
  T("INFRA.RELAY", "IN", "Relay or sequencer operation", ["network", "latency ceiling"]),
  T("INFRA.OBS", "IN", "Observability build-out", ["signal list", "retention"]),
  T("INFRA.RELEASE", "IN", "Release engineering", ["pipeline", "rollback condition"]),
  T("LEG.EW.TOKEN", "LE", "Token issuance opinion, England and Wales", ["sra number", "jurisdiction", "review expiry"]),
  T("LEG.EW.CONTRIB", "LE", "Contributor agreement, England and Wales", ["sra number", "entity kind"]),
  T("LEG.EW.ENTITY", "LE", "Entity formation and structuring", ["sra number", "entity kind"]),
  T("LEG.EW.IP", "LE", "Intellectual property assignment", ["sra number", "work product scope"]),
  T("RES.MEASURE", "RS", "Measurement study", ["hypothesis", "data source", "replication path"]),
  T("RES.DATASET", "RS", "Dataset construction", ["schema", "licence", "row count floor"]),
  T("RES.REPLICATE", "RS", "Replication of a published result", ["source paper", "tolerance"]),
  T("DES.IDENT", "DS", "Identity system", ["deliverable list", "usage rules"]),
  T("DES.UI", "DS", "Interface design", ["surface list", "breakpoint set"]),
  T("DES.DOC", "DS", "Documentation craft", ["audience", "depth"]),
  T("GRO.DIST", "GR", "Distribution against a denominator", ["denominator", "measurement window"]),
  T("GRO.CONTENT", "GR", "Technical content", ["subject", "review path"]),
  T("CMP.FCA", "CM", "FCA registration support", ["fca reference", "permission sought"]),
  T("CMP.KYC", "CM", "KYC and sanctions programme", ["jurisdiction set", "provider"]),
  T("CAP.SAFE", "CP", "SAFE or convertible placement", ["cap", "discount", "proof of funds"]),
  T("CAP.EQUITY", "CP", "Priced equity round participation", ["instrument", "jurisdiction"]),
  T("CAP.TOKEN", "CP", "Token warrant placement", ["warrant form", "lockup"]),
  T("INT.WARM", "IT", "Warm introduction, subject consenting", ["subject consent row", "terms"]),
  T("INT.DILIGENCE", "IT", "Reference call on a counterparty", ["subject consent row"]),
  /* Gap rows: the Analyst writes these where no existing type fits. */
  T("GAP.MEV.POLICY", "PR", "MEV policy authoring for an appchain", ["— no type fits: flagged"], true),
  T("GAP.DAO.PAYROLL", "CM", "Multi-jurisdiction contributor payroll", ["— no type fits: flagged"], true),
];

export const TYPE_BY_CODE: Record<string, RegistryType> = Object.fromEntries(
  REGISTRY.map((t) => [t.code, t]),
);

export const JURISDICTIONS = [
  "GB", "US", "DE", "SG", "CH", "AE", "PT", "NL", "FR", "EE", "KY", "BR", "NG", "IN", "JP", "KR", "AU", "CA", "ZA", "AR",
] as const;

export const JURISDICTION_NAME: Record<string, string> = {
  GB: "United Kingdom", US: "United States", DE: "Germany", SG: "Singapore", CH: "Switzerland",
  AE: "United Arab Emirates", PT: "Portugal", NL: "Netherlands", FR: "France", EE: "Estonia",
  KY: "Cayman Islands", BR: "Brazil", NG: "Nigeria", IN: "India", JP: "Japan", KR: "South Korea",
  AU: "Australia", CA: "Canada", ZA: "South Africa", AR: "Argentina",
};
