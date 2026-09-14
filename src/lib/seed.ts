import { mulberry, hash, pick, int, chance, some } from "./rng";
import { NOW, DAY, DOMAINS, REGISTRY, JURISDICTIONS, TYPE_BY_CODE } from "./taxonomy";
import { PEOPLE, ORGS, BIOS_PERSON, BIOS_ORG } from "./names";
import type {
  Member, Brick, Venture, Society, Membership, Application, Approval,
  SettlementRow, StandingEvent, DomainId, BrickState, ConsiderationPart,
  AcceptanceCriterion, CapitalBand, Consent, PersonalCard, AssetKind,
} from "./types";

const r = mulberry(0x7a11e5);

/* ── Members ─────────────────────────────────────────────────────────────── */

const CAPS: CapitalBand[] = ["none", "under-50k", "50k-250k", "250k-1m", "1m-10m", "over-10m"];
const CITIES: [string, string][] = [
  ["London", "GB"], ["Lagos", "NG"], ["Berlin", "DE"], ["Singapore", "SG"], ["Zug", "CH"],
  ["Lisbon", "PT"], ["Amsterdam", "NL"], ["Tallinn", "EE"], ["New York", "US"], ["Bangalore", "IN"],
  ["São Paulo", "BR"], ["Seoul", "KR"], ["Tokyo", "JP"], ["Paris", "FR"], ["Dubai", "AE"],
  ["Edinburgh", "GB"], ["Toronto", "CA"], ["Cape Town", "ZA"], ["Melbourne", "AU"], ["Buenos Aires", "AR"],
];

const HOBBIES = ["long-distance swimming", "letterpress", "fell running", "bread", "chess by post", "restoring bicycles", "birding", "koto", "cold-water diving", "orienteering", "bookbinding", "amateur radio", "sourdough archaeology", "night photography"];
const INTERESTS = ["monetary history", "type design", "cryptography", "urban planning", "queueing theory", "vernacular architecture", "medieval accounting", "seed banks", "clockmaking", "ocean shipping", "public transit", "soil science"];
const CAUSES = ["open climate data", "refugee legal aid", "public-domain typefaces", "river restoration", "prison education", "dialect preservation", "open surgical checklists", "municipal broadband", "seed sovereignty"];

function makeConsent(rr: () => number, open: boolean): Consent {
  return {
    recordVisibility: open ? "open" : pick(rr, ["open", "mutuals", "society"] as const),
    cardVisibility: pick(rr, ["open", "mutuals", "society", "private"] as const),
    contactable: pick(rr, ["anyone", "mutuals", "society", "nobody"] as const),
    mayIntroduce: pick(rr, ["anyone", "mutuals", "nobody"] as const),
    introductionPrice: pick(rr, [
      { kind: "share", value: 5 }, { kind: "share", value: 10 },
      { kind: "flat", value: 400 }, { kind: "flat", value: 1200 },
      { kind: "equity", value: 0.25 }, { kind: "none", value: 0 },
    ] as const) as Consent["introductionPrice"],
    mayTagIntoWork: chance(rr, 0.4),        /* each defaults to off. silence is refusal. */
    mayNameOnVenture: chance(rr, 0.45),
    mayListAsReference: chance(rr, 0.35),
    shownInNetwork: chance(rr, 0.82),
  };
}

function makePersonal(rr: () => number, handle: string): PersonalCard | null {
  if (!chance(rr, 0.62)) return null;              /* not everyone composes one */
  const fields = ["hobbies", "interests", "causes", "nationality", "age", "industry", "workedWith"];
  const vis: PersonalCard["fieldVisibility"] = {};
  for (const f of fields) vis[f] = pick(rr, ["private", "society", "mutuals", "open"] as const);
  return {
    hobbies: some(rr, HOBBIES, 1, 3),
    interests: some(rr, INTERESTS, 1, 3),
    causes: some(rr, CAUSES, 0, 2),
    nationality: pick(rr, ["British", "Nigerian", "German", "Singaporean", "Swiss", "Portuguese", "Dutch", "Estonian", "American", "Indian", "Brazilian", "Korean", "Japanese", "French", "Emirati", "Canadian", "South African", "Australian", "Argentine", "Polish", "Swedish", "Italian"] as const),
    age: int(rr, 24, 58),
    industry: pick(rr, ["Protocol", "Assurance", "Capital", "Research", "Legal", "Infrastructure", "Design"] as const),
    fieldVisibility: vis,
    bars: {
      minRungs: int(rr, 0, 4),
      capital: some(rr, CAPS, 0, 3),
      entityKind: chance(rr, 0.3) ? [pick(rr, ["person", "organisation"] as const)] : null,
      domains: some(rr, DOMAINS.map((d) => d.id), 0, 3),
      minStanding: pick(rr, [0, 0, 0, 40, 55, 65, 72] as const),
    },
    reasonLines: {},
  };
}

export const MEMBERS: Member[] = [];

/* The house account. It speaks in its own colour and nowhere else. */
MEMBERS.push({
  handle: "pantara",
  name: "Pantara",
  kind: "organisation",
  hue: 232, face: 0,
  bio: "The institution. Posts from the record, and says when the record holds no answer.",
  domains: [], capital: "none",
  joinedAt: NOW - 900 * DAY,
  identityVerified: true, entityVerified: true,
  credentials: [], location: "London", jurisdiction: "GB",
  consent: {
    recordVisibility: "open", cardVisibility: "private", contactable: "nobody",
    mayIntroduce: "nobody", introductionPrice: { kind: "none", value: 0 },
    mayTagIntoWork: false, mayNameOnVenture: false, mayListAsReference: false, shownInNetwork: false,
  },
  personal: null, tier: "house",
});

