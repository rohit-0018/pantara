import Link from "next/link";
import { redirect } from "next/navigation";
import { viewer } from "@/core/session";
import { workList } from "@/modules/jobs/queries";
import { STATE_LABEL } from "@/modules/jobs/schema";
import { fieldCatalogue } from "@/modules/public/queries";
import { WorkSection } from "@/modules/jobs/ui/WorkRows";
import { Room, Display, Lead, Select, Input, ButtonLink } from "@/ui/prim";
import { EmptyState } from "@/ui/EmptyState";

export const metadata = { title: "My Work" };

type SP = { state?: string; field?: string; with?: string; from?: string; to?: string };

export default async function Work({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const actor = await viewer();
  if (!actor) redirect("/enter?to=/work");
  if (!actor.companyId) redirect("/settings");
  const [list, fields] = await Promise.all([workList(actor.companyId, { state: sp.state, field: sp.field, counterparty: sp.with, from: sp.from ? new Date(sp.from) : undefined, to: sp.to ? new Date(sp.to) : undefined }), fieldCatalogue()]);
  const filtered = !!(sp.state || sp.field || sp.with || sp.from || sp.to);
  return (
    <div className="grid gap-5 pt-2">
      <Room>
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div><Display>My Work</Display><Lead className="mt-2">Every job you hold and every job you posted, soonest deadline first. The controls here run the same acts as the job page.</Lead></div>
          <div className="flex gap-2"><ButtonLink href="/jobs/new" tone="quiet">Post a job</ButtonLink><ButtonLink href={`/work/export?${new URLSearchParams(Object.entries(sp).filter(([, v]) => v) as [string, string][]).toString()}`} tone="line">Export CSV</ButtonLink></div>
        </div>
        <form method="get" className="mt-4 grid md:grid-cols-[1fr_1fr_1fr_1fr_1fr_auto] gap-2 items-end">
          <Select name="state" defaultValue={sp.state ?? ""} aria-label="State"><option value="">Any state</option>{Object.entries(STATE_LABEL).filter(([k]) => k !== "draft").map(([k, v]) => <option key={k} value={k}>{v}</option>)}</Select>
          <Select name="field" defaultValue={sp.field ?? ""} aria-label="Field"><option value="">Any field</option>{fields.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}</Select>
          <Input name="with" defaultValue={sp.with ?? ""} placeholder="Counterparty handle" aria-label="Counterparty" />
          <Input name="from" type="date" defaultValue={sp.from ?? ""} aria-label="Posted from" />
          <Input name="to" type="date" defaultValue={sp.to ?? ""} aria-label="Posted to" />
          <button className="rounded-full bg-ink text-paper px-5 py-2.5 text-[13px] font-semibold" type="submit">Filter</button>
        </form>
        {filtered && <Link href="/work" className="underline text-[12.5px] mt-2 inline-block">Clear filters</Link>}
      </Room>
      {list.rows.length === 0 ? (
        <EmptyState title={filtered ? "Nothing matches" : "Nothing here yet"} what={filtered ? "Loosen a filter." : "Accept a job from the market or post one, and it appears here at once."} next={{ label: "Open the market", href: "/market" }} />
      ) : (
        <>
          <WorkSection actor={actor} title="Yours to move" rows={list.toMove} empty="Nothing waits on you." />
          <WorkSection actor={actor} title="Waiting on somebody else" rows={list.waiting.filter((r) => !list.toMove.includes(r))} empty="Nothing is waiting on anybody." />
          {list.overdue.length > 0 && <WorkSection actor={actor} title="Overdue" rows={list.overdue} empty="" />}
          <WorkSection actor={actor} title="Due next" rows={list.next} empty="No deadlines ahead." />
          {list.done.length > 0 && <WorkSection actor={actor} title="Done" rows={list.done} empty="" />}
          {list.ended.length > 0 && <WorkSection actor={actor} title="Ended without delivery" rows={list.ended} empty="" />}
        </>
      )}
    </div>
  );
}
