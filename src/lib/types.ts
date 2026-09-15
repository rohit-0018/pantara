/* The record. Every surface in Pantara reads from these rows and nothing else. */

export type EntityKind = "person" | "organisation";
export type CapitalBand = "none" | "under-50k" | "50k-250k" | "250k-1m" | "1m-10m" | "over-10m";

export const CAPITAL_BAND_LABEL: Record<CapitalBand, string> = {
  none: "None declared",
  "under-50k": "Under £50k",
  "50k-250k": "£50k – £250k",
  "250k-1m": "£250k – £1m",
  "1m-10m": "£1m – £10m",
  "over-10m": "Over £10m",
};

/* Brick state. One grammar across all seventeen surfaces. */
export type BrickState =
  | "open"        /* posted, nobody holds it                */
  | "held"        /* claimed, delivery clock running          */
  | "delivered"   /* holder says done, awaiting verification  */
  | "verified"    /* both parties ticked it                  */
  | "settled"     /* consideration released                  */
  | "disputed"    /* issuer says not delivered               */
  | "expired"     /* deadline passed unclaimed               */
  | "returned";   /* handed back to the market               */

export const BRICK_STATES: BrickState[] = [
  "open", "held", "delivered", "verified", "settled", "disputed", "expired", "returned",
];

export type Visibility = "public" | "society" | "room";

export type AssetKind =
  | "cash" | "equity" | "token" | "convertible" | "revenue-share"
  | "introduction" | "shelf-space" | "guarantee";

export const ASSET_LABEL: Record<AssetKind, string> = {
  cash: "Cash",
  equity: "Equity",
  token: "Token",
  convertible: "Convertible",
  "revenue-share": "Revenue share",
  introduction: "Introduction",
  "shelf-space": "Shelf space",
  guarantee: "Guarantee",
};

/* Multi-asset consideration. Each component typed separately, settled independently. */
export interface ConsiderationPart {
  kind: AssetKind;
  /** GBP-equivalent for aggregation. Never shown as the whole truth of a non-cash part. */
  gbp: number;
  /** The instrument's own terms, verbatim. */
  note: string;
  vesting?: { months: number; cliffMonths: number };
  milestone?: string;
  released?: boolean;
}

export interface AcceptanceCriterion {
  id: string;
  text: string;
  /** Each line is a separate row, agreed or countered line by line. */
  status: "proposed" | "agreed" | "countered" | "met" | "failed";
  counteredText?: string;
}

export interface Brick {
  code: string;            /* PR-0412 — the key everything points at        */
  typeCode: string;        /* registry type, e.g. PROTO.SOLIDITY.CORE       */
  domain: DomainId;
  title: string;
  brief: string;
  state: BrickState;
  issuer: string;          /* handle                                        */
  holder: string | null;   /* handle                                        */
  /* BOTH PARTIES TICK. A job closes when the issuer and the holder have each
     approved it. Neither can approve alone and neither can approve for the
     other. There is no third party: the person who receives the work is the
     person who says it is done. */
  approvals: { issuer?: number; holder?: number };
  venture: string | null;  /* venture id                                    */
  society: string | null;  /* society id — scoping                          */
  visibility: Visibility;
  postedAt: number;        /* ms                                            */
  deadline: number;        /* ms                                            */
  claimedAt?: number;
  deliveredAt?: number;
  verifiedAt?: number;
  settledAt?: number;
  consideration: ConsiderationPart[];
  criteria: AcceptanceCriterion[];
  jurisdiction: string;    /* ISO-3166 alpha-2                              */
  transferable: boolean;
  opens: number;           /* an open is a row — Wire objective 17          */
  watchers: number;
  dependsOn: string[];     /* brick codes                                   */
  splitWith?: string;      /* handle — both names written to the record     */
  escrow?: { locked: boolean; contract: string; releasedAt?: number };
  disputeId?: string;
}

