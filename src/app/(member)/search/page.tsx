import Link from "next/link";
import { viewer } from "@/core/session";
import { STATE_LABEL } from "@/modules/jobs/schema";
import { search } from "@/modules/search/queries";
import { fieldCatalogue } from "@/modules/public/queries";
import { mySocieties } from "@/modules/societies/queries";
import { Room, Display, Lead, Card, Meta, Input, Select } from "@/ui/prim";
import { EmptyState } from "@/ui/EmptyState";

export const metadata = { title: "Search" };

const KINDS = ["companies", "jobs", "societies", "messages", "posts"] as const;
type SP = { q?: string; kind?: string; field?: string; since?: string; state?: string; society?: string };

export default async function Search({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const actor = await viewer();
  const [fields, rooms] = await Promise.all([fieldCatalogue(), actor?.companyId ? mySocieties(actor.companyId) : []]);
  const r = sp.q ? await search(sp.q, actor, { kinds: (KINDS as readonly string[]).includes(sp.kind ?? "") ? [sp.kind as (typeof KINDS)[number]] : undefined, field: sp.field, since: sp.since ? new Date(sp.since) : undefined, state: sp.state, societyId: sp.society }) : null;
  const groups = r ? [["Companies", r.companies], ["Jobs", r.jobs], ["Societies", r.societies], ["The Wire", r.posts], ["Your messages", r.messages]] as const : [];
  return (
    <div className="grid gap-5 pt-2 max-w-[860px]">
      <Room>
        <Display>Search</Display>
        <Lead className="mt-2">Companies, jobs, societies, the Wire and your own messages, from one box. You only ever see what you may see.</Lead>
        <form method="get" className="mt-4 grid md:grid-cols-[2fr_1fr_1fr_1fr_1fr_auto] gap-2 items-end">
          <Input name="q" defaultValue={sp.q ?? ""} placeholder="Words" maxLength={120} aria-label="Search" autoFocus />
          <Select name="kind" defaultValue={sp.kind ?? ""} aria-label="Kind"><option value="">Everything</option><option value="companies">Companies</option><option value="jobs">Jobs</option><option value="societies">Societies</option><option value="posts">The Wire</option><option value="messages">My messages</option></Select>
          <Select name="field" defaultValue={sp.field ?? ""} aria-label="Field"><option value="">Any field</option>{fields.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}</Select>
          <Input name="since" type="date" defaultValue={sp.since ?? ""} aria-label="Since" />
          <Select name="state" defaultValue={sp.state ?? ""} aria-label="Job state"><option value="">Any state</option>{["open", "accepted", "delivered", "confirmed", "paid"].map((s) => <option key={s} value={s}>{STATE_LABEL[s]}</option>)}</Select>
          <button className="rounded-full bg-ink text-paper px-5 py-2.5 text-[13px] font-semibold" type="submit">Search</button>
          {rooms.length > 0 && <div className="md:col-span-6"><Select name="society" defaultValue={sp.society ?? ""} aria-label="Inside a society"><option value="">Everywhere</option>{rooms.map((s) => <option key={s.id} value={s.id}>only inside {s.name}</option>)}</Select></div>}
        </form>
      </Room>
      {r && (r.total === 0 ? <EmptyState title="Nothing matches" what={`No company, job, society or message you may see matches “${sp.q}”. Fewer words find more.`} /> : (
        <div className="grid gap-4">{groups.filter(([, hits]) => hits.length).map(([title, hits]) => (
          <Room key={title}><Meta>{title} · {hits.length}</Meta><div className="grid gap-2 mt-2">{hits.map((h) => <Link key={h.id} href={h.href} className="block"><Card tone="sunk" className="py-2 text-[13.5px]"><b>{h.title}</b><div className="text-ink-3 text-[12.5px]">{h.snippet}</div></Card></Link>)}</div></Room>
        ))}</div>
      ))}
    </div>
  );
}
