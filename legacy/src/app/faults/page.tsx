import { pageMeta } from "@/lib/surfaces";
import { Shell } from "@/components/Shell";
import { Doorway } from "@/components/Doorway";
import { Label, H, Panel, Empty, Refusal, Btn } from "@/components/prim";
import { PastEnd } from "@/components/PastEnd";
import { past } from "@/lib/past";
import { faults, faultCount } from "@/lib/db/faults";
import { settings, unset } from "@/lib/settings";
import { youAre } from "@/lib/db/session";
import { hydrate } from "@/lib/db/members";
import { isHouse } from "@/lib/house";
import { SURFACE_HUE } from "@/lib/palette";
import { ago } from "@/lib/fmt";

export const metadata = pageMeta("faults");
export const dynamic = "force-dynamic";

/* ─── ROUND 38 · N3 · WHERE A PERSON WILL LOOK ──────────────────────────────

   > # ⛑ **THE LEDGER WAS ALREADY DURABLE AND ALREADY CORRECT. NOBODY COULD READ IT.**
   > *`instrumentation.ts` has written a row on every `onRequestError` since
   > round 31, and `0028_faults.sql` argued for the table over the in-memory
   > one because `globalThis` is per-instance. Driven 2026-09-25, the table held
   > four rows naming a fault this builder had introduced and fixed hours
   > earlier — route, phase, handle, surviving several restarts.* **A record
   > nobody can open is the state the row's own title refuses.**

   ⛔ **THIS IS AN OPERATOR SURFACE AND IT SAYS SO BY REFUSING.** *`isHouse` has
   existed since round 15 and the product already gates `/clerk` on it — a
   second gating idea would be a second answer to one question.*

   ⛒ **AND THE REFUSAL NAMES WHAT WOULD LIFT IT, WHICH IS `G11` OUTSIDE THE GEO
   MODULE.** *A member who lands here by accident is told what this place is and
   sent somewhere they can use, rather than met with a blank.*

   ⛔ **NO MOTION.** *The row says so — "`N3` takes no motion" — and a log that
   animates is a log that is harder to read the second time.*

   THE COMPOSITION IS THE ROW'S OPENED REFERENCE: *one line per event, the
   timestamp and a level badge on the left, the message clipped and never
   wrapped; the structured record underneath on demand; the count on the left
   and the control on the right at the bottom edge.*                        */
