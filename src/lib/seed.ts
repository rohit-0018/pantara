import { mulberry, hash, pick, int, chance, some } from "./rng";
import { aClaim } from "./registrations";
import { NOW, DAY, DOMAINS, REGISTRY, JURISDICTIONS, TYPE_BY_CODE } from "./taxonomy";
import { PEOPLE, ORGS, BIOS_PERSON, BIOS_ORG } from "./names";
import { firstLineFor } from "./geo/analyst";

/** the reading the signed scan brick was written against, stated once so the
    brief and the evidence page cannot disagree about it */
const SCAN_READ = "4% of 1,980,000 monthly searches, against a median of 38%";
import type {
  Member, Brick, Venture, Society, Membership, Application, Approval,
  SettlementRow, StandingEvent, DomainId, BrickState, ConsiderationPart,
  AcceptanceCriterion, CapitalBand, Consent, PersonalCard, AssetKind,
  Block, BlockState, PriorRole,
} from "./types";

/* ⛔ ROUND 12 · G0 · THE TRUNK STREAM THAT WAS NEVER A TRUNK.
   `const r = mulberry(0x7a11e5)` stood here from the first commit — the stream
   a reader would assume this whole file draws from, and it was DECLARED AND
   NEVER DRAWN FROM. Fourteen streams in this file and not one of them was it.
   `npm run seed --selftest` found it by injecting a draw into it and watching
   nothing move, which read as a broken gate for ten minutes and was a broken
   assumption. Removing it moves nothing — and that is not a claim, it is the
   one thing this round can now prove: the record hash is identical either side
   of this deletion. The real trunk is `ar` at the archive, and it is named
   there. (`ROUND-15`: a rule in the record that nothing reads is not a rule.) */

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
      /* ⛔ RE-DERIVED ONTO THE TRUST SCALE — the map is above `SOCIETIES`. */
      minStanding: pick(rr, [0, 0, 0, 28, 30, 39, 48] as const),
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
  registrations: [], location: "London", jurisdiction: "GB",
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
    /* ⛔ ROUND 25 · J2 · THESE WERE PLAUSIBLE REAL REGISTRATIONS AND ONE OF THEM
       WAS WORN BY TWO PEOPLE. *A regulator's prefix followed by six or seven
       digits is the shape those registers actually issue, so every one of the
       four could have been somebody's — and the strings are not repeated here,
       because `npm run credentials` fails on the SHAPE wherever it appears,
       including in a comment explaining that it is gone.* **On
       a platform whose entire pitch is proof rather than claims.**
       ✅ **THE FORM CANNOT COLLIDE AND IS INVALID ON SIGHT:** a registry issues
       digits; it does not issue the word SPECIMEN. `npm run credentials` fails
       the build on anything shaped like a real one.
       ⛔ **AND THE POOL IS STILL FOUR LONG, WHICH IS NOT A COINCIDENCE.**
       `CLAUDE.md` §①: `pick(rr, xs)` scales the draw by `xs.LENGTH`, so a pool
       that grew or shrank here would re-roll every draw after it across the
       whole record — with a green build, green types and a green walk.
       ⛑ **AND IT WAS PROVEN RATHER THAN ASSUMED.** *`npm run seed` reported 30
       rows moved against 15 members carrying a credential, which reads exactly
       like a shift. It is not: **every member is digested in TWO chapters**,
       `ACTIVE/<handle>` and `MEMBERS/<handle>`. Driven by reverting to the old
       strings (green), then changing the three ORG rows alone — 6 rows for 3
       members.* **A count that looks like a re-roll is a hypothesis until the
       arithmetic is closed.** */
    /* ⛔ ROUND 39 · N2 · THE TWO DRAWS ARE UNTOUCHED AND THAT IS THE WHOLE
       CARE TAKEN HERE. *`BRIEF-39`'s own trap: the fixture deals a registration
       off the shared stream with a coin flip AND a pick, and the draw COUNT may
       not change — a marker goes on the VALUE, never into the roll.* **So
       `chance` still fires, `pick` still fires, from the same pool in the same
       order; only the shape wrapped around the result is different.**
       ⛑ **AND NOTHING SETS `confirmedAt`, WHICH IS THE POINT** — every seeded
       registration is what his ruling calls a declared number: recorded, shown,
       opening nothing. *It needs no draw to be unconfirmed.* */
    registrations: aClaim(chance(rr, 0.18) ? [pick(rr, ["SRA SPECIMEN-0001", "SRA SPECIMEN-0002", "FCA SPECIMEN-0001", "CREST SPECIMEN"] as const)] : [], NOW - 400 * DAY),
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
    /* ⛔ ROUND 25 · J2 · `meridian` HARDCODED ONE OF THE FOUR THE POOL ABOVE
       ALSO DEALT — so one solicitor's number was worn by two members. It has
       its own specimen now, and no two members share a real-shaped string. */
    /* ⛔ ROUND 39 · N2 · HARDCODED, SO NO DRAW IS INVOLVED EITHER WAY. */
    registrations: aClaim(handle === "meridian" ? ["SRA SPECIMEN-0003"] : handle === "blackwater" || handle === "thameside" ? ["CREST SPECIMEN"] : [], NOW - 400 * DAY),
    location: city, jurisdiction: juris,
    consent: makeConsent(rr, true),
    personal: null,
    tier: "operator",
  });
}

export const MEMBER_BY_HANDLE: Record<string, Member> =
  Object.fromEntries(MEMBERS.map((m) => [m.handle, m]));

/* ⛔ ROUND 10 · §AI3 · THE PAST TRACK RECORD, AND IT IS DELIBERATELY SPARSE.
   *"Plus a linked past track record, added if the member wishes."* Added IF
   THEY WISH is the whole shape of the feature, so most members have none and
   the surface has to be correct when there is nothing there. Seeded on a
   minority — roughly one member in three, deterministically — because a field
   every member fills in is not an optional field, it is a required one with a
   nicer name, and a demo where everybody has filled it in cannot show what the
   empty case looks like.

   ⚑ And no dates that this product could be tempted to compute with. `when` is
   the member's own string, because a history Pantara cannot verify is a
   history Pantara must not arithmetic on. */
