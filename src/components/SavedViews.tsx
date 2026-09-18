"use client";
import * as React from "react";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";
import { Micro, Fig, Money, Panel, PanelHead, Btn, Chip, H } from "./prim";
import { gbp } from "@/lib/fmt";

/* MOTION SOURCE · the disclosure collapse.
   An element mounts and unmounts under AnimatePresence, animating height and
   opacity in and out: Motion's exit-animation pattern, motion://examples/react/exit-animation (MotionScore S),
   with `initial`/`animate`/`exit` set as that example sets them. AT REST the
   closed state renders nothing and the open state renders its full height in
   the served markup; the animation is the transition between them and under
   `prefers-reduced-motion` it collapses to an instant swap. */

/* Consensus objective 8: follow a domain and be notified when its price band or
   fill rate passes a level you set. The trigger is a movement in the record —
   the threshold is tested against the same computed figure the table prints,
   so a saved view cannot disagree with the screen it was saved from. */

interface Row { domain: string; name: string; median: number; fill: number }

export function SavedViews({ rows }: { rows: Row[] }) {
  const [views, setViews] = React.useState<{ domain: string; metric: "price" | "fill"; op: ">" | "<"; value: number }[]>([
    { domain: "SC", metric: "price", op: ">", value: 60000 },
    { domain: "FE", metric: "fill", op: ">", value: 12 },
  ]);
  const [domain, setDomain] = React.useState(rows[0]?.domain ?? "");
  const [metric, setMetric] = React.useState<"price" | "fill">("price");
  const [op, setOp] = React.useState<">" | "<">(">");
  const [value, setValue] = React.useState("40000");
  const reduced = useReducedMotion();

  const evaluate = (v: typeof views[number]) => {
    const r = rows.find((x) => x.domain === v.domain);
    if (!r) return null;
    const actual = v.metric === "price" ? r.median : r.fill;
    const passed = v.op === ">" ? actual > v.value : actual < v.value;
    return { r, actual, passed };
  };

  return (
    <section style={{ display: "grid", gap: 10 }}>
      <H level={3} >
        Saved views
      </H>
      <Panel pad={false}>
        <div style={{ padding: "10px 12px", display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", borderBottom: "1px solid var(--color-line-2)", background: "var(--color-sunk)" }}>
          <Micro>Notify me when</Micro>
          <select value={domain} onChange={(e) => setDomain(e.target.value)} style={sel}>
            {rows.map((r) => <option key={r.domain} value={r.domain}>{r.name}</option>)}
          </select>
          <select value={metric} onChange={(e) => setMetric(e.target.value as "price" | "fill")} style={sel}>
            <option value="price">median settled price</option>
            <option value="fill">median days to claim</option>
          </select>
          <select value={op} onChange={(e) => setOp(e.target.value as ">" | "<")} style={sel}>
            <option value=">">passes above</option>
            <option value="<">falls below</option>
          </select>
          <input value={value} onChange={(e) => setValue(e.target.value.replace(/[^0-9]/g, ""))}
            className="fig" style={{ ...sel, width: 92, textAlign: "right" }} />
          <Btn size="sm" tone="solid" onClick={() => { setViews((v) => [...v, { domain, metric, op, value: Number(value) || 0 }]); }}>
            Follow
          </Btn>
        </div>
        <AnimatePresence initial={false}>
          {views.map((v, i) => {
            const e = evaluate(v);
            if (!e) return null;
            return (
              <motion.div key={`${v.domain}-${v.metric}-${i}`}
                initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}
                transition={{ duration: reduced ? 0 : 0.2, ease: [0, 0, 0.2, 1] }}
                style={{ overflow: "hidden" }}
              >
                <div style={{
                  display: "grid", gridTemplateColumns: "minmax(0,1fr) auto auto", gap: 12, alignItems: "center",
                  padding: "9px 12px", borderBottom: "1px solid var(--color-line-2)",
                  borderLeft: e.passed ? "2px solid var(--color-ink)" : "2px solid transparent",
                }}>
                  <span style={{ fontSize: 13 }}>
                    {e.r.name} · {v.metric === "price" ? "median settled price" : "median days to claim"}{" "}
                    {v.op === ">" ? "passes above" : "falls below"}{" "}
                    <span className="fig">{v.metric === "price" ? gbp(v.value) : v.value}</span>
                  </span>
                  <span style={{ display: "inline-flex", gap: 8, alignItems: "baseline" }}>
                    <Micro as="span">now</Micro>
                    <span className="fig" style={{ fontSize: 11.5 }}>{v.metric === "price" ? gbp(e.actual) : e.actual}</span>
                  </span>
                  <Micro style={{ color: e.passed ? "var(--color-ink)" : "var(--color-ink-4)" }}>
                    {e.passed ? "triggered" : "watching"}
                  </Micro>
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </Panel>
    </section>
  );
}

const sel: React.CSSProperties = {
  minHeight: 32, border: 0, background: "var(--color-surface)",
  padding: "0 12px", fontSize: 13, borderRadius: "var(--r-pill)",
};
