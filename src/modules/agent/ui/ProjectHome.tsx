"use client";
// A project's home in the Studio (design/29 §Project home): its name, a box that starts a new conversation inside it, its conversations
// with the one last talked in first, and its board on the canvas beside.
import Link from "next/link";
import { DotMeter, Tile } from "./projectParts";
import { PinButton } from "./SideSection";
import type { ProjectRow } from "./ProjectRows";

export type ProjectThread = { id: string; title: string | null; when: string; said: string | null };
const clean = (t: string | null) => t?.replace(/^["“]+|["”]+$/g, "") || "A conversation";

export function ProjectHome(p: { project: ProjectRow & { code: string }; threads: ProjectThread[]; composer: React.ReactNode; pinned: boolean; onPin: () => void }) {
  const r = p.project; const total = r.open + r.working + r.done;
  const [last, ...rest] = p.threads;
  return (
    <div className="min-h-full w-full max-w-[760px] mx-auto px-4 py-6 grid content-start gap-5">
      <nav aria-label="Breadcrumb" className="text-[12.5px] text-ink-3 flex items-center gap-1.5">
        <Link href="/projects" className="hover:text-ink">Projects</Link><span aria-hidden>/</span><span className="text-ink truncate">{r.title}</span>
      </nav>
      <div className="flex items-start gap-3">
        <Tile id={r.id} label={r.title} size={36} />
        <div className="min-w-0 flex-1 grid gap-1">
          <h1 className="font-display font-[800] tracking-[-0.03em] leading-[1.05] text-[28px] md:text-[34px] break-words">{r.title}</h1>
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[12.5px] text-ink-2">
            <DotMeter done={r.done} working={r.working} open={r.open} />
            <span>{total > 0 ? `${r.working + r.done}/${total} moving` : "no jobs yet"} · {r.open} open · {r.working} in progress{r.due ? ` · due ${r.due}` : ""}{r.worth ? ` · ${r.worth}` : ""}</span>
          </p>
        </div>
        <PinButton title={r.title} pinned={p.pinned} onToggle={p.onPin} />
        <Link href={`/projects/${r.code}`} className="shrink-0 text-[12.5px] font-semibold text-ink underline underline-offset-2 hover:text-brand-ink">Project page</Link>
      </div>
      {p.composer}
      <section aria-labelledby="ph-convos" className="grid gap-2">
        <h2 id="ph-convos" className="text-[12px] font-semibold text-ink-3">Conversations in this project</h2>
        {!last && <p className="text-[13px] text-ink-3">None yet. What you send above starts the first, and every answer reads this project&apos;s jobs.</p>}
        {last && (
          <Link href={`/studio?c=${last.id}`} className="rounded-[16px] border border-line bg-surface px-4 py-3 grid gap-1 hover:border-ink/30">
            <span className="flex items-center gap-2"><span className="text-[14px] font-semibold truncate">{clean(last.title)}</span><span className="ml-auto shrink-0 rounded-full bg-ink text-paper px-3 py-1 text-[12px] font-semibold">Carry on</span></span>
            <span className="text-[12px] text-ink-3 truncate">{last.when}{last.said ? ` · you said: ${last.said}` : ""}</span>
          </Link>
        )}
        {rest.length > 0 && (
          <ul className="grid divide-y divide-line rounded-[16px] border border-line bg-surface">
            {rest.map((t) => (
              <li key={t.id}><Link href={`/studio?c=${t.id}`} className="flex items-baseline gap-3 px-4 py-2.5 hover:bg-sunk first:rounded-t-[16px] last:rounded-b-[16px]">
                <span className="text-[13.5px] truncate">{clean(t.title)}</span><span className="ml-auto shrink-0 text-[11.5px] text-ink-3">{t.when}</span>
              </Link></li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