const PRIOR_POOL: PriorRole[] = [
  { org: "Ostium Systems", role: "Protocol engineer", when: "2019–2023", note: "Settlement layer, three chains.", domain: "PR" },
  { org: "Marlstone", role: "Compliance lead", when: "four years to 2022", note: "Built the reporting the regulator eventually asked for.", domain: "CP" },
  { org: "Northgate Audit", role: "Senior reviewer", when: "2017–2021", note: "Financial statements, mid-market.", domain: "SC" },
  { org: "Kestrel Labs", role: "Head of infrastructure", when: "2020–2024", note: "Two data centres and the migration between them.", domain: "IN" },
  { org: "Bramley & Co", role: "Solicitor", when: "2015–2020", note: "Commercial contracts.", domain: "LE" },
  { org: "Freelance", role: "Interface design", when: "six years to 2023", note: "Mostly fintech, mostly under NDA.", domain: "DS" },
  { org: "Thameside Capital", role: "Analyst", when: "2018–2022", domain: "CP" },
  { org: "Verity Reorg", role: "Restructuring associate", when: "2016–2019", note: "Eleven processes, two contested.", domain: "GR" },
];
for (const m of MEMBERS) {
  if (m.handle === "pantara") continue;
  const rr = mulberry(hash(m.handle + "prior"));
  if (!chance(rr, 0.34)) continue;
  const n = int(rr, 1, 3);
  const pool = [...PRIOR_POOL];
  m.prior = Array.from({ length: n }, () => pool.splice(int(rr, 0, pool.length - 1), 1)[0]).filter(Boolean);
}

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

/* ─── ⛔ ROUND 28 · L4 · EVERY `minStanding` IS RE-DERIVED ONTO THE TRUST SCALE ──

   > **`BRIEF-28` L4: "`Society.bar.minStanding` reads the trust score, and the
   > seeded bars are re-derived onto the new scale in the same act — a bar of
   > `62` must not silently mean two things before and after."**

   *The old bars were written against `standingOf().score`, the Beta posterior
   MEAN, whose population runs 0–95 with a median of 85. The trust score runs
   20–80 with a median of 62 over the same 64 members.* **A number carried
   across unchanged would not be a stricter or a looser bar — it would be a
   different question.**

   ⛔ **THE MAP, AND IT IS DERIVED RATHER THAN CHOSEN: each new bar is the value
   that keeps the SAME NUMBER OF MEMBERS CLEARING IT.** *Driven over all 64 with
   `trustOf` and `standingOf` side by side:*

       old →  new    who cleared it, before → after
        0  →   0     ⛔ NO BAR STAYS NO BAR. *A room with no standing bar must
                        not acquire one; `0` is an absence, not a value.*
       40  →  28     61 → 61
       55  →  30     61 → 60   ⚑ *the exact preserving value is 28, the same as
                        40's — the old scale did not distinguish them. One step
                        up keeps the two tiers apart and costs one member.*
       62  →  36     58 → 58
       65  →  39     57 → 57
       70  →  46     52 → 52
       72  →  48     52 → 51   ⚑ *same one-step separation, from 70's 46.*
       84  →  59     36 → 36
       94  →  75      4 →  4

   ⛔ **AND NOT ONE DRAW MOVED.** *`pick(rr, [...])` scales by the pool's LENGTH
   and `int(rr, a, b)` consumes one draw whatever its range — the landmine in
   `CLAUDE.md` §① is about a draw added, removed or repositioned, and this
   changes VALUES only.* **`npm run seed --accept` blessed it and the diff is
   the commit saying so.**                                                    */
