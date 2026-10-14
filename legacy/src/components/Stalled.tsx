/* ─── ROUND 20 · W7 · BEING REFUSED AT A PRICE ───────────────────────────────

   **The measurement is `lib/stalled.ts`.** This is the reading and the acts.

   ⛔ **THE ACTS ARE THE MARKET'S OWN, NEVER A NUDGE AND NEVER A REMINDER.**
   *Re-price to what the record supports · re-cut it through the analyst · ask a
   named person.* **And the plain reading is not metered**: the analyst costs
   credits and the signed-in member has none, so a reading that needed the
   meter would be a reading this member could never have. **The number beside
   the job is arithmetic on rows that already exist.**                        */
import Link from "next/link";
import { ActBtn } from "./ActBtn";
import { H, Panel } from "./prim";
import { money } from "@/lib/fmt";
import { withFrom } from "@/lib/from";
import { isRefused, REFUSED_AT, type Stalled } from "@/lib/stalled";

import { SURFACE_BY_SLUG } from "@/lib/surfaces";

/* ⛔ ROUND 29 · N3 · THE PLACE'S NAME COMES FROM THE ONE LIST THAT HOLDS IT.
   *His words: "we had the studio replace the workshop but the workshop is still
   onthe front page." Six surfaces had TYPED the old name rather than read it,
   and a seventh wrote it into the stored record.* **`SURFACES` is where a place
   is named; nothing else may spell it.** */
const MAKE = SURFACE_BY_SLUG.make?.name ?? "Pantara Studio";

const gbp = (v: number) => { const m = money(v); return `£${m.figure}${m.unit}`; };

export function StalledJobs({ rows, home }: { rows: Stalled[]; home: string }) {
  const refused = rows.filter(isRefused);
  if (!refused.length) return null;
  const out = (h: string) => withFrom(h, home);

  return (
    <section style={{ display: "grid", gap: 16 }} id="refused">
      <H level={2} sub={`Nothing structural is stopping ${refused.length === 1 ? "it" : "them"} — every job ${refused.length === 1 ? "it waits" : "they wait"} on has closed. ${refused.length === 1 ? "It has" : "They have"} sat more than ${REFUSED_AT}× as long as this field usually takes to find somebody.`}>
        {refused.length === 1 ? "A job the market is refusing" : `${refused.length} jobs the market is refusing`}
      </H>
      <Panel>
        <div style={{ display: "grid", gap: 13 }}>
          {refused.map((s) => {
            const over = s.record !== null && s.asking > s.record;
            const under = s.record !== null && s.asking < s.record;
            return (
              <span key={s.brick.code} className="sx">
                <Link href={out(`/brick/${s.brick.code}`)} className="sx-job">
                  <span className="sx-t">{s.brick.title}</span>
                  <span className="fig sx-d">{s.days}d open · {s.times!.toFixed(0)}× this field</span>
                </Link>
                <span className="sx-say">
                  {/* ⛔ THE RECORD REFUSES WHEN IT IS THIN, AND SAYS SO RATHER
                      THAN GUESSING. `PR-0115` has zero comparables. */}
                  {s.record === null ? (
                    <>Asking <b className="fig">{gbp(s.asking)}</b> · the record holds{" "}
                      <b className="fig">{s.n}</b> settled {s.n === 1 ? "job" : "jobs"} of this kind,
                      under the three it takes to state a price. <i>Nothing to compare it to.</i></>
                  ) : (
                    <>Asking <b className="fig">{gbp(s.asking)}</b> · this kind settles at{" "}
                      <b className="fig" data-gap={over ? "over" : under ? "under" : undefined}>{gbp(s.record)}</b>{" "}
                      across <b className="fig">{s.n}</b> jobs
                      {over && <> — <b>{(s.asking / s.record).toFixed(1)}× the market</b></>}
                      {under && <> — <b>{((1 - s.asking / s.record) * 100).toFixed(0)}% under it</b></>}
                    </>
                  )}
                  {s.blocking > 0 && <> · <b className="fig">{s.blocking}</b> {s.blocking === 1 ? "job waits" : "jobs wait"} behind it</>}
                </span>
                <span className="sx-acts">
                  {s.record !== null && (
                    <ActBtn kind="decides" tone={over ? "brand" : "ghost"} size="sm"
                      label={`Re-price it to ${gbp(s.record)}`}
                      /* ⛔ `walk` rule 20 caught the first version: "a fact about the
                        job, NOT a correction to be hidden" is an inverted
                        negation — the shape `VOICE.md` names as the one the
                        machine writes. It says the positive thing instead. */
                      ask={`${s.n} settled jobs of this kind sit at ${gbp(s.record)}. Re-pricing writes a new figure on the job, and the old one stays on its record where anybody can read both.`}
                      done="Re-priced — the old figure stays on the record"
                      records="this job's record, and the Market" />
                  )}
                  <ActBtn kind="asks" size="sm"
                    label="Cut it differently"
                    ask="Say what you would change. The analyst re-cuts it against the record and returns priced shapes; nothing is posted until you say so."
                    placeholder="What would you change"
                    done="Sent — it is on the job's record"
                    records={`this job's record, and ${MAKE}`} />
                </span>
              </span>
            );
          })}
        </div>
      </Panel>
    </section>
  );
}
