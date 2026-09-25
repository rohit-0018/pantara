import { BRICKS, MEMBER_BY_HANDLE, MEMBERS, MEMBERSHIPS, VENTURES, SOCIETIES } from "./seed";
import { confirmed as confirmedRegistrations, declared } from "./registrations";
import { DOMAINS, DOMAIN_BY_ID } from "./taxonomy";
import { comparables, typePrice, typeSettlements, THIN } from "./consensus";
import { PRICE } from "./credits";
import { gbp, totalGbp } from "./fmt";
import type { AnalystTurn, DomainId } from "./types";

/* ⛔ ROUND NINE · ASKING THE ANALYST A QUESTION HUNG FOREVER.

   `AnalystChat.tsx` rendered a "Reading the record" indicator on
   `sent.length > 0` — a condition that becomes true on the first send and is
   never false again. There was no answer path, no timeout, no refusal and no
   failure state. Driven live, it was still spinning at four seconds. And
   because arriving from the hero box seeds `sent` from the `?q=` parameter, a
   page loaded at `/analyst?q=…` rendered a PERMANENT LOADING STATE AS ITS
   RESTING STATE — standing rule 2 broken on the flagship surface, by its
   primary action.

   So this file is the answer path, and it has three properties that matter
   more than what it can answer:

   ① IT IS A READ OF THE RECORD, NOT A GENERATION. Every figure it returns is
     computed from `BRICKS` by the same functions the Consensus and the Market
     use, and every claim carries the rows it came from. Nothing here writes a
     sentence about the market that the market did not say.

   ② IT IS SYNCHRONOUS AND PURE, so the server can compute the answer to a
     `?q=` question and serve it inside the HTML. The answer is at rest. There
     is no spinner because there is nothing to wait for — pretending to think
     about a local median would be theatre, and theatre is the thing this
     product exists not to be.

   ③ IT REFUSES BY NAME. A question it cannot answer from the record gets a
     refusal that says what it CAN answer, rather than a plausible paragraph.
     An analyst that answers everything is a chatbot. */

/* ─── ROUND 15 · §M8 · THE ANALYST, SCOPED ───────────────────────────────────

   The Wire's §15: *"a member tags Pantara Analyst in a post or a reply and it
   answers in place, from the record, UNDER THE CONSENT AND VISIBILITY RULES IT
   OBEYS ELSEWHERE."* The Society's §10 says what "elsewhere" means: *"it must
   read ONLY the society it was tagged in."*

   ⛔ SO THE SCOPE IS THE OBJECTIVE, NOT THE ANSWER. `answerFor` read the whole
   of `BRICKS` from module scope — correct on `/analyst`, where a member is
   asking about their own record in private, and WRONG the moment the same
   function answers in public. An analyst that reads a room's jobs and prints
   the median in the open feed has leaked the room, and it would have done it
   while every gate stayed green, because the sentence it printed is true.

   A scope is a filter on the rows, applied before a single figure is computed.
   Three of them, and each is a place a member can tag from:

     `everywhere`  ⛔ EVERY JOB IN THE RECORD, AND IT IS NOT WHAT THE SENTENCE
                   BESIDE IT SAYS. Kept for a caller that genuinely reads the
                   whole market; see the ruling under `{ member }`.
     a handle      ⛔ ROUND 24 · H4 · **what THIS account can actually see** —
                   public work, its own, and the rooms it is in.
     `public`      the open feed. Only jobs posted in the open — a job scoped to
                   a society is not a public fact about the market.
     a society id  a room. Only jobs issued inside it, which is §10 verbatim.

   ⚑ AND THE ANSWER SAYS WHICH ONE IT READ. A figure whose denominator is
   invisible is the fault this product corrects everywhere else; here the
   denominator is a visibility rule, so it is stated in words. */