export const SOCIETIES: Society[] = [
  {
    id: "assurance", name: "The Assurance Room",
    blurb: "Audit firms and independent reviewers. Work priced before scope is shared.",
    owner: "blackwater", createdAt: NOW - 520 * DAY, route: "bar",
    bar: { minDelivered: 6, capital: [], entityKind: null, domains: ["SC"], minStanding: 36 },
    hideMembers: false, contentWall: "members", inDirectory: true, cap: 50, house: true,
  },
  {
    id: "ew-counsel", name: "England & Wales Counsel",
    blurb: "Solicitors on the roll. Instructions arrive as bricks with a jurisdiction field.",
    owner: "meridian", createdAt: NOW - 470 * DAY, route: "bar",
    bar: { minDelivered: 3, capital: [], entityKind: null, domains: ["LE"], minStanding: 30 },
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
    bar: { minDelivered: 12, capital: [], entityKind: null, domains: [], minStanding: 46 },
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
    blurb: "Indexing, reorg depth, and arguments about finality.",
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

/* §AF1 · A BRICK CARRIES A PAYMENT SHAPE, NOT A SINGLE PRICE.
   Roughly a third of jobs put something in the holder's hands on signing — the
   issuer takes that risk to get the work started, and a person who cannot carry
   a job for two months unpaid is looking for exactly that row. The rest follows
   on delivery, on the second tick, or on a schedule that outlives the job. */
function timings(rr: () => number, parts: ConsiderationPart[]): ConsiderationPart[] {
  /* an instrument that vests or accrues is paid over time by definition */
  for (const p of parts) {
    if (p.vesting) { p.when = "on-schedule"; p.schedule = { months: p.vesting.months, from: "confirmation" }; }
    else if (p.kind === "revenue-share") { p.when = "on-schedule"; p.schedule = { months: 18, from: "delivery" }; }
    else if (p.kind === "convertible" || p.kind === "guarantee") p.when = "on-confirmation";
    else p.when = "on-confirmation";
  }
  /* the up-front offer: the first cash part moves to signing, whole or split */
  const cash = parts.find((p) => p.kind === "cash");
  const roll = rr();
  if (cash && roll < 0.18) {
    /* a deposit — part of the cash lands before the work does */
    const share = roll < 0.07 ? 0.5 : roll < 0.13 ? 0.3 : 0.25;
    const up = Math.round(cash.gbp * share / 50) * 50;
    if (up > 0 && up < cash.gbp) {
      cash.gbp -= up;
      parts.unshift({ kind: "cash", gbp: up, note: `${Math.round(share * 100)}% deposit, released when the brick is taken`, when: "on-signing" });
    }
  } else if (cash && roll < 0.24) {
    /* paid entirely up front. Rare, and the market lens for it exists. */
    cash.when = "on-signing";
    cash.note = "Paid in full when the brick is taken";
  } else if (!cash && roll < 0.3 && parts.length) {
    parts[0].when = "on-delivery";
  }
  /* a job where the holder hands it over and is paid before the issuer ticks */
  if (rr() < 0.22) { const d = parts.find((p) => p.when === "on-confirmation"); if (d) d.when = "on-delivery"; }
  return parts;
}

/* ⛔ ROUND 15 · §M5 · THE EDGE BETWEEN THE MONEY AND THE TEST.
   `BRIEF-7` §AF gave every component a TIMING — on signing, on delivery, on
   confirmation, on a schedule. What no component had was a CONDITION: which of
   this job's own criteria releases it. So a two-part job said "60% on
   acceptance, 40% on a 24-month vest" and the three ordered criteria beside it
   were decoration as far as the money was concerned.

   ⛔ IT BINDS A MINORITY, AND THAT IS THE MODEL RATHER THAN A HEDGE. Most work
   is paid on the whole job being accepted — that is what "on acceptance of
   every criterion" means and it is the common case. A per-criterion release is
   what a job uses when one part of it is worth money on its own, and a seed
   where every job did it would make the feature look mandatory. Roughly a
   third of MULTI-PART jobs, and never the last part, because a job whose every
   component is bound to an early criterion has nothing riding on finishing. */
function bindToCriteria(rr: () => number, parts: ConsiderationPart[], criteria: AcceptanceCriterion[]): ConsiderationPart[] {
  if (parts.length < 2 || criteria.length < 2) return parts;
  if (!chance(rr, 0.34)) return parts;
  return parts.map((p, i) => (i < parts.length - 1 && chance(rr, 0.7)
    ? { ...p, onCriterion: criteria[Math.min(i, criteria.length - 2)].id }
    : p));
}

function makeConsideration(rr: () => number, domain: DomainId, base: number): ConsiderationPart[] {
  const parts: ConsiderationPart[] = [];
  /* ⛔ ROUND 12 · G0 · this read `r === undefined ? 0 : rr()`, where `r` was the
     module-level generator declared at the top of this file. A generator is a
     function and a function is never `undefined`, so the first branch could not
     fire and the only thing that reference did was keep a dead stream alive.
     Same value, same draw, one fewer ghost. */
  const style = rr();
  const P = (p: Omit<ConsiderationPart, "when">): ConsiderationPart => ({ ...p, when: "on-confirmation" });
  if (domain === "CP") {
    parts.push(P({ kind: "equity", gbp: base, note: `${(base / 40000).toFixed(2)}% on a £${(base * 40 / 1e6).toFixed(1)}m post`, vesting: { months: 48, cliffMonths: 12 } }));
    if (chance(rr, 0.5)) parts.push(P({ kind: "cash", gbp: Math.round(base * 0.2), note: "Cash component on close" }));
    return timings(rr, parts);
  }
  if (domain === "IT") {
    parts.push(P({ kind: "introduction", gbp: base, note: "Priced by the person introduced, not the introducer" }));
    return timings(rr, parts);
  }
  if (style < 0.52) {
    parts.push(P({ kind: "cash", gbp: base, note: "On acceptance of every criterion" }));
  } else if (style < 0.7) {
    parts.push(P({ kind: "cash", gbp: Math.round(base * 0.6), note: "On acceptance" }));
    parts.push(P({ kind: "token", gbp: Math.round(base * 0.4), note: `${Math.round(base * 0.4 / 0.34).toLocaleString("en-GB")} OST at £0.34`, vesting: { months: 24, cliffMonths: 6 } }));
  } else if (style < 0.82) {
    parts.push(P({ kind: "cash", gbp: Math.round(base * 0.5), note: "On acceptance" }));
    parts.push(P({ kind: "equity", gbp: Math.round(base * 0.5), note: "0.15% ordinary, on a £6m post", vesting: { months: 48, cliffMonths: 12 } }));
  } else if (style < 0.9) {
    parts.push(P({ kind: "cash", gbp: Math.round(base * 0.45), note: "On acceptance" }));
    parts.push(P({ kind: "revenue-share", gbp: Math.round(base * 0.55), note: "4% of protocol fee for 18 months", milestone: "First fee accrual" }));
  } else if (style < 0.96) {
    parts.push(P({ kind: "convertible", gbp: base, note: "£250k cap, 20% discount", milestone: "Next priced round" }));
  } else {
    parts.push(P({ kind: "cash", gbp: Math.round(base * 0.7), note: "On acceptance" }));
    parts.push(P({ kind: "guarantee", gbp: Math.round(base * 0.3), note: "Parent guarantee against non-payment" }));
  }
  return timings(rr, parts);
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

  /* ⛔ ROUND THREE · THE RECORD CONTAINED THINGS THAT HAVE NOT HAPPENED YET.
     36 bricks carried a lifecycle stamp in the future — 7 settled, 15 verified,
     13 delivered, 1 claimed — because the chain is drawn as a sum of forward
     offsets from a postedAt that can be as recent as three days ago, and the
     offsets can total sixty-four. The Wire's breaking strip is where it showed
     up: "£38k settled on RS-0164", dated thirty-four days from now, at the top
     of a column headed by a live dot. Every surface that reads these dates
     inherited it — the wall, the money tab, the brick page, the settled series.

     The fix slides the whole brick back by exactly its overshoot rather than
     re-drawing anything, so the ORDER of the random draws is untouched and no
     other figure in the product moves. A brick's internal spacing is preserved;
     only its position on the calendar changes, which is the thing that was
     wrong. One day of margin, because "settled this second" is not a state the
     record has. */
  const lastStamp = settledAt ?? verifiedAt ?? deliveredAt ?? claimedAt ?? postedAt;
  const slide = Math.max(0, lastStamp - (NOW - DAY));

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

  if (slide > 0) {
    if (approvals.holder !== undefined) approvals.holder -= slide;
    if (approvals.issuer !== undefined) approvals.issuer -= slide;
  }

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
    postedAt: postedAt - slide,
    deadline: slide > 0 ? deadline - slide : deadline,
    claimedAt: claimedAt === undefined ? undefined : claimedAt - slide,
    deliveredAt: deliveredAt === undefined ? undefined : deliveredAt - slide,
    verifiedAt: verifiedAt === undefined ? undefined : verifiedAt - slide,
    settledAt: settledAt === undefined ? undefined : settledAt - slide,
    consideration: bindToCriteria(rr, makeConsideration(rr, domain, base), criteria),
    criteria,
    jurisdiction: pick(rr, JURISDICTIONS),
    transferable: chance(rr, 0.42),
    opens: int(rr, 0, 460),
    watchers: int(rr, 0, 74),
    block: null,
    dependsOn: [],
    splitWith: chance(rr, 0.07) ? HANDLES[(i * 31 + 2) % HANDLES.length] : undefined,
    escrow: state === "open" ? undefined : {
      locked: !["settled", "returned", "expired"].includes(state),
      contract: `0x${hash(`esc${i}`).toString(16).padStart(8, "0")}${hash(`esc2${i}`).toString(16).padStart(8, "0")}`,
      releasedAt: settledAt === undefined ? undefined : settledAt - slide,
    },
  });
}

