import { fmtDate, DEFAULT_FMT } from "@/core/when";
import Link from "next/link";
import { viewer } from "@/core/session";
import { allowed, sayOnce } from "@/core/authz";
import { companies } from "@/modules/directory/queries";
import { fieldCatalogue } from "@/modules/public/queries";
import { Room, Display, Lead, Card, Pill, Input, Select, DemoMark, ButtonLink } from "@/ui/prim";
import { ActForm } from "@/ui/ActForm";
import { EmptyState } from "@/ui/EmptyState";
import { shortlistAction } from "@/app/_actions/directory";

export const metadata = { title: "Companies" };

type SP = { q?: string; field?: string; location?: string; size?: string; score?: string; available?: string; recent?: string; sort?: string; demo?: string };

export default async function Directory({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const actor = await viewer();
  const [rows, fields] = await Promise.all([
    companies({ q: sp.q?.slice(0, 80), field: sp.field?.slice(0, 8), location: sp.location?.slice(0, 80), size: sp.size, scoreMin: sp.score ? Number(sp.score) : undefined, available: sp.available === "1", demo: sp.demo === "1", deliveredWithinDays: sp.recent ? Number(sp.recent) : undefined, sort: (sp.sort as "deliveries") ?? "deliveries" }, actor?.companyId ?? null, actor),
    fieldCatalogue(),
  ]);
  const hue = Object.fromEntries(fields.map((f) => [f.id, f]));
  const filtered = Object.values(sp).some(Boolean);
  const tz = actor?.settings ?? DEFAULT_FMT;
  const canAct = allowed(actor, "company.act", null);
  const gate = sayOnce(canAct); // the viewer reads the reason once on this page
  return (
    <div className="grid gap-6 pt-2">
      <Room>
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div><Display>Companies</Display><Lead className="mt-2">Every company that chose to be listed. Each result shows what the company delivered. Order comes from the record and cannot be bought.</Lead></div>
          {actor?.companyId && <ButtonLink href="/directory/shortlist" tone="quiet">My shortlist</ButtonLink>}
        </div>
        <form method="get" className="mt-4 grid md:grid-cols-[2fr_1fr_1fr_1fr_1fr_1fr_auto] gap-2 items-end">
          <Input name="q" defaultValue={sp.q ?? ""} placeholder="Name, trade or what they do" maxLength={80} aria-label="Search" />
          <Select name="field" defaultValue={sp.field ?? ""} aria-label="Field"><option value="">Any field</option>{fields.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}</Select>
          <Input name="location" defaultValue={sp.location ?? ""} placeholder="Location" aria-label="Location" />
          <Select name="size" defaultValue={sp.size ?? ""} aria-label="Size"><option value="">Any size</option>{["1", "2-10", "11-50", "51-200", "201+"].map((s) => <option key={s}>{s}</option>)}</Select>
          <Select name="score" defaultValue={sp.score ?? ""} aria-label="Score at least"><option value="">Any score</option>{[20, 40, 60, 80].map((s) => <option key={s} value={s}>score ≥ {s}</option>)}</Select>
          <Select name="sort" defaultValue={sp.sort ?? "deliveries"} aria-label="Sort"><option value="deliveries">Most delivered</option><option value="score">Highest score</option><option value="recent">Finished most recently</option><option value="name">Name</option></Select>
          <button className="rounded-full bg-ink text-paper px-5 py-2.5 text-[13px] font-semibold" type="submit">Find</button>
          <div className="md:col-span-7 flex gap-3 flex-wrap text-[12.5px] items-center">
            <label className="flex gap-1 items-center"><input type="checkbox" name="available" value="1" defaultChecked={sp.available === "1"} /> available now</label>
            <label className="flex gap-1 items-center"><input type="checkbox" name="recent" value="90" defaultChecked={!!sp.recent} /> delivered in the last 90 days</label>
            {filtered && <Link href="/directory" className="underline">Clear</Link>}
            {/* demo rows stay out of the directory unless asked (SPEC §Platform · 2): one link shows them, marked */}
            <Link href={sp.demo === "1" ? "/directory" : "/directory?demo=1"} className="underline ml-3">{sp.demo === "1" ? "Hide demo companies" : "Show demo companies"}</Link>
          </div>
        </form>
      </Room>
      {rows.length === 0 ? (
        <EmptyState title={filtered ? "No company matches" : "No companies listed yet"} what={filtered ? "Loosen a filter." : "The directory fills as companies join and choose to be listed."} next={{ label: "Be the first", href: "/join" }} />
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-3">
          {rows.map((c) => (
            <Card key={c.id} className="h-full flex flex-col">
              <Link href={`/record/${c.handle}`} className="font-display font-[800] text-[18px] tracking-[-0.02em] hover:underline">{c.name}{c.demo && <DemoMark />}</Link>
              <div className="text-[12.5px] text-ink-3">@{c.handle}{c.trade && ` · ${c.trade}`}{c.location && ` · ${c.location}`}{c.size && ` · ${c.size}`}</div>
              {c.headline && <p className="text-[13px] text-ink-2 mt-1 line-clamp-2">{c.headline}</p>}
              <div className="mt-2 text-[13px]"><b>{c.deliveries}</b> delivered{c.last_delivered && <>, last {fmtDate(c.last_delivered, tz)}</>} · {c.score === null ? "score kept private" : `score ${c.score}`}{c.mutuals > 0 && <> · {c.mutuals} compan{c.mutuals === 1 ? "y" : "ies"} you have both worked with</>}{c.available && <Pill className="ml-1">available</Pill>}</div>
              <div className="mt-2 flex gap-1 flex-wrap">{c.fields.map((id) => hue[id] && <Pill key={id} hue={{ room: hue[id].hue_room, deep: hue[id].hue_deep }}>{hue[id].name}</Pill>)}{c.wanted.length > 0 && <span className="text-[12px] text-ink-3 self-center">wants to be found for {c.wanted.map((id) => hue[id]?.name ?? id).join(", ")}</span>}</div>
              {actor?.companyId && actor.companyId !== c.id && (
                <div className="mt-auto pt-3 flex gap-2 flex-wrap items-center text-[12.5px]">
                  <ActForm gate={gate()} action={shortlistAction} submit="Shortlist" tone="line" follow={false}><input type="hidden" name="companyId" value={c.id} /></ActForm>
                  <Link className="underline" href={`/with/${c.handle}`}>shared page</Link>
                  <Link className="underline" href={`/inbox?with=${c.handle}`}>write</Link>
                </div>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
