// The Market, ported from the prototype (legacy/src/app/market/page.tsx and market/[lens]): the door with one button, what is open and
// where, the held work past its date, the settled tape, the one filter row, Matched to you with why, Browse | Swipe, the wall with its
// projects and what is withheld. A reading (?fits, ?recut, ?quiet, ?soon) opens as its own view. Public: a stranger reads the same page.
import { DEFAULT_FMT, fmtDate } from "@/core/when";
import { fxRates } from "@/core/fx";
import { typicalPrices, noTypical, type Typical } from "@/modules/prices/queries";
import { viewer } from "@/core/session";
import { allowed } from "@/core/authz";
import { toMinor, fmt, CURRENCIES } from "@/core/money";
import { market, viewerPlan } from "@/modules/jobs/queries";
import { marketDoor, marketCount, marketFieldCounts, overdueHeld, cardFacts, wallProjects, matchReasons, recutTaken, settledTape } from "@/modules/jobs/market-queries";
import { fieldCatalogue } from "@/modules/public/queries";
import { mySocieties } from "@/modules/societies/queries";
import { H, compact } from "@/ui/proto";
import { ButtonLink } from "@/ui/prim";
import { Shelf, ShelfArrows } from "@/ui/Shelf";
import { EmptyState } from "@/ui/EmptyState";
import { WhyNot } from "@/ui/WhyNot";
import { MarketDoor, type Reading } from "@/modules/jobs/ui/market/MarketDoor";
import { LensHead } from "@/modules/jobs/ui/market/LensHead";
import { OverdueStrip } from "@/modules/jobs/ui/market/OverdueStrip";
import { SettledTape } from "@/modules/jobs/ui/market/SettledTape";
import { MarketFilters } from "@/modules/jobs/ui/market/MarketFilters";
import { MarketWall } from "@/modules/jobs/ui/market/MarketWall";
import { MarketCard, hueOf } from "@/modules/jobs/ui/market/MarketCard";
import { MarketSwipe } from "@/modules/jobs/ui/market/MarketSwipe";
import { SaveSearch } from "@/modules/jobs/ui/market/SaveSearch";
import { briefOf, lensWords } from "@/modules/jobs/ui/market/words";
import Link from "next/link";
import { readParams, fieldCode, dayEdge } from "@/core/params";
import { NightRoom } from "@/ui/NightRoom";

export const metadata = { title: "Market", description: "Open jobs on Pantara: filter by field, price and deadline, and take one when it fits your record.", openGraph: { title: "Market · Pantara", description: "Open jobs on Pantara: filter by field, price and deadline, and take one when it fits your record.", siteName: "Pantara", type: "website" } }; // P5-7: a shared link previews; the image is app/opengraph-image.tsx

type SP = { q?: string; field?: string; min?: string; max?: string; cur?: string; due?: string; sort?: string; state?: string; pay?: string; cursor?: string; fits?: string; recut?: string; quiet?: string; soon?: string; shape?: string; society?: string; score?: string; ontime?: string; newp?: string };
const SCORES = ["40", "60", "80"];
// the poster's score, payment terms, society, posters who pay on time and new posters are Operator and House filters (Plans p2 "Market filters")
const MORE = ["pay", "society", "score", "ontime", "newp"] as const;
const SHAPE = ["project", "solo", "ready"] as const;