for (const [name, handle] of PEOPLE) {
  const rr = mulberry(hash(handle));
  const [city, juris] = pick(rr, CITIES);
  MEMBERS.push({
    handle, name, kind: "person",
    hue: hash(handle) % 360,
    face: hash(handle + "f") % 12,
    bio: pick(rr, BIOS_PERSON),
    domains: some(rr, DOMAINS.filter((d) => d.open).map((d) => d.id), 1, 3),
    capital: pick(rr, CAPS),
    joinedAt: NOW - int(rr, 20, 780) * DAY,
    identityVerified: chance(rr, 0.74),
    entityVerified: false,
    credentials: chance(rr, 0.18) ? [pick(rr, ["SRA 8241173", "SRA 6690142", "FCA 913442", "CREST-registered"] as const)] : [],
    location: city, jurisdiction: juris,
    consent: makeConsent(rr, chance(rr, 0.7)),
    personal: makePersonal(rr, handle),
    tier: chance(rr, 0.3) ? "operator" : "standard",
  });
}

for (const [name, handle] of ORGS) {
  const rr = mulberry(hash(handle));
  const [city, juris] = pick(rr, CITIES);
  MEMBERS.push({
    handle, name, kind: "organisation",
    hue: hash(handle) % 360,
    face: hash(handle + "f") % 12,
    bio: pick(rr, BIOS_ORG),
    domains: some(rr, DOMAINS.filter((d) => d.open).map((d) => d.id), 1, 3),
    capital: pick(rr, CAPS.slice(2)),
    joinedAt: NOW - int(rr, 60, 820) * DAY,
    identityVerified: true,
    entityVerified: chance(rr, 0.8),
    credentials: handle === "meridian" ? ["SRA 8241173"] : handle === "blackwater" || handle === "thameside" ? ["CREST-registered"] : [],
    location: city, jurisdiction: juris,
    consent: makeConsent(rr, true),
    personal: null,
    tier: "operator",
  });
}

export const MEMBER_BY_HANDLE: Record<string, Member> =
  Object.fromEntries(MEMBERS.map((m) => [m.handle, m]));

/* Two members whose record must survive their removal, and one restricted. */
MEMBER_BY_HANDLE["roland"].removed = { at: NOW - 41 * DAY, reason: "Reciprocal verification ring, upheld on appeal." };
MEMBER_BY_HANDLE["dvolkov"].restricted = { from: NOW - 12 * DAY, reason: "Three non-delivery reports inside one window. May finish held bricks." };

export const ACTIVE = MEMBERS.filter((m) => !m.removed && m.handle !== "pantara");
const HANDLES = ACTIVE.map((m) => m.handle);

/** The member reading the product. */
export const ME = "ines";

/* ── Ventures ────────────────────────────────────────────────────────────── */

const VENTURE_SEED: [string, string, string][] = [
  ["ostium", "Ostium", "A settlement layer for physical commodity delivery. Nine bricks to mainnet."],
  ["kestrel", "Kestrel", "Intent relay with a public mempool. Auditable ordering or nothing."],
  ["quarto", "Quarto", "Four-party escrow primitive. The one Pantara's own escrow reads."],
  ["tideline", "Tideline", "Onchain insurance for bridge failure. Actuarial work first."],
  ["marlstone", "Marlstone", "Permissioned RWA registry for UK agricultural land."],
  ["halyard", "Halyard", "Shipping-document attestation. Bills of lading, not JPEGs."],
  ["corvid", "Corvid", "Prediction market with a resolution court, not an oracle."],
  ["sable", "Sable", "Private payroll rails for distributed contributor sets."],
  ["fenwick", "Fenwick", "Index of settled professional rates, published weekly."],
  ["lodestar", "Lodestar Grants", "Retroactive funding pool. Every grant is a brick."],
  ["antimony", "Antimony", "Formal verification toolchain for Solidity invariants."],
  ["wrack", "Wrack", "Reorg-tolerant indexer. Depth 128 or it does not ship."],
  ["pellucid", "Pellucid", "Accessibility layer for financial interfaces."],
  ["bittern", "Bittern", "Node fleet across four jurisdictions with a public uptime record."],
];

export const VENTURES: Venture[] = VENTURE_SEED.map(([id, name, blurb], i) => {
  const rr = mulberry(hash(id));
  return {
    id, name, blurb,
    owner: HANDLES[(i * 7 + 3) % HANDLES.length],
    startedAt: NOW - int(rr, 90, 600) * DAY,
    society: null,
    jurisdiction: pick(rr, JURISDICTIONS),
  };
});

/* ── Societies ───────────────────────────────────────────────────────────── */

