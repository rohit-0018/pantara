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

/* §AF1 · A PRICE HAS A SHAPE, NOT A NUMBER.
   Every component of a price carries three things and not one: how much, in
   what, and WHEN. Some of the cash, equity or tokens may land on signing,
   before a line of work is done; the rest lands on delivery, on the second
   tick, or on a schedule that runs for years after the job closed. A job
   offering half up front and a job offering everything at the end are
   different jobs at the same price, and the record has to be able to say so. */
export type PaymentTiming =
  | "on-signing"       /* paid when the brick is taken — at risk to the issuer */
  | "on-delivery"      /* paid when the holder hands it over                   */
  | "on-confirmation"  /* paid when BOTH parties have ticked                   */
  | "on-schedule";     /* paid over time after that — vesting, revenue share   */

export const TIMING_LABEL: Record<PaymentTiming, string> = {
  "on-signing": "On signing",
  "on-delivery": "On delivery",
  "on-confirmation": "On confirmation",
  "on-schedule": "On a schedule",
};

/** Up front means the money moves before the work does. */
export const UPFRONT: PaymentTiming = "on-signing";

/* Multi-asset consideration. Each component typed separately, settled independently. */
export interface ConsiderationPart {
  kind: AssetKind;
  /** GBP-equivalent for aggregation. Never shown as the whole truth of a non-cash part. */
  gbp: number;
  /** The instrument's own terms, verbatim. */
  note: string;
  /** §AF1 · when this component is paid. Every part carries one. */
  when: PaymentTiming;
  /** For `on-schedule` parts: over how long, and from what point. */
  schedule?: { months: number; from: "delivery" | "confirmation" | "signing" };
  vesting?: { months: number; cliffMonths: number };
  milestone?: string;
  released?: boolean;
  /** ⛔ ROUND 15 · §M5 · WHICH CRITERION RELEASES THIS COMPONENT.
   *  `BRIEF-7` §AF gave a brick a payment SHAPE — amount, kind and timing — and
   *  `§5` gave it ordered acceptance criteria. The two were never joined, so a
   *  job could say "£35,800, on confirmation" and "three criteria" and nothing
   *  on the record said WHICH criterion let WHICH money go. That is the whole of
   *  what made `Non custodial escrow`, `Milestone acceptance` and `Token and
   *  equity settlement` all `partial` at once: one missing edge, three
   *  objectives.
   *
   *  An id from this job's own `criteria`. Absent means the component releases
   *  on the whole job, which is the common case and must stay the default. */
  onCriterion?: string;
}

export interface AcceptanceCriterion {
  id: string;
  text: string;
  /** Each line is a separate row, agreed or countered line by line. */
  status: "proposed" | "agreed" | "countered" | "met" | "failed";
  counteredText?: string;
}

