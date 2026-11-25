// Saved: the jobs a company kept to come back to, as the market's own cards, and the searches that tell it when something new matches,
// each one tap from its results. A new search is set up on the Market, where its matches show before it is named.
import { EmptyState } from "@/ui/EmptyState";
import { NeedsCompany } from "@/ui/NeedsCompany";
import { fmtDate, fmtDateTime } from "@/core/when";
import Link from "next/link";
import { redirect } from "next/navigation";
import { viewer } from "@/core/session";
import { allowed, sayOnce } from "@/core/authz";
import { searchesOf, viewerPlan } from "@/modules/jobs/queries";
import { savedCards, cardFacts } from "@/modules/jobs/market-queries";
import { fieldCatalogue } from "@/modules/public/queries";
import { ButtonLink, Input, Select } from "@/ui/prim";
import { PRoom, Label, Fig, H, Chip } from "@/ui/proto";
import { MarketCard, hueOf } from "@/modules/jobs/ui/market/MarketCard";
import { typicalPrices } from "@/modules/prices/queries";
import { ActForm } from "@/ui/ActForm";
import { WhyNot } from "@/ui/WhyNot";
import { MARKET_HUE } from "@/modules/jobs/ui/market/MarketNav";
import { unsaveJobAction, deleteSearchAction } from "@/app/_actions/jobs";
import { marketHref } from "@/modules/jobs/search-href";
import { fmt } from "@/core/money";

export const metadata = { title: "Saved" };

type Params = Record<string, string>;
// a price range is read in one currency: the one it was saved with, pounds for a search saved before it kept one (as the Market reads it)
const money = (minor: string, cur: string | undefined) => fmt(minor, cur ?? "GBP"); // £1,250, as every other screen says it (26 Q-32)

/** A saved search in words, one chip per filter. */
const describe = (p: Params, fieldName: (id: string) => string) => [p.q && `“${p.q}”`, p.field && p.field.split(",").map(fieldName).join(" or "), p.state && p.state !== "open" && p.state, p.priceMin && `from ${money(p.priceMin, p.currency)}`, p.priceMax && `up to ${money(p.priceMax, p.currency)}`, !p.priceMin && !p.priceMax && p.currency && `in ${p.currency}`, p.paymentKind && `paid in ${p.paymentKind === "usdc" ? "USDC" : "bank or card"}`, p.dueBefore && `due by ${p.dueBefore}`].filter((x): x is string => !!x);