export const SOCIETIES: Society[] = [
  {
    id: "assurance", name: "The Assurance Room",
    blurb: "Audit firms and independent reviewers. Work priced before scope is shared.",
    owner: "blackwater", createdAt: NOW - 520 * DAY, route: "bar",
    bar: { minDelivered: 6, capital: [], entityKind: null, domains: ["SC"], minStanding: 62 },
    hideMembers: false, contentWall: "members", inDirectory: true, cap: 50, house: true,
  },
  {
    id: "ew-counsel", name: "England & Wales Counsel",
    blurb: "Solicitors on the roll. Instructions arrive as bricks with a jurisdiction field.",
    owner: "meridian", createdAt: NOW - 470 * DAY, route: "bar",
    bar: { minDelivered: 3, capital: [], entityKind: null, domains: ["LE"], minStanding: 55 },
    hideMembers: false, contentWall: "members", inDirectory: true, cap: 50, house: true,
  },
  {
    id: "night-shift", name: "Night Shift",
    blurb: "Incident response. Pager rotation across four timezones. Membership is hidden.",
    owner: "hollowpoint", createdAt: NOW - 300 * DAY, route: "invitation",
    bar: null, hideMembers: true, contentWall: "members", inDirectory: true, cap: 50, house: true,
  },
  {
    id: "first-cheque", name: "First Cheque",
    blurb: "Capital that settles through the same object as the work. Proof of funds on the door.",
    owner: "cadence", createdAt: NOW - 410 * DAY, route: "bar",
    bar: { minDelivered: 0, capital: ["1m-10m", "over-10m"], entityKind: null, domains: ["CP"], minStanding: 0 },
    hideMembers: false, contentWall: "members", inDirectory: true, cap: 50, house: true,
  },
  {
    id: "the-bench", name: "The Bench",
    blurb: "Members who have verified work for at least eight distinct counterparties.",
    owner: "pantara", createdAt: NOW - 600 * DAY, route: "bar",
    bar: { minDelivered: 12, capital: [], entityKind: null, domains: [], minStanding: 70 },
    hideMembers: false, contentWall: "public", inDirectory: true, cap: 50, house: true,
  },
  {
    id: "ostium-core", name: "Ostium Core",
    blurb: "The people holding Ostium's bricks. Deal flow stays in the room.",
    owner: "ferrous", createdAt: NOW - 200 * DAY, route: "invitation",
    bar: null, hideMembers: false, contentWall: "admins", inDirectory: false, cap: 50, house: false,
  },
  {
    id: "marlstone-reg", name: "Marlstone Regulatory",
    blurb: "Land registry work under FCA and Land Registry constraints. Closed.",
    owner: "meridian", createdAt: NOW - 150 * DAY, route: "application",
    bar: null, hideMembers: true, contentWall: "admins", inDirectory: false, cap: 50, house: false,
  },
  {
    id: "reorg", name: "Reorg",
    blurb: "Indexing, reorg depth, and arguments about finality. Nine members so far.",
    owner: "wei" in {} ? "weizhang" : "weizhang", createdAt: NOW - 95 * DAY, route: "invitation",
    bar: null, hideMembers: false, contentWall: "members", inDirectory: false, cap: 50, house: false,
  },
  {
    id: "quiet-capital", name: "Quiet Capital",
    blurb: "Cheques under £250k, no press. Invitation only, and it stays that way.",
    owner: "cadence", createdAt: NOW - 260 * DAY, route: "invitation",
    bar: null, hideMembers: true, contentWall: "admins", inDirectory: false, cap: 50, house: false,
  },
];

export const MEMBERSHIPS: Membership[] = [];
for (const s of SOCIETIES) {
  const rr = mulberry(hash(s.id));
  const size = s.house ? int(rr, 14, 34) : int(rr, 5, 16);
  const roster = some(rr, HANDLES, size, size);
  if (!roster.includes(s.owner)) roster[0] = s.owner;
  roster.forEach((h, i) => {
    MEMBERSHIPS.push({
      society: s.id, handle: h,
      role: h === s.owner ? "owner" : i < 3 ? "admin" : "member",
      since: s.createdAt + int(rr, 1, 200) * DAY,
    });
  });
}
/* Make sure the reader is in enough rooms for every society surface to have content. */
for (const id of ["assurance", "the-bench", "ostium-core", "reorg", "first-cheque"]) {
  if (!MEMBERSHIPS.some((m) => m.society === id && m.handle === ME))
    MEMBERSHIPS.push({ society: id, handle: ME, role: id === "reorg" ? "admin" : "member", since: NOW - 120 * DAY });
}

export const APPLICATIONS: Application[] = [];
{
  const rr = mulberry(0x4a91);
  for (const s of SOCIETIES.filter((x) => x.route !== "invitation")) {
    for (let i = 0; i < int(rr, 2, 6); i++) {
      const h = pick(rr, HANDLES);
      APPLICATIONS.push({
        id: `app-${s.id}-${i}`, society: s.id, handle: h, at: NOW - int(rr, 1, 90) * DAY,
        stage: pick(rr, ["waiting", "waiting", "admitted", "refused"] as const),
        refusedClause: pick(rr, ["bricks delivered ≥ 6", "standing ≥ 62", "domain includes SC", "capital band ≥ £1m"] as const),
      });
    }
  }
}

/* ── Bricks ──────────────────────────────────────────────────────────────── */

