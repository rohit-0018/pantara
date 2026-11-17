"use client";
// A project's home in the Studio (design/29 §Project home): where it stands at a glance, its live jobs as a path, one-press questions,
// a box that starts a new conversation inside it, its conversations with the one last talked in first, and its board on the canvas beside.
import { useEffect, useState } from "react";
import Link from "next/link";
import { SetUp } from "@/ui/UpLink";
import { CountUp } from "@/ui/CountUp";
import { ProgressRing, Tile } from "./projectParts";
import { PinButton } from "./SideSection";
import { AskAbout, STUDIO_SAY } from "./AskAbout";
import type { ProjectRow } from "./ProjectRows";

export type ProjectThread = { id: string; title: string | null; when: string; said: string | null };
const clean = (t: string | null) => t?.replace(/^["“]+|["”]+$/g, "") || "A conversation";
const STATE: Record<string, { label: string; cls: string }> = {
  open: { label: "Open", cls: "bg-open-room text-open-deep" },
  accepted: { label: "In hand", cls: "bg-brand-soft text-brand-ink" },
  delivered: { label: "Delivered", cls: "bg-delivered-room text-delivered-deep" },
  disputed: { label: "Disputed", cls: "bg-disputed-room text-disputed-deep" },
};
const DAY = 86_400_000;

function Stat({ k, v, s, tone, i, say }: { k: string; v: string | number; s: string; tone: string; i: number; /** what a press asks the Studio */ say: string }) {
  return (
    <button type="button" onClick={() => window.dispatchEvent(new CustomEvent(STUDIO_SAY, { detail: say }))} title="Ask the Studio about these"
      className="arrive text-left relative overflow-hidden rounded-[14px] border border-line bg-surface px-3.5 py-3 grid gap-0.5 transition-[translate,scale,box-shadow,border-color] duration-200 hover:-translate-y-0.5 hover:border-ink/20 hover:shadow-[0_12px_24px_-16px_rgba(29,19,32,0.4)] active:translate-y-0 active:scale-[0.98] motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink" style={{ "--delay": `${80 + i * 60}ms` } as React.CSSProperties}>
      <span aria-hidden className="absolute inset-y-0 left-0 w-[3px]" style={{ background: tone }} />
      <span className="text-[10.5px] uppercase tracking-[0.12em] font-bold text-ink-3">{k}</span>
      <span className="font-display font-[800] text-[22px] leading-tight tabular-nums truncate">{typeof v === "number" ? <CountUp to={v} /> : v}</span>
      <span className="text-[11.5px] text-ink-3 truncate">{s}</span>
    </button>
  );
}