export type DomainId =
  | "PR" | "SC" | "FE" | "LE" | "TK" | "GR"
  | "RS" | "DS" | "IN" | "CP" | "IT" | "CM";

export interface Domain {
  id: DomainId;
  name: string;
  gloss: string;
  /** Bounded launch: only objectively verifiable categories open first. */
  open: boolean;
  requiresCredential?: string;
}

export interface RegistryType {
  code: string;
  domain: DomainId;
  name: string;
  /** Attributes a brick of this type must carry. */
  requires: string[];
  admittedAt: number;
  admittedBy: string;
  /** A flagged gap row written by the Analyst where no type fits. */
  gap?: boolean;
  gapRequestedBy?: string;
}

export interface Member {
  handle: string;
  name: string;
  kind: EntityKind;
  hue: number;             /* the identity square's hue — derived, stored   */
  face: number;            /* the identity square's face — 0..11            */
  bio: string;
  domains: DomainId[];
  capital: CapitalBand;
  joinedAt: number;
  identityVerified: boolean;
  entityVerified: boolean;
  credentials: string[];
  location: string;
  jurisdiction: string;
  consent: Consent;
  personal: PersonalCard | null;
  restricted?: { from: number; reason: string };
  removed?: { at: number; reason: string };
  tier: "standard" | "operator" | "house";
}

export interface Consent {
  recordVisibility: "open" | "mutuals" | "society" | "private";
  cardVisibility: "open" | "mutuals" | "society" | "private";
  contactable: "anyone" | "mutuals" | "society" | "nobody";
  mayIntroduce: "anyone" | "mutuals" | "nobody";
  introductionPrice: { kind: "share" | "flat" | "equity" | "none"; value: number };
  mayTagIntoWork: boolean;
  mayNameOnVenture: boolean;
  mayListAsReference: boolean;
  shownInNetwork: boolean;
}

export interface PersonalCard {
  hobbies: string[];
  interests: string[];
  causes: string[];
  nationality: string;
  age: number;
  industry: string;
  fieldVisibility: Record<string, "private" | "society" | "mutuals" | "open">;
  bars: MatchingBar;
  reasonLines: Record<string, string>;
}

export interface MatchingBar {
  minRungs: number;
  capital: CapitalBand[];
  entityKind: EntityKind[] | null;
  domains: DomainId[];
  minStanding: number;
}

export interface Venture {
  id: string;
  name: string;
  owner: string;
  blurb: string;
  startedAt: number;
  society: string | null;
  jurisdiction: string;
}

export interface Society {
  id: string;
  name: string;
  blurb: string;
  owner: string;
  createdAt: number;
  /** Admission: by invitation, by application, or by a stated bar. */
  route: "invitation" | "application" | "bar";
  bar: {
    minDelivered: number;
    capital: CapitalBand[];
    entityKind: EntityKind[] | null;
    domains: DomainId[];
    minStanding: number;
  } | null;
  hideMembers: boolean;
  contentWall: "public" | "members" | "admins";
  inDirectory: boolean;
  cap: number;
  house: boolean;
}

export interface Membership {
  society: string;
  handle: string;
  role: "member" | "admin" | "owner";
  since: number;
}

export interface Application {
  id: string;
  society: string;
  handle: string;
  at: number;
  stage: "waiting" | "admitted" | "refused";
  refusedClause?: string;
}

/* Standing is a Beta posterior over an append-only log. Nothing else writes it. */
export interface StandingEvent {
  id: string;
  handle: string;
  at: number;
  kind: "completion" | "failure";
  brick: string;
  counterparty: string;
  /** the k-th delivery to the same counterparty is worth 1/k */
  weight: number;
  k: number;
}

/** One side's tick. Two of these — one from each party — close a job. */
export interface Approval {
  id: string;
  brick: string;
  by: "issuer" | "holder";
  handle: string;       /* whoever ticked                                     */
  counterparty: string; /* the other side, who must also tick                 */
  at: number;
  note: string;
  /** Was a Clerk contract signed on this job when the tick landed? It decides
      whether either party may escalate. */
  underContract: boolean;
}

