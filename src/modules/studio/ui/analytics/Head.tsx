// The analytics page's slim head: where it sits (Studio, Business Analytics, House), then either the question the picker answers or
// the project read, with its code, a switcher and the way to the project itself. Flat: no room, no gradient.
import Link from "next/link";
import { Icon } from "@/ui/icons";
import { ProjectSwitch } from "./ProjectSwitch";
import { LINE } from "./marks";

const Crumb = () => (
  <nav aria-label="Where you are" className="flex items-center gap-2 text-[12.5px] text-ink-3">
    <Link href="/studio" className="hover:text-ink hover:underline underline-offset-2">Studio</Link><span aria-hidden>/</span>
    <span className="text-ink-2">Business Analytics</span>
    <span className="inline-flex items-center gap-1 rounded-full bg-brand-soft px-2 h-5 text-[10.5px] font-semibold text-brand-ink"><Icon name="crown" size={10} />House</span>
  </nav>
);

/** The project's mark: its first letter on a tint of its lead field's colour. */
export function ProjectMark({ title, hue, size = 44 }: { title: string; hue: string; size?: number }) {
  return (
    <span aria-hidden className="hue-ink shrink-0 grid place-items-center rounded-[12px] font-display font-[800] uppercase" style={{ width: size, height: size, fontSize: size * 0.42, background: `color-mix(in srgb, ${hue} 20%, var(--color-surface))`, "--hue-ink": hue } as React.CSSProperties}>
      {title.trim()[0] ?? "·"}
    </span>
  );
}

export function PickHead({ line }: { line: string }) {
  return (
    <header className="grid gap-3 pb-5 border-b border-line">
      <Crumb />
      <h1 className="font-display font-[800] text-[30px] md:text-[40px] leading-[0.95] tracking-[-0.04em] text-ink">Business Analytics</h1>
      <p className="text-[14px] text-ink-2">{line}</p>
    </header>
  );
}

export function ProjectHead({ p, facts, hue, projects }: { p: { id: string; code: string; title: string }; facts: string[]; hue: string; projects: { id: string; code: string; title: string }[] }) {
  return (
    <header className="grid gap-4 pb-5 border-b border-line">
      <Crumb />
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
        <div className="flex items-center gap-3.5 min-w-0">
          <ProjectMark title={p.title} hue={hue} />
          <div className="min-w-0 grid gap-1.5">
            <h1 title={p.title} className="font-display font-[800] text-[26px] md:text-[32px] leading-[1.1] tracking-[-0.035em] text-ink truncate">{p.title}</h1>{/* one line; the whole title on hover (user 2026-11-24) */}
            <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[12.5px] text-ink-3">
              <span className="font-mono text-ink-2">{p.code}</span>
              {facts.map((f) => <span key={f} className="contents"><span aria-hidden>·</span><span>{f}</span></span>)}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ProjectSwitch current={p.id} projects={projects} />
          <Link href={`/projects/${p.code}`} className={`group/move ${LINE}`}>Open project<Icon name="arrow" size={13} /></Link>
        </div>
      </div>
    </header>
  );
}