export function ProjectHome(p: { project: ProjectRow & { code: string }; threads: ProjectThread[]; composer: React.ReactNode; pinned: boolean; onPin: () => void }) {
  const r = p.project; const total = r.open + r.working + r.done;
  const [last, ...rest] = p.threads;
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => { const t = setTimeout(() => setNow(Date.now())); return () => clearTimeout(t); }, []); // after hydration, so both renders agree
  const left = r.dueAt !== null && now !== null ? Math.ceil((r.dueAt - now) / DAY) : null;
  const ask = (say: string) => window.dispatchEvent(new CustomEvent(STUDIO_SAY, { detail: say }));
  return (
    <div className="min-h-full w-full max-w-[820px] mx-auto px-4 py-6 grid content-start gap-5">
      {/* the bar reads "<code> / Studio", as a plan in a project does (review 2026-11-17) */}
      <SetUp label={r.code} href={`/projects/${r.code}`} />

      <div className="arrive flex items-center gap-4 flex-wrap">
        <ProgressRing pct={total ? r.done / total : 0} />
        <div className="min-w-0 flex-1 grid gap-1">
          <span className="flex items-center gap-2"><Tile id={r.id} label={r.title} size={22} /><span className="font-mono text-[11.5px] text-ink-3">{r.code}</span></span>
          <h1 className={`font-display font-[800] tracking-[-0.03em] leading-[1.05] ${r.title.length > 80 ? "text-[22px] md:text-[26px] line-clamp-3" : "text-[28px] md:text-[34px]"} break-words`} title={r.title}>{r.title}</h1>
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[12.5px] text-ink-2">
            <span>{total > 0 ? `${r.done} of ${total} closed` : "No jobs yet"}</span>
            {r.due && <><span aria-hidden>·</span><span>due {r.due}</span></>}
            {left !== null && <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${left < 0 ? "bg-disputed-room text-disputed-deep" : left <= 2 ? "bg-delivered-room text-delivered-deep" : "bg-sunk text-ink-2"}`}>{left < 0 ? `${-left}d late` : left === 0 ? "due today" : `in ${left}d`}</span>}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <PinButton title={r.title} pinned={p.pinned} onToggle={p.onPin} />
          <Link href={`/projects/${r.code}`} className="btn-depth h-8 px-3.5 rounded-full border border-line bg-surface text-[12.5px] font-semibold text-ink inline-flex items-center hover:border-ink/30">Project page</Link>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        <Stat i={0} k="Open" v={r.open} s="waiting for a taker" tone="var(--color-open)" say={`Which jobs in ${r.title} are open, and why are they not taken yet?`} />
        <Stat i={1} k="In hand" v={r.working} s="being worked on" tone="var(--color-brand)" say={`Who is working on what in ${r.title}, and when is it due?`} />
        <Stat i={2} k="Closed" v={r.done} s={total ? `of ${total}` : "nothing yet"} tone="var(--color-verified)" say={`What has closed in ${r.title} so far?`} />
        <Stat i={3} k="Worth" v={r.worth || "—"} s="in jobs not closed yet" tone="var(--color-delivered)" say={`What is ${r.title} worth, and what is still to be paid?`} />
      </div>

      <div className="arrive flex flex-wrap items-center gap-2" style={{ "--delay": "320ms" } as React.CSSProperties}>
        <span className="inline-flex items-center gap-1.5 text-[12px] font-bold text-ink-3"><svg width="13" height="13" viewBox="0 0 16 16" fill="var(--color-brand)" aria-hidden><path d="M8 0l1.8 6.2L16 8l-6.2 1.8L8 16l-1.8-6.2L0 8l6.2-1.8z" /></svg>Ask</span>
        <AskAbout say={`How is ${r.title} moving?`}>How is it moving?</AskAbout>
        <AskAbout say={`What in ${r.title} is close to due or late?`}>What is late?</AskAbout>
        {r.open > 0 && <AskAbout say={`Why are the open jobs in ${r.title} not taken yet?`}>Why not taken yet?</AskAbout>}
        <AskAbout say={`What is still to be paid in ${r.title}?`}>What is left to pay?</AskAbout>
      </div>

      {r.jobs.length > 0 && (
        <section aria-label="Live jobs" className="grid gap-2">
          <h2 className="text-[11px] uppercase tracking-[0.14em] font-bold text-ink-3">The path</h2>
          <ol className="flex gap-6 overflow-x-auto pb-2 -mx-1 px-1 pt-1">
            {r.jobs.map((j, i) => {
              const st = STATE[j.state] ?? STATE.open!; const d = j.dueAt !== null && now !== null ? Math.ceil((j.dueAt - now) / DAY) : null;
              return (
                <li key={j.id} className="arrive relative shrink-0 w-[196px]" style={{ "--delay": `${380 + i * 70}ms` } as React.CSSProperties}>
                  {i > 0 && <span aria-hidden className="path-draw absolute -left-6 top-1/2 w-6 border-t-2 border-dashed border-line" />}
                  <button type="button" onClick={() => ask(`Where does "${j.title}" stand?`)} title="Ask where it stands"
                    className={`w-full text-left rounded-[14px] border bg-surface px-3 py-2.5 grid gap-1.5 transition-[translate,scale,box-shadow] duration-200 hover:-translate-y-[3px] hover:shadow-[0_14px_28px_-18px_rgba(29,19,32,0.45)] active:translate-y-0 active:scale-[0.98] motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-ink ${j.state === "open" ? "border-brand shadow-[0_0_0_3px_var(--color-brand-soft)]" : "border-line"}`}>
                    <span className="flex items-center justify-between gap-2"><span className={`rounded-full px-2 h-5 inline-flex items-center text-[10.5px] font-bold ${st.cls}`}>{st.label}</span>{d !== null && <span className="text-[11px] text-ink-3">{d < 0 ? `${-d}d late` : `in ${d}d`}</span>}</span>
                    <span className="text-[13px] font-semibold leading-[1.3] line-clamp-2">{j.title}</span>
                  </button>
                </li>
              );
            })}
          </ol>
        </section>
      )}

      {p.composer}
      <section aria-labelledby="ph-convos" className="grid gap-2">
        <h2 id="ph-convos" className="text-[11px] uppercase tracking-[0.14em] font-bold text-ink-3">Conversations in this project</h2>
        {!last && <p className="text-[13px] text-ink-3">None yet. What you send above starts the first, and every answer reads this project&apos;s jobs.</p>}
        {last && (
          <Link href={`/studio?c=${last.id}`} className="rounded-[16px] border border-line bg-surface px-4 py-3 grid gap-1 transition-[border-color,translate,scale] hover:border-ink/30 hover:-translate-y-px active:translate-y-0 active:scale-[0.99] motion-reduce:transition-none">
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
