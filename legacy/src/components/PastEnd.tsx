import Link from "next/link";
import { says, STEPS, type Past } from "@/lib/past";
import { Refusal } from "./prim";

/* ─── ROUND 38 · N2 · THE BOTTOM EDGE OF A LIST THAT HAS MORE IN IT ────────

   ⛔ **THE COMPOSITION IS THE REFERENCE'S, AND IT IS SPECIFIC:** *the total on
   the LEFT in plain words, the control on the RIGHT, on the container's own
   bottom edge; the current position unmistakable; and the sort and filter
   controls around it stay put while the result set changes.*

   ⚑ **IT IS A LINK, NOT A BUTTON, AND THAT IS THE DECISION.** *A server
   component cannot hold state, and a link keeps the position in the address —
   so it survives a reload, a share and the back button, which a `useState`
   count does not.* **`scroll={false}` keeps the member where they were reading
   rather than throwing them to the top of the list they just extended.**

   ⛔ **NOTHING MOVES AND NOTHING FADES IN.** *`STILL.md` carries the reason:
   rows arriving under a member's cursor is the one animation that can lose
   their place, and `motion.theme.ts`'s own eight-item stagger rule would be
   wrong here by an order of magnitude.*                                    */
export function PastEnd({ shown, total, what, past, param = "more", href }: {
  shown: number; total: number;
  /** what the rows ARE, lower case and plural — "jobs", "members", "posts" */
  what: string;
  past: Past;
  param?: string;
  /** the address to go to, without the parameter this control sets */
  href: string;
}) {
  /* ⛔ A LIST THAT HOLDS EVERYTHING IT HAS SAYS SO AND OFFERS NOTHING. *A
     control that would change nothing is the fault `ROUND-15` names: the
     consequence is the label, and "show more" with nothing more is a lie.* */
  /* ⛔ ROUND 37 · N4's RULE, APPLIED TO THIS COMPONENT: NOTHING IS DRAWN OF AN
     EMPTY SET. *Driven on `/workroom`, which held no notes: the bottom edge
     read "All 0 notes." — a total about a list that is not there, under an
     `Empty` that had already said so properly.* ⚑ **The refusal still renders,
     because an address that asked for something impossible is worth answering
     even when the list is empty.** */
  if (!total) return past.refused ? (
    <Refusal label="There is no such step">
      The address asked to show <b style={{ fontWeight: 650 }}>“{past.refused}”</b> of a list that is empty.
    </Refusal>
  ) : null;
  const more = past.next !== null && shown < total;
  const join = href.includes("?") ? "&" : "?";
  /* ─── ⛔ THE REFUSAL LIVES HERE, BECAUSE THREE TIMES IT DID NOT ────────────

     *`past()` computes a refusal and the first three call sites rendered it in
     two of them and forgot the third, then the fourth and the fifth.* **A rule
     in the record that nothing reads is not a rule — `ROUND-15`, and the
     failure repeated often enough to be a property of the design rather than of
     the author.**
     ⛑ **SO IT IS NOT OPTIONAL ANY MORE.** *Every list that has a way past has
     the refusal that guards it, because they are the same component.*      */
  const rungs = STEPS.map((x) => past.base * x).filter((n) => n < total).concat(total);
  return (
  <>
    {past.refused && (
      <Refusal label="There is no such step">
        The address asked to show <b style={{ fontWeight: 650 }}>“{past.refused}”</b> of this list.
        It opens {past.base} at a time — {rungs.join(", ")} — and nothing else.
        You are reading the first {past.base}.
      </Refusal>
    )}
    <div style={{
      display: "flex", alignItems: "baseline", justifyContent: "space-between",
      gap: 12, flexWrap: "wrap",
      paddingTop: 12, marginTop: 4, borderTop: "1px solid var(--color-line-2)",
    }}>
      <span style={{ fontSize: 13, color: "var(--color-ink-3)" }}>{says(shown, total, what)}</span>
      {more && (
        <Link href={`${href}${join}${param}=${past.next}`} scroll={false} className="hoverable"
          style={{ fontSize: 13, fontWeight: 650, color: "var(--color-brand)" }}>
          {/* the consequence is the label: what pressing it will actually show */}
          Show {Math.min(past.next!, total)} →
        </Link>
      )}
    </div>
  </>
  );
}
