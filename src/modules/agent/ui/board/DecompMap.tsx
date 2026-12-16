"use client";
// The plan as a map of who waits on whom (client call 2026-11-07, P10): columns by depth; hover or focus lights what a job waits on and unlocks, a click opens it (client call 2026-11-13).
// The nodes arrive column by column and the links draw once the map is seen (ui/motion Reveal replay), not as it mounts under the split.
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { openPlanProjectAction } from "@/app/_actions/projects";
import Link from "next/link";
import type { PlanCard } from "@/core/agent/turns";
import { Icon } from "@/ui/icons";
import { fmt } from "@/core/money";
import { eyebrow } from "../BrickParts";
import { layout, chainOf, shapeNotes, NODE_W, NODE_H } from "./graph";
import { Reveal } from "@/ui/motion";

// node text in map units; the map shrinks to fit only while the smaller line stays ≥10px on screen, then it scrolls (re-QA 2026-11-07)
const SEQ_PX = 12.5, TITLE_PX = 13.5, MIN_SCALE = Math.max(0.5, 10 / SEQ_PX);
const short = (s: string, n = 23) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);

/** `anchored`: the bricks are on this page, so a node jumps to its brick. `project`: the plan's project, else the board to post from. */
export function DecompMap({ bricks, anchored, project, planId, notes: extra = [] }: { bricks: PlanCard[]; anchored?: boolean; project?: { code: string } | null; planId?: string; /** stored readings first (BoardData.insights) */ notes?: string[] }) {
  const rows = useMemo(() => bricks.map((b) => ({ seq: b.seq, after: b.after.map((a) => a.seq), locked: !!b.capital?.locked })), [bricks]);
  const map = useMemo(() => layout(rows), [rows]);
  const [on, setOn] = useState<number | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const [more, setMore] = useState(false);
  useEffect(() => {
    const el = box.current; if (!el) return;
    const check = () => setMore(el.scrollLeft + el.clientWidth < el.scrollWidth - 2);
    check();
    const ro = new ResizeObserver(check); ro.observe(el);
    el.addEventListener("scroll", check, { passive: true });
    return () => { ro.disconnect(); el.removeEventListener("scroll", check); };
  }, [map.width]);
  const lit = useMemo(() => (on === null ? null : chainOf(rows, on)), [rows, on]);
  if (bricks.length < 2) return null;
  const by = new Map(bricks.map((b) => [b.seq, b]));
  const cur = on === null ? null : by.get(on) ?? null;
  const ups = new Set(cur?.after.map((a) => a.seq)), downs = new Set(cur?.unlocks.map((a) => a.seq));
  const open = (seq: number) => { const d = document.getElementById(`job-${seq}`)?.querySelector("details"); if (d) d.open = true; };
  const notes = [...extra, ...shapeNotes(rows)].slice(0, 3);
  return (
    <section aria-label="How the jobs depend on each other" className="grid gap-2.5 rounded-[16px] border border-line bg-surface p-3">
      <span className={eyebrow}>The map</span>
      <div className="relative">
      <div ref={box} className="overflow-x-auto -mx-1 px-1 pb-1 overscroll-x-contain" onMouseLeave={() => setOn(null)}>
        <Reveal replay><svg width="100%" viewBox={`0 0 ${map.width} ${map.height}`} style={{ maxWidth: map.width, minWidth: Math.round(map.width * MIN_SCALE) }} role="group" aria-label={`${bricks.length} jobs in ${map.cols} steps`} className="block">
          {map.edges.map((e) => {
            const hot = lit ? lit.has(e.from) && lit.has(e.to) : false, direct = e.to === on || e.from === on;
            return <path key={`${e.from}-${e.to}`} d={e.d} pathLength={1} fill="none" strokeWidth={direct ? 3 : hot ? 2 : 1.5} stroke={hot ? by.get(e.from)!.hue.solid : "var(--color-line)"}
              className={`dm-edge dm-fade${lit && !hot ? " dm-dim" : ""}`} style={{ "--d": `${map.nodes.find((n) => n.seq === e.to)!.col * 90 + 120}ms` } as React.CSSProperties} />;
          })}
          {map.nodes.map((n) => {
            const b = by.get(n.seq)!;
            const cap = b.capital, ai = b.ai?.can;
            const label = `Job ${b.seq}, ${b.title}${b.after.length ? `, waits on ${b.after.map((a) => a.seq).join(", ")}` : ", can start now"}${b.unlocks.length ? `, unlocks ${b.unlocks.map((a) => a.seq).join(", ")}` : ""}${cap?.locked ? ", locked" : ""}`;
            const node = (
              <g className={`dm-node dm-fade${lit && !lit.has(n.seq) ? " dm-dim" : ""}`} style={{ "--d": `${n.col * 90}ms` } as React.CSSProperties}>
                <rect x={n.x} y={n.y} width={NODE_W} height={NODE_H} rx={10} fill={cap ? "var(--color-d-cp-room)" : b.hue.room} stroke={cap ? "var(--color-gold)" : on === n.seq ? b.hue.solid : "transparent"} strokeWidth={1.5} strokeDasharray={cap?.locked ? "4 3" : undefined} />
                <rect x={n.x} y={n.y + 8} width={3.5} height={NODE_H - 16} rx={1.75} fill={cap ? "var(--color-gold)" : b.hue.solid} />
                <text x={n.x + 12} y={n.y + 18} fontSize={SEQ_PX} fontWeight={700} fill={b.hue.deep} className="font-mono">{b.seq}{cap?.locked ? " · locked" : cap ? (b.raise ? ` · up to ${fmt(BigInt(b.raise.minor), b.raise.currency)}` : " · capital") : ai ? " · AI" : ""}</text>
                <text x={n.x + 12} y={n.y + 35} fontSize={TITLE_PX} fontWeight={600} fill="var(--color-ink)">{short(b.title)}</text>
                {on !== null && (ups.has(n.seq) || downs.has(n.seq)) && <text x={n.x + NODE_W - 8} y={n.y + 18} textAnchor="end" fontSize={SEQ_PX} fontWeight={700} fill={b.hue.deep}>{ups.has(n.seq) ? "waits on" : "unlocks"}</text>}
                <title>{label}</title>
              </g>
            );
            const hover = { onMouseEnter: () => setOn(n.seq), onFocus: () => setOn(n.seq), onBlur: () => setOn(null), "aria-label": label, className: "outline-none focus-visible:[&_rect:first-child]:stroke-ink" };
            return anchored ? <a key={n.seq} href={`#job-${n.seq}`} onClick={() => open(n.seq)} {...hover}>{node}</a> : <g key={n.seq} tabIndex={0} role="img" {...hover}>{node}</g>;
          })}
        </svg></Reveal>
      </div>
      <p aria-live="polite" className="min-h-[18px] text-[12px] text-ink-2">{cur ? <><b className="text-ink">{cur.seq}. {cur.title}</b> {cur.after.length ? `waits on ${cur.after.map((a) => a.seq).join(", ")}` : "can start now"}{cur.unlocks.length ? `, unlocks ${cur.unlocks.map((a) => a.seq).join(", ")}` : ", nothing waits on it"}{anchored ? ". Click to open it." : "."}</> : null}</p>
      {more && <span aria-hidden className="pointer-events-none absolute inset-y-0 right-0 w-12 bg-gradient-to-l from-surface to-transparent" />}
      {more && <span className="absolute right-1 -bottom-1 text-[11px] font-semibold text-ink-3 bg-surface/90 rounded-full px-1.5">Scroll for more →</span>}
      </div>
      {notes.length > 0 && (
        <ul className="grid gap-1" aria-label="Key insights">
          {notes.map((t) => <li key={t} className="flex gap-2 text-[12.5px] leading-snug text-ink-2">{t}</li>)}
        </ul>
      )}
      <OpenProject project={project} planId={planId} />
    </section>
  );
}