function brief(rr: () => number, typeCode: string, title: string): string {
  const t = TYPE_BY_CODE[typeCode];
  /* ⛔ ROUND 13 · F3 · EVERY BRICK'S DESCRIPTION OPENED BY REPEATING ITS OWN
     TITLE, WORD FOR WORD. Rendered on /brick that is the h1 at 48px and then
     the same sentence again at 15px directly under it; on /market it is the
     card heading and the card body. 1,377 bricks × the length of their own
     title, on every surface that prints a brief.
     ⛔ AND THE SECOND OPENER WAS THE DEFINITIONAL NEGATION — "works against the
     criteria, NOT against a conversation" — which `VOICE.md` §⑤② bans and rule
     20 does not catch in this inverted form. It says the same thing with the
     reader as its subject and a consequence instead of a contrast. */
  const openers = [
    `Scope is fixed at issuance and the criteria below are the whole test.`,
    `You work against the criteria. What you agree in a room counts once it is on this brick.`,
    `Acceptance is tested against the lines on this brick and nothing else.`,
  ];
  const closers = [
    `Handover is source, not exports. Questions in the room, decisions on the brick.`,
    `Both parties tick this before anything releases. That is written into the escrow condition.`,
    `If the criteria are ambiguous, counter them line by line before claiming. After claiming they are fixed.`,
    `This type requires ${t?.requires.slice(0, 2).join(" and ") ?? "the registry attributes"} on the record.`,
  ];
  return `${pick(rr, openers)} ${pick(rr, closers)}`;
}

/* §AD2 · HOW FAR A BRICK HAS GOT. Every dependency edge in this file is wired
   from the furthest-along brick towards the least, so a brick can never depend
   on something less finished than itself. Before this rule existed the venture
   wall carried thirteen edges where a SETTLED job waited on an OPEN one, which
   nothing read and nothing caught. Readiness is computed from these edges now,
   so an impossible edge would show on the market as a job that can never be
   taken. */
export const PROGRESS_RANK = (b: Brick) =>
  b.state === "settled" ? 6 : b.state === "verified" ? 5 : b.state === "delivered" ? 4 :
  b.state === "held" ? 3 : b.state === "returned" ? 2 : b.state === "open" ? 1 : 0;

