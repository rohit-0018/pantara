// What you hold inside a project: finishing it late costs everybody behind you a start date, which a deadline sort cannot say.
// Drawn as the Projects list draws a project (projects/ui/ProjectsGrid, the client 2026-12-03: "this is different in the work page"): the
// light card that leans toward the pointer, its letter tile, the title over its jobs, the ring of how far it is, the chain of its jobs
// (the ones on your side outlined), and a foot: how many are yours and how many jobs closing them frees. A module draws its own (modules
// never import each other), from the shared pieces: the tilt, the count-up, the global ring and chain motion.
import { Band } from "@/ui/proto";
import Link from "next/link";
import { Tilt } from "@/ui/fx/Tilt";
import { CountUp } from "@/ui/CountUp";
import { Reveal } from "@/ui/motion";
import type { ProjectRoll, Side } from "../../work-queries";

/** a job's state as a link of the chain, in the Projects list's light colours (projects/ui/chain LIGHT) */
const LINK = (state: string) => state === "confirmed" || state === "paid" ? { hue: "var(--color-verified)", label: "closed" }
  : state === "accepted" || state === "delivered" ? { hue: "var(--color-brand)", label: "in hand" }
  : state === "disputed" ? { hue: "var(--color-disputed)", label: "disputed" }
  : state === "open" ? { hue: "var(--color-ink-3)", label: "open" }
  : { hue: "var(--color-sunk)", label: "ended" };
const TINTS = ["pr", "fe", "in", "tk", "rs", "gr", "ds", "le"];

/** The project's letter on a tint picked from its code, as the Projects list's tile (agent/ui/projectParts Tile). */
function Tile({ id, label }: { id: string; label: string }) {
  let h = 0;
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const t = TINTS[h % TINTS.length];
  return <span aria-hidden className="grid place-items-center size-9 shrink-0 rounded-[9px] text-[12.5px] font-semibold" style={{ background: `var(--color-d-${t}-room)`, color: `var(--color-d-${t}-deep)` }}>{label.trim()[0] ?? "·"}</span>;
}

/** How far it is, as a ring that fills once seen (the Projects list's ProgressRing, globals .ring-fill, held by ui/motion Reveal replay). */
function Ring({ pct, size = 44 }: { pct: number; size?: number }) {
  const stroke = size * 0.105, r = (size - stroke) / 2, c = 2 * Math.PI * r;
  return (
    <Reveal as="span" replay className="relative grid place-items-center shrink-0" style={{ width: size, height: size }}>
      <svg viewBox={`0 0 ${size} ${size}`} aria-hidden className="absolute inset-0 -rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--color-sunk)" strokeWidth={stroke} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--color-brand)" strokeWidth={stroke} strokeLinecap="round" strokeDasharray={`${c} ${c}`} className="ring-fill" style={{ "--off": c, "--to": c * (1 - pct) } as React.CSSProperties} />
      </svg>
      <b className="font-display font-[800] tabular-nums" style={{ fontSize: size * 0.22 }}><CountUp to={Math.round(pct * 100)} ms={1250} />%</b>
    </Reveal>
  );
}

export function Projects({ rolls, side }: { rolls: ProjectRoll[]; side: Side }) {
  if (rolls.length === 0) return null;
  return (
    <Band title="Inside a project" count={rolls.length} sub="Other people's start dates depend on these." stacked>
      <ul className="grid gap-3 grid-cols-[repeat(auto-fill,minmax(min(100%,340px),1fr))]">
        {rolls.map((p, i) => {
          const done = p.segments.filter((s) => s.state === "confirmed" || s.state === "paid").length;
          return (
            <li key={p.code} className="arrive grid min-w-0" style={{ "--delay": `${Math.min(i, 6) * 50}ms` } as React.CSSProperties}>
              <Tilt max={5} className="h-full rounded-[18px]">
                <Link href={`/projects/${p.code}`} className="group relative overflow-hidden h-full rounded-[18px] border border-line bg-surface p-4 grid gap-3 content-between text-ink shadow-[var(--lift-1)] hover:border-ink/25 hover:shadow-[var(--lift-2)] transition-[border-color,box-shadow] duration-200 motion-reduce:transition-none">
                  <span aria-hidden className="absolute inset-0 fx-sheen" />
                  <span className="relative flex items-start gap-3 min-w-0">
                    <Tile id={p.code} label={p.title} />
                    <span className="grid gap-0.5 min-w-0 flex-1">
                      <span className="text-[14.5px] font-semibold text-ink leading-snug line-clamp-2 group-hover:underline underline-offset-2">{p.title}</span>
                      <span className="text-[12px] text-ink-3">{p.total} {p.total === 1 ? "job" : "jobs"}{p.yours > 0 && ` · ${p.yours} yours`}</span>
                    </span>
                    {p.total > 0 && <Ring pct={done / p.total} />}
                  </span>
                  {/* the chain, as the Projects list draws it: one link a job in order, the ones on your side outlined */}
                  <span className="relative flex gap-[3px]" role="img" aria-label={`${p.total} jobs in the project, ${p.yours} ${side === "held" ? "held by you" : "posted by you"}`}>
                    {p.segments.map((s, k) => { const l = LINK(s.state); return <span key={s.code} title={`${s.code} · ${l.label}${s.mine ? " · yours" : ""}`} className="grow-x flex-1 h-1.5 rounded-[2px]" style={{ "--i": Math.min(k, 12), background: l.hue, outline: s.mine ? "2px solid var(--color-ink)" : undefined, outlineOffset: 1 } as React.CSSProperties} />; })}
                  </span>
                  <span className="relative flex items-baseline justify-between gap-x-3 gap-y-0.5 flex-wrap text-[12.5px]">
                    <span className="text-ink-2"><b className="font-semibold text-ink tabular-nums">{p.yours} of {p.total}</b> {side === "held" ? "yours to do" : "posted by you"}</span>
                    <span className="text-ink-2 tabular-nums whitespace-nowrap">{p.frees > 0 ? <>Closing {p.yours === 1 ? "it" : "them"} frees <b className="font-semibold text-brand-ink">{p.frees} {p.frees === 1 ? "job" : "jobs"}</b></> : "Nothing waits on you"}</span>
                  </span>
                </Link>
              </Tilt>
            </li>
          );
        })}
      </ul>
    </Band>
  );
}