export default async function Market({ searchParams }: { searchParams: Promise<SP> }) {
  const actor = await viewer();
  const more = !!(await viewerPlan(actor?.companyId))?.features.more_filters;
  const asked = await readParams(searchParams);
  const read = more ? asked : Object.fromEntries(Object.entries(asked).filter(([k]) => !(MORE as readonly string[]).includes(k))) as SP;
  const several = (read.field ?? "").split(",").map(fieldCode).filter((f): f is string => !!f);
  const sp = { ...read, field: several.length > 1 ? several.join(",") : fieldCode(read.field), cur: (CURRENCIES as readonly string[]).includes(read.cur ?? "") ? read.cur : undefined, shape: (SHAPE as readonly string[]).includes(read.shape ?? "") ? read.shape : undefined, score: SCORES.includes(read.score ?? "") ? read.score : undefined, ontime: read.ontime === "1" ? "1" : undefined, newp: read.newp === "1" ? "1" : undefined }; // an unknown code, currency or shape is no filter, not a fault
  const member = !!actor?.companyId;
  const societyId = sp.society && /^[0-9a-f-]{36}$/.test(sp.society) ? sp.society : undefined;
  const priceMin = sp.min ? toMinor(sp.min) ?? undefined : undefined; const priceMax = sp.max ? toMinor(sp.max) ?? undefined : undefined;
  // a price range is in one currency: the one chosen, else the member's own (Settings), else pounds; amounts never compare across currencies
  const priceCur = sp.cur ?? (priceMin !== undefined || priceMax !== undefined ? actor?.settings.currency ?? "GBP" : undefined);
  const lensOn = sp.fits === "1" && member ? "fits" : sp.recut === "1" ? "recut" : sp.quiet === "1" ? "quiet" : sp.soon === "1" ? "soon" : null;
  const filters = {
    q: sp.q?.slice(0, 120), field: several.length > 1 ? undefined : sp.field?.slice(0, 8), fields: several.length > 1 ? several.slice(0, 12) : undefined, state: sp.state, paymentKind: sp.pay, societyId, priceMin, priceMax, currency: priceCur,
    dueBefore: dayEdge(sp.due, actor?.settings.timezone ?? DEFAULT_FMT.timezone, "end"), fits: sp.fits === "1", recut: sp.recut === "1", quiet: sp.quiet === "1", soon: sp.soon === "1", shape: sp.shape as (typeof SHAPE)[number] | undefined, // "due by" a day takes in that whole day
    posterScore: sp.score ? Number(sp.score) : undefined, paysOnTime: sp.ontime === "1", newPosters: sp.newp === "1",
  };
  const filtered = !!(sp.q || sp.field || sp.min || sp.max || sp.cur || sp.due || sp.pay || sp.shape || sp.score || sp.ontime || sp.newp || lensOn || societyId || (sp.state && sp.state !== "open"));
  const showMatched = !!actor?.companyId && !filtered && !sp.cursor;
  const { field: _f, fields: _fs, ...unfielded } = filters;
  const [fields, rooms, page, total, door, overdue, matched, fieldCounts, taken, matchedAll] = await Promise.all([
    fieldCatalogue(),
    actor?.companyId ? mySocieties(actor.companyId) : [],
    market({ ...filters, sort: (sp.sort as "newest") ?? (lensOn === "soon" ? "deadline" : "newest"), cursor: sp.cursor, preferCurrency: actor?.settings.currency ?? "GBP" }, actor),
    marketCount(filters, actor),
    marketDoor(actor),
    actor?.companyId ? overdueHeld(actor.companyId) : [],
    // Matched to you: open jobs in a field this company has worked in, the soonest due first; not drawn when the list already is that lens
    showMatched ? market({ fits: true, sort: "deadline", limit: 8 }, actor).then((p) => p.rows) : [],
    marketFieldCounts(unfielded, actor),
    lensOn === "recut" ? recutTaken(filters, actor) : [],
    showMatched ? marketCount({ fits: true }, actor) : 0, // its "All N" counts what the lens opens, demonstration rows and all (core/settled countsFor)
  ]);
  const ids = [...new Set([...page.rows, ...matched].map((j) => j.id))];
  const [all, facts, tape, why, rates] = await Promise.all([typicalPrices(), cardFacts(ids, actor), lensOn ? [] : settledTape(actor), actor?.companyId ? matchReasons(matched, actor.companyId) : new Map<string, string[]>(), fxRates()]);
  // every project the wall's jobs belong to, each drawn with its own steps under it (MarketWall), on every page of the list
  const projects = await wallProjects([...new Set(page.rows.map((j) => facts.steps.get(j.id)?.projectId).filter((x): x is string => !!x))], actor);
  // what the field typically pays, next to the job (SPEC §The market · 5): read once for every field and currency, a minute at a time (25 F-7)
  const typical = new Map<string, Typical>();
  for (const key of new Set([...page.rows, ...matched].map((j) => `${j.field_id}:${j.currency}`))) typical.set(key, all.get(key) ?? noTypical(key.split(":")[1]!));
  const solids = new Map(fields.map((f) => [f.id, f.hue_solid]));
  const qs = (extra: Record<string, string | undefined>) => { const u = new URLSearchParams(); for (const [k, v] of Object.entries({ ...sp, ...extra })) if (v) u.set(k, v); const s = u.toString(); return s ? `/market?${s}` : "/market"; };
  const tz = actor?.settings ?? DEFAULT_FMT;
  const canAct = allowed(actor, "company.act", null); // a viewer reads: forms give way to the reason
  const saver = actor?.companyId && canAct.ok ? actor.companyId : null;
  const shown = page.rows.length;
  const lensless = { fits: undefined, recut: undefined, quiet: undefined, soon: undefined, cursor: undefined };
  const readings: Reading[] = [
    { id: "fits", name: "Matched to you", n: door.fits, sub: door.fits === null ? undefined : "in fields you have worked in", href: member ? qs({ ...lensless, fits: "1" }) : actor ? undefined : "/join?to=/market", tone: "var(--color-ink)", on: lensOn === "fits" },
    { id: "open", name: "Open now", n: door.open, sub: "nobody has taken them", href: "/market", tone: "var(--color-open)", on: !filtered && (sp.sort ?? "newest") === "newest" },
    { id: "recut", name: "Re-cut", n: door.recut, sub: "posted again after nobody took them", href: qs({ ...lensless, recut: "1" }), tone: "var(--color-disputed)", on: lensOn === "recut" },
    { id: "quiet", name: "Nobody has looked", n: door.unlooked, sub: "opened by nobody but the poster", href: qs({ ...lensless, quiet: "1" }), tone: "var(--color-ink)", on: lensOn === "quiet" },
    { id: "soon", name: "Closing soon", n: door.closing, sub: "due within 7 days", href: qs({ ...lensless, soon: "1" }), tone: "var(--color-delivered)", on: lensOn === "soon" },
  ];
  const lens = readings.find((r) => r.id === lensOn);
  const words = lensOn ? lensWords(lensOn, total, taken[0] ? fmt(taken[0].off, taken[0].currency) : null) : null;
  const demoShown = page.rows.filter((j) => j.demo).length;
  const sub = [
    projects.length ? `${projects.length === 1 ? "A project's steps" : `The steps of ${projects.length} projects`} grouped under ${projects.length === 1 ? "it" : "each"}, first` : null,
    door.withheld > 0 ? `${door.withheld} more open ${door.withheld === 1 ? "sits" : "sit"} inside rooms you are not in or ${door.withheld === 1 ? "was" : "were"} offered to one company; not shown or counted here` : null,
    demoShown > 0 ? `${demoShown} demonstration ${demoShown === 1 ? "row" : "rows"} shown, not counted` : null,
  ].filter(Boolean).join(" · ");
  const committed = new Map<string, bigint>(); for (const j of page.rows) if (j.state === "open") committed.set(j.currency, (committed.get(j.currency) ?? 0n) + j.price);
  const [lead] = [...committed].sort((a, z) => (z[1] > a[1] ? 1 : -1));
  const saveable = !!actor?.companyId && !!(sp.q || sp.field || sp.min || sp.max || sp.cur || sp.due || sp.pay || (sp.state && sp.state !== "open"));
  const swipe = page.rows.filter((j) => j.state === "open").map((j) => ({ id: j.id, code: j.code, title: j.title, field: j.field_id, fieldName: j.field_name, hue: hueOf(j, solids), price: fmt(j.price, j.currency), due: j.deadline ? `due ${fmtDate(j.deadline, tz)}` : null, poster: j.poster_name, posterFace: j.poster_face, brief: briefOf(j.title, j.description, j.demo), saved: facts.saved.has(j.id) }));

  return (
    // the night room (hamilton/uiexperiment): the whole viewport goes dark while the Market is open, rail and bar included
    <div className="grid gap-8 pt-2 min-w-0">
      <NightRoom />
      {/* the page walks in (design/11 motion): the door first, then the bar, then each section; travel only, nothing hidden at rest */}
      <div className="arrive grid min-w-0">
      {lens && words ? (
        <LensHead readings={readings} lens={lens} figure={words.figure} label={words.label} fact={words.fact}
          fields={fields.filter((f) => (fieldCounts.get(f.id) ?? 0) > 0).map((f) => ({ id: f.id, name: f.name, n: fieldCounts.get(f.id)!, hue: { solid: f.hue_solid, room: f.hue_room, deep: f.hue_deep }, on: sp.field === f.id || several.includes(f.id), href: qs({ field: sp.field === f.id ? undefined : f.id, cursor: undefined }) }))} />
      ) : (
        <MarketDoor door={door} currency={actor?.settings.currency ?? "GBP"} rates={rates} signedIn={!!actor} member={member} canPost={allowed(actor, "job.post", null).ok} activeField={sp.field} readings={readings} q={sp.q}
          fieldHref={(id) => (sp.field === id ? qs({ field: undefined, cursor: undefined }) : qs({ field: id, cursor: undefined }))} />
      )}
      </div>

      <OverdueStrip jobs={overdue} />

      {/* the bar keeps to the top of the screen while the list scrolls under it: what is on never leaves sight (2026-10-28 recut).
          Only past 640px: on a phone the wrapped bar would stand a third of the screen tall, so there it scrolls with the page. */}
      <div className="arrive sm:sticky top-0 z-40 -my-2 py-2" style={{ background: "var(--color-paper)", "--delay": "60ms" } as React.CSSProperties}>
        <MarketFilters dueSaid={sp.due && /^\d{4}-\d{2}-\d{2}$/.test(sp.due) ? fmtDate(new Date(`${sp.due}T12:00:00Z`), actor?.settings ?? DEFAULT_FMT) : undefined} sp={lensOn === "soon" && !sp.sort ? { ...sp, sort: "deadline" } : sp} priceCur={priceCur ?? actor?.settings.currency ?? "GBP"} fields={fields} rooms={rooms} societyId={societyId} member={member} more={more} total={total} qs={qs} fieldCounts={fieldCounts}
          right={saveable ? <SaveSearch sp={sp} currency={priceCur} gate={canAct} /> : undefined} />
      </div>

      {matched.length > 0 && (
        <section className="arrive grid gap-4 min-w-0" style={{ "--delay": "90ms" } as React.CSSProperties} aria-label="Matched to you">
          <H right={<span className="flex items-center gap-3"><Link href={qs({ ...lensless, fits: "1" })} scroll={false} className="text-[13.5px] font-semibold underline">All {matchedAll}</Link>{matched.length > 3 && <ShelfArrows target="matched" label="Matched to you" />}</span>}
            sub="Open in a field your company has worked in, the soonest due first. Under each, what on your record it fits.">Matched to you</H>
          <Shelf id="matched">
            {matched.map((j) => (
              <div key={j.id} className="mk-cardwrap grid gap-2 content-start min-w-0">
                <MarketCard j={j} hue={hueOf(j, solids)} typical={typical.get(`${j.field_id}:${j.currency}`)} facts={facts} tz={tz} canSave={!!saver && saver !== j.company_id} />
                {(why.get(j.id) ?? []).length > 0 && <span className="flex gap-1.5 items-baseline text-[11.5px] font-semibold px-1" style={{ color: "var(--color-verified-deep)" }}><span aria-hidden>✓</span><span>{why.get(j.id)!.join(" · ")}</span></span>}
              </div>
            ))}
          </Shelf>
        </section>
      )}

      <section className="grid gap-5 min-w-0" aria-label="Every job">
        <H className="arrive" level={2} sub={sub || undefined} right={member ? <span className="flex gap-2">{allowed(actor, "job.post", null).ok && <ButtonLink href="/jobs/new" tone="line" size="sm">Post a job</ButtonLink>}<ButtonLink href="/market/saved" tone="line" size="sm">Saved</ButtonLink></span> : undefined}>
          {total} {total === 1 ? "job" : "jobs"}
        </H>
        {actor && !canAct.ok && <WhyNot why={canAct.why} className="px-2" />}
        {shown === 0 ? (
          <EmptyState title={lens ? `Nothing ${lens.name.toLowerCase()} right now` : filtered ? "Nothing matches" : "No open jobs"}
            what={lens ? "Nothing open fits this reading right now. It fills as jobs are posted and move." : filtered ? "Nothing open fits every filter you set. Take one off, or clear them all." : "Jobs appear here the moment somebody posts one."}
            next={filtered ? { label: lens ? "See every open job" : "Clear the filters", href: "/market", scroll: false } : actor?.companyId ? { label: "Post the first", href: "/jobs/new" } : actor ? undefined : { label: "Join to post the first", href: "/join?to=/market" }} />
        ) : (
          <>
            {swipe.length > 1 && <MarketSwipe cards={swipe} canSave={!!saver} />}
            <div data-market-wall className="min-w-0"><MarketWall rows={page.rows} projects={projects} solids={solids} typical={typical} tz={tz} facts={facts} canSave={saver} /></div>
          </>
        )}
        {page.nextCursor && <div className="text-center"><Link href={qs({ cursor: page.nextCursor })} className="inline-flex rounded-full bg-sunk hover:bg-line px-5 py-2.5 text-[14px] font-semibold">Older jobs</Link></div>}
        {shown > 0 && <p className="text-[12.5px] text-ink-3 px-2">{(page.nextCursor || sp.cursor) ? `${shown} on this page of ${total}.` : `Showing all ${total}.`}{!actor && door.withheld > 0 && <> <Link href="/join?to=/market" className="underline">Join</Link> to read the members&apos; ones.</>}</p>}
        {lens && lead && (
          <div className="rounded-[20px] bg-sunk px-5 py-4 flex justify-between gap-4 items-center flex-wrap">
            <span className="text-[13px] text-ink-2 max-w-[56ch]">{(() => { const c = compact(lead[1], lead[0], false, true); return `${c.symbol}${c.figure}${c.unit}`; })()} is what the open ones on this page pay, posted and not yet taken.</span>
            <ButtonLink href="/prices" tone="line" size="sm">What a field pays</ButtonLink>
          </div>
        )}
      </section>

      {/* what settled lately, under the list: proof the market pays, kept out of the way of finding work (2026-10-28 recut) */}
      {tape.length > 0 && (
        <section className="arrive grid gap-3 min-w-0" style={{ "--delay": "180ms" } as React.CSSProperties} aria-label="Settled most recently">
          <H level={3} sub="Jobs both sides ticked, newest first. Each price is what was really paid.">Settled most recently</H>
          <SettledTape rows={tape} typical={all} />
        </section>
      )}
    </div>
  );
}