export interface SettlementRow {
  id: string;
  brick: string;
  kind: "hold" | "release" | "refund";
  at: number;
  from: string;
  to: string;
  part: number;         /* index into consideration[] */
  gbp: number;
  asset: AssetKind;
  frozenPrice: number;
}

export interface Post {
  id: string;
  author: string;
  kind: "say" | "ask" | "cut" | "quote" | "offer" | "verify";
  body: string;
  /** the deferred second half — a post must be whole without it */
  deferred?: string;
  brick?: string;
  venture?: string;
  person?: string;
  price?: number;
  deadline?: number;
  parent?: string;      /* reply/quote target */
  at: number;
  likes: string[];      /* handles — one member counts once */
  audience: "everyone" | string; /* society id */
  chart?: ChartSpec;
  house?: boolean;
  outsideEvent?: { source: string; instrument: string; headline: string };
}

export interface ChartSpec {
  /** each chart declares what it draws — for the redundancy check */
  declares: string;
  shape: "line" | "flow" | "stacked-bar";
  series: { label: string; values: number[] }[];
  labels: string[];
  stone?: string;
}

export interface Thread {
  id: string;
  kind: "direct" | "venture" | "society" | "contract";
  members: string[];        /* for venture rooms this is computed, not stored */
  venture?: string;
  society?: string;
  brick?: string;
  title: string;
  messages: Message[];
  readUpTo: Record<string, number>;
}

export interface Message {
  id: string;
  author: string;
  body: string;
  at: number;
  brick?: string;            /* a brick cut from this message */
  call?: string;
  tombstone?: { by: string; at: number };
  analyst?: boolean;
  proposal?: { date: number; withHandle: string };
}

export interface RequestRow {
  id: string;
  kind: "invitation" | "hand-on" | "society-application" | "call" | "verification" | "dispute" | "offer";
  from: string;
  to: string;
  at: number;
  subject: string;
  brick?: string;
  society?: string;
  state: "open" | "accepted" | "declined";
  body: string;
}

export interface Call {
  id: string;
  requester: string;
  recipient: string;
  start: number;
  end: number;
  state: "requested" | "accepted" | "declined" | "proposed" | "live" | "done" | "cancelled";
  subjectKind: "brick" | "venture" | "society";
  subject: string;
  consentToRecord: Record<string, boolean>;
  notes: CallNote[];
  relation: string;       /* which of the five preconditions permitted it */
  /* I2 · THE CLERK IS A CHOICE MADE AT THE DOOR. It cannot be switched on
     mid-call and it is never on by default, because a person who joins a call
     without agreeing to notes has not agreed to notes. Both sides must have
     said yes before the call opens. */
  clerk: {
    on: boolean;
    /** What each side answered before joining. Both must be true for `on`. */
    agreed: Record<string, boolean>;
    /** What the Clerk was asked to produce from it. */
    produce: "summary" | "contract-basis" | "both" | "custom";
    /* §Y1 · the fourth mode is an instruction, so it has to be carried */
    task?: string;
  };
}

export interface CallNote {
  id: string;
  kind: "note" | "transcript" | "summary";
  author: string;
  at: number;
  body: string;
  subjectKind: "brick" | "venture" | "society";
  subject: string;
  call: string;
}

export interface Report {
  id: string;
  reporter: string;
  subjectKind: "member" | "message" | "room" | "brick" | "verification";
  subject: string;
  reason: ReportReason;
  text: string;           /* held separately from the reason, so reports are countable */
  at: number;
  state: "open" | "restricted" | "removed" | "dismissed" | "appealed";
}

export type ReportReason =
  | "non-delivery" | "misrepresented-record" | "abuse" | "off-platform-solicitation"
  | "reciprocal-verification" | "impersonation" | "rate-abuse";

