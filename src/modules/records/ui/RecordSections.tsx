// The sections of a record, in the owner's order, each only when the resolver let its fields through.
import { fmtDate, type Fmt } from "@/core/when";
import { withdrawVouchAction } from "@/app/_actions/vouches";
import Link from "next/link";
import { fmt } from "@/core/money";
import { Card, Meta, Pill, Mono, Figure } from "@/ui/prim";
import { EmptyState } from "@/ui/EmptyState";
import { ActForm } from "@/ui/ActForm";
import { pinJobAction, unpinJobAction, hideJobAction, unhideJobAction } from "@/app/_actions/records";
import type { RecordView } from "../queries";
import { stateWord } from "@/ui/labels";

export function ScoreCard({ r, tz }: { r: RecordView; tz: Fmt | string }) {
  if (!r.score) return <Card><Meta>Score</Meta><p className="text-[13px] text-ink-3 mt-2">The score is shown to {r.company.score_audience} only.</p></Card>;
  const c = r.score.components;
  const last = r.scoreHistory[0];
  return (
    <Card>
      <Meta>Score</Meta>
      <div className="flex items-end gap-6 flex-wrap mt-1">
        <div><div className="font-display font-[800] text-[56px] tracking-[-0.04em] leading-none">{r.score.value}</div>{c.band && <div className="text-[12px] text-ink-3 mt-1">likely range {c.band.lo}–{c.band.hi} until more work is confirmed</div>}</div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-[12.5px]">
          <div><b>{c.identity?.points ?? 0}</b>/20 identity<div className="text-ink-3">{c.identity?.emailProven ? "email proven" : "email unproven"}{c.identity?.identityPassed ? ", person checked" : ""}{c.identity?.entityPassed ? ", entity checked" : ""}</div></div>
          <div><b>{c.profile?.points ?? 0}</b>/30 profile<div className="text-ink-3">{c.profile ? Object.values(c.profile.grounds).filter(Boolean).length : 0} of the 6 facts filled in</div></div>
          <div><b>{c.delivery?.points ?? 0}</b>/50 delivery<div className="text-ink-3">{c.delivery?.confirmed ?? 0} confirmed job{(c.delivery?.confirmed ?? 0) === 1 ? "" : "s"}, {c.delivery?.failures ?? 0} failed, with {c.delivery?.counterparties ?? 0} compan{(c.delivery?.counterparties ?? 0) === 1 ? "y" : "ies"}</div></div>
          <div><b>{c.paying?.points ?? 0}</b>/25 paying<div className="text-ink-3">{c.paying?.posted ? `${c.paying.onTime} of ${c.paying.posted} holds funded on time${c.paying.posted < 3 ? "; counts from the third job you post" : ""}` : "counts from the third job you post"}</div></div>
        </div>
      </div>
      <p className="text-[12px] text-ink-3 mt-3">Facts you supply yourself count for at most 50 of the 100; the rest is confirmed work and paying on time. Vouches never move it.{last && <> Last moved {fmtDate(last.at, tz)} to {last.score}.</>} <Link className="underline" href={`/record/${r.company.handle}/history`}>History</Link></p>
    </Card>
  );
}

export function Deliveries({ r, tz, gate }: { r: RecordView; tz: Fmt | string; gate?: () => { ok: true } | { ok: false; why: string } }) {
  const self = r.viewerKind === "self";
  return (
    <Card>
      <div className="grid grid-cols-3 gap-3 mb-3 text-[12.5px]">
        <div><div className="font-display font-[800] text-[22px] leading-none">{r.tallies.delivered}</div><div className="text-ink-3">delivered and confirmed</div></div>
        <div><div className="font-display font-[800] text-[22px] leading-none">{r.tallies.accepted}</div><div className="text-ink-3">taken on, ever</div></div>
        <div><div className="font-display font-[800] text-[22px] leading-none">{r.tallies.failed}</div><div className="text-ink-3">handed back after delivery or lost a dispute</div></div>
      </div>
      <Meta>Deliveries · {r.deliveriesTotal} confirmed{r.concentration > 0 && <> · {Math.round(r.concentration * 100) >= 100 ? "all of it with one company" : `${Math.round(r.concentration * 100)}% of it with one company`}</>}</Meta>
      {r.deliveries.length === 0 ? <EmptyState title="Nothing confirmed yet" what="A line appears here when a counterparty confirms a job was done. The company cannot write one itself." /> : (
        <ul className="mt-3 grid gap-2">{r.deliveries.map((d) => (
          <li key={d.id} className="flex items-start justify-between gap-3 flex-wrap text-[13.5px]">
            <div><Mono>{d.code}</Mono> · <Link className="font-semibold hover:underline" href={`/jobs/${d.code}`}>{d.title}</Link> · <Pill hue={{ room: d.hue_room, deep: d.hue_deep }}>{d.field_name}</Pill>{d.pinned && <Pill className="ml-1">pinned</Pill>}{d.hidden && <Pill className="ml-1">hidden from public</Pill>}
              <div className="text-[12.5px] text-ink-3">{fmt(d.price, d.currency)} · for <Link className="underline" href={`/record/${d.poster_handle}`}>{d.poster_name}</Link>{d.signed_by && <> · counter-signed by {d.signed_by}</>}{d.confirmed_at && <> · {fmtDate(d.confirmed_at, tz)}</>}{d.state === "paid" && " · settled"}</div></div>
            {self && <div className="flex gap-1">
              {d.pinned ? <ActForm gate={gate?.()} action={unpinJobAction} submit="Unpin" tone="line" follow={false}><input type="hidden" name="jobId" value={d.id} /></ActForm> : <ActForm gate={gate?.()} action={pinJobAction} submit="Pin · show first" tone="line" follow={false}><input type="hidden" name="jobId" value={d.id} /></ActForm>}
              {d.hidden ? <ActForm gate={gate?.()} action={unhideJobAction} submit="Show" tone="line" follow={false}><input type="hidden" name="jobId" value={d.id} /></ActForm> : <ActForm gate={gate?.()} action={hideJobAction} submit="Hide · off the public record (still counts)" tone="line" follow={false}><input type="hidden" name="jobId" value={d.id} /></ActForm>}
            </div>}
          </li>
        ))}</ul>
      )}
    </Card>
  );
}

