// Saved: the jobs a company kept to come back to, drawn as the Market's grid draws them (user 2026-11-28: "in saved and shortlist we can
// show the same design as our grid design ... just show title and stats, browse the market, below show the cards, very simple"), then
// the searches that tell it when something new matches, each one tap from its results. An open job's bookmark takes it off the list as
// it does on the Market; a job that is no longer open has Remove under it. Above the jobs, the Work page's pills filter them here and
// nowhere else (user 2026-11-28: "just give me normal filters like the img ... it's enough for saved"): state, field and order; at the
// row's end one more pill holds the saved searches (the one place they are kept: "if it's a feature keep it, but make it better"), each
// its name, its matches and what it looks for in labelled parts, opening its results on the Market, where they are made; its x deletes it.
import { EmptyState } from "@/ui/EmptyState";
import { NeedsCompany } from "@/ui/NeedsCompany";
import { fmtDate, fmtDateTime, type Fmt } from "@/core/when";
import Link from "next/link";
import { redirect } from "next/navigation";
import { viewer } from "@/core/session";
import { allowed, sayOnce } from "@/core/authz";
import { searchesOf, viewerPlan } from "@/modules/jobs/queries";
import { savedCards } from "@/modules/jobs/market-queries";
import { fieldCatalogue } from "@/modules/public/queries";
import { Icon } from "@/ui/icons";
import { ActForm } from "@/ui/ActForm";
import { WhyNot } from "@/ui/WhyNot";
import { unsaveJobAction, deleteSearchAction } from "@/app/_actions/jobs";
import { marketHref } from "@/modules/jobs/search-href";
import { fmt } from "@/core/money";
import { postContext } from "@/app/(public)/market/_feed";
import { JobPost, type PostRow } from "@/modules/jobs/ui/market/JobPost";
import { STATE_LABEL } from "@/modules/jobs/schema";
import { MenuRow } from "@/modules/jobs/ui/market/MenuRow";
import { Picker, Opt } from "@/modules/jobs/ui/work/Chips";

export const metadata = { title: "Saved" };

type Params = Record<string, string>;
// a price range is read in one currency: the one it was saved with, pounds for a search saved before it kept one (as the Market reads it)
const money = (minor: string, cur: string | undefined) => fmt(minor, cur ?? "GBP"); // £1,250, as every other screen says it (26 Q-32)

// Delete on a search's row: a quiet round x at its end, as the Market card's bookmark is drawn (JobPost SAVE)
const DELETE = "shrink-0 pt-1.5 pr-1 [&>div]:mt-0 [&>div]:flex-nowrap [&_button]:!bg-transparent [&_button]:!w-8 [&_button]:!h-8 [&_button]:!min-h-0 [&_button]:!p-0 [&_button]:!justify-center [&_button]:!text-ink-3 hover:[&_button]:!text-ink hover:[&_button]:!bg-sunk";

type Find = { state?: "open" | "closed"; field?: string; order?: "due" | "posted" };
const STATES = [[undefined, "Everything"], ["open", "Still open"], ["closed", "No longer open"]] as const;
const ORDERS = [[undefined, "Saved last"], ["due", "Soonest due"], ["posted", "Posted last"]] as const;
/** The page with these filters on; one left out is off. */
const savedHref = (f: Find) => { const u = new URLSearchParams(Object.entries(f).filter((e): e is [string, string] => !!e[1])).toString(); return u ? `/market/saved?${u}` : "/market/saved"; };

/** A saved search as what it looks for: one labelled part per filter ("Field" Design, "Price" up to £2,000), each said in full. */
const describe = (p: Params, fieldName: (id: string) => string, tz: Fmt): [string, string][] => {
  const price = p.priceMin && p.priceMax ? `${money(p.priceMin, p.currency)} to ${money(p.priceMax, p.currency)}` : p.priceMin ? `from ${money(p.priceMin, p.currency)}` : p.priceMax ? `up to ${money(p.priceMax, p.currency)}` : "";
  const parts: [string, string | false | undefined][] = [
    ["Words", p.q && `“${p.q}”`], ["Field", p.field && p.field.split(",").map(fieldName).join(" or ")], ["State", p.state && p.state !== "open" && (STATE_LABEL[p.state] ?? p.state)],
    ["Price", price], ["Currency", !price && p.currency], ["Paid in", p.paymentKind && (p.paymentKind === "usdc" ? "USDC" : "bank or card")],
    ["Due by", p.dueBefore && (/^\d{4}-\d{2}-\d{2}$/.test(p.dueBefore) ? fmtDate(new Date(`${p.dueBefore}T12:00:00Z`), tz) : p.dueBefore)],
  ];
  return parts.filter((x): x is [string, string] => !!x[1]);
};

