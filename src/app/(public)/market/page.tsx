// The Market, ported from the prototype (legacy/src/app/market/page.tsx): the door with what is open and where, the held work past its
// date, Matched to you, the filter bar, the wall and what is withheld. Public: a stranger reads the same page and is asked to join to act.
import { DEFAULT_FMT } from "@/core/when";
import { typicalPrices, noTypical, type Typical } from "@/modules/prices/queries";
import { viewer } from "@/core/session";
import { allowed } from "@/core/authz";
import { toMinor, CURRENCIES } from "@/core/money";
import { market } from "@/modules/jobs/queries";
import { marketDoor, marketCount, overdueHeld, cardFacts } from "@/modules/jobs/market-queries";
import { fieldCatalogue } from "@/modules/public/queries";
import { mySocieties } from "@/modules/societies/queries";
import { H } from "@/ui/proto";
import { EmptyState } from "@/ui/EmptyState";
import { WhyNot } from "@/ui/WhyNot";
import { MarketDoor } from "@/modules/jobs/ui/market/MarketDoor";
import { OverdueStrip } from "@/modules/jobs/ui/market/OverdueStrip";
import { MarketFilters } from "@/modules/jobs/ui/market/MarketFilters";
import { MarketWall, MarketCard } from "@/modules/jobs/ui/market/MarketWall";
import { SaveSearch } from "@/modules/jobs/ui/market/SaveSearch";
import Link from "next/link";
import { readParams, fieldCode, dayEdge } from "@/core/params";

export const metadata = { title: "Market", description: "Open jobs on Pantara: filter by field, price and deadline, and take one when it fits your record.", openGraph: { title: "Market · Pantara", description: "Open jobs on Pantara: filter by field, price and deadline, and take one when it fits your record.", siteName: "Pantara", type: "website" } }; // P5-7: a shared link previews; the image is app/opengraph-image.tsx

type SP = { q?: string; field?: string; min?: string; max?: string; cur?: string; due?: string; sort?: string; state?: string; pay?: string; cursor?: string; fits?: string; recut?: string; society?: string };

