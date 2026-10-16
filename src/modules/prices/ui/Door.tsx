// The Prices door (prototype legacy/src/app/consensus · Doorway, dark and lit): what everything actually costs, three counts that
// each say what they count, the one act (carry a figure into a job), and the ways into the rooms below with their own figures.
import Link from "next/link";
import { PRoom, Label, Fig } from "@/ui/proto";
import { ButtonLink } from "@/ui/prim";

export type Way = { href: string; name: string; figure: React.ReactNode; label: string; accent: string };

export function Door({ figures, ways, exportHref, act }: { figures: { figure: number | string; label: string }[]; ways: Way[]; exportHref: string; act?: { label: string; href: string } }) {
  return (
    <PRoom tone="dark" lit className="grid gap-8">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2"><span aria-hidden className="w-6 h-6 rounded-[7px] bg-brand grid place-items-center"><span className="w-2.5 h-2.5 rounded-[2px] border-2 border-ink" /></span><Label tone="var(--color-oink)" className="tracking-[0.18em]">Prices</Label></div>
        <span className="font-mono text-[11.5px]" style={{ color: "var(--color-oink-2)" }}>read from the record, live</span>
      </div>
      <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,0.8fr)] items-end">
        <h1 className="font-display font-[800] leading-[0.92] tracking-[-0.04em] text-[40px] md:text-[60px]">What everything actually costs</h1>
        <p className="text-[15px] md:text-[16px]" style={{ color: "var(--color-oink-2)" }}>What every field of work settles at: the middle, the spread, how fast jobs are taken. Every figure comes from real confirmed jobs and names its sample.</p>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 pt-5 border-t border-oline">
        {figures.map((f, i) => <div key={f.label} className={i > 0 ? "sm:border-l sm:border-oline sm:pl-5" : undefined}><Fig size={40} value={f.figure} label={f.label} /></div>)}
      </div>
      <div className="flex gap-2 flex-wrap">
        {act && <ButtonLink href={act.href}>{act.label}</ButtonLink>}
        <ButtonLink href={exportHref} tone="quiet">Export CSV</ButtonLink>
      </div>
      <nav aria-label="Rooms on this page" className="grid">
        {ways.map((w) => (
          <Link key={w.href} href={w.href} className="flex items-center justify-between gap-3 py-3.5 border-t border-oline hover:bg-brand-deep2 rounded-[12px] px-2 -mx-2">
            <span className="flex items-center gap-3 min-w-0"><span aria-hidden className="w-[3px] h-[14px] rounded-[2px] shrink-0" style={{ background: w.accent }} /><span className="text-[14px] font-semibold truncate">{w.name}</span></span>
            <span className="flex items-baseline gap-2 shrink-0"><span className="font-mono font-bold text-[15px]">{w.figure}</span><span className="text-[12px] hidden sm:inline" style={{ color: "var(--color-oink-2)" }}>{w.label}</span><span aria-hidden>→</span></span>
          </Link>
        ))}
      </nav>
    </PRoom>
  );
}
