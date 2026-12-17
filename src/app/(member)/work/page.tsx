import Link from "next/link";
import { redirect } from "next/navigation";
import { NeedsCompany } from "@/ui/NeedsCompany";
import { viewer } from "@/core/session";
import { allowed, sayOnce } from "@/core/authz";
import { workBoard, cardMoves, type BandId } from "@/modules/jobs/work-queries";
import { workList } from "@/modules/jobs/queries";
import { fieldCatalogue } from "@/modules/public/queries";
import { Hero } from "@/modules/jobs/ui/work/Hero";
import { Chips } from "@/modules/jobs/ui/work/Chips";
import { Projects } from "@/modules/jobs/ui/work/Projects";
import { WorkCard } from "@/modules/jobs/ui/work/Card";
import { WorkMap } from "@/modules/jobs/ui/work/Map";
import { workHref, type WorkParams } from "@/modules/jobs/ui/work/href";
import { Band, Empty, H } from "@/ui/proto";
import { WhyNot } from "@/ui/WhyNot";
import { EmptyState } from "@/ui/EmptyState";
import { readParams, fieldCode, dayEdge, num } from "@/core/params";
import { ownerToDos } from "@/modules/studio/queries";
import { ruleToDos, seesRuleWork } from "@/modules/projects/rule-queries";
import { topUpToDo } from "@/modules/projects/switches";
import { toDoOf } from "@/modules/assistant/home";
import { NeedsNow } from "@/modules/assistant/ui/home/NeedsNow";

export const metadata = { title: "My Work" };