/* Dependency order inside a venture — the wall reads this, and a block
   overrides it for its own members further down. */
{
  const byVenture: Record<string, Brick[]> = {};
  for (const b of BRICKS) if (b.venture) (byVenture[b.venture] ??= []).push(b);
  for (const list of Object.values(byVenture)) {
    list.sort((a, z) => PROGRESS_RANK(z) - PROGRESS_RANK(a) || a.postedAt - z.postedAt);
    for (let i = 1; i < list.length; i++) {
      if (i % 2 === 1 && list[i - 1]) list[i].dependsOn = [list[i - 1].code];
      if (i % 5 === 0 && list[i - 2]) list[i].dependsOn = [list[i - 1].code, list[i - 2].code];
    }
  }
  /* AND THE EDGE THAT CANNOT BE TRUE: a job already in someone's hands cannot
     still be waiting on a job nobody has finished. Where the rank sort leaves
     one — two jobs at the same rank — the edge is dropped rather than drawn,
     because a dependency the record cannot honour is worse than no dependency. */
  const done = (c: string) => { const d = BRICKS.find((x) => x.code === c); return !!d && (d.state === "settled" || d.state === "verified"); };
  for (const b of BRICKS) {
    if (!["held", "delivered", "verified", "settled", "disputed"].includes(b.state)) continue;
    b.dependsOn = b.dependsOn.filter(done);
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
     members with zero accepted deliveries. An empty record has to exist for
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
      block: null,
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

/* ⛔ ROUND NINE · A CLOSED CATEGORY CANNOT HOLD WORK YOU COULD TAKE TODAY.
   SPEC Market §18, bounded launch: a closed category is closed to NEW work. It
   may hold settled history — that history is real and the Consensus prices it —
   but it cannot carry a job somebody could claim right now, because posting
   into it is the exact act the bound forbids.

   Measured before this ran: Growth held four OPEN bricks and Compliance six
   open and two held, while `/consensus/limits` told a member they could not
   post there. Twelve listings a person could click Take on, in two categories
   the product says are shut. They are closed rows now, which is what the bound
   actually implies about them. */
for (const b of BRICKS) {
  const d = DOMAINS.find((x) => x.id === b.domain);
  if (d?.open) continue;
  if (b.state !== "open" && b.state !== "held") continue;
  b.state = "settled";
  b.holder = b.holder ?? HANDLES[(hash(b.code) + 5) % HANDLES.length];
  if (b.holder === b.issuer) b.holder = HANDLES[(hash(b.code) + 9) % HANDLES.length];
  b.claimedAt = b.claimedAt ?? b.postedAt + 4 * DAY;
  b.deliveredAt = b.deliveredAt ?? b.claimedAt + 12 * DAY;
  b.verifiedAt = b.deliveredAt + 5 * DAY;
  b.settledAt = b.verifiedAt + 2 * DAY;
  b.approvals = { holder: b.deliveredAt, issuer: b.verifiedAt };
  b.criteria = b.criteria.map((c) => ({ ...c, status: "met" as const }));
  b.escrow = { locked: false, contract: `0x${hash("closed" + b.code).toString(16).padStart(8, "0")}`, releasedAt: b.settledAt };
}

/* ─── ROUND 12 · G13 · THE ONE JOB A SCAN WROTE AND HE SIGNED ────────────────

   ⛔ `BRIEF-12` G13: *the brick enters the market wearing its origin and a door
   back to the evidence.* And its test: **open the brick and walk backwards to
   the answers that did not mention you. If that walk breaks anywhere, it did
   not ship.**

   ⛔ IT IS AN ORDINARY BRICK AND THAT IS THE ENTIRE SAFETY ARGUMENT (G15). Same
   array, same code shape, same state machine, same market, same both-sides-tick
   close. The only thing it carries that others do not is `origin` — a fact, not
   a path.

   ⛔ AND IT IS SIGNED, NOT POSTED BY A MACHINE. His ruling of 20 September is
   that no tier buys autonomy; a seeded record where the Analyst had already put
   four jobs in the market would contradict the round it belongs to. **One line,
   and a person put it there.** Everything else the Analyst wrote is still a
   draft on `/seo` waiting for him.

   ⚑ THE PRICE IS THE MEDIAN OF WHAT THIS TYPE HAS SETTLED AT, computed here
   over the bricks above rather than imported — `consensus.ts` reads `BRICKS`,
   so importing it into this file would make the record's own construction
   depend on a module that depends on the record. */
{
  const line = firstLineFor("in", "India", "en-IN");
  const vals = BRICKS
    .filter((b) => b.state === "settled" && b.typeCode === line?.typeCode)
    .map((b) => b.consideration.reduce((t, p) => t + p.gbp, 0))
    .sort((a, z) => a - z);
  const median = vals.length ? vals[Math.floor(vals.length / 2)] : 0;
  const signedAt = NOW - 9 * DAY;

  if (line && median > 0) {
    BRICKS.push({
      code: "GR-9001",
      typeCode: line.typeCode,
      domain: line.domain,
      title: line.title,
      brief: `${line.why} A scan of India read ${SCAN_READ} and the Analyst wrote this against what it found. Every figure it rests on is on the evidence page for that market, answer by answer.`,
      state: "open",
      issuer: ME,
      holder: null,
      approvals: {},
      venture: null,
      society: null,
      visibility: "public",
      postedAt: signedAt,
      deadline: NOW + 38 * DAY,
      consideration: [{ kind: "cash", gbp: median, note: "On acceptance of every criterion", when: "on-confirmation" }],
      criteria: [
        { id: "c-gr9001-1", text: line.criterion, status: "proposed" },
        { id: "c-gr9001-2", text: "Every page is reachable from the India index in two clicks and carries a canonical link.", status: "proposed" },
      ],
      jurisdiction: "IN",
      transferable: false,
      opens: 0,
      watchers: 0,
      block: null,
      dependsOn: [],
      origin: { kind: "scan", market: "in", marketName: "India", read: SCAN_READ, signedAt },
    });
  }
}

/* ─── ROUND 12 · G16–G18 · THE ONE THAT HAS ALREADY BEEN RETESTED ───────────

   ⛔ A RETEST NEEDS WORK THAT CLOSED, so the record holds a second scan-written
   job: the United States, settled three months ago. It is not an invention
   standing beside the model — `geo/observe.ts` `PUBLISHED_SINCE.us` already
   says what went up in that market between the two runs (the product schema,
   ten comparison pages and two distributor pages), and the reading already
   moved 12.3 points because of it. **This is the job that did it.**

   ⚑ IT IS SETTLED, WHICH IS WHAT MAKES THE HELD-OUT SET READABLE. `G18`: the
   control is drawn at retest time and disclosed only after settlement. India's
   scan brick is still open, so India's control stays shut. */
{
  const line = firstLineFor("us", "United States", "en-US");
  const vals = BRICKS
    .filter((b) => b.state === "settled" && b.typeCode === line?.typeCode)
    .map((b) => b.consideration.reduce((t, p) => t + p.gbp, 0))
    .sort((a, z) => a - z);
  const median = vals.length ? vals[Math.floor(vals.length / 2)] : 0;
  const signedAt = NOW - 118 * DAY;
  const settledAt = NOW - 62 * DAY;
  /* a holder with delivered Growth work, chosen by the record rather than drawn
     — a draw here would be a new number on a stream nothing else uses, and the
     record already knows who has done this kind of work */
  const holder = [...new Set(
    BRICKS.filter((b) => b.domain === "GR" && b.state === "settled" && b.holder).map((b) => b.holder!),
  )].sort()[3];

  if (line && median > 0 && holder) {
    BRICKS.push({
      code: "GR-9002",
      typeCode: line.typeCode,
      domain: line.domain,
      title: "Make the United States pages readable — schema, comparisons, stockists",
      brief: "A scan of the United States read 12% of 1,240,000 monthly searches, against a median of 38%. Three things were missing and none of them was an opinion: the product schema, the comparison pages and a stockist page a crawler could reach. This job put all three up.",
      state: "settled",
      issuer: ME,
      holder,
      approvals: { holder: settledAt - 6 * DAY, issuer: settledAt - 2 * DAY },
      venture: null,
      society: null,
      visibility: "public",
      postedAt: signedAt,
      deadline: settledAt + 4 * DAY,
      claimedAt: signedAt + 5 * DAY,
      deliveredAt: settledAt - 6 * DAY,
      verifiedAt: settledAt - 2 * DAY,
      settledAt,
      consideration: [{ kind: "cash", gbp: median, note: "On acceptance of every criterion", when: "on-confirmation" }],
      criteria: [
        { id: "c-gr9002-1", text: "10 comparison pages are published in en-US on the United States path and return 200 to a crawler.", status: "met" },
        { id: "c-gr9002-2", text: "Product schema is present on every United States product page and passes the validator with no errors.", status: "met" },
        { id: "c-gr9002-3", text: "2 named distributors in the United States each have a live stockist page that resolves and names the product.", status: "met" },
      ],
      jurisdiction: "US",
      transferable: false,
      opens: 0,
      watchers: 0,
      block: null,
      dependsOn: [],
      escrow: { locked: false, contract: `0x${hash("scan" + "GR-9002").toString(16).padStart(8, "0")}`, releasedAt: settledAt },
      origin: {
        kind: "scan", market: "us", marketName: "United States",
        read: "12% of 1,240,000 monthly searches, against a median of 38%",
        signedAt,
      },
    });
  }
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

/* ── §AD · BLOCKS ────────────────────────────────────────────────────────────

   A block is a project: a set of bricks held together as one piece of work,
   with the order between them written down. Twenty-four of them are assembled
   here out of bricks that already exist, because a block is not a second kind
   of row — it is a name put around rows the product already has.

   THE ORDERING IS REAL AND IT IS CONSISTENT (§AD2). Bricks are sorted by how
   far they have got, the furthest first, and the graph is wired forwards from
   there. A brick therefore never depends on something less finished than
   itself, and a brick whose predecessors have not closed cannot be held — it is
   returned to `open` and the surfaces call it waiting. Both facts are checked
   by `blockGraph()` in `src/lib/blocks.ts`, which every surface reads. */

const BLOCK_SEED: [string, string, string][] = [
  ["ostium",   "Delivery layer to mainnet",       "Take Ostium's commodity settlement from the audited testnet to a mainnet anyone can deliver against."],
  ["ostium",   "Warehouse receipt attestation",   "A receipt issued in Rotterdam has to mean the same thing onchain as it does on the quay."],
  ["kestrel",  "Public mempool, auditable",       "Every intent that reaches a relay is published before it is ordered, and the ordering can be checked after the fact."],
  ["kestrel",  "Relay operator set",              "Stand up four independent relays in four jurisdictions and publish what each one saw."],
  ["quarto",   "Four-party escrow, live",         "Ship the escrow primitive Pantara's own settlement reads, with the failure paths proven first."],
  ["tideline", "Bridge-failure book",             "Price bridge failure from the incident record rather than from a model nobody has audited."],
  ["marlstone","Land registry, first county",     "One English county end to end: title, charge, transfer, with the Land Registry's own identifiers."],
  ["marlstone","Agricultural tenancy terms",      "The tenancy clauses a lender will actually accept, drafted once and reviewed."],
  ["halyard",  "Bill of lading attestation",      "A bill of lading that a carrier, a bank and a port authority all read the same way."],
  ["corvid",   "Resolution court",                "Replace the oracle with a court: named arbitrators, published reasoning, an appeal."],
  ["sable",    "Payroll rails, four currencies",  "Pay a distributed contributor set without publishing what anyone earns."],
  ["fenwick",  "Weekly rate index",               "Publish a settled-rate index weekly, with the method open and the inputs countable."],
  ["lodestar", "Retroactive round three",         "Run the third retroactive round: nominations, scoring, payout, and the record of who judged."],
  ["antimony", "Invariant toolchain v1",          "A Solidity invariant suite an auditor will sign against, and the CI that runs it."],
  ["wrack",    "Depth-128 reorg tolerance",       "The indexer survives a 128-block reorg without a manual replay, and it is proven under load."],
  ["pellucid", "Screen-reader parity",            "Every financial interface Pellucid touches reads correctly on two screen readers, measured."],
  ["bittern",  "Four-jurisdiction fleet",         "Nodes in four jurisdictions with a public uptime record nobody on the team can edit."],
  ["ostium",   "Commodity price feed",            "A price feed for physical delivery that survives a thin market without halting."],
  ["kestrel",  "Intent schema, versioned",        "One schema for intents, versioned, with the migration path written before the first break."],
  ["quarto",   "Escrow dispute path",             "What happens when two of the four parties disagree, written down and implemented."],
  ["tideline", "Actuarial data room",             "Assemble the incident set the pricing rests on, with every source named."],
  ["corvid",   "Market launch, three questions",  "Three questions, resolved in public, with the court sitting on all three."],
  ["antimony", "Auditor handover",                "Hand the toolchain to two external audit firms and fix what they cannot use."],
  ["halyard",  "Port authority pilot",            "One port, one carrier, one bank, running for a quarter with the exceptions logged."],
];

/* ⛔ ROUND 10 · §AL1 · A VIEW BAR ON A MINORITY OF OPEN JOBS.
   *"You should have a bar to view bricks or blocks your track record allows,
   if the bar for viewing bricks has been set."* — IF being the operative word:
   a bar is a thing an issuer chooses, so most jobs do not have one and the
   market has to look right when almost nothing is barred. About one open job
   in eight, and the bars are set where an issuer plausibly would: on the
   largest jobs, where the cost of the wrong holder is highest.

   ⚑ Seeded as a SECOND PASS over the finished bricks rather than inside the
   push, because the threshold is relative to the whole set's money and cannot
   be known one brick at a time. */
{
  const open = BRICKS.filter((b) => b.state === "open");
  const worth = (b: Brick) => b.consideration.reduce((t, p) => t + p.gbp, 0);
  const big = [...open].sort((a, b) => worth(b) - worth(a)).slice(0, Math.ceil(open.length * 0.3));
  for (const b of big) {
    const rr = mulberry(hash(b.code + "vbar"));
    if (!chance(rr, 0.42)) continue;
    /* ⛔ 62–84 ON THE OLD SCALE IS 36–59 ON THIS ONE — see the map above
       `SOCIETIES`. `int` consumes one draw whatever its range, so nothing moved. */
    b.viewBar = { minDelivered: int(rr, 4, 14), minStanding: int(rr, 36, 59) };
  }
  /* ⛔ AND SOME OF THEM ARE ABOVE THE SIGNED-IN ACCOUNT, WHICH IS NOT A FUDGE.
     `ME` is `ines` with 32 confirmed and standing 92, so every bar in the range
     above is one she walks straight through — and the founder, who can only
     drive that one account, would have shipped §AL believing it did nothing.
     The same hole §AK had with attachments.

     A bar is set by an ISSUER against the job, not against the reader, so a
     market where every bar is inside one member's reach is the unrealistic
     one: the largest three jobs on the wall ask for more than she has. The
     numbers are still the issuer's — they are simply set where an issuer of a
     six-figure job plausibly sets them. */
  const dearest = [...big].sort((a, b) => worth(b) - worth(a)).slice(0, 3);
  /* ⛔ 94 → 75: four of the 64 cleared it before and four clear it now. */
  dearest.forEach((b, i) => { b.viewBar = { minDelivered: 38 + i * 6, minStanding: 75 }; });
}

export const BLOCKS: Block[] = [];
{
  const rank = PROGRESS_RANK;
  const closed = (b: Brick) => b.state === "settled" || b.state === "verified";

  const free = BRICKS.filter((b) => b.visibility === "public" && b.state !== "expired");
  let cursor = 0;

  BLOCK_SEED.forEach(([ventureId, name, objective], i) => {
    const rr = mulberry(hash(`block-${ventureId}-${i}`));
    const id = `BL-${String(104 + i * 13).padStart(4, "0")}`;
    const size = int(rr, 3, 9);

    /* prefer bricks already attached to the venture, then fill from the pool */
    const own = free.filter((b) => b.block === null && b.venture === ventureId).slice(0, size);
    const members: Brick[] = [...own];
    while (members.length < size && cursor < free.length) {
      const cand = free[cursor++];
      if (cand.block === null && !members.includes(cand)) members.push(cand);
    }
    if (members.length < 3) return;

    members.sort((a, z) => rank(z) - rank(a));

    /* §AD2 · wire the graph forwards. Mostly a chain, with a fan where two jobs
       can genuinely run at once — a block that is one straight line is a list. */
    members.forEach((b, k) => {
      b.block = id;
      if (k === 0) { b.dependsOn = []; return; }
      if (k === 1) { b.dependsOn = [members[0].code]; return; }
      const parallel = rr() < 0.34;
      b.dependsOn = parallel
        ? [members[k - 2].code]                              /* runs beside k-1 */
        : rr() < 0.22
          ? [members[k - 1].code, members[k - 2].code]       /* waits on both   */
          : [members[k - 1].code];
    });

    /* a brick whose predecessors have not closed cannot already be in hand */
    for (const b of members) {
      const waiting = b.dependsOn.some((c) => { const d = BRICK_BY_CODE[c]; return !d || !closed(d); });
      if (waiting && ["held", "delivered"].includes(b.state)) {
        b.state = "open"; b.holder = null; b.approvals = {};
        b.claimedAt = undefined; b.deliveredAt = undefined; b.escrow = undefined;
        b.deadline = NOW + int(rr, 8, 60) * DAY;
      }
    }

    const doms = [...new Set(members.map((m) => m.domain))];
    const allClosed = members.every((m) => m.state === "settled" || m.state === "verified");
    const allDelivered = members.every((m) => rank(m) >= 4);
    const anyMoving = members.some((m) => ["held", "delivered"].includes(m.state));
    const state: BlockState =
      allClosed ? "closed" : allDelivered ? "delivered" : anyMoving ? "running" : "stalled";

    BLOCKS.push({
      id, name, objective,
      owner: VENTURES.find((v) => v.id === ventureId)?.owner ?? HANDLES[i % HANDLES.length],
      domain: doms[0], domains: doms,
      venture: ventureId,
      society: members.find((m) => m.society)?.society ?? null,
      visibility: "public",
      openedAt: Math.min(...members.map((m) => m.postedAt)),
      targetAt: Math.max(...members.map((m) => m.deadline)),
      fromAsk: rr() < 0.6 ? objective : undefined,
      closedAt: state === "closed" ? Math.max(...members.map((m) => m.settledAt ?? m.verifiedAt ?? m.deadline)) : undefined,
    });
  });

  /* THE READER HOLDS WORK INSIDE BLOCKS AND OWNS TWO OF HIS OWN (§AG3, §AD4).
     My Work is unreadable as a demonstration if every block on it belongs to
     somebody else. */
  BLOCKS[0].owner = ME; BLOCKS[5].owner = ME;
  {
    let given = 0;
    for (const b of BRICKS) {
      if (given >= 6) break;
      if (b.block && b.state === "held" && b.holder && b.holder !== ME && b.issuer !== ME) {
        b.holder = ME; given++;
      }
    }
  }
}

export const BLOCK_BY_ID: Record<string, Block> = Object.fromEntries(BLOCKS.map((b) => [b.id, b]));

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
  /* ⛔ ROUND THREE §5 · THE BUILD'S OWN QA SCRIPT WAS SHIPPED AS A MEMBER'S
     PROFESSIONAL ACCEPTANCE NOTE. Two of the five lines here were this
     repository's own acceptance criteria — "Read at 1440 and at 390. The
     keyboard path completes." is `CLAUDE.md` §⑤.2 and it is what `npm run walk`
     checks. On /record/greta three consecutive rows read the same sentence
     twice in one screenful, and it was on lucia, kasper and ines too. `walk`
     rule 15 forbids a line that could appear on another product; this one could
     not appear on ANY product, because it is a line from this product's build
     process printed as a lawyer's sign-off.

     ⛔ AND FIVE NOTES ACROSS 143 APPROVALS IS WHY IT REPEATED. An acceptance is
     written by somebody who bought a specific kind of work, so it says what they
     checked — which differs entirely between an audit, a placement and a
     localisation. Keyed on the field, so a Legal sign-off cannot read like a
     front-end one. This is what makes the record's missing voice worth
     rendering: a wall of the same five sentences would have been worse than the
     number it replaces. */
  const ISSUER_BY_DOMAIN: Record<string, string[]> = {
    PR: ["Ran it against our own fork and the reorg case behaves.",
         "Every path writes state before it calls out. That was the condition and it holds.",
         "Reproduced the partial-fill accounting on our numbers.",
         "Read the diff against the spec line by line. Nothing drifted.",
         "Held under load for the full window we asked for."],
    SC: ["Findings were reproducible from the report alone, which is rarer than it should be.",
         "Two of the criticals we already knew about; the third we did not.",
         "Scope was held exactly. Nothing outside it, and nothing quietly inside it either.",
         "Wrote up the near-misses as well as the findings, which is what we pay for.",
         "Re-tested after our fix and said plainly that one of them was still open."],
    FE: ["Handed over as source. Our own team could read it on the first pass.",
         "The interaction survived our worst browser, which is the one the criteria named.",
         "The states we argued about at the start are all in there.",
         "Every state we could think of was already drawn when it arrived.",
         "Works on the oldest browser our customers still use."],
    TK: ["The parameter sweep is in the artefact and the conclusions follow from it.",
         "Modelled the failure case we asked for rather than the one that flatters the design.",
         "The assumptions are stated where we can disagree with them.",
         "Showed us the parameter where the design stops working.",
         "The simulation runs from the repository without us asking how."],
    IN: ["Rollback was demonstrated, not described. That was the whole ask.",
         "Alerting names the row that fired, not a generic condition.",
         "Stood it up from a clean account in front of us. It works.",
         "Handed over the runbook and then watched us use it.",
         "The failure we staged behaved the way the document said it would."],
    LE: ["Drafted to the position we took, and flagged the two places it is weak.",
         "Every clause traces to an instruction.",
         "Told us what the form would not cover before we signed it, not after.",
         "Told us which clause we would lose on and why we might accept that.",
         "Turned it round inside the window without cutting the review."],
    RS: ["The dataset and the working are both attached. We could rerun it.",
         "Answered the question we asked rather than the one that was easier to answer.",
         "Where the sample was thin it says so on the chart.",
         "Showed the working, including the part that did not support the conclusion.",
         "Sample size is on every chart, and two of them say it is too small."],
    DS: ["Handed over as source files, not exports.",
         "One token set across every surface, which is what we could not do ourselves.",
         "The awkward states were drawn too, which is the part nobody budgets for.",
         "Named the three decisions we had been avoiding and made them.",
         "Handed over with the reasoning, not just the files."],
    GR: ["Named partners we could actually reach, with the conversations already open.",
         "The plan says what it will not do, which is why we believe the rest of it.",
         "The market read matches what our own people found.",
         "Told us which market to leave alone, which was not what we hired for.",
         "Every introduction came with what the other side wanted first."],
    CM: ["Every control maps to a clause and every clause to an obligation.",
         "Told us which two findings would fail an audit today.",
         "Checked against the register rather than against the policy. That was the point.",
         "Read the register rather than the policy, and found the gap between them.",
         "Every finding names the obligation it sits under."],
    CP: ["Funds cleared into the named account before the instrument executed.",
         "The cap table reconciles to the register on our side.",
         "Introductions were warm and the terms were on the table.",
         "Ran the diligence questions we had not thought to ask.",
         "Terms arrived before the call, so the call was about the terms."],
    IT: ["The introduction was made on the terms the consent row set.",
         "Both sides knew what the other wanted before the call. That is the work.",
         "Three conversations out of it, two of them still going.",
         "Asked both sides what they wanted before putting them in a room.",
         "One of the three went nowhere and they said so rather than dressing it up."],
  };
  /* ⛔ AND THREE NOTES PER FIELD IS STILL NOT ENOUGH, which the rendered page
     showed immediately: three consecutive rows of `What the people who paid for
     it wrote` carried the identical sentence, because the newest acceptance for
     three different people happened to be the same one of the three. A wall of
     testimonials that repeats reads as fabricated, which is the opposite of what
     this object is for.
     So the sentence is what they CHECKED plus how they CLOSED it — three by
     five per field, 180 across the record, and the two halves are independent
     draws. Nothing is invented: both halves are things a person who bought that
     kind of work would actually write. */
  const VERDICT = [
    "Accepted.",
    "Accepted and released.",
    "That was the condition and it holds.",
    "Released against the criteria.",
    "Good work — we would take it again."
  ];
  const ISSUER_NOTE = (ISSUER_BY_DOMAIN[b.domain] ?? [
    "Tested each criterion against what was committed. It does what it says.",
    "Checked against the signed form. Within scope and within the review date."
  ]).flatMap((checked) => VERDICT.map((v) => `${checked} ${v}`));
  /* ⚑ AND THE VERDICT IS NOT STRIPPED AT RUNTIME. My first version did that
     with a regex and it ate two sentences on the rendered page — "Accepted —
     the market read matches…" lost its capital, and "That is why this is
     accepted." became "That is why this is." A sentence is not a place for a
     regular expression. The CHECKED halves above simply do not carry a verdict
     any more, which is where the fix belonged. */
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

/* ⛔ ROUND NINE · THE RING THE PRODUCT PUNISHES SOMEBODY FOR AND NEVER HELD.
   `roland` is struck through on Trust & Safety with the reason "Reciprocal
   verification ring, upheld on appeal" — and there was no ring anywhere in the
   record. A member removed on evidence the record does not contain is the exact
   fault this build keeps finding, and on the surface whose whole subject is
   evidence it is the worst place for it.

   So the ring exists. `roland` and `junia` confirm each other and almost
   nobody else: six jobs between them, three each way, and those are the
   overwhelming majority of what either has ever ticked. That is what the
   detector on `/trust` looks for — ticks flowing BOTH ways where this one
   counterparty is most of both parties' confirming — and it now finds it,
   names both walls, and backs the removal that was already printed.

   Reverse by deleting this block; the detector stays correct and simply finds
   nothing, and then the removal reason has to go too. */
{
  const ring: [string, string] = ["roland", "junia"];
  const [a, b] = ring;
  /* strip whatever either of them happens to have confirmed elsewhere, so the
     share is a real share rather than a coincidence of volume */
  for (let i = APPROVALS.length - 1; i >= 0; i--) {
    const v = APPROVALS[i];
    if ((v.handle === a && v.counterparty !== b) || (v.handle === b && v.counterparty !== a)) APPROVALS.splice(i, 1);
  }
  const pool = BRICKS.filter((x) => x.state === "settled").slice(40, 46);
  pool.forEach((x, i) => {
    const holder = i % 2 === 0 ? a : b;
    const issuer = i % 2 === 0 ? b : a;
    x.holder = holder; x.issuer = issuer;
    APPROVALS.push({
      id: `ring-h-${x.code}`, brick: x.code, by: "holder", handle: holder, counterparty: issuer,
      at: x.deliveredAt ?? x.postedAt, underContract: false,
      note: "Handed over. Nothing outside the scope.",
    });
    APPROVALS.push({
      id: `ring-i-${x.code}`, brick: x.code, by: "issuer", handle: issuer, counterparty: holder,
      at: x.verifiedAt ?? x.postedAt, underContract: false,
      note: "Accepted.",
    });
  });
}

/* ── Settlement rows: one hold, one release per brick ────────────────────── */

/* ⛔ ROUND 15 · §M9 · AND THE SIGNED-IN ACCOUNT MUST HOLD ONE, which is the
   rule this round turned into a gate and the third time it has bitten. Driven
   as a person before writing this: from Home → Money → Held in escrow, `ines`
   saw **zero** jobs whose money is bound to a criterion — the binding is a
   minority by design and her held jobs all missed it. The feature existed and
   the founder could not reach it, which by his own rule means he has not got
   it.

   The two largest jobs she is holding get the binding. Not a special case in
   the model — the same field, set on the same kind of job — just placed where
   the one account anybody can drive will meet it. */
{
  const mine = BRICKS
    .filter((b) => b.holder === ME && ["held", "delivered"].includes(b.state))
    .filter((b) => b.consideration.length >= 2 && b.criteria.length >= 2)
    .sort((a, z) => z.consideration.reduce((t, p) => t + p.gbp, 0) - a.consideration.reduce((t, p) => t + p.gbp, 0))
    .slice(0, 2);
  for (const b of mine) b.consideration[0].onCriterion = b.criteria[0].id;
}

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
  /* ⛔ ROUND 15 · §M5 · A RELEASE NOW HAS A CAUSE, AND A BOUND PART CAN RELEASE
     BEFORE THE JOB DOES. Two things were wrong with the old loop and they are
     the same thing twice: money moved with no stated reason, and it could only
     move when the WHOLE job settled.

     · a part bound to a criterion releases when THAT criterion is met, which is
       what `Milestone acceptance` means and why it was `partial`;
     · every release names what caused it, so `/money`'s figures trace back to
       a test somebody passed rather than to a state machine. */
  const met = new Set(b.criteria.filter((c) => c.status === "met").map((c) => c.id));
  b.consideration.forEach((p, idx) => {
    if (!p.onCriterion || !met.has(p.onCriterion)) return;
    if (b.state === "settled") return;              /* the whole-job loop below has it */
    if (!["verified", "delivered", "disputed"].includes(b.state)) return;
    p.released = true;
    SETTLEMENTS.push({
      id: `r-${b.code}-${idx}`, brick: b.code, kind: "release",
      at: b.verifiedAt ?? b.deliveredAt ?? holdAt,
      cause: b.criteria.find((c) => c.id === p.onCriterion)!.text,
      from: b.issuer, to: b.holder!, part: idx, gbp: p.gbp, asset: p.kind, frozenPrice: p.gbp,
    });
  });

  if (b.state === "settled" && b.settledAt) {
    b.consideration.forEach((p, idx) => {
      const deferred = !!p.vesting || !!p.milestone;
      if (deferred && (hash(b.code + idx) % 3 === 0)) return;   /* still deferred */
      p.released = true;
      SETTLEMENTS.push({
        id: `r-${b.code}-${idx}`, brick: b.code, kind: "release", at: b.settledAt!,
        cause: p.onCriterion
          ? b.criteria.find((c) => c.id === p.onCriterion)?.text ?? "the whole job"
          : "the whole job was accepted",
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
