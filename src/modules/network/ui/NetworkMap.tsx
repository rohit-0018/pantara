// The map (prototype legacy/src/components/NetworkMap.tsx, "Reach" arrangement), drawn on the server: you at the centre, a solid
// line to every company you have a job with, a dotted line for a vouch, and the companies those lines reach on the outer rings,
// each placed by the company that connects it. The dark room is the only light; the line takes the field's hue. The map takes the
// column's full width with its filters in its toolbar; under it, the inspector reads you and the people on the map in the order drawn.
// Once the map is seen (ui/motion Reveal: on screen, the split parted) the rings open out from the centre, each line traces out from the
// company that connects it, ring by ring, and the companies pop on after their lines; the figures count up. The server draws it whole.
import Link from "next/link";
import { PRoom, Label } from "@/ui/proto";
import { Reveal, CountFigure } from "@/ui/motion";
import type { MapNode } from "../network-queries";
import { Faced, faceInk } from "@/ui/FaceName";

const RING_SAYS = ["you", "worked with directly", "one introduction away", "two introductions away"];

export function NetworkMap({ nodes, undrawn, me, fields, tools }: {
  nodes: MapNode[]; undrawn: number; /** the field chips and filters, in the map's own toolbar (pantara1 network) */ tools?: React.ReactNode;
  me: { name: string; handle: string; companies: number; settled: number; reach: number; firstAt: string | null; dotted: number };
  fields: { name: string; deep: string; room: string }[];
}) {
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const firstRing = nodes.filter((n) => n.ring === 1);
  const labelled = firstRing.length <= 16;
  return (
    <PRoom tone="dark" lit id="map" className="grid gap-5 scroll-mt-20">
      <div className="grid gap-3 min-w-0">
        <div className="flex items-baseline justify-between gap-3 flex-wrap">
          <Label>The map</Label>
          <span className="text-[12.5px] tabular-nums" style={{ color: "var(--color-oink-2)" }}>{nodes.length - 1} drawn{undrawn > 0 ? ` · ${undrawn} left off` : ""}</span>
        </div>
        {tools}
        <Reveal><svg viewBox="-370 -350 740 700" className="w-full h-auto max-h-[720px] block" role="group" aria-label={`A map of ${firstRing.length} companies you have worked with and ${nodes.length - 1 - firstRing.length} more they reach`}>
          {[1, 2, 3].map((r) => <circle key={r} className="pop" style={{ "--i": r - 1 } as React.CSSProperties} r={[0, 150, 245, 320][r]} fill="none" stroke="var(--color-oline)" strokeWidth="1" />)}
          {nodes.filter((n) => n.parent).map((n, k) => {
            const p = byId.get(n.parent!)!;
            // a line traces from its parent outward, ring by ring; a vouch keeps its dots, so it fades in instead of tracing
            const turn = { "--i": (n.ring - 1) * 2.5 + (k % 5) * 0.4 } as React.CSSProperties;
            return <line key={`l-${n.id}`} className={n.kind === "dotted" ? "fade-in" : "line-draw"} pathLength={n.kind === "dotted" ? undefined : 1} style={turn} x1={p.x} y1={p.y} x2={n.x} y2={n.y} stroke={n.hue} strokeWidth={n.kind === "solid" ? Math.min(5, 1.5 + n.jobs * 0.5) : n.kind === "dotted" ? 1.5 : 1}
              strokeDasharray={n.kind === "dotted" ? "4 5" : undefined} strokeOpacity={n.kind === "reach" ? 0.45 : 0.9} strokeLinecap="round" />;
          })}
          {nodes.map((n) => {
            const r = n.kind === "me" ? 16 : n.ring === 1 ? Math.min(13, 6 + n.jobs) : n.ring === 2 ? 5 : 4;
            const dot = <circle className="pop" style={{ "--i": n.kind === "me" ? 0 : 4 + n.ring * 5 + (n.x > 0 ? 1 : 0) + (n.y > 0 ? 2 : 0) } as React.CSSProperties} cx={n.x} cy={n.y} r={r} fill={n.kind === "me" ? "var(--color-brand)" : n.ring === 1 ? "var(--color-oink)" : "var(--color-oink-3)"} stroke={n.kind === "dotted" ? n.hue : "none"} strokeWidth="2" />;
            if (n.kind === "me") return <g key={n.id}>{dot}</g>;
            const label = labelled && n.ring === 1;
            const right = n.x >= 0;
            return (
              <Link key={n.id} href={`/record/${n.handle}`} aria-label={`${n.name}${n.face ? `, ${n.face} face` : ""}, ${RING_SAYS[n.ring]}`}>
                <title>{`${n.name}${n.face ? ` · ${n.face} face` : ""} · ${RING_SAYS[n.ring]}`}</title>
                <circle cx={n.x} cy={n.y} r={Math.max(r, 26)} fill="transparent" />{/* an unseen hit circle: 24px across or more on a phone-wide map (25 X-14) */}
                {dot}
                {label && <text className="fade-in max-sm:hidden" style={{ "--i": 14 } as React.CSSProperties} x={n.x + (right ? r + 6 : -r - 6)} y={n.y + 4} textAnchor={right ? "start" : "end"} fontSize="14" fill={faceInk(n.face, true) ?? "var(--color-oink-2)"}>{n.name.length > 18 ? `${n.name.slice(0, 17)}…` : n.name}</text>}
              </Link>
            );
          })}
        </svg></Reveal>
        {/* on a phone the names would be 5px: the map draws the shape and the list under it names everybody (26 V-17) */}
        <div className="flex gap-x-5 gap-y-1 flex-wrap text-[12px]" style={{ color: "var(--color-oink-2)" }}>
          <span className="inline-flex items-center gap-2"><span aria-hidden className="w-6 h-[3px] rounded-full bg-oink" />Job</span>
          <span className="inline-flex items-center gap-2"><span aria-hidden className="w-6 border-t-2 border-dashed border-oink-2" />Vouch</span>
          <span className="inline-flex items-center gap-2"><span aria-hidden className="w-6 h-px bg-oink-3" />Reach</span>
        </div>
      </div>

      <div className="grid gap-4 content-start min-w-0 md:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] md:items-start">
        <div className="rounded-[20px] p-4 grid gap-3" style={{ background: "var(--color-brand-deep2)" }}>
          <div className="flex items-center gap-2.5 min-w-0">
            <span aria-hidden className="w-8 h-8 rounded-[9px] bg-brand shrink-0" />
            <div className="grid min-w-0"><span className="font-semibold text-[15px] truncate">You</span><span className="text-[12px] truncate" style={{ color: "var(--color-oink-2)" }}>{me.name} · @{me.handle}</span></div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {[[me.companies, "companies with a line"], [me.settled, "jobs both sides ticked"], [me.reach, "one introduction away"], [me.dotted, "vouches, dotted"]].map(([v, l]) => (
              <div key={String(l)} className="grid"><span className="font-display font-[800] text-[24px] leading-none"><CountFigure text={String(v)} /></span><span className="text-[11.5px]" style={{ color: "var(--color-oink-2)" }}>{l}</span></div>
            ))}
          </div>
          {me.firstAt && <span className="text-[12px]" style={{ color: "var(--color-oink-2)" }}>First line drawn {me.firstAt}</span>}
          {fields.length > 0 && (
            <div className="grid gap-1.5">
              <Label tone="var(--color-oink-2)">Fields on the lines</Label>
              <div className="flex gap-1.5 flex-wrap">{fields.map((f) => <span key={f.name} className="rounded-full px-2.5 py-0.5 text-[11.5px] font-semibold" style={{ background: f.room, color: f.deep }}>{f.name}</span>)}</div>
            </div>
          )}
        </div>
        <div className="grid gap-1.5">
          <Label tone="var(--color-oink-2)">Everybody on the map · {nodes.length - 1}</Label>
          <ul className="grid gap-0.5 sm:max-h-[340px] sm:overflow-y-auto pr-1">
            {nodes.filter((n) => n.ring > 0).slice(0, 40).map((n) => (
              <li key={n.id}>
                <Link href={`/record/${n.handle}`} className="flex items-center justify-between gap-2 rounded-[12px] px-2.5 py-2 hover:bg-brand-deep2">
                  <span className="grid min-w-0"><span className="text-[13px] font-semibold truncate"><Faced face={n.face} onDark>{n.name}</Faced></span><span className="text-[11.5px]" style={{ color: "var(--color-oink-2)" }}>{n.kind === "dotted" ? (n.jobs ? "vouched for, no job ticked by both yet" : "vouched for, no job yet") : RING_SAYS[n.ring]}</span></span>
                  {n.jobs > 0 && <span className="text-[11.5px] shrink-0" style={{ color: "var(--color-oink-2)" }}>{n.jobs} job{n.jobs === 1 ? "" : "s"}</span>}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </PRoom>
  );
}
