// The wall (legacy/src/components/Wall.tsx): every confirmed job, newest first unless pinned, each a row whose left rule is the
// tick, with the field, who accepted it (and their score, as they show it), the date and the price. The right column says where the work
// sits by field, how repeats are discounted, makes a credential in place, and names the rooms the company is in.
import Link from "next/link";
import { fmtDate, type Fmt } from "@/core/when";
import { pinJobAction, unpinJobAction, hideJobAction, unhideJobAction, makeCredentialAction } from "@/app/_actions/records";
import { ActForm } from "@/ui/ActForm";
import { H, Label, Money, Chip, StateMark } from "@/ui/proto";
import { EmptyState } from "@/ui/EmptyState";
import { Pill, Field, Input } from "@/ui/prim";
import type { RecordView } from "../../queries";
import type { RecordExtras } from "../../record-queries";
import { NamePeek } from "./NamePeek";
import { peekOf, type Peeks } from "./peeks";
import { initialsFor } from "./initials";
import "./plaque.css";

type Gate = () => { ok: true } | { ok: false; why: string };
type FieldHue = { id: string; name: string; hue_solid: string; hue_room: string; hue_deep: string };
const SHOWN = 12;


export function Wall({ r, x, tz, gate, all, moreHref, fields, credentials, showScore, scores, own, peek }: {
  r: RecordView; x: RecordExtras; tz: Fmt | string; gate: Gate; all: boolean; moreHref: string; fields: FieldHue[]; credentials: number | null; showScore: boolean;
  /** each poster's score as that poster shows it to this viewer (posterScores); missing or null prints none */
  scores?: Map<string, number | null>;
  /** the viewer acts as this company and is not previewing: pin, hide and the credential are theirs alone (a member of it acting as
   *  another company saw them too, and every press was the other company's) */
  own?: boolean;
  /** what each poster's name card says */ peek?: Peeks;
}) {
  const self = own ?? r.viewerKind === "self";
  const rows = all ? r.deliveries : r.deliveries.slice(0, SHOWN);
  const hueOf = new Map(fields.map((f) => [f.name, f]));
  const byField = new Map<string, number>();
  for (const d of r.deliveries) byField.set(d.field_name, (byField.get(d.field_name) ?? 0) + 1);
  const columns = [...byField.entries()].sort((a, z) => z[1] - a[1]).map(([name, n]) => ({ label: name, value: n, hue: hueOf.get(name)?.hue_solid ?? "var(--color-mute)" }));
  const mid = new Map<string, bigint>();
  for (const cur of new Set(r.deliveries.map((j) => j.currency))) { const ps = r.deliveries.filter((j) => j.currency === cur).map((j) => j.price).sort((a, z) => (a < z ? -1 : a > z ? 1 : 0)); mid.set(cur, ps[Math.floor((ps.length - 1) / 2)]!); }
  const d = r.score?.components?.delivery;
  const share = r.concentration > 0 ? (Math.round(r.concentration * 100) >= 100 ? "all of it with one company" : `${Math.round(r.concentration * 100)}% of it with one company`) : null;
  return (
    // the side column only when it has something in it: an empty one pushed the wall's empty state off-centre (26 V-26)
    <section className={columns.length > 0 || (showScore && d && d.confirmed > 0) || (self && credentials !== null) || x.rooms.length > 0 ? "grid gap-6 lg:grid-cols-[1fr_340px] items-start" : "grid gap-6"}>
      <div className="grid gap-3 min-w-0">
        <H sub={<>{r.deliveriesTotal} confirmed{share && <> · {share}</>}</>}>The wall</H>
        {rows.length === 0 ? <EmptyState wide title="Nothing confirmed yet" what="A line appears here when a counterparty confirms a job was done. The company cannot write one itself." /> : (
          <ul className="rec-wall grid gap-4 pt-1">
            {rows.map((j, i) => (
              <li key={j.id} data-metal={j.price >= (mid.get(j.currency) ?? 0n) ? "brass" : "pewter"} className="rec-plaque pl-5 pr-5 md:pr-6 py-3.5 grid gap-2 md:grid-cols-[1fr_auto] md:items-center" style={{ "--i": i, "--color-ink": "#1b1420" /* the metal is the same in both themes, so its ink is too: the night's white ink vanished on brass */ } as React.CSSProperties}>
                <div className="grid gap-1 min-w-0">
                  <div className="flex items-center gap-2 min-w-0">
                    <span aria-hidden className="w-2.5 h-2.5 rounded-[3px] shrink-0" style={{ background: hueOf.get(j.field_name)?.hue_solid ?? j.hue_deep }} />
                    <Link className="font-semibold text-[15px] tracking-[-0.01em] hover:underline truncate" href={`/jobs/${j.code}`}>{j.title}</Link>
                  </div>
                  <div className="flex items-center gap-x-2 gap-y-1 flex-wrap text-[12.5px] text-ink-2 pl-[18px]">
                    <span className="rounded-full px-2 text-[11.5px] font-semibold" style={{ background: j.hue_room, color: j.hue_deep }}>{j.field_name}</span>
                    {j.state === "paid" && <StateMark state="paid" size="sm" />}
                    <span className="inline-flex items-center gap-1.5"><span aria-hidden className="font-bold" style={{ color: "var(--color-verified-deep)" }}>✓</span>for <span aria-hidden className="w-5 h-5 rounded-[6px] bg-sunk grid place-items-center text-[9.5px] font-bold text-ink">{initialsFor(j.poster_name, j.poster_handle)}</span><NamePeek name={j.poster_name} handle={j.poster_handle} face={j.poster_face} className="font-semibold text-ink" {...peekOf(peek, j.poster_handle)} />{scores?.get(j.poster_handle) != null && <span className="text-[11.5px] font-semibold text-ink-3 tabular-nums" title="their Trust Score, out of 100">{scores.get(j.poster_handle)}</span>}</span>{/* the poster posted it and counter-signed the delivery; this company took it (26 C-7) */}
                    {j.signed_by && j.signed_by !== j.poster_name ? <span>· counter-signed by {j.signed_by} of {j.poster_name}</span> : <span>· counter-signed by them</span>}
                    {j.demo && <Pill>demo</Pill>/* a demonstration job, not counted in the figures (24 E-8) */}
                    {j.pinned && <Pill>pinned</Pill>}
                    {j.hidden && <Pill>hidden from public</Pill>}
                  </div>
                  {self && (
                    <div className="flex gap-1.5 flex-wrap pl-[18px] pt-1">
                      {j.pinned ? <ActForm gate={gate()} action={unpinJobAction} submit="Unpin" tone="line" follow={false}><input type="hidden" name="jobId" value={j.id} /></ActForm> : <ActForm gate={gate()} action={pinJobAction} submit="Pin · show first" tone="line" follow={false}><input type="hidden" name="jobId" value={j.id} /></ActForm>}
                      {j.hidden ? <ActForm gate={gate()} action={unhideJobAction} submit="Show" tone="line" follow={false}><input type="hidden" name="jobId" value={j.id} /></ActForm> : <ActForm gate={gate()} action={hideJobAction} submit="Hide · off the public record (still counts)" tone="line" follow={false}><input type="hidden" name="jobId" value={j.id} /></ActForm>}
                    </div>
                  )}
                </div>
                <div className="flex items-baseline gap-3 justify-between md:justify-end pl-[18px] md:pl-0">
                  {j.confirmed_at && <span className="text-[12px] text-ink-3 whitespace-nowrap">{fmtDate(j.confirmed_at, tz)}</span>}
                  <Money minor={j.price} currency={j.currency} size={17} />
                </div>
              </li>
            ))}
          </ul>
        )}
        {!all && r.deliveries.length > SHOWN && <Link href={moreHref} scroll={false} className="justify-self-start rounded-full bg-surface px-4 py-2 text-[13px] font-semibold hover:bg-sunk">Show the other {r.deliveries.length - SHOWN}</Link>}
      </div>

      <div className="grid gap-3 content-start">
        {columns.length > 0 && (
          <div className="rounded-[20px] bg-surface p-5 grid gap-3">
            <Label>Where the work sits</Label>
            {/* one bar split by field, as Home splits the jobs open (2026-11-26: "like Home"); the fields by name under it, never their codes */}
            <div className="flex gap-[2px] h-3.5 w-full" role="img" aria-label={columns.map((c) => `${c.label} ${c.value}`).join(", ")}>
              {columns.map((c, i) => <span key={c.label} title={`${c.label} · ${c.value}`} className="grow-x h-full first:rounded-l-full last:rounded-r-full" style={{ flexGrow: c.value, flexBasis: 0, background: c.hue, "--delay": `${i * 60}ms` } as React.CSSProperties} />)}
            </div>
            <ul className="flex flex-wrap gap-x-3.5 gap-y-1 text-[12.5px] text-ink-2">
              {columns.map((c) => <li key={c.label} className="inline-flex items-center gap-1.5 min-w-0"><span aria-hidden className="size-2.5 shrink-0 rounded-[3px]" style={{ background: c.hue }} /><span className="truncate">{c.label}</span><b className="font-semibold text-ink tabular-nums">{c.value}</b></li>)}
            </ul>
          </div>
        )}
        {showScore && d && d.confirmed > 0 && (
          <div className="rounded-[20px] bg-surface p-5 grid gap-2">
            <Label>The repeat discount</Label>
            <p className="text-[13px] text-ink-2 leading-[1.5]">The k-th job for the same client counts for 1/k. {d.confirmed} confirmed {d.confirmed === 1 ? "job weighs" : "jobs weigh"} <b className="text-ink">{Math.round((d.alpha - 2) * 10) / 10}</b> once repeats are discounted, across {d.counterparties} different {d.counterparties === 1 ? "client" : "clients"}.</p>
          </div>
        )}
        {self && credentials !== null && (
          <div id="credential" className="rounded-[20px] bg-surface p-5 grid gap-2 scroll-mt-16">
            <div className="flex items-baseline justify-between gap-2"><h3 className="font-display font-[800] text-[17px] tracking-[-0.02em]">Portable credential</h3><span className="text-[12px] text-ink-3">{credentials === 0 ? "none valid" : `${credentials} valid`}</span></div>
            <p className="text-[13px] text-ink-2 leading-[1.5]">A signed page that proves the facts you tick, for anyone outside Pantara. What you do not tick is not on it.</p>
            {/* the same act and choices as Settings → Record; the links made are listed and revoked there */}
            <ActForm gate={gate()} action={makeCredentialAction} submit="Make the link" tone="line" follow={false} className="grid gap-2 text-[13px]">
              <div className="grid gap-1"><input type="hidden" name="fields" value="name" /><label className="flex gap-2 text-ink-2"><input type="checkbox" checked disabled readOnly />Name, always</label>{(["score", "deliveries", "fields", "licences", "identity"] as const).map((f) => <label key={f} className="flex gap-2"><input type="checkbox" name="fields" value={f} defaultChecked={f !== "identity"} />{f === "identity" ? "Identity checks" : f === "deliveries" ? "Confirmed deliveries" : f.charAt(0).toUpperCase() + f.slice(1)}</label>)}</div>
              <Field label="Expires in days (optional)"><Input name="expiresInDays" type="number" min={1} max={365} className="py-1.5" /></Field>
            </ActForm>
            <Link className="text-[13px] font-semibold hover:underline" href="/settings#record">See or revoke the links you made →</Link>
          </div>
        )}
        {x.rooms.length > 0 && (
          <div className="rounded-[20px] bg-surface p-5 grid gap-2.5">
            <Label>Rooms</Label>
            <div className="flex gap-1.5 flex-wrap">{x.rooms.map((s) => <Chip key={s.slug} href={`/societies/${s.slug}`} hue={{ solid: "var(--color-d-gr)", room: "var(--color-d-gr-room)", deep: "var(--color-d-gr-deep)" }}>{s.name}</Chip>)}</div>
          </div>
        )}
      </div>
    </section>
  );
}
