import { viewer } from "@/core/session";
import { fmtDate } from "@/core/when";
import Link from "next/link";
import { companiesForOps } from "@/modules/admin/queries";
import { Room, Display, Lead, Card, Pill } from "@/ui/prim";
import { EmptyState } from "@/ui/EmptyState";
import { stateWord } from "@/ui/labels";
import { readParams } from "@/core/params";
import { operatorOnly } from "@/app/(operator)/ops/guard";

export const metadata = { title: "Members" };

export default async function Members({ searchParams }: { searchParams: Promise<{ state?: string }> }) {
  await operatorOnly();
  const when = (await viewer())?.settings; // the operator reads dates in their own zone and format too
  const sp = await readParams(searchParams);
  const rows = await companiesForOps({ state: sp.state });
  return (
    <Room>
      <Display>Members</Display>
      <Lead className="mt-2">Every company account and its state. A state change always records a reason and tells the owners.</Lead>
      <nav aria-label="State" className="mt-3 flex gap-2 flex-wrap text-[12.5px]">{["", "active", "restricted", "suspended", "removed", "closed"].map((s) => <Link key={s} href={s ? `/ops/members?state=${s}` : "/ops/members"} className={`rounded-full px-3 py-1 whitespace-nowrap ${sp.state === s || (!sp.state && !s) ? "bg-ink text-paper" : "bg-sunk"}`} aria-current={sp.state === s || (!sp.state && !s) ? "page" : undefined}>{s ? stateWord("company", s) : "All"}</Link>)}</nav>
      {rows.length === 0 ? <div className="mt-5"><EmptyState title="No companies" what="Nobody has joined yet, or none is in this state." /></div> : (
        <div className="grid gap-2 mt-5">
          {rows.map((c) => (
            <Link key={c.id} href={`/ops/members/${c.id}`} className="block">
              <Card tone="sunk" className="py-3 text-[13px] flex items-center justify-between gap-3 flex-wrap">
                <span><b>{c.name}</b> <span className="text-ink-3">@{c.handle}</span> · {c.people} {c.people === 1 ? "person" : "people"} · since {fmtDate(c.created_at, when)}</span>
                <span><Pill>{stateWord("company", c.state)}</Pill>{c.state_reason && <span className="ml-2 text-ink-3">{c.state_reason}</span>}</span>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </Room>
  );
}