export interface Dispute {
  id: string;
  brick: string;
  raisedBy: string;
  against: string;
  at: number;
  criteria: { id: string; claim: string; evidence: string; finding?: "met" | "failed" }[];
  arbitrator: string | null;
  state: "open" | "evidence" | "decided" | "appealed";
  outcome?: "released" | "returned" | "split";
  decidedAt?: number;
  decidedBy?: string;
}

export interface AdminEvent {
  id: string;
  at: number;
  actor: string;
  subject: string;
  scope: "platform" | string;  /* society id */
  kind: "admission" | "removal" | "restriction" | "promotion" | "archival"
      | "invitation" | "dispute-decision" | "post" | "rate-limit";
  detail: string;
}

/* I4 · TWO METERS, NEVER POOLED. The Analyst's allowance and the Clerk's are
   separate amounts and are shown separately: a month spent asking the Analyst
   questions must not silently eat the cover you were relying on for a call. */
export type Meter = "analyst" | "clerk";

export interface MeteringRow {
  id: string;
  handle: string;
  at: number;
  meter: Meter;
  kind: "analyst-question" | "decomposition" | "search" | "delegated-action" | "route-request"
      | "clerk-call" | "clerk-minute";
  cost: number;
  /** For clerk rows: which call, and how long it ran. */
  call?: string;
  minutes?: number;
}

export interface Blocked { a: string; b: string; at: number; by: string }

export interface RateLimitHit {
  id: string; handle: string; at: number;
  mechanism: "post" | "message" | "claim" | "report"; cap: number; window: string;
}

/* Clerk */
export interface Form {
  id: string;
  name: string;
  solicitor: string;
  firm: string;
  signedAt: number;
  jurisdiction: string;
  scope: string;
  reviewExpiry: number;
  clauses: Clause[];
}

export interface Clause {
  id: string;
  heading: string;
  body: string;          /* may contain {{slot}} tokens */
  category: "termination" | "payment" | "ip" | "liability" | "change-control" | "governing-law" | "general";
  givesRightTo?: "issuer" | "holder";
  hash: string;
}

export interface Contract {
  id: string;
  brick: string;
  form: string;
  path: "fast" | "agreed";
  version: number;
  createdAt: number;
  slots: Record<string, { value: string; source: string }>;
  schedule: string[];    /* members' own wording, under a reviewed clause */
  checks: CheckResult[];
  changes: TrackedChange[];
  signatures: Signature[];
  hash: string;
  clerkSilenced: boolean;
  retentionDays: number;
}

export interface CheckResult {
  id: "weekend-deadline" | "defined-unused" | "date-arithmetic" | "orphan-reference" | "figure-agreement";
  name: string;
  blocking: boolean;
  passed: boolean;
  detail: string;
}

export interface TrackedChange {
  id: string;
  clause: string;
  current: string;
  proposed: string;
  rule: string;
  by: string;
  at: number;
  state: "open" | "accepted" | "rejected";
}

export interface Signature {
  handle: string;
  at: number;
  versionHash: string;
  ip: string;
}

export interface IntakeAnswer {
  question: string;
  answer: boolean;
  disqualifying: boolean;
}

/* Analyst */
export interface AnalystTurn {
  id: string;
  at: number;
  role: "member" | "analyst";
  body: string;
  /** every factual claim attributes to the rows behind it */
  provenance?: { label: string; table: string; ids: string[] }[];
  drafts?: DraftBrick[];
  comparables?: { brick: string; gbp: number; at: number }[];
  generated?: boolean;    /* model output, marked as such */
  refusal?: string;
  chart?: ChartSpec;
  metering?: number;
}

export interface DraftBrick {
  seq: number;
  typeCode: string;
  domain: DomainId;
  title: string;
  openingPrice: number;
  dependsOn: number[];
  gap?: boolean;
}