export function DocumentsCard({ r, tz }: { r: RecordView; tz: Fmt | string }) {
  if (!r.documents.length && !r.licences.length) return <Card><Meta>Documents and licences</Meta><p className="text-[13px] text-ink-3 mt-2">None shown.</p></Card>;
  return (
    <Card>
      <Meta>Documents and licences</Meta>
      <ul className="mt-2 grid gap-1 text-[13.5px]">
        {r.licences.map((l) => <li key={l.id}>{l.kind} <Mono>{l.number}</Mono> · {l.confirmed_at ? <>confirmed by {l.confirmed_by_name ?? l.confirmed_by_email ?? "a verified member"} on {fmtDate(l.confirmed_at, tz)}</> : <span className="text-ink-3">declared, not yet confirmed by anyone outside the company</span>}</li>)}
        {r.documents.map((d) => <li key={d.id}><a className="underline" href={`/f/${d.file_id}`}>{d.title}</a> · {d.kind}{d.issued_by && <> · {d.issued_by}</>}{d.valid_until && <> · valid until {fmtDate(d.valid_until, tz)}</>}</li>)}
      </ul>
    </Card>
  );
}

type Given = Awaited<ReturnType<typeof import("@/modules/vouches/queries").vouchesBy>>;
export function VouchesCard({ r, given = [], gate }: { r: RecordView; given?: Given; gate?: () => { ok: true } | { ok: false; why: string } }) {
  const self = r.viewerKind === "self";
  const shown = given.filter((g) => g.state === "confirmed" || self);
  return (
    <Card>
      <Meta>Vouches</Meta>
      <p className="text-[12px] text-ink-3 mt-1">Vouches do not move the public score.</p>
      {r.vouches.length === 0 ? <p className="text-[13px] text-ink-3 mt-2">None confirmed.</p> : <ul className="mt-2 grid gap-1 text-[13.5px]">{r.vouches.map((v) => <li key={v.id}><Link className="underline" href={`/record/${v.from_handle}`}>{v.from_name}</Link> · {v.field_name} · {v.year}</li>)}</ul>}
      {shown.length > 0 && <><Meta className="mt-4">Vouched for</Meta><ul className="mt-2 grid gap-1 text-[13.5px]">{shown.map((g) => <li key={g.id} className="flex items-center gap-2 flex-wrap"><Link className="underline" href={`/record/${g.to_handle}`}>{g.to_name}</Link> · {g.field_name} · {g.year}{g.state !== "confirmed" && <Pill>{stateWord("vouch", g.state)}</Pill>}{self && g.state !== "superseded" && <ActForm gate={gate?.()} action={withdrawVouchAction} submit="Withdraw" tone="line" follow={false}><input type="hidden" name="vouchId" value={g.id} /></ActForm>}</li>)}</ul></>}
    </Card>
  );
}

export function PeopleCard({ r }: { r: RecordView }) {
  return (
    <Card>
      <Meta>People · {r.people}</Meta>
      {r.profiles.length === 0 ? <p className="text-[13px] text-ink-3 mt-2">{r.company.personal_profile_attached ? "No personal profiles written yet." : "Personal profiles are kept separate."}</p> : <ul className="mt-2 grid gap-2 text-[13.5px]">{r.profiles.map((p) => <li key={p.id}><b>{p.name ?? "A member"}</b> · {p.role}{p.headline && <> · {p.headline}</>}{p.bio && <p className="text-ink-2 mt-0.5 whitespace-pre-wrap">{p.bio}</p>}</li>)}</ul>}
    </Card>
  );
}

export function ViewsFigure({ r }: { r: RecordView }) {
  if (!r.views) return null;
  return <Figure value={r.views.n} label="opened your record in 30 days" source={r.views.countries.length ? `from ${r.views.countries.join(", ")}` : "country unknown"} />;
}
