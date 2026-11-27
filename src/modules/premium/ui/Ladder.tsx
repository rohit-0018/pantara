"use client";
// What each plan allows, on one axis per cap (legacy/src/components/Tiers.tsx CapacityLadder): a mark per plan in its own colour where its cap
// sits and a black tick where you are now, read from your own rows. The marks move when you pay; the tick does not. Log scale, so 3 and
// 12,000 share a rule. Marks and the key are small rounded squares, never dots (user 2026-11-27). As the panel comes into view each
// plan's mark slides along its rule from the start to where its cap sits, one plan after the other, and the rule's fill runs to your tick
// (user 2026-11-27: the page "very animated"); the line under the panel that explained the tick is gone with the other extra words.
import { LazyMotion, domAnimation, m, useReducedMotion } from "motion/react";
import { planHue } from "./plan-hue";
import { capsOf, featuresOf, type PlanRow } from "./types";
import { capWord, reachWords } from "@/core/plan-shape";

type Row = { key: string; label: string; of: (p: PlanRow) => number; show: (v: number) => string; mine?: number; unit?: string };
const EASE = [0.16, 1, 0.3, 1] as const;

export function Ladder({ all, now, mine }: { all: PlanRow[]; now: { open_jobs: number; projects: number; rooms: number; credits: number }; /** your plan's code */ mine: string }) {
  const still = !!useReducedMotion();
  const n = (v: number) => v.toLocaleString("en-GB");
  const rows: Row[] = [
    { key: "open", label: "Open jobs at once", of: (p) => capsOf(p).open_jobs, show: capWord, mine: now.open_jobs },
    { key: "projects", label: "Open projects at once", of: (p) => capsOf(p).projects, show: capWord, mine: now.projects },
    { key: "rooms", label: "Societies you belong to", of: (p) => capsOf(p).rooms, show: capWord, mine: now.rooms },
    { key: "credits", label: "Credits a month", of: (p) => p.credits_monthly, show: n, mine: now.credits, unit: " spent" },
    { key: "reach", label: "Network reach", of: (p) => featuresOf(p).reach_depth, show: reachWords }, // a reach is not a usage: no tick
  ];
  return (
    <LazyMotion features={domAnimation}>
      <div className="rounded-[24px] bg-surface overflow-hidden grid" style={{ boxShadow: "var(--lift-1)" }}>
        <div className="ladder-row bg-sunk py-3">
          <span className="text-[12.5px] font-semibold text-ink-2">Capacity</span>
          <span className="flex gap-x-4 gap-y-1 flex-wrap items-center">
            {all.map((p) => <span key={p.code} className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-ink-2"><span aria-hidden className="w-2.5 h-2.5 rounded-[3px]" style={{ background: planHue(p.code).solid }} />{p.name}</span>)}
            <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-ink-2"><span aria-hidden className="w-[3px] h-[14px] rounded-full bg-ink" />You, now</span>
          </span>
          <span className="hidden md:block" />
        </div>
        {rows.map((r) => {
          const vals = all.map((p) => r.of(p));
          const max = Math.max(1, ...vals.filter(Number.isFinite), r.mine ?? 0);
          const at = (v: number) => (Number.isFinite(v) ? `${((Math.log1p(Math.max(0, v)) / Math.log1p(max)) * 96).toFixed(2)}%` : "100%"); // no limit sits at the end of the rule
          return (
            <div key={r.key} className="ladder-row border-t border-line-2 py-2.5" role="group" aria-label={`${r.label}: ${all.map((p, i) => `${p.name} ${r.show(vals[i]!)}`).join(", ")}${r.mine !== undefined ? `; you ${n(r.mine)}` : ""}`}>
              <span className="text-[13px] text-ink-2">{r.label}</span>
              <span aria-hidden className="relative block h-[26px]">
                <span className="absolute inset-x-0 top-3 h-1 rounded-full bg-line" />
                {/* the rule fills to where you are now, then the marks arrive */}
                {r.mine !== undefined && (
                  <m.span className="absolute left-0 top-3 h-1 rounded-full bg-ink/25 origin-left" style={{ width: at(r.mine) }}
                    initial={still ? false : { scaleX: 0 }} whileInView={{ scaleX: 1 }} viewport={{ once: true, margin: "-60px" }} transition={{ duration: 0.9, ease: EASE }} />
                )}
                {all.map((p, i) => {
                  const to = at(vals[i]!);
                  return <m.span key={p.code} title={`${p.name}: ${r.show(vals[i]!)}`} className="absolute top-[6px] w-3.5 h-3.5 rounded-[4px] -ml-[7px] ring-2 ring-surface"
                    style={{ background: planHue(p.code).solid, ...(still ? { left: to } : {}) }} initial={still ? false : { left: "0%" }} whileInView={still ? undefined : { left: to }}
                    viewport={{ once: true, margin: "-60px" }} transition={{ duration: 1.1, ease: EASE, delay: 0.15 + i * 0.12 }} />;
                })}
                {r.mine !== undefined && <span className="absolute top-px h-6 w-[3px] -ml-[1.5px] rounded-full bg-ink" style={{ left: at(r.mine) }} />}
              </span>
              <span className="text-[12px] tabular-nums text-ink-2 md:text-right">{r.mine !== undefined ? `you: ${n(r.mine)}${r.unit ?? ""}` : `yours: ${r.show(r.of(all.find((p) => p.code === mine) ?? all[0]!))}`}</span>
            </div>
          );
        })}
      </div>
    </LazyMotion>
  );
}