export default async function Saved({ searchParams }: { searchParams: Promise<{ state?: string | string[]; field?: string | string[]; order?: string | string[] }> }) {
  const actor = await viewer();
  if (!actor) redirect("/enter?to=/market/saved");
  if (!actor.companyId) return <NeedsCompany actor={actor} place="Saved" />;
  const sp = await searchParams;
  const find: Find = { state: sp.state === "open" || sp.state === "closed" ? sp.state : undefined, field: typeof sp.field === "string" && sp.field ? sp.field.slice(0, 12) : undefined,
    order: sp.order === "due" || sp.order === "posted" ? sp.order : undefined };
  const narrowed = !!(find.state || find.field);
  const [jobs, found, searches, fields, plan] = await Promise.all([savedCards(actor.companyId, actor), narrowed || find.order ? savedCards(actor.companyId, actor, find) : null,
    searchesOf(actor.companyId), fieldCatalogue(), viewerPlan(actor.companyId).then((p) => p!)]);
  const rows = (found ?? jobs) as unknown as PostRow[]; // the saved rows carry what the grid card draws (market-queries savedCards); the figures count them all
  const ctx = await postContext(rows, actor);
  const max = plan.caps.searches; // Free 3 with a daily alert, Operator 20 and House no limit, told at once (Plans p2)
  const canAct = allowed(actor, "company.act", null); // a viewer reads: forms give way to the reason
  const gate = sayOnce(canAct); // the viewer reads the reason once on this page
  const fieldName = (id: string) => fields.find((f) => f.id === id)?.name ?? id;

  const stillOpen = jobs.filter((j) => j.state === "open").length;
  // each pill counts the saved jobs under the other filter that is on, as the Work page's do
  const inState = (s: Find["state"]) => jobs.filter((j) => !s || (s === "open") === (j.state === "open"));
  const stateCount = (s: Find["state"]) => inState(s).filter((j) => !find.field || j.field_id === find.field).length;
  const savedFields = [...new Map(jobs.map((j) => [j.field_id, { id: j.field_id, name: j.field_name, hue: j.hue_solid }])).values()].sort((a, b) => a.name.localeCompare(b.name));
  const fieldCount = (id?: string) => inState(find.state).filter((j) => !id || j.field_id === id).length;
  const stateName = STATES.find(([v]) => v === find.state)?.[1] ?? "Everything";
  const orderName = ORDERS.find(([v]) => v === find.order)?.[1] ?? "Saved last";
  const matching = searches.reduce((n, s) => n + Math.min(100, s.last_seen_count ?? 0), 0);
  // the head as Societies draws its own (user 2026-11-28: "put saved like this, stats like this, just title no description, button on
  // right top"): the name, the button at its right, the counts as one hairline strip, each a door
  const figs = [
    { href: "#saved-jobs", figure: jobs.length, label: jobs.length === 1 ? "job saved" : "jobs saved" },
    { href: "#saved-jobs", figure: stillOpen, label: "still open" },
    { href: "#saved-jobs", figure: searches.length, label: searches.length === 1 ? "search watching" : "searches watching" },
    { href: "#saved-jobs", figure: matching, label: matching === 1 ? "job matching them" : "jobs matching them" },
  ];

  return (
    <div className="grid gap-8 pt-2 min-w-0">
      <header className="grid gap-5">
        <div className="flex items-end justify-between gap-x-6 gap-y-3 flex-wrap">
          <h1 className="font-display font-[800] text-[28px] md:text-[32px] tracking-[-0.035em] leading-none">Saved</h1>
          <Link href="/market" className="btn-depth inline-flex items-center gap-1.5 h-10 px-5 rounded-full bg-brand text-[#1b1420] text-[14px] font-semibold whitespace-nowrap hover:bg-brand-lo focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink">Browse the market</Link>
        </div>
        <ul className="grid grid-cols-2 lg:grid-cols-4 gap-px rounded-[18px] overflow-hidden bg-line shadow-[0_0_0_1px_var(--color-line)]">
          {figs.map((x) => (
            <li key={x.label} className="bg-surface min-w-0">
              <a href={x.href} className="grid gap-1 px-4 md:px-5 py-4 h-full transition-colors hover:bg-[color:var(--tint-brand)] motion-reduce:transition-none">
                <b className="font-display font-[800] text-[26px] leading-none tracking-[-0.03em] tabular-nums">{x.figure.toLocaleString("en-GB")}</b>
                <span className="text-[13px] text-ink-2">{x.label}</span>
              </a>
            </li>
          ))}
        </ul>
      </header>
      {!canAct.ok && <WhyNot why={canAct.why} className="px-2" />}

        <section id="saved-jobs" className="grid gap-4 min-w-0 scroll-mt-6" aria-labelledby="saved-jobs-h">
          <h2 id="saved-jobs-h" className="font-display font-[800] text-[22px] md:text-[26px] tracking-[-0.03em] leading-none">Saved jobs ({rows.length})</h2>
          {/* the Work page's pills: the choice on the pill with its count, the rest in the panel under it; every option a real URL */}
          <MenuRow className="relative flex gap-2 flex-wrap items-center min-w-0">
            {jobs.length > 0 && <>
              <Picker label={<span className="inline-flex items-center gap-2"><span>{stateName}</span><span className="text-[12px] tabular-nums text-ink-2">{stateCount(find.state)}</span></span>}>
                {STATES.map(([v, l]) => <Opt key={l} href={savedHref({ ...find, state: v })} on={find.state === v} count={stateCount(v)}>{l}</Opt>)}
              </Picker>
              <Picker label={<span className="inline-flex items-center gap-2">{find.field && <span aria-hidden className="w-[3px] h-[12px] rounded-[2px]" style={{ background: savedFields.find((f) => f.id === find.field)?.hue }} />}<span>{find.field ? fieldName(find.field) : "Every field"}</span><span className="text-[12px] tabular-nums text-ink-2">{fieldCount(find.field)}</span></span>}>
                <Opt href={savedHref({ ...find, field: undefined })} on={!find.field} count={fieldCount()}>Every field</Opt>
                {savedFields.map((f) => <Opt key={f.id} href={savedHref({ ...find, field: f.id })} on={find.field === f.id} count={fieldCount(f.id)} hue={f.hue}>{f.name}</Opt>)}
              </Picker>
              <Picker label={orderName}>
                {ORDERS.map(([v, l]) => <Opt key={l} href={savedHref({ ...find, order: v })} on={find.order === v}>{l}</Opt>)}
              </Picker>
              {narrowed && <Link href={savedHref({ order: find.order })} scroll={false} className="underline text-[12.5px] font-semibold text-ink-2 px-1">Clear filters</Link>}
            </>}
            {/* the saved searches, kept at the row's end: each opens its results on the Market (how alerts come is said when one is saved) */}
            <span className="ml-auto">
              <Picker right wide label={<span className="inline-flex items-center gap-2"><Icon name="search" size={15} /><span>Saved searches</span><span className="text-[12px] tabular-nums text-ink-2">{Number.isFinite(max) ? `${searches.length} of ${max}` : searches.length}</span></span>}>
                {searches.length === 0
                  ? <p className="px-2.5 py-2 text-[12.5px] leading-[1.5] text-ink-2">None yet. Set filters on the Market, then press Save this search beside the count. It tells you when a new job matches.</p>
                  : searches.map((s) => { const p = s.params as Params; const n = s.last_seen_count ?? 0; const said = describe(p, fieldName, actor.settings); return (
                    <div key={s.id} className="flex items-start gap-1 min-w-0 rounded-[10px] hover:bg-[color:var(--tint-brand)]">
                      <Link href={marketHref(p)} className="flex-1 min-w-0 grid gap-1.5 py-2.5 pl-2.5 pr-1 rounded-[10px]">
                        <span className="flex items-baseline gap-2 min-w-0">
                          <span className="flex-1 min-w-0 break-words text-[13.5px] font-semibold leading-snug text-ink">{s.name}</span>
                          {/* a run reads at most 100 */}
                          <span className="shrink-0 text-[12px] font-semibold tabular-nums text-ink-2" title={s.last_run_at ? `Checked ${fmtDateTime(s.last_run_at, actor.settings)}` : undefined}>{n >= 100 ? "100+" : n} matching</span>
                        </span>
                        <span className="flex flex-wrap gap-1">
                          {(said.length ? said : [["Looks for", "every open job"] as [string, string]]).map(([k, v]) => (
                            <span key={k} className="inline-flex items-baseline gap-1 rounded-full bg-sunk px-2 py-[3px] text-[11.5px] leading-tight max-w-full"><span className="text-ink-3">{k}</span><span className="font-semibold text-ink break-words min-w-0">{v}</span></span>
                          ))}
                        </span>
                      </Link>
                      <ActForm silent gate={gate()} action={deleteSearchAction} submit={`Delete ${s.name}`} label={<Icon name="x" size={14} />} tone="quiet" follow={false} className={DELETE}><input type="hidden" name="searchId" value={s.id} /></ActForm>
                    </div>
                  ); })}
              </Picker>
            </span>
          </MenuRow>
          {jobs.length === 0 ? (
            <EmptyState title="Nothing saved yet" what="On any open job on the Market, press its bookmark, or keep it in Swipe, and it waits here." next={{ label: "Find a job to save", href: "/market" }} />
          ) : rows.length === 0 ? (
            <EmptyState title="Nothing saved matches" what="Take a filter off to see the rest of what you saved." next={{ label: "Clear filters", href: savedHref({ order: find.order }) }} />
          ) : (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3 items-stretch min-w-0">
              {rows.map((j) => (
                <div key={j.id} className="grid gap-2 content-start min-w-0">
                  <JobPost compact lock={ctx.locks.get(j.id)} j={j} solids={ctx.solids} typical={ctx.typical.get(`${j.field_id}:${j.currency}`)} facts={ctx.facts} tz={ctx.tz} canSave={!!ctx.saver && ctx.saver !== j.company_id} now={ctx.now} />
                  {(j.state !== "open" || ctx.saver === j.company_id) && <ActForm gate={gate()} action={unsaveJobAction} submit="Remove" tone="quiet" follow={false} className="[&>div]:mt-0 [&_button]:w-full"><input type="hidden" name="jobId" value={j.id} /></ActForm>}
                </div>
              ))}
            </div>
          )}
        </section>
    </div>
  );
}
