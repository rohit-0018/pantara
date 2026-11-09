import Link from "next/link";
import Form from "next/form";
import { viewer } from "@/core/session";
import { STATE_LABEL } from "@/modules/jobs/schema";
import { search } from "@/modules/search/queries";
import { noteAppearances } from "@/core/views";
import { hitDetails } from "@/modules/search/find-queries";
import { fieldCatalogue } from "@/modules/public/queries";
import { mySocieties } from "@/modules/societies/queries";
import { PLACE_GROUPS, filterPlaces } from "@/modules/search/ui/places";
import { Places } from "@/modules/search/ui/PlacesList";
import { Hits } from "@/modules/search/ui/Hits";
import { Label, Chip } from "@/ui/proto";
import { Icon } from "@/ui/icons";
import { Input, Select } from "@/ui/prim";
import { EmptyState } from "@/ui/EmptyState";
import "@/modules/search/ui/search.css";
import { readParams, fieldCode, date, uuid } from "@/core/params";

export const metadata = { title: "Search" };

const KINDS = ["companies", "jobs", "societies", "messages", "posts"] as const;
const KIND_NAME: Record<(typeof KINDS)[number], string> = { companies: "Companies", jobs: "Jobs", societies: "Societies", posts: "The Wire", messages: "My messages" };
type SP = { q?: string; kind?: string; field?: string; since?: string; state?: string; society?: string };

const href = (sp: SP, over: Partial<SP>) => { const u = new URLSearchParams(); for (const [k, v] of Object.entries({ ...sp, ...over })) if (v) u.set(k, v); const s = u.toString(); return s ? `/search?${s}` : "/search"; };

export default async function Search({ searchParams }: { searchParams: Promise<SP> }) {
  const read = await readParams(searchParams);
  const sp = { ...read, field: fieldCode(read.field), society: uuid(read.society) };
  const actor = await viewer();
  const [fields, rooms] = await Promise.all([fieldCatalogue(), actor?.companyId ? mySocieties(actor.companyId) : []]);
  const kind = (KINDS as readonly string[]).includes(sp.kind ?? "") ? (sp.kind as (typeof KINDS)[number]) : undefined;
  const r = sp.q ? await search(sp.q, actor, { kinds: kind ? [kind] : undefined, field: sp.field, since: date(sp.since), state: sp.state, societyId: sp.society }) : null;
  if (r) void noteAppearances(r.companies.map((c) => c.id), actor);
  const d = r && r.total > 0 ? await hitDetails(r, actor) : null;
  const places = sp.q ? filterPlaces(sp.q) : PLACE_GROUPS;
  const narrowed = !!(sp.field || sp.since || sp.state || sp.society);
  return (
    <div className="grid gap-8 pt-2">
      <header className="search-hero room-grain grid gap-4">
        <span className="inline-flex items-center gap-2.5">
          <span aria-hidden className="w-6 h-6 rounded-[7px] grid place-items-center bg-ink text-paper"><Icon name="all" size={14} /></span>
          <Label className="tracking-[0.16em]">Search</Label>
        </span>
        <h1 className="font-display font-[800] text-[32px] md:text-[44px] leading-[0.95] tracking-[-0.04em]">Everywhere you can get to</h1>
        <p className="lead text-ink-2 max-w-[60ch]">Every place, grouped by what you came to do. Type to find companies, jobs, rooms and your messages.</p>
        <Form action="/search" scroll={false} className="grid gap-3">
          <div className="flex items-center gap-2 search-box rounded-full bg-surface pl-5 pr-2 h-16 focus-within:ring-2 focus-within:ring-brand">
            <svg aria-hidden width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="text-ink-3 shrink-0"><circle cx="11" cy="11" r="6.5" /><path d="m16 16 4.5 4.5" strokeLinecap="round" /></svg>
            <input name="q" defaultValue={sp.q ?? ""} placeholder="A place, a company, a job, a word" maxLength={120} aria-label="Search" autoFocus style={{ outline: "none" }} /* the box around it carries the focus ring */ className="flex-1 min-w-0 bg-transparent outline-none text-[18px] md:text-[20px] text-ink placeholder:text-ink-3" />
            <button className="rounded-full bg-ink text-paper px-5 h-12 text-[14px] font-semibold shrink-0" type="submit">Search</button>
          </div>
          {kind && <input type="hidden" name="kind" value={kind} />}
          <details open={narrowed}>
            <summary className="cursor-pointer inline-flex items-center min-h-8 px-3.5 rounded-full bg-sunk text-[13px] font-semibold text-ink-2">Narrow it</summary>
            <div className="mt-2 grid sm:grid-cols-2 md:grid-cols-4 gap-2 items-end">
              <Select name="field" defaultValue={sp.field ?? ""} aria-label="Field"><option value="">Any field</option>{fields.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}</Select>
              <Input name="since" type="date" defaultValue={sp.since ?? ""} aria-label="Since" />
              <Select name="state" defaultValue={sp.state ?? ""} aria-label="Job state"><option value="">Any state</option>{["open", "accepted", "delivered", "confirmed", "paid"].map((s) => <option key={s} value={s}>{STATE_LABEL[s]}</option>)}</Select>
              {rooms.length > 0 && <Select name="society" defaultValue={sp.society ?? ""} aria-label="Inside a society"><option value="">Everywhere</option>{rooms.map((s) => <option key={s.id} value={s.id}>only inside {s.name}</option>)}</Select>}
            </div>
          </details>
        </Form>
        {sp.q && (
          <nav aria-label="Kind" className="flex gap-2 flex-wrap items-center">
            <Chip href={href(sp, { kind: undefined })} active={!kind} count={!kind && r ? r.total : undefined}>Everything</Chip>
            {KINDS.map((k) => <Chip key={k} href={href(sp, { kind: k })} active={kind === k} count={r && (!kind || kind === k) ? r[k].length : undefined}>{KIND_NAME[k]}</Chip>)}
            {narrowed && <Link href={href({ q: sp.q, kind: sp.kind }, {})} scroll={false} className="underline text-[12.5px] text-ink-2">Clear filters</Link>}
          </nav>
        )}
      </header>

      {r?.scope === "not-member" ? <EmptyState title="Not a society you are in" what="“Only inside” searches a society you belong to; you are not in that one, so nothing was searched. Choose Everywhere, or one of your societies." next={{ label: "Search everywhere", href: href(sp, { society: undefined }), scroll: false }} />
        : r && (r.total === 0
        ? <EmptyState title="Nothing matches" what={`No company, job, society or message you may see matches “${sp.q}”${sp.society ? " inside that society" : ""}. Fewer words find more.`} />
        : d && <Hits r={r} d={d} />)}

      {(!sp.q || places.length > 0) && (
        <section aria-label="Places" className="grid gap-4">
          {sp.q && <h2 className="font-display font-[800] text-[18px] tracking-[-0.03em] flex items-center gap-2"><span aria-hidden className="sec-mark" />Places that match</h2>}
          <Places groups={places} />
        </section>
      )}
    </div>
  );
}