export default async function Market({ searchParams }: { searchParams: Promise<SP> }) {
  const read = await readParams(searchParams);
  const several = (read.field ?? "").split(",").map(fieldCode).filter((f): f is string => !!f);
  const sp = { ...read, field: several.length > 1 ? several.join(",") : fieldCode(read.field), cur: (CURRENCIES as readonly string[]).includes(read.cur ?? "") ? read.cur : undefined }; // an unknown shape of field code or currency is no filter, not a fault
  const actor = await viewer();
  const member = !!actor?.companyId;
  const societyId = sp.society && /^[0-9a-f-]{36}$/.test(sp.society) ? sp.society : undefined;
  const priceMin = sp.min ? toMinor(sp.min) ?? undefined : undefined; const priceMax = sp.max ? toMinor(sp.max) ?? undefined : undefined;
  // a price range is in one currency: the one chosen, else the member's own (Settings), else pounds; amounts never compare across currencies
  const priceCur = sp.cur ?? (priceMin !== undefined || priceMax !== undefined ? actor?.settings.currency ?? "GBP" : undefined);
  const filters = {
    q: sp.q?.slice(0, 120), field: several.length > 1 ? undefined : sp.field?.slice(0, 8), fields: several.length > 1 ? several.slice(0, 12) : undefined, state: sp.state, paymentKind: sp.pay, societyId, priceMin, priceMax, currency: priceCur,
    dueBefore: dayEdge(sp.due, actor?.settings.timezone ?? DEFAULT_FMT.timezone, "end"), fits: sp.fits === "1", recut: sp.recut === "1", // "due by" a day takes in that whole day
  };
  const filtered = !!(sp.q || sp.field || sp.min || sp.max || sp.cur || sp.due || sp.pay || sp.fits || sp.recut || societyId || (sp.state && sp.state !== "open"));
  const showMatched = !!actor?.companyId && !filtered && !sp.cursor;
  const [fields, rooms, page, total, door, overdue, matched, matchedAll] = await Promise.all([
    fieldCatalogue(),
    actor?.companyId ? mySocieties(actor.companyId) : [],
    market({ ...filters, sort: (sp.sort as "newest") ?? "newest", cursor: sp.cursor, preferCurrency: actor?.settings.currency ?? "GBP" }, actor),
    marketCount(filters, actor),
    marketDoor(actor),
    actor?.companyId ? overdueHeld(actor.companyId) : [],
    // Matched to you: open jobs in a field this company has worked in, the soonest due first; not drawn when the list already is that lens
    showMatched ? market({ fits: true, sort: "deadline", limit: 6 }, actor).then((p) => p.rows) : [],
    showMatched ? marketCount({ fits: true }, actor) : 0, // its "All N" counts what the lens opens, demonstration rows and all (core/settled countsFor)
  ]);
  // what the field typically pays, next to the job (SPEC §The market · 5): one figure per field and currency on this page
  // read once for every field and currency, a minute at a time, with no viewer: the same figure typicalPrice(field, null, currency) says (25 F-7)
  const [all, facts] = await Promise.all([typicalPrices(), cardFacts([...new Set([...page.rows, ...matched].map((j) => j.id))], actor)]);
  const typical = new Map<string, Typical>();
  for (const key of new Set([...page.rows, ...matched].map((j) => `${j.field_id}:${j.currency}`))) typical.set(key, all.get(key) ?? noTypical(key.split(":")[1]!));
  const solids = new Map(fields.map((f) => [f.id, f.hue_solid]));
  const qs = (extra: Record<string, string | undefined>) => { const u = new URLSearchParams(); for (const [k, v] of Object.entries({ ...sp, ...extra })) if (v) u.set(k, v); return `/market?${u}`; };
  const tz = actor?.settings ?? DEFAULT_FMT;
  const canAct = allowed(actor, "company.act", null); // a viewer reads: forms give way to the reason
  const shown = page.rows.length;
  // a thin typical price is said once, here, not on every card (design/21 rule 2)
  const thin = [...typical.values()].filter((t) => !t || t.thin).length; const priced = typical.size - thin;
  // a lens alone that finds nothing says what the lens is, not "every filter you set" (only one is set)
  const alone = Object.entries(sp).filter(([k, v]) => v && k !== "cursor").map(([k]) => k);
  const lensEmpty = alone.length === 1 && alone[0] === "recut" ? { title: "Nothing re-cut right now", what: "A job is re-cut when nobody took it and its poster posted it again. None of those is open now." }
    : alone.length === 1 && alone[0] === "fits" ? { title: "Nothing open in your fields", what: "Nothing open is in a field your company has worked in. Add fields in Settings, or look at every open job." }
    : null;
  const saveable = !!actor?.companyId && !!(sp.q || sp.field || sp.min || sp.max || sp.cur || sp.due || sp.pay || (sp.state && sp.state !== "open"));

  return (
    <div className="grid gap-8 pt-2 min-w-0">
      <MarketDoor door={door} signedIn={!!actor} member={member} canPost={allowed(actor, "job.post", null).ok} activeField={sp.field}
        fieldHref={(id) => (sp.field === id ? qs({ field: undefined, cursor: undefined }) : qs({ field: id, cursor: undefined }))}
        readings={[
          { name: "Matched to you", n: door.fits, sub: door.fits === null ? undefined : "in fields you have worked in", href: member ? qs({ fits: "1", cursor: undefined }) : actor ? undefined : "/join?to=/market", tone: "var(--color-verified)", on: sp.fits === "1" },
          { name: "Open now", n: door.open, sub: "nobody has taken them", href: "/market", tone: "var(--color-open)", on: !filtered && (sp.sort ?? "newest") === "newest" },
          { name: "Re-cut", n: door.recut, sub: "posted again after nobody took them", href: qs({ recut: "1", cursor: undefined }), tone: "var(--color-brand)", on: sp.recut === "1" },
          { name: "Nobody has looked", n: door.unlooked, sub: "opened by nobody but the poster", tone: "var(--color-mute)" },
          { name: "Closing soon", n: door.closing, sub: "due within 7 days", href: qs({ sort: "deadline", cursor: undefined }), tone: "var(--color-delivered)", on: sp.sort === "deadline" },
        ]} />

      <OverdueStrip jobs={overdue} />

      {matched.length > 0 && (
        <section className="grid gap-4 min-w-0" aria-label="Matched to you">
          <H right={<Link href={qs({ fits: "1", cursor: undefined })} scroll={false} className="text-[13.5px] font-semibold underline">All {matchedAll}</Link>}
            sub="In a field your company has worked in, the soonest due first.">Matched to you</H>
          <div className="flex gap-4 overflow-x-auto snap-x pb-2 min-w-0 items-start">
            {matched.map((j) => <div key={j.id} className="w-[300px] shrink-0 snap-start"><MarketCard j={j} solids={solids} typical={typical} actor={actor} tz={tz} facts={facts} /></div>)}
          </div>
        </section>
      )}

      <section className="grid gap-5 min-w-0" aria-label="Every job">
        <MarketFilters sp={sp} priceCur={priceCur ?? actor?.settings.currency ?? "GBP"} fields={fields} rooms={rooms} societyId={societyId} member={member} total={total} qs={qs}
          right={saveable ? <SaveSearch sp={sp} currency={priceCur} gate={canAct} /> : undefined} />
        {actor && !canAct.ok && <WhyNot why={canAct.why} className="px-2" />}
        {shown > 0 && thin > 0 && (
          <p className="text-[12.5px] text-ink-3 px-2">{priced === 0 ? "No field here has enough settled jobs for a typical price yet." : "A card with no typical price is in a field with too few settled jobs to say."}</p>
        )}
        {shown === 0 ? (
          <EmptyState title={lensEmpty?.title ?? (filtered ? "Nothing matches" : "No open jobs")}
            what={lensEmpty?.what ?? (filtered ? "Nothing open fits every filter you set. Take one off, or clear them all." : "Jobs appear here the moment somebody posts one.")}
            next={filtered ? { label: lensEmpty ? "See every open job" : "Clear the filters", href: "/market", scroll: false } : actor?.companyId ? { label: "Post the first", href: "/jobs/new" } : actor ? undefined : { label: "Join to post the first", href: "/join?to=/market" }} />
        ) : (
          <MarketWall rows={page.rows} solids={solids} typical={typical} actor={actor} tz={tz} facts={facts} />
        )}
        {page.nextCursor && <div className="text-center"><Link href={qs({ cursor: page.nextCursor })} className="inline-flex rounded-full bg-sunk hover:bg-line px-5 py-2.5 text-[14px] font-semibold">Older jobs</Link></div>}
        {(page.nextCursor || sp.cursor || door.withheld > 0) && (
          <p className="text-[12.5px] text-ink-3 px-2">
            {(page.nextCursor || sp.cursor) && shown > 0 && <>{shown} on this page of {total}. </>}
            {door.withheld > 0 && <>{door.withheld} more open {door.withheld === 1 ? "job sits" : "jobs sit"} {actor ? "inside societies you are not in, or offered directly to another company" : "with members, inside societies or offered directly to one company"}; {door.withheld === 1 ? "its" : "their"} title and price are not shown or counted here.{!actor && <> <Link href="/join?to=/market" className="underline">Join</Link> to read the members&apos; ones.</>}</>}
          </p>
        )}
      </section>
    </div>
  );
}