/* > # ⛔ ROUND 24 · H4 · `everywhere` MEANT EVERY ROW AND THE PRODUCT SAID IT MEANT "EVERYTHING YOUR ACCOUNT CAN SEE".
   > *Driven: `rowsIn("everywhere")` returned `BRICKS` — all of them, including
   > every job issued inside a society the asker has never been admitted to —
   > and `scopeLine` printed "everything your account can see" underneath the
   > answer.* **That is `ROUND-15`'s eleventh fault exactly: a surface stating a
   > rule nothing enforces, and the sharper half of it — everything about the
   > sentence reads as rigour.**
   > ⚑ **AND THIS FILE'S OWN HEADER HAD ALREADY ARGUED THE CASE**: *"an analyst
   > that reads a room's jobs and prints the median in the open feed has leaked
   > the room, and it would have done it while every gate stayed green."* **It
   > was written about the WIRE and it was true of the Analyst's own tab.**
   ✅ **SO A SCOPE MAY NOW BE A MEMBER, AND `/analyst` PASSES THE SESSION'S.**
   *`everywhere` survives, narrowed to what it always was — every row — for a
   caller that means it, and `npm run scoped` asserts no surface passes it.* */
export type Scope = "everywhere" | "public" | { society: string } | { member: string };

export function rowsIn(scope: Scope) {
  if (scope === "everywhere") return BRICKS;
  if (scope === "public") return BRICKS.filter((b) => b.visibility === "public");
  if ("society" in scope) return BRICKS.filter((b) => b.society === scope.society);
  /* ⛔ THE THREE WAYS A JOB IS VISIBLE TO A MEMBER, AND NO FOURTH: it was posted
     in the open · it is theirs, either side · or it sits in a room they are in.
     **A job with no society and a non-public visibility is NOT visible** — the
     absence of a room is not permission. */
  const rooms = new Set(MEMBERSHIPS.filter((m) => m.handle === scope.member).map((m) => m.society));
  return BRICKS.filter((b) =>
    b.visibility === "public"
    || b.issuer === scope.member || b.holder === scope.member
    || (!!b.society && rooms.has(b.society)));
}

/** What the answer says it read, in the answer's own voice. */
export function scopeLine(scope: Scope, n: number): string {
  /* ⛔ AND THIS SENTENCE IS THE ONE THAT WAS FALSE. It now describes `everywhere`
     as what it is, and the member scope carries the claim it used to make. */
  if (scope === "everywhere") return `Read from all ${n} jobs in the record, whoever they belong to.`;
  if (scope === "public") return `Read from the ${n} jobs posted in the open. Anything inside a room stayed there.`;
  if ("society" in scope) {
    const s = SOCIETIES.find((x) => x.id === scope.society);
    return `Read from the ${n} jobs issued inside ${s?.name ?? scope.society}, and nothing outside it.`;
  }
  return `Read from ${n} jobs — what is in the open, what is yours, and the rooms you are in. Nothing else.`;
}

const q = (s: string) => s.toLowerCase();

/** the domain a question is about, if it names one */
function domainIn(text: string): DomainId | null {
  const t = q(text);
  for (const d of DOMAINS) {
    if (t.includes(q(d.name))) return d.id;
    /* the distinctive half of a two-part name — "audit", "tokenomics" */
    for (const word of d.name.split(/\s*&\s*|\s+/)) {
      if (word.length >= 5 && t.includes(q(word))) return d.id;
    }
  }
  return null;
}

/** the type code a question names, if it names one */
function typeIn(text: string, rows: typeof BRICKS): { domain: DomainId; typeCode: string } | null {
  const t = text.toUpperCase();
  for (const b of rows) {
    if (b.typeCode && t.includes(b.typeCode)) return { domain: b.domain, typeCode: b.typeCode };
  }
  return null;
}

const CAN_ANSWER = [
  "what a type or a field costs, from its own settlements",
  "who has actually delivered in a field, by confirmed count",
  "which fields you have no confirmed line in",
  "how long a field takes to fill",
];

