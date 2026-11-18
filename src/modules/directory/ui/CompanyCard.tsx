// One company in the directory (design/21), drawn as the Market draws a job: the company's mark and name at the head, a panel tinted
// from its corner with its lead field's colour (.co-card), the two figures a poster weighs (work others confirmed, the score), what
// it delivered lately, what it works in, and one primary action, Shortlist; inviting to a job, the shared page and writing to them
// sit behind one quiet More. The name's box covers the card, so a press anywhere opens the record; the controls sit above it.
import Link from "next/link";
import { fmtDate, type Fmt } from "@/core/when";
import { ActForm } from "@/ui/ActForm";
import { FieldMark } from "@/ui/proto";
import { DemoMark, Select } from "@/ui/prim";
import { Faced } from "@/ui/FaceName";
import { CompanyMark } from "@/ui/CompanyMark";
import { shortlistAction, unshortlistAction, inviteFromShortlistAction } from "@/app/_actions/directory";
import type { companies } from "../queries";

type Row = Awaited<ReturnType<typeof companies>>[number];
type FieldHue = { id: string; name: string; hue_solid: string; hue_room: string; hue_deep: string };
type Gate = { ok: true } | { ok: false; why: string };

const svg = { width: 13, height: 13, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true, className: "shrink-0" } as const;
const TRADE = <svg {...svg}><rect x="3" y="7" width="18" height="13" rx="2" /><path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M3 13h18" /></svg>;
const PLACE = <svg {...svg}><path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z" /><circle cx="12" cy="9.5" r="2.5" /></svg>;
const PEOPLE = <svg {...svg}><circle cx="9" cy="8" r="3.2" /><path d="M3.5 19c.6-3 2.8-4.5 5.5-4.5s4.9 1.5 5.5 4.5" /><path d="M16 5.2a3 3 0 0 1 0 5.6M18.5 19c-.3-1.6-1-2.8-2.1-3.6" /></svg>;