export default async function Saved() {
  const actor = await viewer();
  if (!actor) redirect("/enter?to=/market/saved");
  if (!actor.companyId) return <NeedsCompany actor={actor} place="Saved" />;
  const [jobs, searches, fields, typical, plan] = await Promise.all([savedCards(actor.companyId, actor), searchesOf(actor.companyId), fieldCatalogue(), typicalPrices(), viewerPlan(actor.companyId).then((p) => p!)]);
  const max = plan.caps.searches; // Free 3 with a daily alert, Operator 20 and House no limit, told at once (Plans p2)
  const facts = await cardFacts(jobs.map((j) => j.id), actor);
  const canAct = allowed(actor, "company.act", null); // a viewer reads: forms give way to the reason
  const gate = sayOnce(canAct); // the viewer reads the reason once on this page
  const fieldName = (id: string) => fields.find((f) => f.id === id)?.name ?? id;

  return (
    <div className="grid gap-8 pt-2 min-w-0">
      <PRoom tone="hue" hue={MARKET_HUE} className="grid gap-6">
        <div className="grid gap-3">
          <Label plain>The Market · Saved</Label>
          <h1 className="font-display font-[800] leading-[0.95] tracking-[-0.04em] text-[34px] md:text-[48px]">What you kept for later</h1>
          <p className="text-[15px] max-w-[60ch]">Jobs you want to come back to, and searches that tell you when something new matches.</p>
        </div>
        <div className="flex gap-10 md:gap-16 flex-wrap">
          <Fig size={40} value={jobs.length} label={jobs.length === 1 ? "job saved" : "jobs saved"} />
          <Fig size={40} value={searches.length} label={searches.length === 1 ? "search watching" : "searches watching"} />
        </div>
        {/* with nothing saved, the empty lists below hand over the next step; one filled button in view (design/21 rule 1) */}
        {jobs.length > 0 && <div><ButtonLink href="/market">Browse the market</ButtonLink></div>}
      </PRoom>
      {!canAct.ok && <WhyNot why={canAct.why} className="px-2" />}

      <section className="grid gap-4 min-w-0" aria-label="Saved jobs">
        <H sub={jobs.length ? "Newest saved first. Remove one when you are done with it." : undefined}>Saved jobs</H>
        {jobs.length === 0 ? (
          <EmptyState title="Nothing saved yet" what="On any open job on the Market, choose Save for later, or keep it in Swipe, and it waits here." next={{ label: "Find a job to save", href: "/market" }} />
        ) : (
          <div className="grid md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-4 items-start">
            {jobs.map((j) => (
              <div key={j.id} className="grid gap-1.5 content-start min-w-0">
                <MarketCard j={j} hue={hueOf(j, new Map([[j.field_id, j.hue_solid]]))} typical={typical.get(`${j.field_id}:${j.currency}`)} facts={facts} tz={actor.settings} canSave={false}
                  action={<ActForm gate={gate()} action={unsaveJobAction} submit="Remove" tone="quiet" follow={false} className="[&>div]:mt-0 [&_button]:w-full"><input type="hidden" name="jobId" value={j.id} /></ActForm>} />
                <span className="text-[12px] text-ink-3 px-1">Saved {fmtDate(j.at, actor.settings)}</span>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="grid gap-4 min-w-0" aria-label="Saved searches">
        <H sub={`${Number.isFinite(max) ? `${searches.length} of ${max}` : searches.length} kept for ${actor.companyName ?? "your company"}, shared by everyone in it${Number.isFinite(max) ? "" : `; ${plan.name} has no limit`}.${searches.length ? ` Each one opens on its results; ${plan.features.instant_alerts ? "you are told at once when a new job matches" : `you are told once a day what newly matches, and Operator tells you at once`}.` : ""}`}>Saved searches</H>
        {searches.length === 0 ? (
          <EmptyState title="No saved searches" what="Set filters on the Market, then choose Save this search beside the count." next={{ label: "Set up a search", href: "/market" }} />
        ) : (
          <ul className="grid gap-2">
            {searches.map((s) => { const p = s.params as Params; return (
              <li key={s.id} className="rounded-[20px] bg-surface px-5 py-4 flex items-center gap-x-4 gap-y-2 flex-wrap min-w-0" style={{ boxShadow: `inset 5px 0 0 ${MARKET_HUE.solid}` }}>
                <div className="grid gap-1.5 min-w-0 basis-full sm:basis-0 sm:flex-1">
                  <Link href={marketHref(p)} className="font-display font-[800] text-[18px] tracking-[-0.02em] hover:underline">{s.name}</Link>
                  <div className="flex gap-1.5 flex-wrap">{(describe(p, fieldName).length ? describe(p, fieldName) : ["every open job"]).map((d) => <Chip key={d} className="!min-h-7 !text-[12px]">{d}</Chip>)}</div>
                </div>
                <div className="grid text-right ml-auto">
                  <span className="font-display font-[800] text-[22px] leading-none">{(s.last_seen_count ?? 0) >= 100 ? "100+" : s.last_seen_count ?? 0}</span>{/* a run reads at most 100 */}
                  <span className="text-[12px] text-ink-3">matching{s.last_run_at && <> · checked {fmtDateTime(s.last_run_at, actor.settings)}</>}</span>
                </div>
                <ActForm gate={gate()} action={deleteSearchAction} submit="Delete" tone="line" follow={false} className="[&>div]:mt-0"><input type="hidden" name="searchId" value={s.id} /></ActForm>
              </li>
            ); })}
          </ul>
        )}
        <details className="group rounded-[20px] border border-line">
          <summary className="list-none [&::-webkit-details-marker]:hidden cursor-pointer flex items-center justify-between gap-3 px-5 h-12 text-[14px] font-semibold">
            <span>Start a new search <span className="font-normal text-ink-3">· see its matches, then name it</span></span><span aria-hidden className="transition-transform group-open:rotate-180">▾</span>
          </summary>
          <form method="get" action="/market" className="grid sm:grid-cols-2 md:grid-cols-3 gap-2 px-5 pb-5 items-end">
            <Input name="q" maxLength={120} placeholder="Words" aria-label="Words" />
            <Select name="field" defaultValue="" aria-label="Field"><option value="">Any field</option>{fields.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}</Select>
            {plan.features.more_filters && <Select name="pay" defaultValue="" aria-label="Pays in"><option value="">Pays in anything</option><option value="fiat">Bank or card</option><option value="usdc">USDC</option></Select>}
            <Input name="min" inputMode="decimal" placeholder="Price from" aria-label="Price from" />
            <Input name="max" inputMode="decimal" placeholder="Price up to" aria-label="Price up to" />
            <button type="submit" className="rounded-full bg-brand-deep text-oink hover:bg-brand-deep2 px-5 h-11 text-[14px] font-semibold">Show the matches</button>
          </form>
        </details>
      </section>
    </div>
  );
}
