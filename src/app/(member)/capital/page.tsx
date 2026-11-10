// The Capital tab (Pantara-Capital-Tab.pdf; client call 2026-11-07, 21:29 and 25:26): the market's own model, restricted to capital bricks
// (field CP), read only by a company that passed the investor check. Everybody else sees the tab locked, with how to get in; the count of
// open raises is the only thing it says about them. Raising starts in the Studio, where a capital brick is posted by an accepted raiser.
import Link from "next/link";
import { redirect } from "next/navigation";
import { viewer } from "@/core/session";
import { allowed } from "@/core/authz";
import { DEFAULT_FMT } from "@/core/when";
import { fmt } from "@/core/money";
import { market } from "@/modules/jobs/queries";
import { openRaises, cardFacts, wallProjects, readsCapital } from "@/modules/jobs/market-queries";
import { typicalPrices, noTypical, type Typical } from "@/modules/prices/queries";
import { fieldCatalogue } from "@/modules/public/queries";
import { MarketWall } from "@/modules/jobs/ui/market/MarketWall";
import { RAISE_FEE, HOUSE_FREE_RAISES } from "@/modules/jobs/raise-fee";
import { NeedsCompany } from "@/ui/NeedsCompany";
import { EmptyState } from "@/ui/EmptyState";
import { ButtonLink } from "@/ui/prim";
import { PRoom, H, Label } from "@/ui/proto";
import { RiskWarning } from "@/modules/jobs/ui/job/RaiseRatings";
import "./capital.css";

export const metadata = { title: "Capital" };

type SP = { cursor?: string };

export default async function Capital({ searchParams }: { searchParams: Promise<SP> }) {
  const actor = await viewer();
  if (!actor) redirect("/enter?to=/capital");
  if (!actor.companyId) return <NeedsCompany actor={actor} place="Capital" />;
  const { cursor } = await searchParams;
  const reads = await readsCapital(actor.personId, actor.companyId);
  const open = await openRaises();
  const fee = fmt(RAISE_FEE.minor, RAISE_FEE.currency);
  const canPost = allowed(actor, "job.post", null).ok;

  const head = (
    <PRoom tone="dark" className="capital-hero grid gap-5 overflow-hidden">
      <span aria-hidden className="capital-glow" />
      <div className="grid gap-3 max-w-[64ch]">
        <Label tone="var(--color-gold-lit)" className="tracking-[0.18em]">Capital</Label>
        <h1 className="font-display font-[800] text-[34px] md:text-[48px] leading-[0.95] tracking-[-0.04em]">Raises, read by checked investors</h1>
        <p className="text-[15px] md:text-[17px] leading-[1.4] text-oink-2">Capital bricks only: money raised against a project or its equity, posted by an accepted raiser. Investors&apos; money never passes through Pantara.</p>
      </div>
      <div className="flex flex-wrap gap-2 text-[13px]">
        <span className="capital-pill"><b className="text-oink">{open}</b> open {open === 1 ? "raise" : "raises"}</span>
        <span className="capital-pill">{fee} flat per raise, paid at posting</span>
        <span className="capital-pill">House: {HOUSE_FREE_RAISES} raises free</span>
      </div>
    </PRoom>
  );

  if (!reads) {
    return (
      <div className="grid gap-8 pt-2 min-w-0">
        {head}
        <section aria-label="Capital is locked" className="capital-locked rounded-[28px] bg-surface p-6 md:p-8 grid gap-5 md:grid-cols-[auto_1fr] items-start">
          <span aria-hidden className="capital-lock"><svg viewBox="0 0 48 48" width="48" height="48"><rect x="9" y="21" width="30" height="21" rx="6" fill="var(--color-gold)" /><path d="M16 21v-5a8 8 0 0 1 16 0v5" fill="none" stroke="var(--color-gold-deep)" strokeWidth="4" strokeLinecap="round" /><circle cx="24" cy="31" r="3" fill="var(--color-gold-deep)" /></svg></span>
          <div className="grid gap-3 min-w-0">
            <h2 className="font-display font-[800] text-[24px] md:text-[28px] leading-[1.05] tracking-[-0.03em]">Capital opens once your company passes the investor check</h2>
            <p className="text-[14px] text-ink-2 max-w-[60ch]">Only checked members read raises, and only an accepted raiser posts one. A person at Pantara reviews the check; it is free.</p>
            <ul className="grid gap-1.5 text-[13.5px] text-ink-2">
              <li><b className="text-ink">Investors:</b> an identity check, then proof for your region: in the UK a signed high-net-worth or sophisticated-investor statement, renewed every 12 months; in the US, accredited status.</li>
              <li><b className="text-ink">Raisers:</b> a verified company, the founder&apos;s identity, and the papers investors read: financials, cap table, pitch.</li>
            </ul>
            <div className="flex flex-wrap gap-2 pt-1">
              <ButtonLink href="/settings#verification" tone="brand">Start the investor check</ButtonLink>
              <ButtonLink href="/help" tone="line">How checks work</ButtonLink>
            </div>
          </div>
        </section>
      </div>
    );
  }

  const [page, fields, all] = await Promise.all([
    market({ capital: true, sort: "rated", cursor, preferCurrency: actor.settings.currency ?? "GBP" }, actor),
    fieldCatalogue(),
    typicalPrices(),
  ]);
  const facts = await cardFacts(page.rows.map((j) => j.id), actor);
  const projects = await wallProjects([...new Set(page.rows.map((j) => facts.steps.get(j.id)?.projectId).filter((x): x is string => !!x))], actor);
  const typical = new Map<string, Typical>();
  for (const key of new Set(page.rows.map((j) => `${j.field_id}:${j.currency}`))) typical.set(key, all.get(key) ?? noTypical(key.split(":")[1]!));
  const solids = new Map(fields.map((f) => [f.id, f.hue_solid]));
  const saver = allowed(actor, "company.act", null).ok ? actor.companyId : null;

  return (
    <div className="grid gap-8 pt-2 min-w-0">
      {head}
      <RiskWarning />
      <section className="grid gap-5 min-w-0" aria-label="Open raises">
        <H level={2} mark="var(--color-gold)" sub="Each card is one raise: the amount, the terms and who is raising. The most recommended by checked investors come first; no raise pays for its place."
          right={canPost ? <ButtonLink href="/studio?new=1" tone="line" size="sm">Raise money in the Studio</ButtonLink> : undefined}>
          {open} open {open === 1 ? "raise" : "raises"}
        </H>
        {page.rows.length === 0
          ? <EmptyState title="No open raises" what="A raise appears here the moment an accepted raiser posts one. Raisers start from the Studio: ask it to raise money for a project and it adds a capital brick." next={canPost ? { label: "Raise money in the Studio", href: "/studio?new=1" } : undefined} />
          : <div className="min-w-0"><MarketWall rows={page.rows} projects={projects} solids={solids} typical={typical} tz={actor.settings ?? DEFAULT_FMT} facts={facts} canSave={saver} /></div>}
        {page.nextCursor && <div className="text-center"><Link href={`/capital?cursor=${page.nextCursor}`} className="inline-flex rounded-full bg-sunk hover:bg-line px-5 py-2.5 text-[14px] font-semibold">Older raises</Link></div>}
      </section>
    </div>
  );
}