const TITLES: Record<string, string[]> = {
  "PROTO.SOL.CORE": ["Settlement core with partial-fill accounting", "Vault accounting rewrite, ERC-4626 compliant", "Collateral engine with per-asset haircuts", "Order settlement contract, batch clearing"],
  "PROTO.SOL.PERIPH": ["Router with permit2 support", "Position manager for concentrated ranges", "Fee splitter with pull payments", "Migration adapter from v2 positions"],
  "PROTO.RUST.CLIENT": ["Attestation aggregation path, spec v1.5", "Peer scoring rewrite in the gossip layer", "State pruning under the new spec", "Execution payload validation fast path"],
  "PROTO.BRIDGE": ["Light-client verification of source headers", "Withdrawal proof generator", "Message queue with replay protection", "Fraud window parameterisation"],
  "PROTO.INDEX": ["Subgraph with reorg depth 128", "Entity schema for the settlement layer", "Backfill from genesis with checkpoints", "Reorg-tolerant cursor for the event stream"],
  "PROTO.KEEPER": ["Liquidation keeper with gas ceiling", "Oracle heartbeat watcher", "Rebalance job with private mempool submission"],
  "SEC.AUDIT.FULL": ["Full review of the settlement core", "Audit of the collateral engine before launch", "Review of the bridge withdrawal path", "Full audit, vault accounting, two reviewers"],
  "SEC.AUDIT.DIFF": ["Differential review of the router change", "Diff audit, fee splitter migration", "Differential review against the audited base"],
  "SEC.FORMAL": ["Prove total supply is conserved across settlement", "Prove no withdrawal exceeds recorded balance", "Prove liquidation cannot leave bad debt"],
  "SEC.FUZZ": ["Invariant suite for the vault accounting", "Fuzz campaign against the router, 40M runs", "Stateful invariants for the collateral engine"],
  "SEC.INCIDENT": ["Incident retainer, 30-minute response window", "On-call retainer through launch week"],
  "FE.APP.SURFACE": ["Position surface against the deployed core", "Withdrawal flow with proof status", "Governance surface with live quorum", "Order entry with signed intents"],
  "FE.DESIGN.SYS": ["Interface system from the published tokens", "Component library against the design record", "Chart primitives with declared figures"],
  "FE.PERF": ["First-contentful-paint to under 1.2s on 3G", "Cut bundle by 140kB without losing routes"],
  "FE.A11Y": ["WCAG 2.2 AA remediation across the app", "Keyboard path through the whole order flow"],
  "TOKEN.SCHED": ["Supply schedule with four-year unlock", "Vesting design for contributor sets", "Cliff and unlock model with simulation"],
  "TOKEN.MECH": ["Fee mechanism under adversarial ordering", "Incentive design for relay operators", "Slashing conditions and their proofs"],
  "TOKEN.SIM": ["Agent simulation of the fee mechanism", "Adversarial simulation, 10k runs"],
  "TOKEN.LAUNCH": ["Launch contract and distribution logic", "Distribution with jurisdiction gating"],
  "INFRA.NODE": ["Four-region node operation, 99.95% floor", "Archive node with public snapshots"],
  "INFRA.RELAY": ["Relay operation with a 200ms latency ceiling", "Sequencer failover across two regions"],
  "INFRA.OBS": ["Observability build-out with 13 declared signals", "Alerting that names the row that fired"],
  "INFRA.RELEASE": ["Release pipeline with a stated rollback condition", "Canary deploys against the staging chain"],
  "LEG.EW.TOKEN": ["Token issuance opinion, England and Wales", "Opinion on distribution to UK persons"],
  "LEG.EW.CONTRIB": ["Contributor agreement for eleven contributors", "Contractor terms, England and Wales"],
  "LEG.EW.ENTITY": ["Entity structuring across GB and KY", "Foundation formation and constitutional documents"],
  "LEG.EW.IP": ["IP assignment for the contract work", "Assignment and licence-back for the design system"],
  "RES.MEASURE": ["Measure fill velocity against posted price", "Study of reorg depth on the target chain"],
  "RES.DATASET": ["Dataset of settled professional rates, 40k rows", "Bridge failure dataset with licences"],
  "RES.REPLICATE": ["Replicate the published MEV extraction result", "Replicate the liquidation cascade paper"],
  "DES.IDENT": ["Identity system with usage rules", "Mark, wordmark and the rules for both"],
  "DES.UI": ["Interface design for the settlement surface", "Seventeen surfaces on one token set"],
  "DES.DOC": ["Documentation for the withdrawal path", "Integration guide with runnable examples"],
  "GRO.DIST": ["Distribution against integrator count", "Developer relations with a stated denominator"],
  "GRO.CONTENT": ["Technical writing on the proof system", "Six posts on reorg tolerance, reviewed"],
  "CMP.FCA": ["FCA registration support, cryptoasset business", "Permission variation application"],
  "CMP.KYC": ["KYC and sanctions programme across four jurisdictions", "Provider selection and integration"],
  "CAP.SAFE": ["SAFE placement, £250k, 20% discount", "Convertible placement with a stated cap"],
  "CAP.EQUITY": ["Priced round participation, £400k", "Follow-on participation at the same terms"],
  "CAP.TOKEN": ["Token warrant placement with 12-month lockup", "Warrant with milestone release"],
  "INT.WARM": ["Introduction to a named relay operator", "Introduction to an audit firm with capacity"],
  "INT.DILIGENCE": ["Reference call on a prospective holder", "Diligence call, two prior counterparties"],
  "GAP.MEV.POLICY": ["MEV policy for the appchain — no registry type fits"],
  "GAP.DAO.PAYROLL": ["Contributor payroll across five jurisdictions — no registry type fits"],
};