export default async function Work({ searchParams }: { searchParams: Promise<WorkParams & { page?: string }> }) {
  const { page: rawPage, ...read } = await readParams(searchParams);
  const sp: WorkParams = { ...read, field: fieldCode(read.field) }; // a chip or side switch starts again from the first page
  const pageNo = Math.max(1, Math.floor(num(rawPage) ?? 1));
  const actor = await viewer();
  if (!actor) redirect("/enter?to=/work");
  if (!actor.companyId) return <NeedsCompany actor={actor} place="My Work" />;
  const narrow = { field: sp.field, counterparty: sp.with, from: dayEdge(sp.from, actor.settings.timezone, "start"), to: dayEdge(sp.to, actor.settings.timezone, "end") };
  const [b, fields, all, yours, ruleWork, topUp] = await Promise.all([
    workBoard(actor.companyId, { state: sp.state, ...narrow }, { side: sp.side, band: sp.band, page: pageNo }),
    fieldCatalogue(),
    // the map at the top reads every state under the other filters: its lanes are the state filter, so it never narrows itself to one
    workList(actor.companyId, narrow),
    ownerToDos(actor.companyId), seesRuleWork(actor) ? ruleToDos(actor.companyId) : [],
    actor.role === "owner" ? topUpToDo(actor.companyId) : null, // a top-up asked for at 80% of the month's credits (Checklist 43.3)
  ]);
  const toDo = toDoOf({ yours, rules: ruleWork, topUp }); // Home's own rows for the owner's jobs and Rule work (QA 15 Dec Q15-7)
  const moves = await cardMoves(b.groups.flatMap((g) => g.rows)); // a card's fund, answer or decision is made on the card (W2)
  const filtered = !!(sp.state || sp.field || sp.with || sp.from || sp.to);
  const nothing = b.heldCount + b.issuedCount === 0;
  const gate = sayOnce(allowed(actor, "company.act", null)); // a viewer who reads but cannot act is told why once, above the first band
  const why = gate();
  // the page walks in (design/11 motion): the door first, then the row of chips, then the first dozen cards; travel only
  let k = 0;
  const step = () => ({ "--delay": `${120 + Math.min(k++, 12) * 30}ms` } as React.CSSProperties);
  // the Overdue warning sign: a red triangle before its heading, so the alarm category reads as one at a glance
  const warn = (
    <span aria-hidden className="inline-grid place-items-center w-[26px] h-[26px] rounded-[8px] shrink-0" style={{ background: "var(--color-disputed)", color: "#fff" }}>
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3 2 20h20L12 3Z" /><path d="M12 10v4" /><path d="M12 17.3h.01" /></svg>
    </span>
  );
  const oneBand = (g: typeof b.groups[number], icon?: React.ReactNode) => (
    <Band key={g.id} id={g.id} title={g.label(b.side)} count={g.count} sub={g.gloss ?? undefined} hue={g.hue} stacked icon={icon}>
      {/* the cards below the heading, flowing left to right in a row and wrapping */}
      <div className="flex flex-wrap gap-3.5 items-stretch">
        {g.rows.map((r) => <div key={r.id} className="mk-cardwrap arrive grid min-w-0 basis-[320px] grow max-w-[480px]" style={step()}><WorkCard r={r} actor={actor} project={b.projectOf[r.id]} now={b.now} x={moves[r.id]} /></div>)}
      </div>
      {/* a band draws BAND_PAGE cards; the rest are one press away, a page at a time (25 F-2) */}
      {!b.band && g.more && <Link href={workHref(sp, { side: b.side, band: g.id })} scroll={false} className="justify-self-start underline font-semibold text-[13.5px]">See all {g.count}</Link>}
    </Band>
  );
  // the five categories, in the order they matter: the alarm first, then the projects you're inside, the scheduled work, the
  // stuck-or-awaiting-money, the done. Overdue leads and wears the warning sign; the big gaps between categories keep them apart.
  const byId = new Map(b.groups.map((g) => [g.id, g] as const));
  const cat = (ids: BandId[]) => ids.map((id) => byId.get(id)).filter((g): g is NonNullable<typeof g> => !!g);
  const overdue = byId.get("overdue");
  const scheduled = cat(["move", "week", "later", "undated"]);
  const stuck = cat(["frozen", "owed"]);
  const ended = cat(["rest"]);
  const nothingShown = !overdue && b.projects.length === 0 && scheduled.length === 0 && stuck.length === 0 && ended.length === 0;
  return (
    <div className="grid gap-8 pt-2">
      <div className="arrive grid min-w-0"><Hero b={b} actor={actor} /></div>
      {/* where every job stands, by state, each lane a door to that state below (client call 2026-11-26, 31:19 to 31:59) */}
      <div className="arrive grid min-w-0" style={{ "--delay": "40ms" } as React.CSSProperties}><WorkMap rows={all.rows} companyId={actor.companyId} side={b.side} sp={sp} now={b.now} more={all.more} tz={actor.settings} /></div>
      <div className="arrive" style={{ "--delay": "60ms" } as React.CSSProperties}><Chips b={b} sp={sp} fields={fields} /></div>
      {toDo.length > 0 && !b.band && <section className="grid gap-4" aria-labelledby="todo-h"><H><span id="todo-h">Yours to do</span></H><NeedsNow rows={toDo} /></section>}
      {nothing ? (
        <EmptyState title={filtered ? "Nothing matches" : "Nothing here yet"} what={filtered ? "Loosen a filter." : "Accept a job from the market or post one, and it appears here at once."} next={filtered ? { label: "Clear filters", href: workHref({ side: sp.side }), scroll: false } : { label: "Open the market", href: "/market" }} />
      ) : b.band ? (
        // one band in focus (picked from the dropdown): just it, no category grouping
        b.groups.length === 0
          ? <Empty title={b.side === "held" ? "Nothing you hold is in this band" : "Nothing you posted is in this band"}><Link href={workHref(sp, { band: undefined })} scroll={false} className="underline font-semibold">See everything on this side</Link></Empty>
          : b.groups.map((g) => oneBand(g))
      ) : nothingShown ? (
        <Empty title={b.side === "held" ? "Nothing you hold is running" : "Nothing you posted is running"}><Link href={workHref(sp, { band: undefined })} scroll={false} className="underline font-semibold">See everything on this side</Link></Empty>
      ) : (
        // the five categories, each a clear step apart (gap-14); within one — This week and Later — the bands sit closer (gap-6)
        <div className="grid gap-14">
          {/* 1 · the alarm, first and on its own */}
          {overdue && <div className="arrive">{oneBand(overdue, warn)}</div>}
          {/* 2 · the projects you are inside */}
          {b.projects.length > 0 && <div className="arrive" style={{ "--delay": "60ms" } as React.CSSProperties}><Projects rolls={b.projects} side={b.side} /></div>}
          {!why.ok && <WhyNot why={why.why} />}
          {/* 3 · scheduled: this week, then later */}
          {scheduled.length > 0 && <div className="grid gap-6">{scheduled.map((g) => oneBand(g))}</div>}
          {/* 4 · stuck or waiting on the money */}
          {stuck.length > 0 && <div className="grid gap-6">{stuck.map((g) => oneBand(g))}</div>}
          {/* 5 · done */}
          {ended.length > 0 && <div className="grid gap-6">{ended.map((g) => oneBand(g))}</div>}
        </div>
      )}
      {/* a band opened on its own pages through every job in it; the export carries every row (P2-15, 25 F-2) */}
      {b.band && (b.more || b.page > 1) && (() => {
        const here = workHref(sp, { side: b.side }); const at = (n: number) => `${here}${here.includes("?") ? "&" : "?"}page=${n}`;
        const shown = b.groups[0]?.rows.length ?? 0;
        return (
          <nav className="flex gap-3 flex-wrap items-baseline justify-center text-[13.5px]" aria-label="Pages">
            <span className="text-ink-2">Jobs {(b.page - 1) * b.pageSize + 1} to {(b.page - 1) * b.pageSize + shown} of {b.counts[b.band]}, waiting on you first, then soonest deadline</span>
            {b.page > 1 && <Link href={at(b.page - 1)} className="underline font-semibold">← Earlier page</Link>}
            {b.more && <Link href={at(b.page + 1)} className="underline font-semibold">Next {b.pageSize} jobs →</Link>}
          </nav>
        );
      })()}
    </div>
  );
}