export interface Brick {
  /** ⛔ ROUND 10 · §AL1 · A BAR ON WHO MAY EVEN SEE IT.
   *  His words: *"in the market you should have a bar to view bricks or blocks
   *  your track record allows, if the bar for viewing bricks has been set."*
   *  Distinct from `visibility`, which is WHERE a job is posted — public, a
   *  room, or private. This is a NUMBER anybody may clear without asking, the
   *  same shape a society door and an attachment already use. */
  viewBar?: { minDelivered: number; minStanding: number };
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
  /** §AD1 · the block this brick belongs to, or null for a solo brick. */
  block: string | null;
  /** §AD2 · brick codes that must close before this one may be taken. */
  dependsOn: string[];
  /** ⛔ ROUND 12 · G13 · WHERE THIS JOB CAME FROM, WHEN IT DID NOT COME FROM A
   *  PERSON. A machine wrote it, he signed it, and the brick carries both facts
   *  for good — with the market whose reading produced it, so anybody holding
   *  it can walk backwards to the answers that did not name the issuer.
   *  Absent on every job a person wrote, which is almost all of them. */
  origin?: {
    kind: "scan";
    /** the market whose reading produced it — the door to `/evidence/<market>` */
    market: string;
    marketName: string;
    /** the reading it was written against, stated so the brick cannot drift from it */
    read: string;
    /** when he signed it. A machine proposed; a person signed. */
    signedAt: number;
  };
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

/** ⛔ ROUND 39 · N2 · A PROFESSIONAL REGISTRATION, AND WHETHER ANYBODY BUT ITS
 *  OWNER HAS CHECKED IT. *`db/migrations/0032_registrations.sql` is its table
 *  and carries the reasoning; this is the same row in the domain model.*
 *  ⛒ **`confirmedAt` NULL IS THE NORMAL STATE AND NOT A FAILURE** — it is what
 *  every registration in this product is today, seeded and typed alike. */
export interface Registration {
  /** what the member typed, kept exactly as typed */
  number: string;
  /** the licensed field it is claimed for — `sra` · `fca` · `audit-firm` */
  field: string;
  declaredAt: number;
  /** ⛔ WHEN SOMEBODY OTHER THAN THE MEMBER CHECKED IT AGAINST THE REGISTER. */
  confirmedAt: number | null;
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
  /** ⛔ ROUND 28 · L4 · WHEN THE ADDRESS ON THIS ACCOUNT WAS PROVEN, OR ABSENT.
   *  *The trust score's first ground, and the only thing at the door that is not
   *  free: one address, one account (`credentials.email` is `unique`).*
   *  ⚑ **OPTIONAL, AND ABSENT ON EVERY GENERATED MEMBER, WHICH IS THE HONEST
   *  ANSWER** — none of them has a `credentials` row and none of them can be
   *  signed in as (`0015_credentials.sql`'s own ruling: the absence of that row
   *  IS the boundary between real and invented). `lib/db/members.ts` is the one
   *  file that sets it, from that table, and nothing in `seed.ts` writes it —
   *  so no draw moves and the seed lock does not shift. */
  addressProven?: number;
  /** ⛔ ROUND 39 · N2 · IT WAS `credentials: string[]` AND THAT IS WHY NOTHING
   *  COULD TELL A CLAIM FROM A CHECK.
   *
   *  > **HIS RULING, 2026-09-25:** *"a declared number gets recorded but opens
   *  > nothing until confirmed"* — and on who: ***"somebody else must confirm
   *  > it."***
   *
   *  *A bare string cannot carry that distinction, so every reader had to
   *  remember it — and they did not:* **`takeRefusals` offered `pieter` an open
   *  Legal job on the strength of `SRA SPECIMEN-0002`, a string
   *  `npm run credentials` says on the same day is "invalid on sight and could
   *  not belong to anybody".**
   *  ⛑ **THE RENAME IS THE FIX, NOT A TIDY-UP** — `ROUND-26`'s lesson: eleven
   *  libraries took `me: string = ME` and what made each of them wrong was that
   *  getting it right was OPTIONAL. *Making it required turned one edit into a
   *  list of real call sites, and so does this: every reader of the old name is
   *  now a compiler error that has to choose `declared` or `confirmed`.*
   *  ⚑ *`lib/registrations.ts` holds both, and nothing else may take
   *  `.number` off a row without going through one of them.* */
  registrations: Registration[];
  location: string;
  jurisdiction: string;
  consent: Consent;
  personal: PersonalCard | null;
  restricted?: { from: number; reason: string };
  removed?: { at: number; reason: string };
  tier: "standard" | "operator" | "house";
  /** ⛔ ROUND 10 · §AI3 · WORK DONE BEFORE PANTARA, ADDED BY THE MEMBER.
   *  His words: *"plus a linked past track record, added if the member
   *  wishes."* It is HISTORY and not RECORD — nobody on this platform ticked
   *  any of it — so it is optional, it is the member's own text, and
   *  `components/Prior.tsx` is forbidden from drawing it the way a confirmed
   *  row is drawn. A record nobody verified must not be able to look like one
   *  somebody did. */
  prior?: PriorRole[];
}

/** One line of a member's own history, from before Pantara. Declared, never
 *  confirmed: there is no counterparty here to tick it. */
export interface PriorRole {
  org: string;
  role: string;
  /** free text, because a member's own history is not a date range this
   *  product can validate — "2019–2023", "three years to 2021" */
  when: string;
  /** what they say they did. One line. */
  note?: string;
  /** a field this maps onto, when it maps onto one — so the past record can be
   *  read against the confirmed record in the same twelve colours */
  domain?: DomainId;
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

/* ─── §AD · A BRICK IS A TASK. A BLOCK IS A PROJECT. ─────────────────────────

   A brick is what it has always been: one individual job, with one price, one
   holder and one deadline. A BLOCK is a set of bricks held together as one
   piece of work — the thing an ask becomes when it is decomposed. It has an
   objective, an owner, an order, and a state that is the sum of its parts.

   The two things the model must be able to say, because the product now says
   them on nine surfaces:

     · WHICH BRICKS ARE IN IT, and in what order (§AD2 — a brick may be blocked
       by another brick, or free to start now, and the graph is drawable).
     · WHETHER A BRICK IS IN ONE AT ALL (§AD5 — a solo brick belongs to no block
       and the market carries both kinds side by side).

   A block is not a venture. A venture is who the work is for and it outlives
   everything; a block is one bounded objective inside it, and it closes. */

export type BlockState =
  | "forming"    /* drafted, not every brick posted yet   */
  | "running"    /* bricks open, held or delivered          */
  | "stalled"    /* every unfinished brick waits on another */
  | "delivered"  /* every brick delivered, not all settled  */
  | "closed";    /* every brick settled or verified         */

export const BLOCK_STATES: BlockState[] = ["forming", "running", "stalled", "delivered", "closed"];

export const BLOCK_STATE_LABEL: Record<BlockState, string> = {
  forming: "Forming",
  running: "Running",
  stalled: "Stalled",
  delivered: "Delivered",
  closed: "Closed",
};

export interface Block {
  id: string;              /* BL-0104 — the key every surface points at      */
  name: string;
  /** The one sentence it was decomposed from. §AD3. */
  objective: string;
  owner: string;           /* handle — who holds the block, not the bricks   */
  /** The field the block leads with. Gives the block its hue. */
  domain: DomainId;
  /** Every field its bricks touch, in order of weight. */
  domains: DomainId[];
  venture: string | null;
  society: string | null;
  visibility: Visibility;
  openedAt: number;
  /** When the last brick in the chain is meant to close. */
  targetAt: number;
  /** §AD3 · set when the Analyst produced this block from an ask. */
  fromAsk?: string;
  /** ⛔ ROUND 36 · N3 · HOW ITS OWNER CHOSE TO POST IT. *The decision
   *  `making.ts` calls "the decision a person is actually making here" — and it
   *  lived in a React variable and died at the act.* **Absent on the generated
   *  record, which never made the choice: an absent shape is a block nobody
   *  chose a shape for, not a `parallel` one.** */
  shape?: DraftBlock["cut"];
  closedAt?: number;
}

/** §AE4 · A STANDING DECLARATION OF THE WORK YOU WANT.
    Matching reads this, so jobs arrive designated to a person rather than being
    found by searching. It states kinds, fields, sizes and payment shapes — and
    it is the member's own words about what they will and will not take. */
export interface Acceptance {
  handle: string;
  /** Off means nothing is designated to you and you find work yourself. */
  on: boolean;
  domains: DomainId[];
  /** Registry type codes, or a prefix like `PROTO.` for a whole family. */
  types: string[];
  minGbp: number;
  maxGbp: number;
  /** Which assets they will take at all. */
  assets: AssetKind[];
  /** §AF · the payment shapes they will accept. A person who cannot carry a
      job for ninety days says so here rather than declining twenty of them. */
  timings: PaymentTiming[];
  /** Will they take a brick that sits inside somebody else's block? */
  takesBlockWork: boolean;
  /** Will they take a brick that is currently waiting on another? */
  takesBlocked: boolean;
  /** Longest delivery window they want. Days. */
  maxDays: number;
  jurisdictions: string[];
  /** Their own line, shown to an issuer designating work. */
  note: string;
  updatedAt: number;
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
  /** ⛔ §M5 · WHAT CAUSED IT. A release with no cause is a number that appeared:
   *  the criterion whose meeting released this part, or `whole job` where the
   *  component is not bound to one. Every release row carries one, so
   *  `/money`'s figures can be traced back to a test somebody passed. */
  cause?: string;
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
  /** §AG9 · anything that can reference a job can reference a project. */
  block?: string;
  venture?: string;
  person?: string;
  price?: number;
  deadline?: number;
  parent?: string;      /* reply/quote target */
  at: number;
  likes: string[];      /* handles — one member counts once */
  /** ⛔ ROUND 21 · D6 · WHAT THE POST NAMES — the join, resolved back to labels.
   *  `person?: string` above is SINGULAR and has never been written; a post
   *  names any number of things and each one is a row in `post_refs` pointing
   *  at an id. **Absent on every generated post, because the record contains no
   *  `@` of any kind — which is the defect D6 exists to fix.** */
  refs?: PostRef[];
  audience: "everyone" | string; /* society id */
  chart?: ChartSpec;
  house?: boolean;
  outsideEvent?: { source: string; instrument: string; headline: string };
}

/** ⛔ ROUND 21 · D6 · A REFERENCE, NOT A PIECE OF TEXT.
 *  `label` is read back THROUGH the id, so a member renamed tomorrow is drawn
 *  under their new name and the link still lands; `typed` is the run of text the
 *  author actually wrote, kept so the sentence can be found again and never
 *  instead of the reference. */
export interface PostRef {
  kind: "member" | "job" | "project";
  /** what it is called TODAY, resolved through the id at read time */
  label: string;
  /** what the author typed — `@ines`, `PR-0346` */
  typed: string;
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
  block?: string;              /* §AG9 */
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
  block?: string;            /* §AG9 · or a whole project cut from it */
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
  block?: string;            /* §AG9 */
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
  /* ⛔ ROUND 17 · §Q1 · RETRACTED BY THE FOUNDER, 20 SEPTEMBER, ON THE RECORD.
     This field held what each side ANSWERED when asked whether the call could
     be written down, and `/workroom` counted the calls where both said yes.
     His ruling: *"you do not need to ask permission."* Nobody is asked, so
     there is nothing to record an answer in. What is kept is who TURNED IT ON,
     because a note that exists should say whose instruction made it.
     ⚑ NOTICE IS NOT PERMISSION, and the difference is the whole of §①: the
     other side is TOLD, in the room, for as long as it is on, and can leave. */
  notesBy: string | null;
  notes: CallNote[];
  relation: string;       /* which of the five preconditions permitted it */
  /* ⛔ §Q1 · ONE PERSON'S ACCESS IS ENOUGH. This comment used to read "a person
     who joins a call without agreeing to notes has not agreed to notes. Both
     sides must have said yes before the call opens." That was the desk's rule,
     not his, and it is retracted here.
     ⚑ WHAT SURVIVES IT, because it was never about consent: the Clerk still
     cannot be switched on once the call has started. A document assembled from
     half a conversation is a document about half a conversation. */
  clerk: {
    on: boolean;
    /** Who turned it on. Nobody else is asked. */
    by: string | null;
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
  /* ⛔ A STATE NAME IS A KEY, NOT A SENTENCE. `/money` rendered "evidence since
     30 May 26" on both open disputes and `/trust` printed the bare word in a
     chip. `walk` rule 15 cannot catch either: one is a template and the other
     is a variable, so neither string exists as a literal anywhere in the tree.
     Every surface reads its prose from here. */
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
/* ⛔ ROUND THREE §S3 · THE POOL HAD FOUR SPENDERS AND TWO METERS.
   `/seo` prices a full read at 12 credits "out of the same pool the Analyst and
   the Clerk spend", and a flow step that runs a read spends from it too — and
   neither could appear on `/premium`'s breakdown, because the breakdown
   enumerated two meters. So the tab that TAKES the credits and the tab that
   ACCOUNTS for them disagreed about what the pool is for, and a member who ran
   a scan could not find the charge. A meter per place that can spend. */
export type Meter = "analyst" | "clerk" | "seo" | "flows";

export interface MeteringRow {
  id: string;
  handle: string;
  at: number;
  meter: Meter;
  kind: "analyst-question" | "decomposition" | "search" | "delegated-action" | "route-request"
      | "clerk-call" | "clerk-minute"
      | "seo-scan" | "seo-market" | "flow-run" | "flow-step";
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
  /** §AF1 · a draft carries a payment shape too, or the thing you post is not
      the thing you decided. */
  timing?: PaymentTiming;
  /** Share of the opening price paid on signing, 0–1. */
  upfront?: number;
  /** ⛔ ROUND 24 · H3 · THE MEMBER NAMED THIS PRICE, THE RECORD DID NOT.
   *  *"I will not pay that for the third" is his own example, and a figure a
   *  member typed and a median of settled comparables are two different
   *  claims.* **This product does not let them wear the same type**, so the row
   *  says which it is and `correct()` sets it. */
  quoted?: boolean;
}

/** §AD3 · WHAT DECOMPOSITION PRODUCES NOW.
    Not a loose pile of tasks — a block, with its bricks and the order between
    them, ready to be posted as one piece of work. */
export interface DraftBlock {
  id: string;
  name: string;
  objective: string;
  /** How the work was cut. The decision the member is actually making. */
  cut: "one" | "sequence" | "parallel";
  headline: string;
  /** One line on what this cut costs you and what it buys. */
  tradeoff: string;
  bricks: DraftBrick[];
  /** Longest chain through the graph — how many jobs must run end to end. */
  depth: number;
  /** How many people could be working at once at the widest point. */
  width: number;
  gbp: number;
  /** ⛔ ROUND 20 · W5 · NULL WHEN THE RECORD IS TOO THIN TO STATE ONE. Time
   *  now obeys the same bar money has obeyed since `making.ts` was written —
   *  median of comparables, refuse below three — so a duration is a figure the
   *  record can honour or it is absent. It is never a constant. */
  weeks: number | null;
  /** ⛔ ROUND 24 · H2 · WHICH OF THE THREE PATHS PRODUCED IT — template, model
   *  or operator — and how sure that path is. *His ruling, first consequence,
   *  and it is on every row always: a member is entitled to know whether the
   *  jobs in front of them came from a written-up trade or from a guess.* */
  path: CutPath;
  confidence: number;
  /** the thing that produced it, named — a template's label or a provider's. */
  from: string;
}

/** ⛔ DECLARED HERE RATHER THAN IMPORTED, because `lib/cut/types.ts` imports
 *  this file for `DraftBrick` and a cycle between the two would fail at
 *  RUNTIME on whichever route loaded second — `ROUND-20` paid a morning for
 *  exactly that. `cut/types.ts` re-exports it. */
export type CutPath = "template" | "model" | "operator";


export const DISPUTE_STATE: Record<"open" | "evidence" | "decided" | "appealed", string> = {
  open: "Raised",
  evidence: "Both sides filing",
  appealed: "Under appeal",
  decided: "Decided",
};