const CRITERIA_POOL: Record<DomainId, string[]> = {
  PR: ["All tests pass on the target chain fork at the named block.", "Gas cost per settlement under 180,000 at the stated calldata size.", "No external call before state write in any path.", "Coverage at or above 95% on statements and branches.", "Deployed to testnet with a verified source on the explorer."],
  SC: ["Report delivered in the named firm's form, signed by two reviewers.", "Every finding carries a severity from the agreed scale and a reproduction.", "All critical and high findings either fixed or accepted in writing.", "Scope hash in the report matches the commit named on this brick."],
  FE: ["Every route renders at 1440 and at 390 with no horizontal scroll.", "Keyboard path completes the flow without a pointer.", "First contentful paint under 1.2s on the stated throttle.", "Wallet rejection, wrong network and pending states all handled."],
  LE: ["Opinion signed by a solicitor on the roll, with SRA number stated.", "Jurisdiction limited to England and Wales, stated on page one.", "Every defined term used, and every used term defined.", "Delivered before the review expiry of the form it is built on."],
  TK: ["Simulation runs reproducible from the committed seed.", "Adversary model stated and tested against.", "Unlock schedule renders to a CSV that sums to total supply."],
  IN: ["Uptime at or above the stated floor across the measurement window.", "Alerting names the row that fired, not a generic condition.", "Rollback tested and timed under 90 seconds."],
  RS: ["Replication package runs from a clean checkout.", "Denominator published beside every rate.", "Dataset licence stated and compatible with reuse."],
  DS: ["Deliverables handed over as source, not exports.", "Usage rules written, with two refused examples."],
  GR: ["Denominator stated before the window opens, not after.", "Measurement window closed and reported without adjustment."],
  CM: ["Application accepted as complete by the regulator.", "Programme documented against the named jurisdictions."],
  CP: ["Funds cleared into the named account before the instrument executes.", "Proof of funds shown without exposing balances."],
  IT: ["The subject consented in a row written before the introduction.", "Terms of the introduction agreed by the subject, not the introducer."],
};

function makeConsideration(rr: () => number, domain: DomainId, base: number): ConsiderationPart[] {
  const parts: ConsiderationPart[] = [];
  const style = r === undefined ? 0 : rr();
  if (domain === "CP") {
    parts.push({ kind: "equity", gbp: base, note: `${(base / 40000).toFixed(2)}% on a £${(base * 40 / 1e6).toFixed(1)}m post`, vesting: { months: 48, cliffMonths: 12 } });
    if (chance(rr, 0.5)) parts.push({ kind: "cash", gbp: Math.round(base * 0.2), note: "Cash component on close" });
    return parts;
  }
  if (domain === "IT") {
    parts.push({ kind: "introduction", gbp: base, note: "Priced by the person introduced, not the introducer" });
    return parts;
  }
  if (style < 0.52) {
    parts.push({ kind: "cash", gbp: base, note: "On acceptance of every criterion" });
  } else if (style < 0.7) {
    parts.push({ kind: "cash", gbp: Math.round(base * 0.6), note: "On acceptance" });
    parts.push({ kind: "token", gbp: Math.round(base * 0.4), note: `${Math.round(base * 0.4 / 0.34).toLocaleString("en-GB")} OST at £0.34`, vesting: { months: 24, cliffMonths: 6 } });
  } else if (style < 0.82) {
    parts.push({ kind: "cash", gbp: Math.round(base * 0.5), note: "On acceptance" });
    parts.push({ kind: "equity", gbp: Math.round(base * 0.5), note: "0.15% ordinary, on a £6m post", vesting: { months: 48, cliffMonths: 12 } });
  } else if (style < 0.9) {
    parts.push({ kind: "cash", gbp: Math.round(base * 0.45), note: "On acceptance" });
    parts.push({ kind: "revenue-share", gbp: Math.round(base * 0.55), note: "4% of protocol fee for 18 months", milestone: "First fee accrual" });
  } else if (style < 0.96) {
    parts.push({ kind: "convertible", gbp: base, note: "£250k cap, 20% discount", milestone: "Next priced round" });
  } else {
    parts.push({ kind: "cash", gbp: Math.round(base * 0.7), note: "On acceptance" });
    parts.push({ kind: "guarantee", gbp: Math.round(base * 0.3), note: "Parent guarantee against non-payment" });
  }
  return parts;
}

const PRICE_BY_DOMAIN: Record<DomainId, [number, number]> = {
  PR: [4_000, 68_000], SC: [9_000, 140_000], FE: [3_000, 42_000], LE: [2_400, 38_000],
  TK: [5_500, 72_000], IN: [1_800, 30_000], RS: [3_200, 46_000], DS: [2_600, 34_000],
  GR: [2_000, 24_000], CM: [6_000, 96_000], CP: [40_000, 900_000], IT: [400, 6_500],
};

const STATE_MIX: BrickState[] = [
  "open", "open", "open", "open", "open", "open", "open", "open", "open",
  "held", "held", "held", "held", "held",
  "delivered", "delivered",
  "verified", "verified", "verified", "verified", "verified", "verified",
  "settled", "settled", "settled", "settled", "settled", "settled", "settled", "settled",
  "disputed", "expired", "returned",
];

export const BRICKS: Brick[] = [];
const codeCount: Record<string, number> = {};

function nextCode(domain: DomainId): string {
  codeCount[domain] = (codeCount[domain] ?? 0) + 1;
  return `${domain}-${String(codeCount[domain] * 7 + 101).padStart(4, "0")}`;
}

