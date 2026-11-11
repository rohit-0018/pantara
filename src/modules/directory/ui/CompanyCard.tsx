// One company in the directory (design/21): the field's colour as the left rule, the two figures a poster weighs (work others
// confirmed, the score), what they work in, and one primary action, Shortlist; inviting to a job, the shared page and writing to
// them sit behind one quiet More.
import Link from "next/link";
import { fmtDate, type Fmt } from "@/core/when";
import { ActForm } from "@/ui/ActForm";
import { Chip } from "@/ui/proto";
import { themed } from "@/ui/themed";
import { DemoMark, Pill, Select } from "@/ui/prim";
import { Faced } from "@/ui/FaceName";
import { shortlistAction, unshortlistAction, inviteFromShortlistAction } from "@/app/_actions/directory";
import type { companies } from "../queries";
import "./directory.css";

type Row = Awaited<ReturnType<typeof companies>>[number];
type FieldHue = { id: string; name: string; hue_solid: string; hue_room: string; hue_deep: string };
type Gate = { ok: true } | { ok: false; why: string };

export function CompanyCard({ c, hue, tz, acting, gate, listed, openJobs }: {
  c: Row; hue: Record<string, FieldHue>; tz: Fmt | string; acting: boolean; gate: Gate; listed: boolean; openJobs: { id: string; code: string; title: string }[];
}) {
  const lead = hue[c.fields[0] ?? c.wanted[0] ?? ""];
  return (
    <article className="co-card rounded-[24px] bg-surface p-5 md:p-6 flex flex-col gap-3 min-w-0" style={lead ? ({ "--rule": lead.hue_solid } as React.CSSProperties) : undefined}>
      <div className="grid gap-0.5 min-w-0">
        <div className="flex items-start justify-between gap-2">
          <Link href={`/record/${c.handle}`} className="font-display font-[800] text-[20px] leading-[1.1] tracking-[-0.03em] hover:underline break-words min-w-0"><Faced face={c.face}>{c.name}</Faced></Link>
          {listed ? <Pill hue={{ room: "var(--color-verified-room)", deep: "var(--color-verified-deep)" }}>Shortlisted</Pill> : c.available ? <Pill hue={{ room: "var(--color-verified-room)", deep: "var(--color-verified-deep)" }}>available</Pill> : null}
        </div>
        {/* the mark on its own line on every card, not inline on some and wrapped on others; the meta wraps instead of hiding the size (26 V-33) */}
        {c.demo && <span className="-ml-1"><DemoMark /></span>}
        <div className="text-[12.5px] text-ink-2 break-words">@{c.handle}{c.trade && ` · ${c.trade}`}{c.location && ` · ${c.location}`}{c.size && ` · ${c.size === "1" ? "1 person" : `${c.size} people`}`}</div>
      </div>
      {c.headline && <p className="text-[13.5px] leading-[1.45] line-clamp-2">{c.headline}</p>}
      <div className="grid grid-cols-2 gap-[2px] rounded-[14px] overflow-hidden">
        <div className="co-fig bg-sunk px-3.5 py-3 grid gap-0.5" style={lead ? { background: themed(lead.hue_room) } : undefined}>
          <span className="text-[12.5px] text-ink-2"><b className="font-display font-[800] text-[30px] leading-none text-ink tracking-[-0.03em] mr-1" style={lead ? { color: themed(lead.hue_deep) } : undefined}>{c.deliveries}</b> delivered</span>
          <span className="text-[11.5px] text-ink-2">{c.last_delivered ? <>confirmed by others, last {fmtDate(c.last_delivered, tz)}</> : "none confirmed yet"}</span>
        </div>
        <div className="co-fig bg-sunk px-3.5 py-3 grid gap-0.5" style={lead ? { background: themed(lead.hue_room) } : undefined}>
          {c.score === null ? <><span className="font-display font-[800] text-[18px] leading-[1.45]">Private</span><span className="text-[11.5px] text-ink-2">score kept private</span></>
            : <><span className="text-[12.5px] text-ink-2"><b className="font-display font-[800] text-[30px] leading-none text-ink tracking-[-0.03em] mr-1" style={lead ? { color: themed(lead.hue_deep) } : undefined}>{c.score}</b>score</span><span className="text-[11.5px] text-ink-2">of 100, <Link className="underline" href={`/record/${c.handle}#score`}>how it is made</Link></span></>}
        </div>
      </div>
      {c.delivered_titles.length > 0 && <p className="text-[12.5px] text-ink-2 line-clamp-2"><b className="font-semibold text-ink">Delivered lately:</b> {c.delivered_titles.join(" · ")}</p>}
      {(c.fields.length > 0 || c.wanted.length > 0) && (
        <div className="flex gap-1.5 flex-wrap">
          {c.fields.map((id) => hue[id] && <Chip key={id} hue={{ solid: hue[id].hue_solid, room: hue[id].hue_room, deep: hue[id].hue_deep }} className="min-h-7 px-3 text-[12px]">{hue[id].name}</Chip>)}
          {c.wanted.filter((id) => !c.fields.includes(id)).map((id) => hue[id] && <Chip key={id} className="min-h-7 px-3 text-[12px]">wants {hue[id].name}</Chip>)}
        </div>
      )}
      {acting && c.mutuals > 0 && <p className="text-[12.5px] text-ink-2">{c.mutuals} {c.mutuals === 1 ? "company" : "companies"} you have both worked with</p>}
      {acting && (
        <div className="mt-auto pt-1 flex gap-2 flex-wrap items-start">
          {listed // on the list already: the button takes it off again rather than repeat itself beside a Shortlisted mark
            ? <ActForm gate={gate} action={unshortlistAction} submit="Remove from shortlist" tone="line" follow={false} className="[&>div]:mt-0"><input type="hidden" name="companyId" value={c.id} /></ActForm>
            : <ActForm gate={gate} action={shortlistAction} submit="Shortlist" tone="dark" follow={false} className="[&>div]:mt-0"><input type="hidden" name="companyId" value={c.id} /></ActForm>}
          <details className="group relative">
            <summary className="list-none cursor-pointer rounded-full border border-line px-4 py-2.5 text-[14px] font-semibold hover:bg-sunk [&::-webkit-details-marker]:hidden">More</summary>
            <div className="mt-2 grid gap-2 rounded-[16px] bg-sunk p-3 text-[13px] min-w-[240px]">
              {openJobs.length > 0 && (
                <ActForm gate={gate.ok ? gate : { ok: false, why: "" }} action={inviteFromShortlistAction} submit="Invite" tone="line" follow={false} className="grid [&>div]:mt-2">
                  <input type="hidden" name="companyId" value={c.id} />
                  <label className="grid gap-1 text-[12px] text-ink-2">Invite to one of your open jobs<Select name="jobId" className="py-1.5 text-[13px] max-w-[220px]">{openJobs.map((j) => <option key={j.id} value={j.id}>{j.code} · {j.title.slice(0, 40)}</option>)}</Select></label>
                </ActForm>
              )}
              <Link className="font-semibold hover:underline" href={`/with/${c.handle}`}>Your shared page →</Link>
              <Link className="font-semibold hover:underline" href={`/inbox?with=${c.handle}`}>Write to them →</Link>
            </div>
          </details>
        </div>
      )}
    </article>
  );
}
