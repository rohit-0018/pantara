// The shortlist, drawn as the Companies grid draws a company (user 2026-11-28: "in saved and shortlist we can show the same design as our
// grid design ... just show title and stats ... below show the cards, very simple"; "same in shortlist"): the title and its figures,
// Find more companies, then each company the member set aside as its directory card (CompanyCard), lean: the figures bare, no Delivered
// lately (user 2026-11-28: "remove unwanted text"), Remove from shortlist and Invite on it. The list is the member's alone. A company that has since left the directory is not drawn, as the directory does not draw it.
import { NeedsCompany } from "@/ui/NeedsCompany";
import { redirect } from "next/navigation";
import { viewer } from "@/core/session";
import { allowed, sayOnce } from "@/core/authz";
import { shortlistOf, companiesPage } from "@/modules/directory/queries";
import { postedBy } from "@/modules/jobs/queries";
import { fieldCatalogue } from "@/modules/public/queries";
import Link from "next/link";
import { EmptyState } from "@/ui/EmptyState";
import { WhyNot } from "@/ui/WhyNot";
import { MenuRow } from "@/modules/jobs/ui/market/MenuRow";
import { readParams } from "@/core/params";
import { comparing, leftOut } from "@/modules/directory/compare";
import { CompareTable } from "@/modules/directory/ui/CompareTable";
import { CompanyCard } from "@/modules/directory/ui/CompanyCard";

export const metadata = { title: "Shortlist" };

export default async function Shortlist({ searchParams }: { searchParams: Promise<{ compare?: string }> }) {
  const sp = await readParams(searchParams);
  const actor = await viewer();
  if (!actor) redirect("/enter?to=/directory/shortlist");
  if (!actor.companyId) return <NeedsCompany actor={actor} place="Your shortlist" />;
  const [listed, jobs, fields] = await Promise.all([shortlistOf(actor.companyId, actor.personId, actor), postedBy(actor.companyId), fieldCatalogue()]);
  const ids = listed.map((c) => c.id);
  const { rows } = await companiesPage({ ids, demo: true, limit: Math.max(1, ids.length) }, actor.companyId, actor);
  const shown = ids.map((id) => rows.find((r) => r.id === id)).filter((r): r is (typeof rows)[number] => !!r); // newest set aside first, as the list keeps them
  const open = jobs.filter((j) => j.state === "open");
  const hue = Object.fromEntries(fields.map((f) => [f.id, f]));
  const canAct = allowed(actor, "company.act", null); // a viewer reads: forms give way to the reason
  const gate = sayOnce(canAct);
  const available = shown.filter((c) => c.available).length;
  const delivered = shown.reduce((n, c) => n + c.deliveries, 0);
  // the head as Societies draws its own (user 2026-11-28): the name, the button at its right, the counts as one hairline strip
  const figs = [
    { figure: shown.length, label: shown.length === 1 ? "company shortlisted" : "companies shortlisted" },
    { figure: available, label: "available now" },
    { figure: delivered, label: delivered === 1 ? "job they delivered" : "jobs they delivered" },
    { figure: open.length, label: open.length === 1 ? "open job to invite to" : "open jobs to invite to" },
  ];
  return (
    <div className="grid gap-8 pt-2 min-w-0">
      <header className="grid gap-5">
        <div className="flex items-end justify-between gap-x-6 gap-y-3 flex-wrap">
          <h1 className="font-display font-[800] text-[28px] md:text-[32px] tracking-[-0.035em] leading-none">Shortlist</h1>
          <Link href="/directory" className="btn-depth inline-flex items-center gap-1.5 h-10 px-5 rounded-full bg-brand text-[#1b1420] text-[14px] font-semibold whitespace-nowrap hover:bg-brand-lo focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink">Find more companies</Link>
        </div>
        <ul className="grid grid-cols-2 lg:grid-cols-4 gap-px rounded-[18px] overflow-hidden bg-line shadow-[0_0_0_1px_var(--color-line)]">
          {figs.map((x) => (
            <li key={x.label} className="bg-surface min-w-0 grid gap-1 px-4 md:px-5 py-4">
              <b className="font-display font-[800] text-[26px] leading-none tracking-[-0.03em] tabular-nums">{x.figure.toLocaleString("en-GB")}</b>
              <span className="text-[13px] text-ink-2">{x.label}</span>
            </li>
          ))}
        </ul>
      </header>
      {!canAct.ok && <WhyNot why={canAct.why} className="px-2" />}
      <section className="grid gap-4 min-w-0" aria-labelledby="short-h">
        <h2 id="short-h" className="font-display font-[800] text-[22px] md:text-[26px] tracking-[-0.03em] leading-none">Shortlisted ({shown.length})</h2>
        {shown.length === 0
          ? <EmptyState title="Nobody shortlisted yet" what="Press Shortlist on a company in the directory." next={{ label: "Find companies", href: "/directory" }} />
          : (
            <MenuRow className="grid gap-4 md:grid-cols-2 xl:grid-cols-3 items-stretch min-w-0">
              {shown.map((c) => <div key={c.id} className="mk-cardwrap grid min-w-0"><CompanyCard c={c} hue={hue} acting={actor.companyId !== c.id} gate={gate()} listed openJobs={open} lean /></div>)}
            </MenuRow>
          )}
      </section>
      <CompareTable all={shown} on={comparing(sp.compare, shown.map((c) => c.handle))} left={leftOut(sp.compare, shown.map((c) => c.handle))} fieldName={(id) => hue[id]?.name ?? id} />
    </div>
  );
}
