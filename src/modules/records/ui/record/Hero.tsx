// The head of a record (legacy/src/app/record/[handle]/page.tsx, components/Standing.tsx), flat since the client call of 2026-11-26
// (35:34: "What is that in the background? Weird lines, text, like boxes ... needs to be in a clean, smooth format, like Home"): no tinted
// room, no security pattern, no rosette, no dashed ring and no tilting card. Who it is, its badges, the facts in one line, what the viewer
// can do here; on the right the Trust Score as one flat tile, the dial with its likely range and the line it has travelled. 2026-11-28
// ("why does all of it look bad"): the name a step smaller, as the Companies head; the facts each with its mark, as the company card draws
// them, rather than a line of words cut by dots; the people on Pantara said as that, not beside the company's size as a second count.
import { PlanBadge } from "@/ui/PlanBadge";
import { fmtDate, fmtMonth, type Fmt } from "@/core/when";
import { Label, Chip, Area, type Hue } from "@/ui/proto";
import { ScoreCard } from "@/ui/ScoreCard";
import { ButtonLink, DemoMark } from "@/ui/prim";
import { Faced } from "@/ui/FaceName";
import { audienceWords } from "@/core/visibility";
import type { RecordView } from "../../queries";
import { initialsFor } from "./initials";
import "./depth.css";
import "../person/person.css";

/** The cover's squares (the user, 2026-12-03: "do it like social media"): where each sits, its size and its colour. */
const COVER: [string, string, number, string][] = [["6%", "22%", 30, "var(--color-d-in)"], ["21%", "58%", 18, "var(--color-brand)"], ["38%", "18%", 24, "var(--color-d-in-deep)"], ["57%", "54%", 34, "var(--color-d-in)"], ["74%", "20%", 20, "var(--color-verified)"], ["89%", "50%", 26, "var(--color-d-in-deep)"]];

/** The record's colour is the teal of the prototype, read from the field tokens so it stays one palette. */
export const RECORD_HUE: Hue = { solid: "var(--color-d-in)", room: "var(--color-d-in-room)", deep: "var(--color-d-in-deep)" };
const VERIFIED: Hue = { solid: "var(--color-verified)", room: "var(--color-verified-room)", deep: "var(--color-verified-deep)" };

const svg = { width: 15, height: 15, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.9, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true, className: "shrink-0 text-ink-3" } as const;
const MARK = {
  trade: <svg {...svg}><rect x="3" y="7" width="18" height="13" rx="2" /><path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M3 13h18" /></svg>,
  place: <svg {...svg}><path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z" /><circle cx="12" cy="9.5" r="2.5" /></svg>,
  size: <svg {...svg}><circle cx="9" cy="8" r="3.2" /><path d="M3.5 19c.6-3 2.8-4.5 5.5-4.5s4.9 1.5 5.5 4.5" /><path d="M16 5.2a3 3 0 0 1 0 5.6M18.5 19c-.3-1.6-1-2.8-2.1-3.6" /></svg>,
  since: <svg {...svg}><rect x="3.5" y="5" width="17" height="15" rx="2.5" /><path d="M3.5 10h17M8 3v4M16 3v4" /></svg>,
  here: <svg {...svg}><circle cx="12" cy="8" r="3.5" /><path d="M5 20c.8-3.6 3.6-5.5 7-5.5s6.2 1.9 7 5.5" /></svg>,
};


/** Verified, as the Wire's badge reads it: the person check passed and, for a company, the company check too. */
export const isVerified = (r: RecordView) => { const id = r.score?.components?.identity; return !!id?.identityPassed && (r.company.kind === "individual" || !!id?.entityPassed); };