export default async function Faults(
  { searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> },
) {
  const sp = await searchParams;
  await hydrate();
  const you = await youAre();
  const hue = SURFACE_HUE.trust;

  if (!isHouse(you)) {
    return (
      <Shell title="Faults" hue={hue}>
        <div style={{ display: "grid", gap: 20, paddingTop: 6 }}>
          <Refusal label="This is the operator's log">
            It lists what has broken for members — the route, the moment and the one-line reason — so
            somebody can act on it before it is reported. Reading it is a House account's job, and this
            account is not one. If something has broken for you, the report goes to Trust &amp; Safety
            and a person answers it.
          </Refusal>
          <div><Btn href="/trust" tone="brand">Report what happened</Btn></div>
        </div>
      </Shell>
    );
  }

  const conf = settings();
  const n = await faultCount();
  const open = past(sp.more, 40, n.all);
  const rows = await faults(open.cap);

  return (
    <Shell title="Faults" hue={hue} wide>
      <div style={{ display: "grid", gap: 24, paddingTop: 6 }}>
        <Doorway
          shape="state"
          eyebrow="Faults"
          /* no new icon: `trust` is the mark this product already uses for
             where things go wrong, and a thirty-sixth glyph drawn for one page
             is how an icon set stops being a set */
          icon="trust"
          hue={hue}
          job="What has broken, for whom, and when"
          fact="Every request that threw is a row here — written by the server as it failed, not by anybody watching a terminal. It carries the route, the phase, React's own digest and the member it happened to. It never carries what they typed."
          state={[
            { figure: String(n.lastDay), label: n.lastDay === 1 ? "in the last day" : "in the last day" },
            { figure: String(n.all), label: "since the ledger began" },
            { figure: String(unset(conf)), label: unset(conf) === 1 ? "setting waiting on you" : "settings waiting on you" },
          ]}
          actions={<Btn href="/api/health" tone="ghost">What the health address says</Btn>}
        />

        {/* ─── ⛔ ROUND 38 · N5 · THE NAMES A MEMBER NO LONGER READS ─────────

            > # ⛑ **THIS IS THE SECOND HALF OF THE ROW'S END, AND WITHOUT IT THE FIRST HALF IS JUST DELETION.**
            > *Three surfaces printed four variable names at every member on the
            > platform, and every one of those sentences was written for him.*
            > **They are not gone. They are here, behind the same `isHouse` the
            > faults are behind.**

            ⛒ **AND IT SAYS WHAT MEMBERS SEE TODAY BECAUSE EACH IS UNSET**, so a
            row is a decision rather than a chore — *`ROUND-15`'s rule: the
            consequence is the label.*                                      */}
        <section style={{ display: "grid", gap: 10 }}>
          <H level={2} sub="Set on the host, never in the repo. This says whether each is present — never its value.">
            What this install is missing
          </H>
          <Panel>
            <div style={{ display: "grid", gap: 0 }}>
              {conf.map((c) => (
                <div key={c.name} style={{ display: "grid", gap: 3, borderTop: "1px solid var(--color-line-2)", padding: "9px 0" }}>
                  <span style={{ display: "flex", gap: 10, alignItems: "baseline" }}>
                    <Label tone={c.set ? hue.solid : "var(--color-ink-3)"}>{c.set ? "set" : "not set"}</Label>
                    <b className="fig" style={{ fontSize: 12.5, overflowWrap: "anywhere" }}>{c.name}</b>
                  </span>
                  <span style={{ fontSize: 12.5, color: "var(--color-ink-2)" }}>{c.set ? c.turnsOn : c.without}</span>
                </div>
              ))}
            </div>
          </Panel>
        </section>

        {!rows.length ? (
          <Empty title="Nothing has broken" hue={hue}>
            No request has thrown since this ledger started. When one does, it lands here within the
            request that failed — there is nothing to switch on and nobody to notify.
          </Empty>
        ) : (
          <section style={{ display: "grid", gap: 10 }}>
            <H level={2} sub="Newest first. The digest is what the member saw on the error screen — it is how a report and a row are matched.">
              Every fault
            </H>
            <Panel>
              <div style={{ display: "grid", gap: 0 }}>
                {rows.map((f) => (
                  /* one line per event: time and phase left, message clipped and
                     never wrapped, the structured half underneath on demand */
                  <details key={f.id} style={{ borderTop: "1px solid var(--color-line-2)", padding: "9px 0" }}>
                    <summary style={{ display: "flex", gap: 10, alignItems: "baseline", cursor: "pointer", listStyle: "none" }}>
                      <span className="fig" style={{ fontSize: 11.5, color: "var(--color-ink-3)", whiteSpace: "nowrap" }}>{ago(f.at)}</span>
                      <Label tone={hue.solid}>{f.phase.replace(/-/g, " ")}</Label>
                      <span style={{ fontSize: 13, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", minWidth: 0 }}>{f.says}</span>
                    </summary>
                    <div style={{ display: "grid", gap: 4, padding: "8px 0 2px 0" }}>
                      {[["route", f.route], ["phase", f.phase], ["digest", f.digest ?? "—"], ["who it happened to", f.handle ? `@${f.handle}` : "nobody signed in"]].map(([k, v]) => (
                        <span key={k} style={{ display: "flex", gap: 10, fontSize: 12.5 }}>
                          <span style={{ color: "var(--color-ink-3)", minWidth: 150 }}>{k}</span>
                          <span className="fig" style={{ minWidth: 0, overflowWrap: "anywhere" }}>{v}</span>
                        </span>
                      ))}
                    </div>
                  </details>
                ))}
              </div>
              <PastEnd shown={rows.length} total={n.all} what="faults" past={open} href="/faults" />
            </Panel>
          </section>
        )}
      </div>
    </Shell>
  );
}
