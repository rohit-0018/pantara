/* ─── ROUND 20 · W2 · THE FLOOR ──────────────────────────────────────────────

   **Every project you are in, sorted by whose move it is.** The computation is
   `lib/blocks.ts`'s `floorFor` and it is not repeated here — round eighteen's
   lesson was that three files each having their own idea of *my work* is how
   the rail said 11, the page said 24 and the hero said 17.

   ⛔ **ONE LINE PER ROW IS WHEN IT LAST MOVED, AS A DATE.** *A date, never a
   count, and never the word "new".* **Where a feed would be blank this line is
   at its most useful: "nothing has happened here for 251 days" is the most
   important sentence that project carries.**

   ⚑ **AND THE THREE ARRIVALS ARE SIZED FROM THE RECORD, not from a guess** —
   driven across all 65 members: **8 are in no project, 27 in exactly one, the
   rest in 2 to 11.** *The brief said 1, 3, and 2–17. **Forty-two per cent of
   members arrive at a floor with one row on it**, which is why opening it
   inline is the common case and not the rare one — an index between a person
   and the only thing in it is furniture.*                                    */
import Link from "next/link";
import { Label, H, Btn, DomainMark } from "./prim";
import { Avatar } from "./Picture";
import { Acts } from "./Acts";
import { NOW, DAY } from "@/lib/taxonomy";
import { money } from "@/lib/fmt";
import { DOMAIN_HUE, SURFACE_HUE } from "@/lib/palette";
import type { FloorRow } from "@/lib/blocks";

const gbpShort = (v: number) => { const m = money(v); return `£${m.figure}${m.unit}`; };
const day = (t: number) => new Date(t).toISOString().slice(0, 10);
const since = (t: number) => Math.max(0, Math.round((NOW - t) / DAY));

/* ⛔ ROUND 26 · K4 · the one project branch mounts `Acts`, and an act belongs
   to somebody. The Workshop knows who; it says so. */
export function Floor({ rows, me }: { rows: FloorRow[]; me: string }) {
  const yours = rows.filter((r) => r.yours > 0);

  /* ⛔ ONE PROJECT IS NOT AN INDEX. Open it, here, with its acts. */
  if (rows.length === 1) {
    const r = rows[0];
    return (
      <section style={{ display: "grid", gap: 16 }}>
        <H level={2} sub={`The one project you are in${r.owner ? ", and you run it" : ""}. ${r.lastAt ? `Last moved ${day(r.lastAt)}, ${since(r.lastAt)} days ago.` : "Nothing in it has moved."}`}>
          <Link href={`/block/${r.block.id}`} className="hoverable">{r.block.name}</Link>
        </H>
        <Acts bricks={r.bricks} what="project" home={`/block/${r.block.id}`} me={me} />
      </section>
    );
  }

  return (
    /* ⛔ the Workshop's own hue, handed in from `palette.ts` rather than
       retyped as a CSS token — `npm run vars` caught the second home. */
    <section style={{ display: "grid", gap: 16,
      ["--fl-room" as string]: SURFACE_HUE.make.room, ["--fl-deep" as string]: SURFACE_HUE.make.deep }}>
      <H level={2} sub={yours.length
        ? `${yours.length} of them ${yours.length === 1 ? "is" : "are"} waiting on something only you can do. Those are first.`
        : "Nothing in any of them is waiting on you."}
        right={rows.length > 3 ? <Btn href="/projects" size="sm">The index</Btn> : undefined}>
        Every project you are in
      </H>

      {rows.length === 0 ? (
        /* ⛔ NOT "NOTHING HERE". 8 of 65 members arrive at this, and the brief
           said 1 — so it is eight times more of the product than anybody
           thought. What a person with no project needs is the bench above,
           and a sentence that says the bench is the answer. */
        <p className="fl-none">
          You are not in a project yet. A project finds you — take a job that belongs to one, or cut
          an objective into a sequence on the bench above and post it.
        </p>
      ) : (
        <div className="fl-list">
          {rows.map((r) => (
            <Link key={r.block.id} href={`/block/${r.block.id}`} className="fl" data-you={r.yours ? "" : undefined}>
              <span className="fl-head">
                <DomainMark id={r.block.domain} size={24} />
                <b>{r.block.name}</b>
                <i className="fig">{r.block.id}</i>
                {r.yours > 0 && <em className="fl-you">{r.yours} on you</em>}
                {r.owner && <span className="fl-runs">you run it</span>}
                <span className="fig fl-gbp">{gbpShort(r.gbp)}</span>
              </span>

              <span className="fl-bar" aria-hidden>
                <i style={{ width: `${Math.round((r.done / Math.max(1, r.total)) * 100)}%`, background: DOMAIN_HUE[r.block.domain].solid }} />
              </span>

              <span className="fl-facts">
                <span><b className="fig">{r.done}</b> of {r.total} closed</span>
                <span><b className="fig">{r.ready.length}</b> can begin today</span>
                {/* ⛔ THE ONE LINE: A DATE, NEVER A COUNT, NEVER "new". */}
                <span className="fl-moved" data-cold={r.lastAt && since(r.lastAt) > 90 ? "" : undefined}>
                  {r.lastAt
                    ? <>last moved <b className="fig">{day(r.lastAt)}</b> · {since(r.lastAt)}d ago</>
                    : <>nothing in it has ever moved</>}
                </span>
              </span>
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}