function refusalLine(extra?: string): string {
  return `${extra ? `${extra} ` : ""}Four things, and only from rows that exist: ${CAN_ANSWER.join("; ")}. Anything else is a guess, and a guess with this product's typography on it is worse than no answer.`;
}

/**
 * The Analyst's answer to one typed question, read out of the record.
 * Returns a turn ready to render — or a refusal turn, which is also an answer.
 */
/* ⛔ ROUND 26 · K4 · `asker` IS REQUIRED, AND ONE ANSWER IN THIS FILE NEEDED
   IT. *"Where your network is thin" counted the fields with confirmed work of
   the protagonist's, and told whoever asked that those were THEIRS.* **The
   other answers are about the record and rightly the same for everybody; this
   one is about the reader, and now says so in its signature.** */
export function answerFor(question: string, asker: string, id = "a-live", scope: Scope = "everywhere"): AnalystTurn {
  const text = question.trim();
  const t = q(text);
  /* ⛔ THE ROWS ARE NARROWED BEFORE A SINGLE FIGURE IS COMPUTED. Filtering the
     ANSWER would leak the room: the median would already have been drawn from
     rows the reader cannot see. */
  const ROWS = rowsIn(scope);
  const base = { id, at: 0, role: "analyst" as const, metering: PRICE.analystQuestion };

  /* ── what does it cost ─────────────────────────────────────────────────── */
  if (/\b(cost|costs|price|priced|rate|rates|how much|worth|charge)\b/.test(t)) {
    const named = typeIn(text, ROWS);
    const dom = named?.domain ?? domainIn(text);
    if (!dom) {
      return { ...base, body: "Name the field or the type code and I will read its settlements.", refusal: refusalLine("I cannot price a question that does not say what it is about.") };
    }
    const d = DOMAIN_BY_ID[dom];
    if (named) {
      const p = typePrice(dom, named.typeCode, ROWS);
      const rows = comparables(dom, named.typeCode, ROWS);
      if (p.thin) {
        return {
          ...base,
          body: `${named.typeCode} has ${p.n} settled ${p.n === 1 ? "job" : "jobs"} behind it. Under ${THIN} I will not quote a median — a price drawn from one or two rows describes those two people and nothing wider.`,
          refusal: `No price for ${named.typeCode}. What I can say is the whole of ${d.name}: ${gbp(typePrice(dom, "", ROWS).gbp || 0) || "nothing settled yet"}.`,
          provenance: [{ label: `${named.typeCode} settlements`, table: "bricks", ids: rows.slice(0, 3).map((r) => r.brick) }],
        };
      }
      return {
        ...base,
        body: `${named.typeCode} settles at ${gbp(p.gbp)}. That is the median of ${p.n} settled ${p.n === 1 ? "job" : "jobs"} of that exact type — not of ${d.name} as a whole, which is a different and usually wider number.`,
        provenance: [{ label: `${p.n} settlements of ${named.typeCode}`, table: "bricks", ids: rows.slice(0, 3).map((r) => r.brick) }],
        comparables: rows.slice(0, 5),
      };
    }
    const settled = typeSettlements(dom, undefined, ROWS);
    if (settled.length < THIN) {
      return {
        ...base,
        body: `${d.name} has ${settled.length} settled ${settled.length === 1 ? "job" : "jobs"}. That is under ${THIN}, so there is no median worth printing.`,
        refusal: refusalLine("A field this thin cannot be priced."),
      };
    }
    const vals = settled.map((b) => totalGbp(b.consideration)).sort((a, z) => a - z);
    const mid = vals[Math.floor(vals.length / 2)];
    return {
      ...base,
      body: `${d.name} settles at ${gbp(mid)} across ${vals.length} jobs, between ${gbp(vals[0])} and ${gbp(vals[vals.length - 1])}. A field median is wide by construction; ask me about a type code and the answer narrows.`,
      provenance: [{ label: `${vals.length} settlements in ${d.name}`, table: "bricks", ids: settled.slice(0, 3).map((b) => b.code) }],
    };
  }

  /* ── who has actually delivered ────────────────────────────────────────── */
  if (/\b(who|whom|people|person|someone|delivered|deliver|done|hire|find me)\b/.test(t)) {
    const dom = domainIn(text);
    const pool = ROWS.filter((b) => (b.state === "settled" || b.state === "verified") && b.holder && (!dom || b.domain === dom));
    if (!pool.length) {
      return { ...base, body: dom ? `Nobody has a confirmed delivery in ${DOMAIN_BY_ID[dom].name} yet.` : "Nothing is confirmed anywhere yet.", refusal: refusalLine() };
    }
    const byHolder = new Map<string, { n: number; gbp: number; codes: string[] }>();
    for (const b of pool) {
      const r = byHolder.get(b.holder!) ?? { n: 0, gbp: 0, codes: [] };
      r.n += 1; r.gbp += totalGbp(b.consideration); if (r.codes.length < 2) r.codes.push(b.code);
      byHolder.set(b.holder!, r);
    }
    const top = [...byHolder.entries()].sort((a, z) => z[1].n - a[1].n).slice(0, 3);
    const where = dom ? ` in ${DOMAIN_BY_ID[dom].name}` : "";
    return {
      ...base,
      body: top.map(([h, r]) => `${MEMBER_BY_HANDLE[h]?.name ?? h} — ${r.n} confirmed, ${gbp(r.gbp)}`).join("\n")
        + `\n\nRanked by confirmed deliveries${where}, which is the only ranking this product has. Nobody paid to be on this list and nobody can.`,
      provenance: top.map(([h, r]) => ({ label: MEMBER_BY_HANDLE[h]?.name ?? h, table: "bricks", ids: r.codes })),
    };
  }

  /* ── where your network is thin ────────────────────────────────────────── */
  if (/\b(missing|gap|gaps|thin|weak|short|nobody|no one)\b/.test(t)) {
    const mine = new Set(ROWS.filter((b) => (b.holder === asker || b.issuer === asker) && (b.state === "settled" || b.state === "verified")).map((b) => b.domain));
    const gaps = DOMAINS.filter((d) => !mine.has(d.id));
    if (!gaps.length) return { ...base, body: "You have a confirmed line in every field. There is no gap to name." };
    return {
      ...base,
      body: `${gaps.length} of the ${DOMAINS.length} fields hold no confirmed work of yours:\n\n${gaps.map((d) => `${d.name} — ${d.gloss}`).join("\n")}\n\nThat is an absence in the record, not a judgement. A field you have never worked in is a field nobody can vouch for you in.`,
      provenance: [{ label: `${mine.size} fields with confirmed work`, table: "bricks", ids: [...mine] }],
    };
  }

  /* ── how long ──────────────────────────────────────────────────────────── */
  if (/\b(long|time|days|weeks|fast|quick|slow|take|takes)\b/.test(t)) {
    const dom = domainIn(text);
    const pool = ROWS.filter((b) => b.state === "settled" && b.claimedAt && b.verifiedAt && (!dom || b.domain === dom));
    if (pool.length < THIN) {
      return { ...base, body: `Under ${THIN} settled jobs with both a claim and a confirmation date${dom ? ` in ${DOMAIN_BY_ID[dom].name}` : ""}. There is no duration to report.`, refusal: refusalLine() };
    }
    const days = pool.map((b) => Math.round((b.verifiedAt! - b.claimedAt!) / 86_400_000)).sort((a, z) => a - z);
    const mid = days[Math.floor(days.length / 2)];
    return {
      ...base,
      body: `${mid} days, claim to confirmation, across ${days.length} settled jobs${dom ? ` in ${DOMAIN_BY_ID[dom].name}` : ""}. The middle half runs ${days[Math.floor(days.length * 0.25)]} to ${days[Math.floor(days.length * 0.75)]} days.`,
      provenance: [{ label: `${days.length} settled jobs with both dates`, table: "bricks", ids: pool.slice(0, 3).map((b) => b.code) }],
    };
  }

  /* ── an objective, which the drafts already answer ─────────────────────── */
  if (/\b(break|split|decompose|objective|plan|jobs|block|build)\b/.test(t)) {
    return {
      ...base,
      body: "The decomposition below is the answer to this. Every draft carries its own opening price and the settlements it was drawn from, and nothing reaches the Market until you tick it.",
    };
  }

  /* ── §9 · ASSESSMENT: a venture, a counterparty or a room ───────────────── */
  const subject = subjectIn(text);
  if (subject) return assess(subject, base);

  /* ── and the honest ending ─────────────────────────────────────────────── */
  return { ...base, body: "I cannot answer that from the record.", refusal: refusalLine() };
}