const TOTAL_BRICKS = 288;
for (let i = 0; i < TOTAL_BRICKS; i++) {
  const rr = mulberry(0x9e37 + i * 2654435761);
  const type = REGISTRY[i % REGISTRY.length];
  const domain = type.domain;
  const titles = TITLES[type.code] ?? [type.name];
  const title = titles[i % titles.length];
  const [lo, hi] = PRICE_BY_DOMAIN[domain];
  const base = Math.round((lo + rr() * (hi - lo)) / 100) * 100;
  const state = STATE_MIX[(i * 5 + 3) % STATE_MIX.length];

  const issuer = HANDLES[(i * 11 + 5) % HANDLES.length];
  let holder: string | null = null;
  if (state !== "open" && state !== "expired") {
    let j = (i * 17 + 9) % HANDLES.length;
    if (HANDLES[j] === issuer) j = (j + 1) % HANDLES.length;
    holder = HANDLES[j];
  }
  if (state === "returned") holder = null;


  const postedAt = NOW - int(rr, 3, 420) * DAY;
  const windowDays = int(rr, 7, 75);
  let deadline = postedAt + windowDays * DAY;
  if (state === "open" || state === "held") deadline = NOW + int(rr, -6, 44) * DAY;
  if (state === "expired") deadline = NOW - int(rr, 2, 60) * DAY;

  const claimedAt = holder ? postedAt + int(rr, 1, 9) * DAY : undefined;
  const deliveredAt = ["delivered", "verified", "settled", "disputed"].includes(state)
    ? (claimedAt ?? postedAt) + int(rr, 3, 40) * DAY : undefined;
  /* BOTH PARTIES TICK. The holder ticks when they hand it over; the issuer
     ticks when they accept it. The job closes on the SECOND tick, which is what
     verifiedAt now means. A delivered job is one where only one side has ticked. */
  const closed = state === "verified" || state === "settled";
  const holderTick = ["delivered", "verified", "settled", "disputed"].includes(state)
    ? (deliveredAt ?? postedAt) : undefined;
  const issuerTick = closed ? (deliveredAt ?? postedAt) + int(rr, 1, 11) * DAY : undefined;
  const approvals: Brick["approvals"] = {};
  if (holderTick) approvals.holder = holderTick;
  if (issuerTick) approvals.issuer = issuerTick;
  const verifiedAt = closed ? issuerTick : undefined;
  const settledAt = state === "settled" ? (verifiedAt ?? postedAt) + int(rr, 0, 4) * DAY : undefined;

  const pool = CRITERIA_POOL[domain];
  const nCrit = int(rr, 2, 5);
  const criteria: AcceptanceCriterion[] = some(rr, pool, nCrit, nCrit).map((text, k) => ({
    id: `${i}-c${k}`,
    text,
    status:
      state === "settled" || state === "verified" ? "met" :
      state === "disputed" ? (k === 0 ? "failed" : "met") :
      state === "open" ? "proposed" : chance(rr, 0.7) ? "agreed" : "countered",
    counteredText: chance(rr, 0.12) ? "Holder proposes the stated block be the deployment block rather than the fork block." : undefined,
  }));

  const societyPick = chance(rr, 0.2) ? pick(rr, SOCIETIES).id : null;
  const visibility: Brick["visibility"] = societyPick ? (chance(rr, 0.3) ? "room" : "society") : "public";

  BRICKS.push({
    code: nextCode(domain),
    typeCode: type.code,
    domain, title,
    brief: brief(rr, type.code, title),
    state,
    issuer, holder, approvals,
    venture: chance(rr, 0.68) ? VENTURES[(i * 3) % VENTURES.length].id : null,
    society: societyPick,
    visibility,
    postedAt, deadline, claimedAt, deliveredAt, verifiedAt, settledAt,
    consideration: makeConsideration(rr, domain, base),
    criteria,
    jurisdiction: pick(rr, JURISDICTIONS),
    transferable: chance(rr, 0.42),
    opens: int(rr, 0, 460),
    watchers: int(rr, 0, 74),
    dependsOn: [],
    splitWith: chance(rr, 0.07) ? HANDLES[(i * 31 + 2) % HANDLES.length] : undefined,
    escrow: state === "open" ? undefined : {
      locked: !["settled", "returned", "expired"].includes(state),
      contract: `0x${hash(`esc${i}`).toString(16).padStart(8, "0")}${hash(`esc2${i}`).toString(16).padStart(8, "0")}`,
      releasedAt: settledAt,
    },
  });
}

function brief(rr: () => number, typeCode: string, title: string): string {
  const t = TYPE_BY_CODE[typeCode];
  const openers = [
    `${title}. Scope is fixed at issuance and the criteria below are the whole test.`,
    `${title}. The holder works against the criteria, not against a conversation.`,
    `${title}. Acceptance is tested against the lines on this brick and nothing else.`,
  ];
  const closers = [
    `Handover is source, not exports. Questions in the room, decisions on the brick.`,
    `Both parties tick this before anything releases. That is written into the escrow condition.`,
    `If the criteria are ambiguous, counter them line by line before claiming. After claiming they are fixed.`,
    `This type requires ${t?.requires.slice(0, 2).join(" and ") ?? "the registry attributes"} on the record.`,
  ];
  return `${pick(rr, openers)} ${pick(rr, closers)}`;
}

/* Dependency order inside a venture — the wall reads this. */
{
  const byVenture: Record<string, Brick[]> = {};
  for (const b of BRICKS) if (b.venture) (byVenture[b.venture] ??= []).push(b);
  for (const list of Object.values(byVenture)) {
    list.sort((a, z) => a.postedAt - z.postedAt);
    for (let i = 1; i < list.length; i++) {
      if (i % 2 === 1 && list[i - 1]) list[i].dependsOn = [list[i - 1].code];
      if (i % 5 === 0 && list[i - 2]) list[i].dependsOn = [list[i - 1].code, list[i - 2].code];
    }
  }
}


