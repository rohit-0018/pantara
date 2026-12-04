// The wall (legacy/src/components/Wall.tsx): every confirmed job, newest first unless pinned. Since 2026-12-04 it is the Wall tab of the
// record's middle column (the owner: "put a tab, one for posts and one for wall, and clean up wall, it's looking so bad"): one quiet row per
// job as a card, the title and its price, then who confirmed it and when; no metal plaques and no side boxes. The owner's
// pin and hide sit under their row, and the portable credential under the list; the rooms moved to the right column.
import Link from "next/link";
import { fmtDate, type Fmt } from "@/core/when";
import { pinJobAction, unpinJobAction, hideJobAction, unhideJobAction, makeCredentialAction } from "@/app/_actions/records";
import { ActForm } from "@/ui/ActForm";
import { Money, StateMark } from "@/ui/proto";
import { EmptyState } from "@/ui/EmptyState";
import { ButtonLink, Pill, Field, Input } from "@/ui/prim";
import type { RecordView } from "../../queries";
import type { RecordExtras } from "../../record-queries";
import { NamePeek } from "./NamePeek";
import { peekOf, type Peeks } from "./peeks";
import { initialsFor } from "./initials";
import { Icon } from "@/ui/icons";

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
  void x; void showScore; // the field split and the repeat discount left the wall with its side boxes (2026-12-04); How the score is made says both
  return (
    <section aria-label="The wall" className="grid min-w-0">
      {rows.length === 0 ? <div className="p-4"><EmptyState title="Nothing confirmed yet" what="A line appears here when a counterparty confirms a job was done. The company cannot write one itself." /></div> : (
        <ul className="grid gap-3 p-4">
          {rows.map((j) => {
            const hue = hueOf.get(j.field_name);
            const score = scores?.get(j.poster_handle);
            return (
              // one job as a card (the owner 2026-12-04: "i want better cards"): its field and date, the title with the price, and under a
              // hairline the company that confirmed it, its score and the tick
              <li key={j.id} className="rec-job grid gap-3 rounded-[18px] bg-surface p-4">
                <div className="flex items-center justify-between gap-3 min-w-0">
                  <span className="flex items-center gap-1.5 flex-wrap min-w-0">
                    <span className="inline-flex items-center rounded-full px-2.5 h-6 text-[11.5px] font-semibold" style={{ background: hue?.hue_room ?? j.hue_room, color: hue?.hue_deep ?? j.hue_deep }}>{j.field_name}</span>
                    {j.state === "paid" && <StateMark state="paid" size="sm" />}
                    {j.demo && <Pill>demo</Pill>/* a demonstration job, not counted in the figures (24 E-8) */}
                    {j.pinned && <Pill>pinned</Pill>}
                    {j.hidden && <Pill>hidden from public</Pill>}
                  </span>
                  {j.confirmed_at && <span className="shrink-0 text-[12px] text-ink-3 whitespace-nowrap">{fmtDate(j.confirmed_at, tz)}</span>}
                </div>
                <div className="flex items-start justify-between gap-4 min-w-0">
                  <Link className="font-display font-[800] text-[17px] leading-[1.2] tracking-[-0.02em] text-ink hover:underline underline-offset-2 min-w-0 [overflow-wrap:anywhere]" href={`/jobs/${j.code}`}>{j.title}</Link>
                  <Money minor={j.price} currency={j.currency} size={19} weight={800} className="shrink-0 text-ink" />
                </div>
                {/* the poster posted it and counter-signed the delivery; this company took it (26 C-7) */}
                <div className="flex items-center gap-2.5 pt-3 border-t border-line min-w-0">
                  <span aria-hidden className="size-8 shrink-0 rounded-[10px] bg-sunk grid place-items-center text-[10.5px] font-bold text-ink">{initialsFor(j.poster_name, j.poster_handle)}</span>
                  <span className="grid min-w-0">
                    <span className="text-[11.5px] text-ink-3">{j.signed_by && j.signed_by !== j.poster_name ? `Counter-signed by ${j.signed_by} of` : "Confirmed by"}</span>
                    <NamePeek name={j.poster_name} handle={j.poster_handle} face={j.poster_face} className="font-semibold text-[13.5px] text-ink truncate" {...peekOf(peek, j.poster_handle)} />
                  </span>
                  <span className="ml-auto flex items-center gap-1.5 shrink-0">
                    {score != null && <span className="inline-flex items-center h-6 px-2 rounded-full bg-sunk text-[11.5px] font-semibold text-ink-2 tabular-nums" title="their Trust Score, out of 100">Score {score}</span>}
                    <span className="inline-flex items-center gap-1 h-6 px-2 rounded-full bg-verified-room text-verified-deep text-[11.5px] font-semibold"><Icon name="check" size={12} />Confirmed</span>
                  </span>
                </div>
                {self && (
                  <div className="flex gap-1.5 flex-wrap">
                    {j.pinned ? <ActForm gate={gate()} action={unpinJobAction} submit="Unpin" tone="line" follow={false}><input type="hidden" name="jobId" value={j.id} /></ActForm> : <ActForm gate={gate()} action={pinJobAction} submit="Pin · show first" tone="line" follow={false}><input type="hidden" name="jobId" value={j.id} /></ActForm>}
                    {j.hidden ? <ActForm gate={gate()} action={unhideJobAction} submit="Show" tone="line" follow={false}><input type="hidden" name="jobId" value={j.id} /></ActForm> : <ActForm gate={gate()} action={hideJobAction} submit="Hide · off the public record (still counts)" tone="line" follow={false}><input type="hidden" name="jobId" value={j.id} /></ActForm>}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
      {!all && r.deliveries.length > SHOWN && <div className="px-4 py-3 border-b border-line"><ButtonLink href={moreHref} scroll={false} tone="line" size="sm">Show the other {r.deliveries.length - SHOWN}</ButtonLink></div>}
      {self && credentials !== null && (
        <div id="credential" className="grid gap-2 px-4 py-4 border-b border-line scroll-mt-28">
          <div className="flex items-baseline justify-between gap-2"><h3 className="font-display font-[800] text-[16px] tracking-[-0.02em]">Portable credential</h3><span className="text-[12px] text-ink-3">{credentials === 0 ? "none valid" : `${credentials} valid`}</span></div>
          <p className="text-[13px] text-ink-2 leading-[1.5]">A signed page that proves the facts you tick, for anyone outside Pantara. What you do not tick is not on it.</p>
          {/* the same act and choices as Settings, Record; the links made are listed and revoked there */}
          <ActForm gate={gate()} action={makeCredentialAction} submit="Make the link" tone="line" follow={false} className="grid gap-2 text-[13px]">
            <div className="grid gap-1"><input type="hidden" name="fields" value="name" /><label className="flex gap-2 text-ink-2"><input type="checkbox" checked disabled readOnly />Name, always</label>{(["score", "deliveries", "fields", "licences", "identity"] as const).map((f) => <label key={f} className="flex gap-2"><input type="checkbox" name="fields" value={f} defaultChecked={f !== "identity"} />{f === "identity" ? "Identity checks" : f === "deliveries" ? "Confirmed deliveries" : f.charAt(0).toUpperCase() + f.slice(1)}</label>)}</div>
            <Field label="Expires in days (optional)"><Input name="expiresInDays" type="number" min={1} max={365} className="py-1.5" /></Field>
          </ActForm>
          <Link className="text-[13px] font-semibold hover:underline" href="/settings#record">See or revoke the links you made →</Link>
        </div>
      )}
    </section>
  );
}
