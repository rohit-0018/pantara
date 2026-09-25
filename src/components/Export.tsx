"use client";
import * as React from "react";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";
import { Micro, Fig, Money as M, Panel, PanelHead, Btn, H } from "./prim";
import { exportRows } from "@/lib/money";
import { ASSET_LABEL } from "@/lib/types";
import { date, gbp } from "@/lib/fmt";
import { NOW } from "@/lib/taxonomy";
import { MEMBER_BY_HANDLE } from "@/lib/seed";

/* MOTION SOURCE · the disclosure collapse.
   An element mounts and unmounts under AnimatePresence, animating height and
   opacity in and out: Motion's exit-animation pattern, motion://examples/react/exit-animation (MotionScore S),
   with `initial`/`animate`/`exit` set as that example sets them. AT REST the
   closed state renders nothing and the open state renders its full height in
   the served markup; the animation is the transition between them and under
   `prefers-reduced-motion` it collapses to an instant swap. */

/* Money objective 7: per-party records of settled consideration by asset type,
   in an accounting form, drawn from the hold and release rows of objective 2. */

export function Export({ handle }: { handle: string }) {
  const [open, setOpen] = React.useState(false);
  /* ⛔ ROUND 38 · N2 · AN EXPORT THAT SILENTLY DROPS PARTIES IS THE ONE COMPONENT
     CAP WHERE WHAT IS MISSING CANNOT BE SEEN FROM THE SCREEN. *The other seven
     show a deliberate few beside a sentence stating the total; this one is a
     table a member reads as the whole record of who they have dealt with.*
     ⚑ **It holds its own state rather than taking a rung from an address,
     because it is a client component inside a panel — `RunLedger` already does
     exactly this (`showAll ? runs : runs.slice(0, 9)`), and a second mechanism
     would be a second grammar for one idea.** */
  const [allParties, setAllParties] = React.useState(false);
  const reduced = useReducedMotion();
  const { rows, byAsset } = React.useMemo(() => exportRows(handle), [handle]);

  const perParty = React.useMemo(() => {
    const m = new Map<string, Record<string, number>>();
    for (const r of rows) {
      if (r.kind !== "release") continue;
      const other = r.to === handle ? r.from : r.to;
      const rec = m.get(other) ?? {};
      rec[r.asset] = (rec[r.asset] ?? 0) + (r.to === handle ? r.gbp : -r.gbp);
      m.set(other, rec);
    }
    return [...m.entries()].sort((a, z) =>
      Object.values(z[1]).reduce((s, v) => s + Math.abs(v), 0) - Object.values(a[1]).reduce((s, v) => s + Math.abs(v), 0));
  }, [rows, handle]);

  const assets = [...new Set(perParty.flatMap(([, r]) => Object.keys(r)))];

  return (
    <section style={{ display: "grid", gap: 8 }}>
      <H level={3}         right={<Btn onClick={() => setOpen((o) => !o)} tone={open ? "solid" : "ghost"}>{open ? "Close the export" : "Produce the export"}</Btn>}>
        The export
      </H>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }}
            transition={{ duration: reduced ? 0 : 0.32, ease: [0.4, 0, 0.2, 1] }}
            style={{ overflow: "hidden" }}
          >
            <Panel pad={false}>
              <PanelHead title={`Settled consideration by counterparty and asset · to ${date(NOW)}`} />
              <div style={{ overflowX: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 560 }}>
                  <thead>
                    <tr style={{ background: "var(--color-sunk)" }}>
                      <th style={th}><Micro>Counterparty</Micro></th>
                      {assets.map((a) => <th key={a} style={{ ...th, textAlign: "right" }}><Micro style={{ textAlign: "right" }}>{ASSET_LABEL[a as keyof typeof ASSET_LABEL]}</Micro></th>)}
                      <th style={{ ...th, textAlign: "right" }}><Micro style={{ textAlign: "right" }}>Total</Micro></th>
                    </tr>
                  </thead>
                  <tbody>
                    {(allParties ? perParty : perParty.slice(0, 18)).map(([who, rec]) => {
                      const tot = Object.values(rec).reduce((s, v) => s + v, 0);
                      return (
                        <tr key={who} style={{ borderBottom: "1px solid var(--color-line-2)" }}>
                          <td style={td}><span style={{ fontSize: 11.5 }}>{MEMBER_BY_HANDLE[who]?.name ?? who}</span></td>
                          {assets.map((a) => (
                            <td key={a} style={{ ...td, textAlign: "right" }}>
                              {rec[a] ? <M gbp={rec[a]} size={11.5} weight={400} /> : <span className="micro" style={{ color: "var(--color-ink-3)" }}>—</span>}
                            </td>
                          ))}
                          <td style={{ ...td, textAlign: "right" }}><M gbp={tot} size={11.5} /></td>
                        </tr>
                      );
                    })}
                  </tbody>
                  {perParty.length > 18 && (
                    <tfoot>
                      <tr>
                        <td colSpan={assets.length + 2} style={{ ...td, paddingTop: 10 }}>
                          <span style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "baseline" }}>
                            <span style={{ fontSize: 11.5, color: "var(--color-ink-3)" }}>
                              {allParties ? `All ${perParty.length} parties.` : `18 of ${perParty.length} parties.`}
                            </span>
                            {!allParties && (
                              <button type="button" onClick={() => setAllParties(true)} className="hoverable"
                                style={{ fontSize: 11.5, fontWeight: 650, color: "var(--color-brand)", background: "none", border: 0, cursor: "pointer" }}>
                                Show all {perParty.length} →
                              </button>
                            )}
                          </span>
                        </td>
                      </tr>
                    </tfoot>
                  )}
                  <tfoot>
                    <tr style={{ background: "var(--color-sunk)", borderTop: "1px solid var(--color-line)" }}>
                      <td style={td}><Micro>Total</Micro></td>
                      {assets.map((a) => (
                        <td key={a} style={{ ...td, textAlign: "right" }}>
                          <M gbp={perParty.reduce((s, [, r]) => s + (r[a] ?? 0), 0)} size={11.5} />
                        </td>
                      ))}
                      <td style={{ ...td, textAlign: "right" }}>
                        <M gbp={perParty.reduce((s, [, r]) => s + Object.values(r).reduce((x, v) => x + v, 0), 0)} size={12} />
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
              <div style={{ padding: "10px 12px", borderTop: "1px solid var(--color-line)" }}>
                <Micro style={{ color: "var(--color-ink-3)", lineHeight: 1.5 }}>
                  Release rows only. A non-cash component appears at its GBP-equivalent.
                </Micro>
              </div>
            </Panel>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}

const th: React.CSSProperties = { padding: "7px 10px", textAlign: "left", borderBottom: "1px solid var(--color-line)", whiteSpace: "nowrap" };
const td: React.CSSProperties = { padding: "6px 10px", whiteSpace: "nowrap" };