/* ── The archive ─────────────────────────────────────────────────────────
   A market that has been running for three years has a settled history, and
   without one the Race ranks nobody, the wall is two lines long and the network
   has no edges. These are closed bricks: verified or settled, dated back over
   1,100 days. Holders follow a power law — a few members have done a great deal
   of work and most have done a little, which is what a real market looks like
   and what makes a leaderboard worth reading. */
{
  const ar = mulberry(0xa2c17e);
  /* Five members are held out of the archive entirely, so the product has real
     members with zero verified deliveries. An empty record has to exist for
     "no position without a record" to mean anything. */
  const ranked = [...HANDLES].sort((a, z) => hash(a + "rank") - hash(z + "rank")).slice(0, -5);
  /* Zipf: the i-th most active member takes ~1/(i+1) of the remaining work. */
  const weights = ranked.map((_, i) => 1 / Math.pow(i + 1, 0.72));
  const total = weights.reduce((s, w) => s + w, 0);
  const cum: number[] = [];
  let acc = 0;
  for (const w of weights) { acc += w / total; cum.push(acc); }
  const pickHolder = () => { const r = ar(); return ranked[cum.findIndex((c) => r <= c)] ?? ranked[0]; };

  /* A practice. Real practitioners specialise: most of a member's history sits in
     two to four domains, with occasional excursions. Without this every deep
     record covers every domain and breadth stops distinguishing anybody. */
  const PRACTICE: Record<string, DomainId[]> = {};
  for (const h of ranked) {
    const hr = mulberry(hash(h + "practice"));
    const declared = MEMBER_BY_HANDLE[h].domains;
    const extra = some(hr, DOMAINS.map((d) => d.id), 1, 2).filter((d) => !declared.includes(d));
    PRACTICE[h] = [...declared, ...extra].slice(0, 4);
  }

  const ARCHIVE = 1180;
  for (let i = 0; i < ARCHIVE; i++) {
    const rr = mulberry(0xbeef + i * 2246822519);
    const holder = pickHolder();
    /* 86% of a member's archive sits inside their practice. */
    const practice = PRACTICE[holder] ?? DOMAINS.map((d) => d.id);
    const domain: DomainId = chance(rr, 0.86)
      ? practice[i % practice.length]
      : pick(rr, DOMAINS.map((d) => d.id));
    const inDomain = REGISTRY.filter((t) => t.domain === domain);
    const type = inDomain[(i * 7 + 3) % inDomain.length] ?? REGISTRY[0];
    const titles = TITLES[type.code] ?? [type.name];
    const title = titles[(i * 3) % titles.length];
    const [lo, hi] = PRICE_BY_DOMAIN[domain];
    const base = Math.round((lo + rr() * (hi - lo)) / 100) * 100;
    let issuer = HANDLES[(hash(`iss${i}`)) % HANDLES.length];
    if (issuer === holder) issuer = HANDLES[(hash(`iss${i}`) + 1) % HANDLES.length];

    const postedAt = NOW - int(rr, 90, 1180) * DAY;
    const claimedAt = postedAt + int(rr, 1, 12) * DAY;
    const deliveredAt = claimedAt + int(rr, 4, 60) * DAY;
    const verifiedAt = deliveredAt + int(rr, 1, 14) * DAY;
    const failed = chance(rr, 0.055);
    const state: BrickState = failed ? "returned" : chance(rr, 0.78) ? "settled" : "verified";
    const settledAt = state === "settled" ? verifiedAt + int(rr, 0, 5) * DAY : undefined;

    const pool = CRITERIA_POOL[domain];
    const nCrit = int(rr, 2, 4);
    const criteria: AcceptanceCriterion[] = some(rr, pool, nCrit, nCrit).map((text, k) => ({
      id: `a${i}-c${k}`, text, status: failed ? (k === 0 ? "failed" : "met") : "met",
    }));

    BRICKS.push({
      code: nextCode(domain), typeCode: type.code, domain, title,
      brief: brief(rr, type.code, title),
      state, issuer, holder: failed ? null : holder,
      approvals: failed ? {} : { holder: deliveredAt, issuer: verifiedAt },
      venture: chance(rr, 0.34) ? VENTURES[(i * 5) % VENTURES.length].id : null,
      society: chance(rr, 0.12) ? pick(rr, SOCIETIES).id : null,
      visibility: "public",
      postedAt, deadline: deliveredAt + int(rr, 0, 10) * DAY,
      claimedAt, deliveredAt,
      verifiedAt: failed ? undefined : verifiedAt,
      settledAt,
      consideration: makeConsideration(rr, domain, base),
      criteria,
      jurisdiction: pick(rr, JURISDICTIONS),
      transferable: chance(rr, 0.3),
      opens: int(rr, 0, 240), watchers: int(rr, 0, 30),
      dependsOn: [],
      escrow: { locked: false, contract: `0x${hash(`aesc${i}`).toString(16).padStart(8, "0")}${hash(`aesc2${i}`).toString(16).padStart(8, "0")}`, releasedAt: settledAt },
    });
    /* a returned brick still has a holder on the record, for the failure row */
    if (failed) BRICKS[BRICKS.length - 1].holder = holder;
  }
}


/* Members who have joined and not yet delivered. An empty record must exist in
   the data for "no position without a record" and "an empty record reads as
   empty" to be testable rather than asserted. */