/* ─── ROUND 15 · §M6 · THE ASSESSMENT ────────────────────────────────────────

   `SPEC` §9: *"It summarises a venture, a counterparty or a society from its
   bricks, approvals, membership and settlements, stating what is proven, what
   is open, who is attached and what the record does not hold."*

   ⛔ THE FOURTH CLAUSE IS THE WHOLE REASON THIS IS WORTH BUILDING, and it is
   the one every other product's version of this feature leaves out. A summary
   that reports only what it found reads as completeness; the gaps are the part
   somebody about to commit money needs. So the shape is fixed at four
   paragraphs and the fourth is never empty: if the record holds everything,
   it says that in those words.

   ⛔ AND IT IS A READ, NOT A GENERATION. Every figure comes from `BRICKS`,
   `APPROVALS`, `MEMBERSHIPS` and `SETTLEMENTS` through the same functions the
   Market and the Consensus use, and the turn carries the row ids. `generated`
   stays FALSE — this file's own rule ① — because nothing here writes a sentence
   the record did not say. A paragraph of model prose about a counterparty is
   precisely the thing a track-record product must not ship.                  */

type Subject =
  | { kind: "venture"; id: string; name: string }
  | { kind: "member"; id: string; name: string }
  | { kind: "society"; id: string; name: string };

