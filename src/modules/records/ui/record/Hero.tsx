// The tinted hero of a record (legacy/src/app/record/[handle]/page.tsx, components/Standing.tsx): who it is, what is checked, the
// facts in one line, and on the right the score as a dial with its likely range and the line it has travelled.
import { PlanBadge } from "@/ui/PlanBadge";
import { fmtDate, fmtMonth, type Fmt } from "@/core/when";
import { PRoom, Label, Chip, Dial, Area, type Hue } from "@/ui/proto";
import { ButtonLink, DemoMark } from "@/ui/prim";
import { Faced } from "@/ui/FaceName";
import { audienceWords } from "@/core/visibility";
import type { RecordView } from "../../queries";
import { Tilt } from "@/ui/fx/Tilt";
import { Guilloche } from "./Guilloche";
import "./depth.css";

/** The record's room is the teal of the prototype, read from the field tokens so it stays one palette. */
export const RECORD_HUE: Hue = { solid: "var(--color-d-in)", room: "var(--color-d-in-room)", deep: "var(--color-d-in-deep)" };

const initials = (name: string) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join("");

export function Hero({ r, tz, acts, views, available, plan }: { r: RecordView; tz: Fmt | string; acts?: React.ReactNode; views?: React.ReactNode; available?: { note: string | null; until: Date | null } | null; /** Operator or House: its badge beside the name (Plans doc) */ plan?: { code: string; name: string } | null }) {
  const c = r.company;
  const self = r.viewerKind === "self";
  const comp = r.score?.components;
  const checks = comp ? [comp.identity?.entityPassed && "Entity checked", comp.identity?.identityPassed && "Person checked"].filter((x): x is string => !!x) : [];
  const licences = r.licences.filter((l) => l.confirmed_at);
  const trend = [...r.scoreHistory].reverse().map((h) => h.score);
  const confirmed = comp?.delivery?.confirmed ?? 0;
  const foil = !r.score ? "sealed" : !confirmed || (comp?.band && comp.band.hi - comp.band.lo >= 20) ? "dim" : confirmed < 5 ? "1" : confirmed < 15 ? "2" : "3";
  const facts = [c.kind === "individual" ? "Individual" : "Company", c.trade, c.location, c.kind !== "individual" && c.size && `${c.size} ${c.size === "1" ? "person" : "people"}`].filter(Boolean) as string[];
  return (
    <PRoom tone="hue" hue={RECORD_HUE} className="grid gap-8 md:grid-cols-[1fr_300px] items-start">
      <div className="grid gap-5 min-w-0">
        <div className="flex items-start gap-4 min-w-0">
          {c.logo_file_id
            // eslint-disable-next-line @next/next/no-img-element -- served by our own /f route with visibility applied
            ? <img src={`/f/${c.logo_file_id}`} alt="" width={72} height={72} decoding="async" className="w-16 h-16 md:w-[72px] md:h-[72px] rounded-[16px] object-cover bg-surface shrink-0" />
            : <span aria-hidden className="w-16 h-16 md:w-[72px] md:h-[72px] rounded-[16px] bg-surface grid place-items-center font-display font-[800] text-[24px] shrink-0">{initials(c.name)}</span>}
          {/* eslint-disable-next-line @next/next/no-img-element -- same route */}
          {c.photo_file_id && <img src={`/f/${c.photo_file_id}`} alt="" width={72} height={72} loading="lazy" decoding="async" className="w-16 h-16 md:w-[72px] md:h-[72px] rounded-[16px] object-cover bg-surface shrink-0" />}
          <div className="grid gap-1.5 min-w-0">
            <h1 className="font-display font-[800] text-[34px] md:text-[56px] leading-[0.92] tracking-[-0.04em] break-words"><Faced face={c.face} size={14}>{c.name}</Faced>{c.demo && <DemoMark />}</h1>
            <div className="flex items-center gap-2 flex-wrap text-[13px]">
              <span className="font-mono">@{c.handle}</span>
              {plan && <PlanBadge code={plan.code} name={plan.name} />}
              {c.state !== "active" && <Chip tone="quiet">{c.state}</Chip>}
              {!c.in_directory && self && <Chip tone="quiet">not listed</Chip>}
              {available && <Chip hue={{ solid: "var(--color-verified)", room: "var(--color-surface)", deep: "var(--color-verified-deep)" }}>Available for work{available.until && ` until ${fmtDate(available.until, tz)}`}</Chip>}
              {checks.map((k) => <Chip key={k} hue={{ solid: "var(--color-verified)", room: "var(--color-surface)", deep: "var(--color-verified-deep)" }}>{k}</Chip>)}
              {licences.map((l) => <Chip key={l.id} hue={{ solid: "var(--color-d-le)", room: "var(--color-surface)", deep: "var(--color-d-le-deep)" }}><span className="uppercase">{l.kind}</span> <span className="font-mono whitespace-nowrap">{l.number}</span></Chip>)}
            </div>
          </div>
        </div>
        {available?.note && <p className="text-[14px] leading-[1.45] max-w-[60ch]"><b className="font-semibold">Available:</b> {available.note}</p>}
        {c.headline && <p className="text-[16px] md:text-[17px] leading-[1.4] max-w-[60ch]">{c.headline}</p>}
        {c.summary && <p className="text-[14px] leading-[1.5] max-w-[70ch]">{c.summary}</p>}
        <div className="flex gap-2 flex-wrap text-[13px]">
          {facts.map((f, i) => <span key={i} className="rounded-full bg-surface/80 px-3 py-1 font-semibold">{f}</span>)}
          <span className="rounded-full bg-surface/80 px-3 py-1 font-semibold">since {fmtMonth(c.created_at, undefined, true)}</span>
          {!(c.kind === "individual" && r.people === 1) && <span className="rounded-full bg-surface/80 px-3 py-1 font-semibold">{r.people} {r.people === 1 ? "person" : "people"}</span>}
        </div>
        {self && (
          <div className="grid gap-2 justify-items-start">
            <div className="flex gap-2 flex-wrap"><ButtonLink href="/settings#company" tone="brand">Edit the record</ButtonLink><ButtonLink href="#credential" tone="quiet">Make a credential from this</ButtonLink>{!c.logo_file_id && <ButtonLink href="/settings#record" tone="quiet">Set a picture</ButtonLink>}</div>
            <p className="text-[13px] font-semibold">Your history. You cannot write a word of it.</p>
          </div>
        )}
        {acts}
        {views && <div className="max-w-[440px]">{views}</div>}
      </div>
      <Tilt max={7} className={`rec-score rec-cred rec-foil-${foil} relative flex flex-col gap-3 items-center rounded-[18px] bg-surface text-ink p-5`}>
        <span aria-hidden className="rec-holo" />
        <Guilloche />
        <span aria-hidden className="absolute inset-0 rounded-[inherit] fx-sheen" />
        <div aria-hidden className="rec-cred-head"><svg className="rec-mono" viewBox="0 0 24 24" width="34" height="34" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round"><path d="M12 3.5l2.2 2.1 3-.4.5 3 2.7 1.4-1.3 2.4 1.3 2.4-2.7 1.4-.5 3-3-.4L12 20.5l-2.2-2.1-3 .4-.5-3-2.7-1.4L4.9 12 3.6 9.6l2.7-1.4.5-3 3 .4z" /><path d="M8.8 12.2l2.2 2.1 4.2-4.4" strokeWidth="1.8" strokeLinecap="round" /></svg></div>
        {r.score ? (
          <>
            <div className="rec-seal"><Dial value={r.score.value} size={150} hue={RECORD_HUE.solid} label="score, out of 100" sub={comp?.band && comp.band.hi > comp.band.lo ? <span className="grid gap-0.5"><span>Likely range {comp.band.lo}–{comp.band.hi}; it narrows as work is confirmed.</span>{!comp.delivery?.confirmed && <span>Why so wide: no confirmed work yet.</span>}</span> : undefined} /></div>
            {trend.length > 1 && <Area points={trend} height={56} hue={RECORD_HUE.solid} className="w-full" labels={[...r.scoreHistory].reverse().map((h) => fmtDate(h.at, tz))} note={<><span>{fmtDate(r.scoreHistory[r.scoreHistory.length - 1]!.at, tz)}</span><span>{fmtDate(r.scoreHistory[0]!.at, tz)}</span></>} />}
            <a href="#score" className="rounded-full bg-brand px-4 py-2 text-[13px] font-bold text-on-brand hover:bg-brand-lo">How this score is made ↓</a>
          </>
        ) : (
          <div className="rec-sealed rounded-[20px] bg-sunk p-5 grid gap-1 w-full"><svg aria-hidden viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><rect x="5" y="10.5" width="14" height="10" rx="2.5" /><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" /><circle cx="12" cy="15.5" r="1.2" fill="currentColor" stroke="none" /></svg><Label>Score</Label><p className="text-[13px]">The score is shown to {c.score_audience === "counterparties" ? "companies it has worked with" : audienceWords(c.score_audience)} only.</p></div>
        )}
        <span aria-hidden className="rec-glint" />
      </Tilt>
    </PRoom>
  );
}
