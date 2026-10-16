// The Market, ported from the prototype (legacy/src/app/market/page.tsx): the door with what is open and where, the held work past its
// date, the filter row, Matched to you, the wall and what is withheld. Public: a stranger reads the same page and is asked to join to act.
import { DEFAULT_FMT } from "@/core/when";
import { typicalPrice } from "@/modules/prices/queries";
import { viewer } from "@/core/session";
import { allowed } from "@/core/authz";
import { toMinor } from "@/core/money";
import { market } from "@/modules/jobs/queries";
import { marketDoor, marketCount, overdueHeld } from "@/modules/jobs/market-queries";
import { fieldCatalogue } from "@/modules/public/queries";
import { mySocieties } from "@/modules/societies/queries";
import { Input, Field } from "@/ui/prim";
import { H, PRoom } from "@/ui/proto";
import { EmptyState } from "@/ui/EmptyState";
import { ActForm } from "@/ui/ActForm";
import { WhyNot } from "@/ui/WhyNot";
import { saveSearchAction } from "@/app/_actions/jobs";
import { MarketDoor } from "@/modules/jobs/ui/market/MarketDoor";
import { OverdueStrip } from "@/modules/jobs/ui/market/OverdueStrip";
import { MarketFilters } from "@/modules/jobs/ui/market/MarketFilters";
import { MarketWall, MarketCard } from "@/modules/jobs/ui/market/MarketWall";
import Link from "next/link";

export const metadata = { title: "Market" };

type SP = { q?: string; field?: string; min?: string; max?: string; due?: string; sort?: string; state?: string; pay?: string; cursor?: string; fits?: string; recut?: string; society?: string };

