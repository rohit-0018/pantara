import { BRICKS, MEMBER_BY_HANDLE, ME } from "./seed";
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
function typeIn(text: string): { domain: DomainId; typeCode: string } | null {
  const t = text.toUpperCase();
  for (const b of BRICKS) {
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
export function answerFor(question: string, id = "a-live"): AnalystTurn {
  const text = question.trim();
  const t = q(text);
  const base = { id, at: 0, role: "analyst" as const, metering: PRICE.analystQuestion };

  /* ── what does it cost ─────────────────────────────────────────────────── */
  if (/\b(cost|costs|price|priced|rate|rates|how much|worth|charge)\b/.test(t)) {
    const named = typeIn(text);
    const dom = named?.domain ?? domainIn(text);
    if (!dom) {
      return { ...base, body: "Name the field or the type code and I will read its settlements.", refusal: refusalLine("I cannot price a question that does not say what it is about.") };
    }
    const d = DOMAIN_BY_ID[dom];
    if (named) {
      const p = typePrice(dom, named.typeCode);
      const rows = comparables(dom, named.typeCode);
      if (p.thin) {
        return {
          ...base,
          body: `${named.typeCode} has ${p.n} settled ${p.n === 1 ? "job" : "jobs"} behind it. Under ${THIN} I will not quote a median — a price drawn from one or two rows is a number about those two people, not about the type.`,
          refusal: `No price for ${named.typeCode}. What I can say is the whole of ${d.name}: ${gbp(typePrice(dom, "").gbp || 0) || "nothing settled yet"}.`,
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
    const settled = typeSettlements(dom);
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
    const pool = BRICKS.filter((b) => (b.state === "settled" || b.state === "verified") && b.holder && (!dom || b.domain === dom));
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
    const mine = new Set(BRICKS.filter((b) => (b.holder === ME || b.issuer === ME) && (b.state === "settled" || b.state === "verified")).map((b) => b.domain));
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
    const pool = BRICKS.filter((b) => b.state === "settled" && b.claimedAt && b.verifiedAt && (!dom || b.domain === dom));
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

  /* ── and the honest ending ─────────────────────────────────────────────── */
  return { ...base, body: "I cannot answer that from the record.", refusal: refusalLine() };
}
