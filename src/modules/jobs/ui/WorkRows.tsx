// Rows and sections of the work list (SPEC §The work list · 3, 4, 5, 7).
import { fmtDate } from "@/core/when";
import Link from "next/link";
import type { Actor } from "@/core/session";
import { fmt } from "@/core/money";
import { Room, Card, Meta, Pill, Mono, ButtonLink } from "@/ui/prim";
import type { WorkRow } from "../queries";
import { STATE_LABEL } from "../schema";
import { JobControls } from "./JobControls";
import { allowed } from "@/core/authz";
import { WhyNot } from "@/ui/WhyNot";

export function WorkRowCard({ r, actor }: { r: WorkRow; actor: Actor }) {
  const tz = actor.settings;
  const counts = [r.offers > 0 && `${r.offers} offer${r.offers === 1 ? "" : "s"}`, r.questions > 0 && `${r.questions} question${r.questions === 1 ? "" : "s"}`, r.handOns > 0 && "a hand-on"].filter(Boolean);
  return (
    <Card tone="sunk" className="py-3 grid md:grid-cols-[1fr_auto] gap-3 items-start">
      <div className="min-w-0 text-[13.5px]">
        <div className="text-[12px] text-ink-3"><Mono>{r.code}</Mono> · <Pill hue={{ room: r.hue_room, deep: r.hue_deep }}>{r.field_name}</Pill> · <Pill>{STATE_LABEL[r.state]}</Pill>{r.overdue && <Pill className="ml-1">overdue</Pill>}{r.move && <Pill className="ml-1">{allowed(actor, "company.act", null).ok ? "your move" : "your company's move"}: {r.move}</Pill>}{!r.move && r.waitsOn && <span className="ml-1">· waits on {r.waitsOn}</span>}{r.fundingNote && <span className="ml-1">· {r.fundingNote}</span>}</div>
        <Link href={`/jobs/${r.code}`} className="font-semibold hover:underline block mt-0.5">{r.title}</Link>
        <div className="text-[12.5px] text-ink-3 mt-0.5">
          {r.mine ? <>for <Link className="underline" href={`/record/${r.poster_handle}`}>{r.poster_name}</Link></> : r.holder_name ? <>held by <Link className="underline" href={`/record/${r.holder_handle}`}>{r.holder_name}</Link></> : "nobody holds it yet"}
          {" · "}{fmt(r.price, r.currency)}{r.deadline && <> · due {fmtDate(r.deadline, tz)}</>}
          {counts.length > 0 && <> · <Link className="underline" href={`/jobs/${r.code}#threads`}>{counts.join(", ")}</Link></>}
        </div>
      </div>
      <div className="flex gap-2 items-start flex-wrap">{r.move?.startsWith("fund ") && allowed(actor, "company.act", null).ok && <ButtonLink href="/money#fund" tone="brand">Fund it</ButtonLink>}<JobControls job={r} actor={actor} compact iConfirmed={r.iConfirmed} quiet /></div>
    </Card>
  );
}

export function WorkSection({ title, rows, empty, actor }: { title: string; rows: WorkRow[]; empty: string; actor: Actor }) {
  return (
    <Room as="section">
      <Meta>{title} · {rows.length}</Meta>
      {rows.length > 0 && !allowed(actor, "company.act", null).ok && <WhyNot why={allowed(actor, "company.act", null).ok ? "" : (allowed(actor, "company.act", null) as { why: string }).why} className="mt-2" />}
      {rows.length === 0 ? <p className="text-[13px] text-ink-3 mt-2">{empty}</p> : <div className="grid gap-2 mt-3">{rows.map((r) => <WorkRowCard key={r.id} r={r} actor={actor} />)}</div>}
    </Room>
  );
}
