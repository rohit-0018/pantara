// The Network's door (prototype legacy/src/app/network · Doorway): what this page is for, three true numbers with what each counts,
// the one act, and four ways into the rooms below, each with its own figure. The room is the network surface's hue (the IT field's).
import Link from "next/link";
import { PRoom, Label, Fig, type Hue } from "@/ui/proto";
import { ButtonLink } from "@/ui/prim";
import { Tilt } from "@/ui/fx/Tilt";
import "./depth.css";

export const NETWORK_HUE: Hue = { solid: "var(--color-d-it)", room: "var(--color-d-it-room)", deep: "var(--color-d-it-deep)" };

export type Way = { href: string; name: string; figure: number | string; label: string; accent?: string };

export function Door({ figures, ways, act, exportable = true, exportWhy = null }: { figures: { figure: number; label: string }[]; ways: Way[]; act: { label: string; href: string }; /** false with no lines: an export of nothing is not offered (26 V-48) */ exportable?: boolean;
  /** the plan does not export (Plans p3): the reason stands where the button would */ exportWhy?: string | null }) {
  return (
    <PRoom tone="hue" hue={NETWORK_HUE} className="grid gap-7">
      <div className="grid justify-items-center text-center gap-3">
        <div className="flex items-center gap-2">
          <span aria-hidden className="w-6 h-6 rounded-[7px] grid place-items-center text-[11px] font-bold" style={{ background: NETWORK_HUE.deep, color: "light-dark(#fff, #0a060f)" }}>N</span>
          <Label>The Network</Label>
        </div>
        <h1 className="font-display font-[800] leading-[0.95] tracking-[-0.04em] text-[34px] md:text-[52px]">Who has worked with whom</h1>
        <p className="text-[15px] max-w-[600px]">Every company you have worked with, drawn from real jobs: a job you accepted is a line, and reach follows those lines. A vouch is a dotted line until a job you both ticked makes it solid.</p>
        <div className="flex gap-2 flex-wrap justify-center mt-1">
          <ButtonLink href={act.href}>{act.label}</ButtonLink>
          {exportable && !exportWhy && <ButtonLink href="/network/export" tone="quiet" file>Export CSV</ButtonLink>}
        </div>
        {exportable && exportWhy && <p className="text-[13px] max-w-[600px]">{exportWhy} <Link href="/premium" className="underline font-semibold">See the plans</Link></p>}
      </div>
      <Tilt max={4} className="net-figs relative flex justify-center gap-8 md:gap-16 flex-wrap text-center rounded-[28px] bg-surface/70 px-6 py-6" style={{ boxShadow: "var(--lift-2)" }}>
        <span aria-hidden className="absolute inset-0 rounded-[inherit] fx-sheen" />
        {figures.map((f) => <Fig key={f.label} size={56} tone={NETWORK_HUE.deep} value={f.figure} label={f.label} className="justify-items-center max-w-[180px]" />)}
      </Tilt>
      <nav aria-label="Rooms on this page" className="net-ways grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2">
        {ways.map((w) => (
          <Link key={w.href} href={w.href} className="net-way rounded-[20px] bg-surface px-4 py-4 grid gap-1.5 hover:bg-paper" style={{ boxShadow: `inset 0 5px 0 ${w.accent ?? NETWORK_HUE.solid}, var(--lift-1)`, color: "var(--color-ink)" }}>
            <span className="text-[13px] font-semibold">{w.name}</span>
            <span className="flex items-baseline gap-1.5"><span className="font-display font-[800] text-[34px] tracking-[-0.04em] leading-none">{w.figure}</span><span className="text-[12px] text-ink-2">{w.label}</span></span>
          </Link>
        ))}
      </nav>
    </PRoom>
  );
}
