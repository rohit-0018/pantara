import { ANALYST_OPENING } from "./content";
import { comparables, typeSettlements } from "./consensus";
import { BRICKS, MEMBER_BY_HANDLE } from "./seed";
import { standingOf } from "./standing";
import { DOMAIN_BY_ID } from "./taxonomy";
import { money } from "./fmt";
import type { DraftBrick } from "./types";

/* THE WORKING — what the Analyst did, shown as the steps it took.

   Reference: Meta AI (refero screen 1064b2fc, opened). Its answer column is
   paired with a right-hand STEPS trail — a vertical rail of dots joined by a
   hairline, each step carrying a title, one line of plain description, and a row
   of SOURCE CHIPS. The chips are the evidence: the actual pages it read. A
   "Show thinking" control collapses the same trail inside the answer.

   The structure transfers exactly and the content is better here, because our
   evidence is not a list of websites — it is rows. Every chip below names a
   real brick code, a real settled price, a real type code or a real member, and
   every figure is computed from the record rather than written. That is the
   whole argument of the product restated as an interface: the Analyst's working
   is inspectable because the thing it worked from is inspectable.

   Computed on the server so the trail is identical for every arrival and the
   figures cannot drift from the surfaces that show the same rows elsewhere. */

export interface Chip {
  text: string;
  /** a domain id tints the chip; undefined leaves it neutral */
  domain?: string;
  href?: string;
}

export interface Step {
  id: string;
  title: string;
  line: string;
  chips: Chip[];
}

const mfig = (gbp: number) => { const m = money(gbp); return `£${m.figure}${m.unit}`; };

export function working(): Step[] {
  const drafts: DraftBrick[] = ANALYST_OPENING.find((t) => t.drafts)?.drafts ?? [];
  const domains = [...new Set(drafts.map((d) => d.domain))];

  /* step 3 · the price of each draft, and the settlements it was drawn from */
  /* ⛔ ROUND NINE · THE DENOMINATOR WAS A `.slice()`.
     `comparables` capped at eight and this counted what came back, so three
     chips in a row all reported "8 settled" — a population invented by the
     draw limit. `typeSettlements` is the real count; `comparables` is still
     what gets drawn. */
  const priced = drafts.slice(0, 5).map((d) => {
    const c = comparables(d.domain, d.typeCode);
    return { d, n: typeSettlements(d.domain, d.typeCode).length, codes: c.slice(0, 2).map((x) => x.brick) };
  });

  /* step 5 · who could actually take the first job, on confirmed work alone */
  const first = drafts[0];
  const takers = first
    ? [...new Set(BRICKS.filter((b) => b.domain === first.domain && b.state === "settled" && b.holder).map((b) => b.holder!))]
        .map((h) => ({ h, s: standingOf(h) }))
        .sort((a, z) => z.s.delivered - a.s.delivered)
        .slice(0, 4)
    : [];

  const dependent = drafts.filter((d) => d.dependsOn.length > 0);

  return [
    {
      id: "read",
      title: "Read the objective",
      line: `One sentence resolved to ${domains.length} fields. Nothing was inferred that the sentence did not say.`,
      /* ⛔ ROUND NINE · `Working.tsx` prints "Every chip is a row. Open one and
         you land on the thing itself", and exactly FOUR of the twenty chips had
         an href — the ones under "who". Sixteen were inert and drawn
         identically. Each chip below now opens the row it is about: a field
         opens its market lens, a type opens the Consensus row that prices it, a
         price opens the settlements it is the median of, a dependency opens the
         draft it waits on. */
      chips: domains.map((d) => ({ text: DOMAIN_BY_ID[d].name, domain: d, href: `/market?d=${d}` })),
    },
    {
      id: "types",
      title: "Matched the type registry",
      line: `${drafts.length} jobs, each one an existing type rather than a description. A type carries its own required terms.`,
      chips: drafts.slice(0, 6).map((d) => ({ text: d.typeCode, domain: d.domain, href: `/consensus/prices?t=${encodeURIComponent(d.typeCode)}` })),
    },
    {
      id: "price",
      /* ⛔ §AA4 · this stated the rule and broke it in the adjacent element: a
         chip read "£34.9k · too thin", and that same figure was then carried
         into the draft list and into the headline total. Where the type is too
         thin there is no price, and the total says how many are missing rather
         than quietly including them. */
      title: "Priced each from what settled",
      line: `Opening prices are the median of the same type's settlements. ${
        priced.filter((x) => x.n < 3).length
          ? `${priced.filter((x) => x.n < 3).length} of these have under three, so they carry no price at all.`
          : "Every one of these had at least three."
      }`,
      chips: priced.map(({ d, n, codes }) => ({
        text: n < 3 ? `${d.typeCode.split(".")[0]} · no price, ${n} settled` : `${mfig(d.openingPrice)} · ${n} settled`,
        domain: d.domain,
        /* the settlements the median was taken over — one of them, named */
        href: codes[0] ? `/brick/${codes[0]}` : `/consensus/prices?t=${encodeURIComponent(d.typeCode)}`,
      })),
    },
    {
      id: "order",
      title: "Ordered by dependency",
      line: `${dependent.length} of ${drafts.length} cannot open until something else is delivered. The order is the constraint, not a preference.`,
      chips: dependent.slice(0, 6).map((d) => ({
        text: `${d.seq} after ${d.dependsOn.join(", ")}`, domain: d.domain,
        href: `/consensus/prices?t=${encodeURIComponent(d.typeCode)}`,
      })),
    },
    {
      id: "who",
      title: "Named who could take the first one",
      line: "Ranked on deliveries both parties ticked. Profile text was not read, because nobody confirmed it.",
      chips: takers.map(({ h, s }) => ({
        text: `${MEMBER_BY_HANDLE[h]?.name ?? h} · ${s.delivered}`,
        href: `/record/${h}`,
      })),
    },
  ];
}

/* The comparables the trail points at, for the row under it. */
export function evidenceCount(): number {
  const drafts: DraftBrick[] = ANALYST_OPENING.find((t) => t.drafts)?.drafts ?? [];
  return drafts.reduce((t, d) => t + comparables(d.domain, d.typeCode).length, 0);
}
