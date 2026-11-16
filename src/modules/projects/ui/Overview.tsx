// A project's overview (client call 2026-11-13; redesigned 2026-11-15): the figures read from its rows, how its jobs do on the market, the site scan,
// and what the Studio suggests next. The business profile and its edit form sit under it (Brief).
import Link from "next/link";
import { CountUp } from "@/ui/CountUp";
import { Figure } from "@/ui/prim";
import type { Overview as Data, Insights, Workspace } from "../workspace-queries";
import type { ProjectView } from "../project-queries";
import "./project.css";

const n = (k: number) => `${k} job${k === 1 ? "" : "s"}`;
const plural = (k: number, one: string, many: string) => `${k.toLocaleString("en-GB")} ${k === 1 ? one : many}`;
const tile = "pj-tile rounded-[18px] border border-line bg-surface p-4 grid gap-1.5 content-start shadow-[var(--lift-1),inset_0_1px_0_rgba(255,255,255,.7)] hover:shadow-[var(--lift-2),inset_0_1px_0_rgba(255,255,255,.7)]";

function Col({ k, v, note, tone }: { k: string; v: number; note: string; tone: string }) {
  return (
    <div className="grid gap-1 px-4 py-4 sm:px-5 min-w-0" style={{ boxShadow: v > 0 ? `inset 0 3px 0 ${tone}` : undefined, background: v > 0 ? `linear-gradient(180deg, color-mix(in srgb, ${tone} 7%, transparent), transparent 70%)` : undefined }}>
      <span className="text-[10.5px] font-bold uppercase tracking-[0.12em] text-ink-3">{k}</span>
      <span className="font-display font-[800] text-[40px] leading-none tracking-[-0.045em] tabular-nums" style={{ color: v > 0 ? tone : "var(--color-ink-3)" }}><CountUp to={v} /></span>
      <span className="text-[11.5px] text-ink-3 truncate">{note}</span>
    </div>
  );
}

export function Overview({ p, o, insights, ws, seo }: { p: ProjectView; o: Data; insights: Insights; ws: Workspace[]; seo?: { included: boolean; site: string | null } | null }) {
  const steps = [...new Map(ws.flatMap((w) => w.insights ?? []).map((s) => [s.label, s])).values()].slice(0, 3);
  return (
    <>
      <section aria-label="Figures" className="grid grid-cols-2 sm:grid-cols-4 rounded-[22px] border border-line bg-surface shadow-[var(--lift-2),inset_0_1px_0_rgba(255,255,255,.7)] divide-x divide-line max-sm:[&>*:nth-child(n+3)]:border-t max-sm:[&>*:nth-child(n+3)]:border-line max-sm:[&>*:nth-child(3)]:border-l-0 overflow-hidden">
        <Col k="Posted" v={insights.posted} note="on the market or past it" tone="var(--color-ink)" />
        <Col k="Open" v={insights.open} note="waiting for a company" tone="var(--color-open-deep)" />
        <Col k="In hand" v={insights.inHand + insights.delivered} note="being worked on" tone="var(--color-brand-ink)" />
        <Col k="Closed" v={p.figures.closed} note={`of ${n(p.figures.total)}`} tone="var(--color-verified-deep)" />
      </section>
      <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.5fr)] items-stretch">
        <div className={tile}><Figure value={o.score?.value ?? "—"} label="average Trust Score" thin={!o.score} n={o.score?.n} source="companies" /></div>
        {p.isOwner ? <div className={tile}><Figure value={o.askers} label={o.askers === 1 ? "company asked to take a job" : "companies asked to take a job"} source={o.askers ? `on ${n(o.askedJobs)}, waiting on your yes` : "none waiting"} /></div> : <span className="hidden md:block" />}
        {insights.posted > 0 ? (
          <section aria-label="How its jobs do on the market" className={tile}>
            <h3 className="text-[13px] font-semibold text-ink">On the market</h3>
            <p className="text-[13.5px] leading-snug text-ink-2">
              <b className="text-ink">{plural(insights.views, "view", "views")}</b> by {plural(insights.viewers, "company", "companies")}{insights.viewsWeek > 0 ? `, ${insights.viewsWeek.toLocaleString("en-GB")} this week` : ""} · saved by {plural(insights.saved, "company", "companies")} · {plural(insights.offers, "offer", "offers")} of other terms · {plural(insights.questions, "question", "questions")}
            </p>
            <span className="text-[11.5px] text-ink-3">A view is one company opening one of its jobs on one day; your own company&apos;s looks are not counted, and nobody is named.</span>
          </section>
        ) : <span className="hidden md:block" />}
      </div>
      {seo && (
        <section aria-label="Business analytics" className="rounded-[18px] border border-line bg-surface p-4 flex flex-wrap items-center justify-between gap-3 shadow-[var(--lift-1)]">
          <div className="grid gap-0.5 min-w-0 flex-1 basis-[16rem]"><h3 className="text-[13px] font-semibold text-ink">Business analytics</h3>
            <p className="text-[13px] text-ink-2">{seo.included ? `What search engines and AI assistants read about ${seo.site ? "this project's site" : "your site"}; each fix comes back as a job for this project.` : "Scans of the project's site are part of House."}</p></div>
          <a href={seo.included ? `/seo/site${seo.site ? `?site=${encodeURIComponent(seo.site)}` : ""}` : "/premium#plan-house"} className="btn-depth pj-press inline-flex items-center h-9 rounded-full border border-line px-4 text-[13px] font-semibold hover:bg-sunk whitespace-nowrap">{seo.included ? "Scan its site" : "See House"}</a>
        </section>
      )}
      {steps.length > 0 && (
        <section aria-labelledby="next-h" className="grid gap-2.5">
          <h3 id="next-h" className="text-[11px] uppercase tracking-[0.14em] font-bold text-ink-3">Suggested next steps</h3>
          <ul className="grid gap-2.5 md:grid-cols-3">{steps.map((s) => (
            <li key={s.label} className="pj-tile rounded-[16px] border border-line bg-surface p-3.5 grid gap-1 content-start shadow-[var(--lift-1)]"><b className="text-[13px] leading-snug">{s.href ? <Link href={s.href} className="hover:underline">{s.label}</Link> : s.label}</b><span className="text-[12.5px] text-ink-2">{s.detail}</span></li>
          ))}</ul>
        </section>
      )}
    </>
  );
}
