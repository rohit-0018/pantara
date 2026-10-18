import Link from "next/link";
import { redirect } from "next/navigation";
import { NeedsCompany } from "@/ui/NeedsCompany";
import { viewer } from "@/core/session";
import { allowed, sayOnce } from "@/core/authz";
import { workBoard } from "@/modules/jobs/work-queries";
import { fieldCatalogue } from "@/modules/public/queries";
import { Hero } from "@/modules/jobs/ui/work/Hero";
import { Chips } from "@/modules/jobs/ui/work/Chips";
import { Projects } from "@/modules/jobs/ui/work/Projects";
import { WorkCard } from "@/modules/jobs/ui/work/Card";
import { Closing } from "@/modules/jobs/ui/work/Closing";
import { workHref, type WorkParams } from "@/modules/jobs/ui/work/href";
import { Band, Empty } from "@/ui/proto";
import { WhyNot } from "@/ui/WhyNot";
import { EmptyState } from "@/ui/EmptyState";
import { readParams, fieldCode, dayEdge, num } from "@/core/params";

export const metadata = { title: "My Work" };

export default async function Work({ searchParams }: { searchParams: Promise<WorkParams & { page?: string }> }) {
  const { page: rawPage, ...read } = await readParams(searchParams);
  const sp: WorkParams = { ...read, field: fieldCode(read.field) }; // a chip or side switch starts again from the first page
  const pageNo = Math.max(1, Math.floor(num(rawPage) ?? 1));
  const actor = await viewer();
  if (!actor) redirect("/enter?to=/work");
  if (!actor.companyId) return <NeedsCompany actor={actor} place="My Work" />;
  const [b, fields] = await Promise.all([
    workBoard(actor.companyId, { state: sp.state, field: sp.field, counterparty: sp.with, from: dayEdge(sp.from, actor.settings.timezone, "start"), to: dayEdge(sp.to, actor.settings.timezone, "end") }, { side: sp.side, band: sp.band, page: pageNo }),
    fieldCatalogue(),
  ]);
  const filtered = !!(sp.state || sp.field || sp.with || sp.from || sp.to);
  const nothing = b.heldCount + b.issuedCount === 0;
  const gate = sayOnce(allowed(actor, "company.act", null)); // a viewer who reads but cannot act is told why once, above the first band
  const why = gate();
  return (
    <div className="grid gap-8 pt-2">
      <Hero b={b} actor={actor} />
      <Chips b={b} sp={sp} fields={fields} />
      {nothing ? (
        <EmptyState title={filtered ? "Nothing matches" : "Nothing here yet"} what={filtered ? "Loosen a filter." : "Accept a job from the market or post one, and it appears here at once."} next={filtered ? { label: "Clear filters", href: workHref({ side: sp.side }) } : { label: "Open the market", href: "/market" }} />
      ) : (
        <>
          <Projects rolls={b.projects} side={b.side} />
          {!why.ok && <WhyNot why={why.why} />}
          {b.groups.length === 0 ? (
            <Empty title={b.side === "held" ? "Nothing you hold is in this band" : "Nothing you posted is in this band"}><Link href={workHref(sp, { band: undefined })} className="underline font-semibold">See everything on this side</Link></Empty>
          ) : b.groups.map((g) => (
            <Band key={g.id} id={g.id} title={g.label(b.side)} count={g.rows.length} sub={g.gloss ?? undefined} hue={g.hue}>
              <div className="grid gap-3.5 md:grid-cols-2 xl:grid-cols-3 items-start">
                {g.rows.map((r) => <WorkCard key={r.id} r={r} actor={actor} project={b.projectOf[r.id]} now={b.now} />)}
              </div>
            </Band>
          ))}
        </>
      )}
      {/* the list pages by deadline, so nothing past the first page drops silently; the export carries every row (P2-15) */}
      {(b.more || b.page > 1) && (
        <nav className="flex gap-3 flex-wrap items-baseline justify-center text-[13.5px]" aria-label="Pages">
          <span className="text-ink-2">Jobs {(b.page - 1) * b.pageSize + 1}–{(b.page - 1) * b.pageSize + b.heldCount + b.issuedCount}, soonest deadline first{b.more && " · narrow by state, field, company or dates, or"}</span>
          {b.page > 1 && <Link href={`${workHref(sp)}${workHref(sp).includes("?") ? "&" : "?"}page=${b.page - 1}`} className="underline font-semibold">← Earlier page</Link>}
          {b.more && <Link href={`${workHref(sp)}${workHref(sp).includes("?") ? "&" : "?"}page=${b.page + 1}`} className="underline font-semibold">Next {b.pageSize} jobs →</Link>}
        </nav>
      )}
      <Closing s={b.standing} />
    </div>
  );
}