export const NEWCOMERS = ["roland", "junia", "malik", "greta", "arjun"].filter((h) => HANDLES.includes(h));
{
  const pool = HANDLES.filter((h) => !NEWCOMERS.includes(h));
  BRICKS.forEach((b, i) => {
    if (b.holder && NEWCOMERS.includes(b.holder)) b.holder = pool[(hash(b.code) + i) % pool.length];
    if (b.holder === b.issuer) b.holder = pool[(hash(b.code) + i + 3) % pool.length];
  });
}

export const BRICK_BY_CODE: Record<string, Brick> = Object.fromEntries(BRICKS.map((b) => [b.code, b]));

/* Give the reader a real hand of work, on both sides. */
{
  const mine = BRICKS.filter((b) => ["held", "delivered", "verified", "settled", "disputed"].includes(b.state));
  for (let i = 0; i < 17; i++) { const b = mine[i * 5 % mine.length]; if (b.issuer !== ME) b.holder = ME; }
  const issued = BRICKS.filter((b) => b.holder !== ME);
  for (let i = 0; i < 14; i++) { const b = issued[(i * 13 + 4) % issued.length]; if (b.holder !== ME) b.issuer = ME; }
  for (const b of BRICKS) if (b.holder === ME && b.issuer === ME) b.issuer = HANDLES[(hash(b.code)) % HANDLES.length];
}

/* ── Approval rows ───────────────────────────────────────────────────────────
   Two per closed job, one from each side. The holder's tick says the work is
   handed over as agreed; the issuer's says it is accepted. Neither side may tick
   for the other and neither closes a job alone. */

export const APPROVALS: Approval[] = [];
BRICKS.forEach((b) => {
  if (!b.holder) return;
  const rr = mulberry(hash(b.code));
  const underContract = chance(rr, 0.41);
  const HOLDER_NOTE = [
    "Handed over against every criterion on the job, nothing outside it.",
    "Delivered from a clean checkout. The replication package is attached.",
    "Measured rather than quoted. The figures are in the artefact.",
    "Every line in the scope is covered. Nothing was added that was not asked for.",
  ];
  const ISSUER_NOTE = [
    "Tested each criterion against what was committed. It does what it says.",
    "Accepted. The figures reproduce on our side at the stated throttle.",
    "Read at 1440 and at 390. The keyboard path completes. Accepted.",
    "Matches the scope hash. Accepted and released.",
    "Checked against the signed form. Within scope and within the review date.",
  ];
  if (b.approvals.holder) APPROVALS.push({
    id: `a-${b.code}-h`, brick: b.code, by: "holder", handle: b.holder,
    counterparty: b.issuer, at: b.approvals.holder,
    note: pick(rr, HOLDER_NOTE), underContract,
  });
  if (b.approvals.issuer) APPROVALS.push({
    id: `a-${b.code}-i`, brick: b.code, by: "issuer", handle: b.issuer,
    counterparty: b.holder, at: b.approvals.issuer,
    note: pick(rr, ISSUER_NOTE), underContract,
  });
});

/* ── Settlement rows: one hold, one release per brick ────────────────────── */

export const SETTLEMENTS: SettlementRow[] = [];
for (const b of BRICKS) {
  if (!b.holder && b.state !== "expired") continue;
  const holdAt = b.claimedAt ?? b.postedAt;
  if (["held", "delivered", "verified", "settled", "disputed"].includes(b.state)) {
    b.consideration.forEach((p, idx) => {
      SETTLEMENTS.push({
        id: `h-${b.code}-${idx}`, brick: b.code, kind: "hold", at: holdAt,
        from: b.issuer, to: b.holder!, part: idx, gbp: p.gbp, asset: p.kind, frozenPrice: p.gbp,
      });
    });
  }
  if (b.state === "settled" && b.settledAt) {
    b.consideration.forEach((p, idx) => {
      const deferred = !!p.vesting || !!p.milestone;
      if (deferred && (hash(b.code + idx) % 3 === 0)) return;   /* still deferred */
      p.released = true;
      SETTLEMENTS.push({
        id: `r-${b.code}-${idx}`, brick: b.code, kind: "release", at: b.settledAt!,
        from: b.issuer, to: b.holder!, part: idx, gbp: p.gbp, asset: p.kind, frozenPrice: p.gbp,
      });
    });
  }
  if (b.state === "returned" || b.state === "expired") {
    b.consideration.forEach((p, idx) => {
      SETTLEMENTS.push({
        id: `x-${b.code}-${idx}`, brick: b.code, kind: "refund", at: b.deadline,
        from: b.issuer, to: b.issuer, part: idx, gbp: p.gbp, asset: p.kind, frozenPrice: p.gbp,
      });
    });
  }
}

/* ── Standing: an append-only log. The k-th delivery to one counterparty = 1/k ─ */

export const STANDING_LOG: StandingEvent[] = [];
{
  const kcount: Record<string, number> = {};
  const rows = [...BRICKS]
    .filter((b) => b.holder && (b.verifiedAt || b.state === "disputed" || b.state === "returned"))
    .sort((a, z) => (a.verifiedAt ?? a.deadline) - (z.verifiedAt ?? z.deadline));
  for (const b of rows) {
    const holder = b.holder!;
    const counterparty = b.issuer;
    const key = `${holder}|${counterparty}`;
    const k = (kcount[key] = (kcount[key] ?? 0) + 1);
    const isFailure = b.state === "disputed" || b.state === "returned";
    STANDING_LOG.push({
      id: `s-${b.code}`, handle: holder, at: b.verifiedAt ?? b.deadline,
      kind: isFailure ? "failure" : "completion",
      brick: b.code, counterparty, weight: 1 / k, k,
    });
  }
}