/** The plan's project: a link when it has one, else L6's projects.fromPlan, which opens or makes it. `small` for the compact strip. */
export function OpenProject({ project, planId, small }: { project?: { code: string } | null; planId?: string; small?: boolean }) {
  const router = useRouter();
  const [busy, go] = useTransition();
  const [said, setSaid] = useState<string | null>(null);
  const cls = small ? "inline-flex items-center gap-1.5 h-7 px-3 rounded-full bg-sunk text-ink text-[12px] font-semibold hover:bg-line disabled:opacity-60" : "btn-depth btn-dark inline-flex items-center gap-2 h-9 px-4 rounded-full bg-ink text-paper text-[12.5px] font-semibold hover:opacity-90 disabled:opacity-60";
  if (project) return <Link href={`/projects/${project.code}`} className={`justify-self-start ${cls}`}>Open project <Icon name="arrow" size={small ? 12 : 13} /></Link>;
  if (!planId) return null;
  return (
    <span className="inline-grid gap-1 justify-items-start justify-self-start">
      <button type="button" disabled={busy} onClick={() => go(async () => { const o = await openPlanProjectAction(planId); if (o.ok && o.href) router.push(o.href); else setSaid(o.says); })} className={cls}>
        {busy ? "Making the project…" : "Make it a project"} <Icon name="arrow" size={small ? 12 : 13} />
      </button>
      {said && <span role="alert" className="text-[12px] text-disputed-deep">{said}</span>}
    </span>
  );
}