export function CompanyCard({ c, hue, tz, acting, gate, listed, openJobs }: {
  c: Row; hue: Record<string, FieldHue>; tz: Fmt | string; acting: boolean; gate: Gate; listed: boolean; openJobs: { id: string; code: string; title: string }[];
}) {
  const lead = hue[c.fields[0] ?? c.wanted[0] ?? ""];
  const tint = lead?.hue_solid ?? "var(--color-line)";
  const facts = [[TRADE, c.trade], [PLACE, c.location], [PEOPLE, c.size && (c.size === "1" ? "1 person" : `${c.size} people`)]] as const;
  return (
    // mk-card: the house hover (lift and a ring in the hue, read from the wrapper); co-card: the tinted panel and its hairline
    <article className="mk-card co-card relative rounded-[22px] p-5 flex flex-col gap-4 min-w-0 h-full" style={{ "--row-hue": tint } as React.CSSProperties}>
      <div className="flex items-start gap-3 min-w-0">
        <CompanyMark handle={c.handle} logo={c.logo} size={44} />
        <div className="grid gap-1 min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2 min-w-0">
            <Link href={`/record/${c.handle}`} className="font-display font-[800] text-[18px] leading-[1.15] tracking-[-0.025em] hover:underline break-words min-w-0 after:absolute after:inset-0 after:content-['']"><Faced face={c.face}>{c.name}</Faced></Link>
            {listed
              ? <span className="shrink-0 inline-flex items-center gap-1 h-6 px-2.5 rounded-full text-[11.5px] font-bold bg-brand text-[#1b1420]"><svg {...svg} width={11} height={11} strokeWidth={3}><path d="m5 12 5 5 9-10" /></svg>Shortlisted</span>
              : c.available && <span className="shrink-0 inline-flex items-center gap-1.5 h-6 text-[12px] font-semibold" style={{ color: "var(--color-verified-deep)" }}><span aria-hidden className="w-2 h-2 rounded-full" style={{ background: "var(--color-verified)", boxShadow: "0 0 0 3px color-mix(in srgb, var(--color-verified) 25%, transparent)" }} />Available</span>}
          </div>
          {/* the demo mark rides the handle's line on every card, so no card grows a line the others lack */}
          <span className="flex items-center gap-1 flex-wrap text-[12px] text-ink-2 min-w-0"><span className="truncate">@{c.handle}</span>{c.demo && <DemoMark />}</span>
        </div>
      </div>
      {facts.some(([, v]) => v) && (
        <div className="flex flex-wrap gap-x-3.5 gap-y-1 text-[12.5px] text-ink-2">
          {facts.map(([icon, v], i) => v && <span key={i} className="inline-flex items-center gap-1.5 min-w-0">{icon}<span className="break-words">{v}</span></span>)}
        </div>
      )}
      {(c.fields.length > 0 || c.wanted.length > 0) && (
        <div className="flex gap-1.5 flex-wrap">
          {c.fields.map((id) => hue[id] && (
            <span key={id} className="co-field inline-flex items-center gap-1.5 h-7 pl-1 pr-2.5 rounded-full text-[12px] font-semibold whitespace-nowrap" style={{ "--f-solid": hue[id].hue_solid, "--f-deep": hue[id].hue_deep } as React.CSSProperties}>
              <FieldMark id={id} name={hue[id].name} hue={{ solid: hue[id].hue_solid, room: hue[id].hue_room, deep: hue[id].hue_deep }} size={20} />{hue[id].name}
            </span>
          ))}
          {c.wanted.filter((id) => !c.fields.includes(id)).map((id) => hue[id] && <span key={id} className="inline-flex items-center h-7 px-2.5 rounded-full border border-dashed border-line text-[12px] font-semibold text-ink-2 whitespace-nowrap">wants {hue[id].name}</span>)}
        </div>
      )}
      {c.headline && <p className="text-[14px] leading-[1.45] line-clamp-2">{c.headline}</p>}
      <div className="grid grid-cols-2 rounded-[16px] bg-[color-mix(in_srgb,var(--color-sunk)_82%,transparent)]">
        <div className="px-4 py-3.5 grid gap-1 content-start">
          <span className="text-[12.5px] text-ink-2"><b className="font-display font-[800] text-[28px] leading-none text-ink tracking-[-0.03em] mr-1">{c.deliveries}</b> delivered</span>
          <span className="text-[11.5px] leading-[1.4] text-ink-2">{c.last_delivered ? <>confirmed by others,<br />last {fmtDate(c.last_delivered, tz)}</> : "none confirmed yet"}</span>
        </div>
        <div className="px-4 py-3.5 grid gap-1.5 content-start border-l border-line">
          {c.score === null ? <><span className="font-display font-[800] text-[20px] leading-[1.4]">Private</span><span className="text-[11.5px] text-ink-2">score kept private</span></> : <>
            <span className="text-[12.5px] text-ink-2"><b className="font-display font-[800] text-[28px] leading-none text-ink tracking-[-0.03em]">{c.score}</b><span className="mr-1">/100</span> score</span>
            <span aria-hidden className="h-1 rounded-full bg-[color-mix(in_srgb,var(--color-ink)_12%,transparent)] overflow-hidden"><span className="block h-full rounded-full" style={{ width: `${Math.max(2, Math.min(100, c.score))}%`, background: "var(--color-gold-lit)" }} /></span>
            <Link className="relative z-[1] w-fit text-[11.5px] text-ink-2 underline hover:text-ink" href={`/record/${c.handle}#score`}>How it is made</Link>
          </>}
        </div>
      </div>
      {c.delivered_titles.length > 0 && (
        <div className="grid gap-1.5 min-w-0">
          <span className="text-[10.5px] uppercase tracking-[0.1em] font-semibold text-ink-2">Delivered lately</span>
          <ul className="grid gap-1 min-w-0">
            {c.delivered_titles.map((t, i) => <li key={i} className="flex items-center gap-2 text-[13px] min-w-0"><span aria-hidden className="w-1.5 h-1.5 rounded-full shrink-0" style={{ background: tint }} /><span className="truncate">{t}</span></li>)}
          </ul>
        </div>
      )}
      {acting && (
        // the controls stand at the card's foot, so a row of cards lines its buttons up
        <div className="mt-auto grid gap-3 min-w-0">
          {c.mutuals > 0 && <p className="text-[12.5px] text-ink-2">{c.mutuals} {c.mutuals === 1 ? "company" : "companies"} you have both worked with</p>}
          <div className="relative z-[1] pt-3 border-t border-line flex gap-2 flex-wrap items-start">
            {listed // on the list already: the button takes it off again rather than repeat itself beside a Shortlisted mark
              ? <ActForm gate={gate} action={unshortlistAction} submit="Remove from shortlist" tone="line" follow={false} className="[&>div]:mt-0"><input type="hidden" name="companyId" value={c.id} /></ActForm>
              : <ActForm gate={gate} action={shortlistAction} submit="Shortlist" tone="brand" follow={false} className="[&>div]:mt-0"><input type="hidden" name="companyId" value={c.id} /></ActForm>}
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
        </div>
      )}
    </article>
  );
}
