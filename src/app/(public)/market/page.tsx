import { fmtDate, DEFAULT_FMT } from "@/core/when";
import Link from "next/link";
import { typicalPrice } from "@/modules/prices/queries";
import { viewer } from "@/core/session";
import { allowed } from "@/core/authz";
import { fmt, toMinor } from "@/core/money";
import { market } from "@/modules/jobs/queries";
import { fieldCatalogue } from "@/modules/public/queries";
import { mySocieties } from "@/modules/societies/queries";
import { STATE_LABEL } from "@/modules/jobs/schema";
import { Room, Display, Lead, Card, Pill, Input, Select, Mono, DemoMark, ButtonLink, Field } from "@/ui/prim";
import { EmptyState } from "@/ui/EmptyState";
import { JobControls } from "@/modules/jobs/ui/JobControls";
import { ActForm } from "@/ui/ActForm";
import { WhyNot } from "@/ui/WhyNot";
import { saveSearchAction } from "@/app/_actions/jobs";

export const metadata = { title: "Market" };

type SP = { q?: string; field?: string; min?: string; max?: string; due?: string; sort?: string; state?: string; pay?: string; cursor?: string; fits?: string; recut?: string; society?: string };

export default async function Market({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const actor = await viewer();
  const societyId = sp.society && /^[0-9a-f-]{36}$/.test(sp.society) ? sp.society : undefined;
  const [fields, rooms, page] = await Promise.all([
    fieldCatalogue(),
    actor?.companyId ? mySocieties(actor.companyId) : [],
    market({
      q: sp.q?.slice(0, 120), field: sp.field?.slice(0, 8), state: sp.state, paymentKind: sp.pay, societyId,
      priceMin: sp.min ? toMinor(sp.min) ?? undefined : undefined, priceMax: sp.max ? toMinor(sp.max) ?? undefined : undefined,
      dueBefore: sp.due ? new Date(sp.due) : undefined, sort: (sp.sort as "newest") ?? "newest", cursor: sp.cursor, fits: sp.fits === "1", recut: sp.recut === "1",
    }, actor),
  ]);
  // what the field typically pays, next to the job (SPEC §The market · 5): one figure per field and currency on this page
  const typical = new Map<string, Awaited<ReturnType<typeof typicalPrice>>>();
  for (const key of new Set(page.rows.map((j) => `${j.field_id}:${j.currency}`))) { const [f, c] = key.split(":"); typical.set(key, await typicalPrice(f!, null, c)); }
  const filtered = !!(sp.q || sp.field || sp.min || sp.max || sp.due || sp.pay || sp.fits || sp.recut || societyId || (sp.state && sp.state !== "open"));
  const qs = (extra: Record<string, string | undefined>) => { const u = new URLSearchParams(); for (const [k, v] of Object.entries({ ...sp, ...extra })) if (v) u.set(k, v); return `/market?${u}`; };
  const tz = actor?.settings ?? DEFAULT_FMT;
  const canAct = allowed(actor, "company.act", null); // a viewer reads: forms give way to the reason
  return (
    <div className="grid gap-6 pt-2">
      <Room>
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div><Display>The Market</Display><Lead className="mt-2">{actor ? "Every open job you may see. Accept one and it is yours to deliver by its deadline; or post your own." : "Name your price and your date. Anyone can read these; join to act."}</Lead></div>
          {actor?.companyId && <div className="flex gap-2"><ButtonLink href="/market/saved" tone="quiet">Saved</ButtonLink><ButtonLink href="/jobs/new">Post a job</ButtonLink></div>}
        </div>
        <form method="get" className="mt-5 grid md:grid-cols-[2fr_1fr_1fr_1fr_1fr_1fr_auto] gap-2 items-end">
          <Input name="q" defaultValue={sp.q ?? ""} placeholder="Words in the title or description" maxLength={120} aria-label="Search" />
          <Select name="field" defaultValue={sp.field ?? ""} aria-label="Field"><option value="">Any field</option>{fields.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}</Select>
          {rooms.length > 0 && <Select name="society" defaultValue={societyId ?? ""} aria-label="Society"><option value="">Any society</option>{rooms.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}</Select>}
          <Input name="min" defaultValue={sp.min ?? ""} placeholder="Min price" inputMode="decimal" aria-label="Minimum price" />
          <Input name="max" defaultValue={sp.max ?? ""} placeholder="Max price" inputMode="decimal" aria-label="Maximum price" />
          <Input name="due" type="date" defaultValue={sp.due ?? ""} aria-label="Due before" />
          <Select name="sort" defaultValue={sp.sort ?? "newest"} aria-label="Sort"><option value="newest">Newest</option><option value="oldest">Open longest</option><option value="price_desc">Price, high first</option><option value="price_asc">Price, low first</option><option value="deadline">Deadline, soonest</option></Select>
          <button className="rounded-full bg-ink text-paper px-5 py-2.5 text-[13px] font-semibold" type="submit">Apply</button>
          <div className="md:col-span-7 flex gap-2 flex-wrap text-[12.5px] items-center">
            {/* Figure 9 lenses: one tap each, over the same query */}
            <span className="text-ink-3">Lenses:</span>
            {([["All open", {}, !filtered && (sp.sort ?? "newest") === "newest"], ["Closing soon", { sort: "deadline" }, sp.sort === "deadline"], ["Newly posted", { sort: "newest" }, sp.sort === "newest"], ...(actor?.companyId ? [["Fits my record", { fits: "1" }, sp.fits === "1"] as const] : []), ["Highest paid", { sort: "price_desc" }, sp.sort === "price_desc"], ["Re-cut", { recut: "1" }, sp.recut === "1"]] as const).map(([label, extra, on]) => (
              <Link key={label} href={label === "All open" ? "/market" : qs({ ...extra, cursor: undefined })} className={`rounded-full px-3 py-1 ${on ? "bg-line" : "bg-sunk"}`}>{label}</Link>
            ))}
            <span className="text-ink-3 ml-3">State:</span>{["open", "accepted", "delivered", "confirmed", "paid", "disputed"].map((s) => <Link key={s} href={qs({ state: s, cursor: undefined })} className={`rounded-full px-3 py-1 ${(sp.state ?? "open") === s ? "bg-line" : "bg-sunk"}`}>{STATE_LABEL[s]}</Link>)}
            <span className="text-ink-3 ml-3">Pays in:</span>{[["", "any"], ["fiat", "bank/card"], ["usdc", "USDC"]].map(([v, l]) => <Link key={v} href={qs({ pay: v || undefined, cursor: undefined })} className={`rounded-full px-3 py-1 ${(sp.pay ?? "") === v ? "bg-line" : "bg-sunk"}`}>{l}</Link>)}
            {(filtered || sp.sort || sp.fits || sp.state || sp.pay) && <Link href="/market" className="underline ml-3">Clear</Link>}
          </div>
        </form>
      </Room>
      {actor?.companyId && !!(sp.q || sp.field || sp.min || sp.max || sp.due || sp.pay || (sp.state && sp.state !== "open")) && (
        <Room tone="soft">
          <ActForm gate={canAct} action={saveSearchAction} submit="Save this search" tone="line" follow={false} className="flex gap-2 items-end flex-wrap">
            <Field label="Name this search"><Input name="name" required maxLength={80} placeholder="e.g. Audits under 5k" /></Field>
            {sp.q && <input type="hidden" name="q" value={sp.q} />}{sp.field && <input type="hidden" name="field" value={sp.field} />}{sp.state && <input type="hidden" name="state" value={sp.state} />}{sp.pay && <input type="hidden" name="paymentKind" value={sp.pay} />}{sp.due && <input type="hidden" name="dueBefore" value={sp.due} />}
            {sp.min && toMinor(sp.min) !== null && <input type="hidden" name="priceMin" value={toMinor(sp.min)!.toString()} />}{sp.max && toMinor(sp.max) !== null && <input type="hidden" name="priceMax" value={toMinor(sp.max)!.toString()} />}
            <span className="text-[12.5px] text-ink-3 pb-3">You are told when something new matches. Words, field, prices, due date, payment and state are saved; a lens or a society is not.</span>
          </ActForm>
        </Room>
      )}
      {actor && !canAct.ok && <WhyNot why={canAct.why} className="px-2" />}
      {page.rows.length === 0 ? (
        <EmptyState title={filtered ? "Nothing matches" : "No open jobs"} what={filtered ? "Loosen a filter or clear them all." : "Jobs appear here the moment somebody posts one. Nothing on this page is generated."} next={actor?.companyId ? { label: "Post the first", href: "/jobs/new" } : actor ? undefined : { label: "Join to post the first", href: "/join?to=/market" }} />
      ) : (
        <div className="grid gap-3">
          {page.rows.map((j) => (
            <Card key={j.id} className="grid md:grid-cols-[1fr_auto] gap-4 items-start">
              <div className="min-w-0">
                <div className="text-[12px] text-ink-3"><Mono>{j.code}</Mono> · <Pill hue={{ room: j.hue_room, deep: j.hue_deep }}>{j.field_name}</Pill>{j.state !== "open" && <Pill className="ml-1">{STATE_LABEL[j.state]}</Pill>}{j.demo && <DemoMark />}</div>
                <Link href={`/jobs/${j.code}`} className="block font-display font-[800] text-[20px] tracking-[-0.02em] mt-1 hover:underline">{j.title}</Link>
                {j.description && <p className="text-[13px] text-ink-2 mt-1 line-clamp-2">{j.description}</p>}
                <div className="text-[12.5px] text-ink-3 mt-2">by <Link className="underline" href={`/record/${j.poster_handle}`}>{j.poster_name}</Link>{j.poster_score !== null && <> · score {j.poster_score}</>}{j.posted_at && <> · posted {fmtDate(j.posted_at, tz)}</>}</div>
              </div>
              <div className="text-right">
                <div className="font-display font-[800] text-[24px] tracking-[-0.03em]">{fmt(j.price, j.currency)}</div>
                <div className="text-[11.5px] text-ink-3">{(() => { const t = typical.get(`${j.field_id}:${j.currency}`); return !t || t.thin ? `typical price: too few settled jobs to say (${t?.n ?? 0} so far)` : `typical price ${fmt(t.p50!, t.currency)} (from ${t.n})`; })()}</div>
                <div className="text-[12px] text-ink-3">{j.deadline ? `due ${fmtDate(j.deadline, tz)}` : "no deadline"}</div>
                <div className="mt-2 flex gap-2 justify-end"><ButtonLink href={`/jobs/${j.code}`} tone="line">Open</ButtonLink><JobControls quiet job={{ ...j, holder_company_id: j.holder_company_id, company_id: j.poster_company_id }} actor={actor} compact /></div>
              </div>
            </Card>
          ))}
          {page.nextCursor && <div className="text-center"><Link href={qs({ cursor: page.nextCursor })} className="underline text-[13px]">Older jobs</Link></div>}
        </div>
      )}
    </div>
  );
}