/** the venture, member or room a question names — matched on the record's own
 *  names, never on a keyword, so a question about "the bench" finds the room */
function subjectIn(text: string): Subject | null {
  const t = q(text);
  for (const v of VENTURES) if (t.includes(q(v.name))) return { kind: "venture", id: v.id, name: v.name };
  for (const s of SOCIETIES) if (t.includes(q(s.name))) return { kind: "society", id: s.id, name: s.name };
  for (const m of MEMBERS) {
    if (m.handle === "pantara") continue;
    /* a surname alone is enough — "what do you know about Mikkelsen" — but a
       first name is not, because first names collide and a wrong subject is
       worse than a refusal */
    const last = m.name.split(" ").slice(-1)[0];
    if (last.length > 4 && t.includes(q(last))) return { kind: "member", id: m.handle, name: m.name };
    if (t.includes(q(m.name))) return { kind: "member", id: m.handle, name: m.name };
  }
  return null;
}

function assess(s: Subject, base: Omit<AnalystTurn, "body">): AnalystTurn {
  const rows =
    s.kind === "venture" ? BRICKS.filter((b) => b.venture === s.id)
    : s.kind === "society" ? BRICKS.filter((b) => b.society === s.id)
    : BRICKS.filter((b) => b.holder === s.id || b.issuer === s.id);

  if (!rows.length) {
    return { ...base, body: `The record holds no jobs for ${s.name}. An absent history is not a poor one — it is an absence, and I will not infer from it.`, refusal: refusalLine() };
  }

  const done = rows.filter((b) => b.state === "verified" || b.state === "settled");
  const open = rows.filter((b) => !["verified", "settled", "returned", "expired"].includes(b.state));
  const failed = rows.filter((b) => b.state === "returned" || b.state === "expired");
  const settledGbp = rows.filter((b) => b.state === "settled").reduce((t2, b) => t2 + totalGbp(b.consideration), 0);
  const people = new Set(rows.flatMap((b) => [b.issuer, b.holder].filter(Boolean) as string[]));
  const fields = new Set(done.map((b) => b.domain));

  /* ⛔ WHAT THE RECORD DOES NOT HOLD. Each line is a real absence in these
     rows, not a generic caveat — and the last one is the standing admission
     that a settlement conducted off the platform never reached this ledger. */
  const missing: string[] = [];
  if (!done.length) missing.push("nothing here has been confirmed by the other side yet, so none of it is evidence");
  if (fields.size < 2 && done.length) missing.push(`every confirmed job is in ${DOMAIN_BY_ID[[...fields][0]].name} — the record says nothing about anything else`);
  if (people.size < 3) missing.push(`only ${people.size} ${people.size === 1 ? "party" : "parties"} appear, so this is a relationship rather than a history`);
  if (!settledGbp) missing.push("no money has actually released here — what is held is not what was paid");
  if (s.kind === "member") {
    const m = MEMBER_BY_HANDLE[s.id];
    if (!m?.identityVerified) missing.push("identity is not checked on this account");
    /* ⛔ ROUND 39 · N2 · IT ASKED WHETHER ANY STRING WAS PRESENT. *The sentence
       it prints is a claim about LICENSING, so the list it may ask is the
       confirmed one.* ⚑ **And when there IS a claim it says so, rather than
       reading as an empty record to a member looking at their own.** */
    if (!m || !confirmedRegistrations(m).length)
      missing.push(m && declared(m).length
        ? "a registration is on this record and nobody else has checked it, so nothing is licensed as far as this record knows"
        : "no registration is on this record, so nothing is licensed as far as this record knows");
  }
  if (s.kind === "society") {
    const n = MEMBERSHIPS.filter((x) => x.society === s.id).length;
    missing.push(`membership is ${n} rows in this record and the room may hold more that it does not publish`);
  }
  missing.push("a settlement conducted outside Pantara is not in these figures at any grade");

  /* ⛔ NO MARKDOWN. The chat renders `body` as `pre-wrap` TEXT, so `**Proven.**`
     printed its own asterisks on the page — driven and seen before this comment
     was written. The four headings are upper-case words, which this product
     already uses as a label everywhere else and which need no renderer. */
  const lines = [
    `PROVEN — ${done.length} of ${rows.length} ${rows.length === 1 ? "job" : "jobs"} confirmed by the other side, across ${fields.size} ${fields.size === 1 ? "field" : "fields"}${settledGbp ? `, with ${gbp(settledGbp)} actually released` : ""}.${failed.length ? ` ${failed.length} came back or expired.` : ""}`,
    `OPEN — ${open.length} still running${open.length ? `, worth ${gbp(open.reduce((t2, b) => t2 + totalGbp(b.consideration), 0))} if every one of them closes` : ""}.`,
    `ATTACHED — ${people.size} ${people.size === 1 ? "party" : "parties"} on these rows${s.kind === "venture" ? ", counted from who holds the work rather than from a membership list" : ""}.`,
    `WHAT THE RECORD DOES NOT HOLD — ${missing.join("; ")}.`,
  ];

  return {
    ...base,
    body: lines.join("\n\n"),
    provenance: [
      { label: `${rows.length} jobs on ${s.name}`, table: "bricks", ids: rows.slice(0, 3).map((b) => b.code) },
      ...(done.length ? [{ label: `${done.length} confirmed`, table: "approvals", ids: done.slice(0, 3).map((b) => b.code) }] : []),
    ],
  };
}