export default async function Market({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const actor = await viewer();
  const member = !!actor?.companyId;
  const societyId = sp.society && /^[0-9a-f-]{36}$/.test(sp.society) ? sp.society : undefined;
  const filters = {
    q: sp.q?.slice(0, 120), field: sp.field?.slice(0, 8), state: sp.state, paymentKind: sp.pay, societyId,
    priceMin: sp.min ? toMinor(sp.min) ?? undefined : undefined, priceMax: sp.max ? toMinor(sp.max) ?? undefined : undefined,
    dueBefore: sp.due ? new Date(sp.due) : undefined, fits: sp.fits === "1", recut: sp.recut === "1",
  };
  const filtered = !!(sp.q || sp.field || sp.min || sp.max || sp.due || sp.pay || sp.fits || sp.recut || societyId || (sp.state && sp.state !== "open"));
  const [fields, rooms, page, total, door, overdue, matched] = await Promise.all([
    fieldCatalogue(),
    actor?.companyId ? mySocieties(actor.companyId) : [],
    market({ ...filters, sort: (sp.sort as "newest") ?? "newest", cursor: sp.cursor }, actor),
    marketCount(filters, actor),
    marketDoor(actor),
    actor?.companyId ? overdueHeld(actor.companyId) : [],
    // Matched to you: open jobs in a field this company has worked in, the soonest due first; not drawn when the list already is that lens
    actor?.companyId && !filtered && !sp.cursor ? market({ fits: true, sort: "deadline", limit: 6 }, actor).then((p) => p.rows) : [],
  ]);
  // what the field typically pays, next to the job (SPEC §The market · 5): one figure per field and currency on this page
  const typical = new Map<string, Awaited<ReturnType<typeof typicalPrice>>>();
  for (const key of new Set([...page.rows, ...matched].map((j) => `${j.field_id}:${j.currency}`))) { const [f, c] = key.split(":"); typical.set(key, await typicalPrice(f!, null, c)); }
  const solids = new Map(fields.map((f) => [f.id, f.hue_solid]));
  const qs = (extra: Record<string, string | undefined>) => { const u = new URLSearchParams(); for (const [k, v] of Object.entries({ ...sp, ...extra })) if (v) u.set(k, v); return `/market?${u}`; };
  const tz = actor?.settings ?? DEFAULT_FMT;
  const canAct = allowed(actor, "company.act", null); // a viewer reads: forms give way to the reason
  const shown = page.rows.length;
  const alsoMatched = matched.filter((m) => page.rows.some((r) => r.id === m.id)).length;

  return (
    <div className="grid gap-8 pt-2 min-w-0">
      <MarketDoor door={door} signedIn={!!actor} member={member} activeField={sp.field}
        fieldHref={(id) => (sp.field === id ? qs({ field: undefined, cursor: undefined }) : qs({ field: id, cursor: undefined }))}
        readings={[
          { name: "Matched to you", n: door.fits, sub: door.fits === null ? undefined : "in fields you have worked in", href: member ? qs({ fits: "1", cursor: undefined }) : actor ? undefined : "/join?to=/market", tone: "var(--color-verified)", on: sp.fits === "1" },
          { name: "Open now", n: door.open, sub: "nobody has taken them", href: "/market", tone: "var(--color-open)", on: !filtered && (sp.sort ?? "newest") === "newest" },
          { name: "Re-cut", n: door.recut, sub: "posted again after nobody took them", href: qs({ recut: "1", cursor: undefined }), tone: "var(--color-brand)", on: sp.recut === "1" },
          { name: "Nobody has looked", n: door.unlooked, sub: "opened by nobody but the poster", tone: "var(--color-mute)" },
          { name: "Closing soon", n: door.closing, sub: "due within 7 days", href: qs({ sort: "deadline", cursor: undefined }), tone: "var(--color-delivered)", on: sp.sort === "deadline" },
        ]} />

      <OverdueStrip jobs={overdue} />

      <MarketFilters sp={sp} fields={fields} rooms={rooms} societyId={societyId} member={member} filtered={filtered} qs={qs} total={total} />

      {actor?.companyId && !!(sp.q || sp.field || sp.min || sp.max || sp.due || sp.pay || (sp.state && sp.state !== "open")) && (
        <PRoom tone="soft" className="!py-6">
          <ActForm gate={canAct} action={saveSearchAction} submit="Save this search" tone="line" follow={false} className="flex gap-2 items-end flex-wrap">
            <Field label="Name this search"><Input name="name" required maxLength={80} placeholder="e.g. Audits under 5k" /></Field>
            {sp.q && <input type="hidden" name="q" value={sp.q} />}{sp.field && <input type="hidden" name="field" value={sp.field} />}{sp.state && <input type="hidden" name="state" value={sp.state} />}{sp.pay && <input type="hidden" name="paymentKind" value={sp.pay} />}{sp.due && <input type="hidden" name="dueBefore" value={sp.due} />}
            {sp.min && toMinor(sp.min) !== null && <input type="hidden" name="priceMin" value={toMinor(sp.min)!.toString()} />}{sp.max && toMinor(sp.max) !== null && <input type="hidden" name="priceMax" value={toMinor(sp.max)!.toString()} />}
            <span className="text-[12.5px] pb-3">You are told when something new matches. Words, field, prices, due date, payment and state are saved; a lens or a society is not.</span>
          </ActForm>
        </PRoom>
      )}
      {actor && !canAct.ok && <WhyNot why={canAct.why} className="px-2" />}

      {matched.length > 0 && (
        <section className="grid gap-3 min-w-0" aria-label="Matched to you">
          <H right={<Link href={qs({ fits: "1", cursor: undefined })} className="text-[13px] font-semibold underline">All {door.fits}</Link>}
            sub="Open jobs in a field your company has worked in, the soonest due first.">Matched to you</H>
          <div className="flex gap-4 overflow-x-auto snap-x pb-2 min-w-0">
            {matched.map((j) => <div key={j.id} className="w-[290px] shrink-0 snap-start"><MarketCard j={j} solids={solids} typical={typical} actor={actor} tz={tz} /></div>)}
          </div>
        </section>
      )}

      <section className="grid gap-4 min-w-0">
        <H sub={[
          page.nextCursor || sp.cursor ? `${shown} on this page` : null,
          alsoMatched > 0 ? `${alsoMatched} of them ${alsoMatched === 1 ? "is" : "are"} also in Matched to you above` : null,
        ].filter(Boolean).join(" · ") || undefined}>{total} {total === 1 ? "job" : "jobs"}</H>
        {shown === 0 ? (
          <EmptyState title={filtered ? "Nothing matches" : "No open jobs"} what={filtered ? "Loosen a filter or clear them all." : "Jobs appear here the moment somebody posts one. Nothing on this page is generated."} next={actor?.companyId ? { label: "Post the first", href: "/jobs/new" } : actor ? undefined : { label: "Join to post the first", href: "/join?to=/market" }} />
        ) : (
          <MarketWall rows={page.rows} solids={solids} typical={typical} actor={actor} tz={tz} />
        )}
        {page.nextCursor && <div className="text-center"><Link href={qs({ cursor: page.nextCursor })} className="inline-flex rounded-full bg-sunk px-5 py-2.5 text-[13px] font-semibold">Older jobs</Link></div>}
        <p className="text-[12.5px] text-ink-3">
          {shown > 0 && <>Showing {shown} of {total}{page.nextCursor ? "; the rest are on the next pages" : ""}. </>}
          {door.withheld > 0
            ? <>{door.withheld} more open {door.withheld === 1 ? "job is" : "jobs are"} not yours to read: {actor ? "they sit inside societies you are not in" : "they are for members or for societies"}, so neither {door.withheld === 1 ? "its" : "their"} title nor {door.withheld === 1 ? "its" : "their"} price is shown or counted above.{!actor && <> <Link href="/join?to=/market" className="underline">Join</Link> to read the members&apos; ones.</>}</>
            : <>Nothing open is withheld from you by this page.</>}
        </p>
      </section>
    </div>
  );
}