export function Hero({ r, tz, acts, views, available, plan, badges, own }: { r: RecordView; tz: Fmt | string; acts?: React.ReactNode; views?: React.ReactNode; available?: { note: string | null; until: Date | null } | null;
  /** Operator or House: its badge beside the name (Plans doc); drawn here only when `badges` is not given */ plan?: { code: string; name: string } | null;
  /** the badges this company wears (client call 2026-11-26: "their badges. Accredited investor, they've won a race badge"), composed by the page */ badges?: React.ReactNode;
  /** the viewer acts as this company and is not previewing: the only reader who gets the doors that change it */ own?: boolean }) {
  const c = r.company;
  const self = r.viewerKind === "self";
  const mine = own ?? self;
  const comp = r.score?.components;
  // a check that passed but does not make it verified yet is still said; verified, the badge says both
  const checks = comp && !isVerified(r) ? [comp.identity?.entityPassed && "Company checked", comp.identity?.identityPassed && "Person checked"].filter((x): x is string => !!x) : [];
  const licences = r.licences.filter((l) => l.confirmed_at);
  const trend = [...r.scoreHistory].reverse().map((h) => h.score);
  const facts = ([[MARK.trade, c.kind === "individual" ? ["Individual", c.trade].filter(Boolean).join(", ") : c.trade], [MARK.place, c.location],
    [MARK.size, c.kind !== "individual" && c.size && `${c.size} ${c.size === "1" ? "person" : "people"}`], [MARK.since, `Since ${fmtMonth(c.created_at, undefined, true)}`],
    [MARK.here, !(c.kind === "individual" && r.people === 1) && `${r.people} ${r.people === 1 ? "person" : "people"} on Pantara`]] as const).filter(([, v]) => !!v);
  const band = comp?.band && comp.band.hi > comp.band.lo ? comp.band : null;
  const marks = badges || plan || checks.length > 0 || licences.length > 0;
  return (
    <header className="rec-hero grid gap-8 lg:grid-cols-[minmax(0,1fr)_300px] items-start pb-8 border-b border-line">
      {/* a cover across the head, as a social page has, the picture standing over its foot */}
      <div aria-hidden className="rec-cover lg:col-span-2 -mb-8">{COVER.map(([x, y, sz, c], i) => <span key={i} style={{ "--x": x, "--y": y, "--s": `${sz}px`, "--c": c, "--i": i } as React.CSSProperties} />)}</div>
      <div className="grid gap-5 min-w-0">
        <div className="flex items-start gap-4 min-w-0 pl-4 md:pl-6">
          <span className="relative z-[1] shrink-0 -mt-10 md:-mt-12">{c.logo_file_id
            // eslint-disable-next-line @next/next/no-img-element -- served by our own /f route with visibility applied
            ? <img src={`/f/${c.logo_file_id}`} alt="" width={72} height={72} decoding="async" className="w-16 h-16 md:w-[72px] md:h-[72px] rounded-[18px] object-cover bg-surface border border-line shrink-0 shadow-[0_0_0_4px_var(--color-paper)]" />
            : <span aria-hidden className="w-16 h-16 md:w-[72px] md:h-[72px] rounded-[18px] grid place-items-center font-display font-[800] text-[24px] shrink-0 shadow-[0_0_0_4px_var(--color-paper)]" style={{ background: RECORD_HUE.room, color: RECORD_HUE.deep }}>{initialsFor(c.name, c.handle)}</span>}</span>
          {/* eslint-disable-next-line @next/next/no-img-element -- same route */}
          {c.photo_file_id && <img src={`/f/${c.photo_file_id}`} alt="" width={72} height={72} loading="lazy" decoding="async" className="w-16 h-16 md:w-[72px] md:h-[72px] rounded-[18px] object-cover bg-surface border border-line shrink-0" />}
          <div className="grid gap-2 min-w-0">
            <h1 className="font-display font-[800] text-[32px] md:text-[42px] leading-[0.95] tracking-[-0.04em] break-words"><Faced face={c.face} size={14}>{c.name}</Faced>{c.demo && <DemoMark />}</h1>
            <div className="flex items-center gap-x-2 gap-y-1.5 flex-wrap text-[13.5px] text-ink-2">
              <span>@{c.handle}</span>
              {c.state !== "active" && <Chip tone="quiet">{c.state}</Chip>}
              {!c.in_directory && self && <Chip tone="quiet">Not listed</Chip>}
              {available && <Chip hue={VERIFIED}>Available for work{available.until && ` until ${fmtDate(available.until, tz)}`}</Chip>}
            </div>
          </div>
        </div>
        {marks && (
          <div aria-label="Badges" role="group" className="flex items-center gap-1.5 flex-wrap">
            {badges ?? (plan && <PlanBadge code={plan.code} name={plan.name} />)}
            {checks.map((k) => <span key={k} className="inline-flex items-center h-6 px-2.5 rounded-full text-[11.5px] font-semibold bg-verified-room text-verified-deep whitespace-nowrap">{k}</span>)}
            {licences.map((l) => <span key={l.id} className="inline-flex items-center gap-1 h-6 px-2.5 rounded-full text-[11.5px] font-semibold whitespace-nowrap" style={{ background: "var(--color-d-le-room)", color: "var(--color-d-le-deep)" }}><span className="uppercase">{l.kind}</span> {l.number}</span>)}
          </div>
        )}
        {available?.note && <p className="text-[14px] leading-[1.45] max-w-[60ch]"><b className="font-semibold">Available:</b> {available.note}</p>}
        {c.headline && <p className="text-[16px] md:text-[17px] leading-[1.4] max-w-[60ch]">{c.headline}</p>}
        {c.summary && <p className="text-[14px] leading-[1.5] max-w-[70ch] text-ink-2">{c.summary}</p>}
        <ul className="flex gap-x-4 gap-y-1.5 flex-wrap text-[13.5px] text-ink-2" aria-label="About them">
          {facts.map(([mark, f], i) => <li key={i} className="inline-flex items-center gap-1.5 min-w-0">{mark}<span className="break-words">{f}</span></li>)}
        </ul>
        {mine && (
          <div className="flex gap-2 flex-wrap">
            <ButtonLink href="/settings#company" tone="brand">Edit the record</ButtonLink>
            <ButtonLink href="#credential" tone="quiet">Make a credential from this</ButtonLink>
            {!c.logo_file_id && <ButtonLink href="/settings#record" tone="quiet">Set a picture</ButtonLink>}
          </div>
        )}
        {acts}
        {views && <div className="max-w-[440px]">{views}</div>}
      </div>
      <aside aria-label="Trust Score" className="rec-score rec-tile grid gap-3 justify-items-center rounded-[20px] p-5 text-ink" style={{ "--tint": RECORD_HUE.solid } as React.CSSProperties}>
        {r.score ? (
          <>
            {/* the platform's one score card (ui/ScoreCard, Kirill 2026-12-03: "keep this design everywhere"), its likely range under it */}
            <ScoreCard value={r.score.value} size="lg" sub={band ? `Likely ${band.lo} to ${band.hi}` : undefined} />
            {trend.length > 1 && <Area points={trend} height={56} hue={RECORD_HUE.solid} className="w-full" labels={[...r.scoreHistory].reverse().map((h) => fmtDate(h.at, tz))} note={<><span>{fmtDate(r.scoreHistory[r.scoreHistory.length - 1]!.at, tz)}</span><span>{fmtDate(r.scoreHistory[0]!.at, tz)}</span></>} />}
            <a href="#score" className="justify-self-stretch text-center rounded-full bg-brand px-4 py-2 text-[13px] font-bold text-[#1b1420] transition-colors hover:bg-brand-lo">How this score is made</a>
          </>
        ) : (
          <div className="rounded-[16px] bg-sunk p-4 grid gap-1 w-full">
            <span className="text-[13px] font-semibold text-ink-2">Trust Score</span>
            <svg aria-hidden viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="text-ink-2"><rect x="5" y="10.5" width="14" height="10" rx="2.5" /><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" /></svg>
            <Label>Private</Label>
            <p className="text-[13px] text-ink-2">Shown to {c.score_audience === "counterparties" ? "companies it has worked with" : audienceWords(c.score_audience)} only.</p>
          </div>
        )}
      </aside>
    </header>
  );
}
