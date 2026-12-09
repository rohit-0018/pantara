// The head of a record (legacy/src/app/record/[handle]/page.tsx, components/Standing.tsx), flat since the client call of 2026-11-26
// (35:34: "What is that in the background? Weird lines, text, like boxes ... needs to be in a clean, smooth format, like Home"): no tinted
// room, no security pattern, no rosette, no dashed ring and no tilting card. Who it is, its badges, the facts in one line, what the viewer
// can do here; on the right the Trust Score as one flat tile, the dial with its likely range and the line it has travelled. 2026-11-28
// ("why does all of it look bad"): the name a step smaller, as the Companies head; the facts each with its mark, as the company card draws
// them, rather than a line of words cut by dots; the people on Pantara said as that, not beside the company's size as a second count.
import { PlanBadge } from "@/ui/PlanBadge";
import { fmtDate, type Fmt } from "@/core/when";
import { Label, Chip, type Hue } from "@/ui/proto";
import { ScoreCard } from "@/ui/ScoreCard";
import { Mark } from "@/ui/Mark";
import Link from "next/link";
import { Icon } from "@/ui/icons";
import { ButtonLink, DemoMark } from "@/ui/prim";
import { Faced } from "@/ui/FaceName";
import { audienceWords } from "@/core/visibility";
import type { RecordView } from "../../queries";
import { initialsFor } from "./initials";
import "./depth.css";
import "../person/person.css";


/** The record's colour is the teal of the prototype, read from the field tokens so it stays one palette. */
export const RECORD_HUE: Hue = { solid: "var(--color-d-in)", room: "var(--color-d-in-room)", deep: "var(--color-d-in-deep)" };

const svg = { width: 15, height: 15, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.9, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true, className: "shrink-0 text-ink-3" } as const;
const MARK = {
  trade: <svg {...svg}><rect x="3" y="7" width="18" height="13" rx="2" /><path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M3 13h18" /></svg>,
  place: <svg {...svg}><path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z" /><circle cx="12" cy="9.5" r="2.5" /></svg>,
  size: <svg {...svg}><circle cx="9" cy="8" r="3.2" /><path d="M3.5 19c.6-3 2.8-4.5 5.5-4.5s4.9 1.5 5.5 4.5" /><path d="M16 5.2a3 3 0 0 1 0 5.6M18.5 19c-.3-1.6-1-2.8-2.1-3.6" /></svg>,
};


/** A licence's kind in words ("audit-firm" reads "Audit firm"), not shouted in capitals. */
export const licenceWord = (kind: string) => { const w = kind.replace(/[-_]+/g, " ").trim(); return w.charAt(0).toUpperCase() + w.slice(1); };

/** Verified, as the Wire's badge reads it: the person check passed and, for a company, the company check too. */
export const isVerified = (r: RecordView) => { const id = r.score?.components?.identity; return !!id?.identityPassed && (r.company.kind === "individual" || !!id?.entityPassed); };

/** One pill of the name's row, as Home's account strip draws them. */
const PILL = "inline-flex items-center gap-2 h-9 px-3.5 rounded-full text-[13.5px] font-semibold whitespace-nowrap";

export function Hero({ r, tz, acts, views, available, plan, badges, own, stats }: { r: RecordView; tz: Fmt | string; acts?: React.ReactNode; views?: React.ReactNode; available?: { note: string | null; until: Date | null } | null;
  /** posts, followers, following, said in a row as a social profile does (the owner 2026-12-04) */ stats?: { posts: number; followers: number; following: number } | null;
  /** Operator or House: its badge beside the name (Plans doc); drawn here only when `badges` is not given */ plan?: { code: string; name: string } | null;
  /** the badges this company wears (client call 2026-11-26: "their badges. Accredited investor, they've won a race badge"), composed by the page */ badges?: React.ReactNode;
  /** the viewer acts as this company and is not previewing: the only reader who gets the doors that change it */ own?: boolean }) {
  const c = r.company;
  const self = r.viewerKind === "self";
  const mine = own ?? self;
  const comp = r.score?.components;
  // a check that passed but does not make it verified yet is still said; verified, the badge says both
  const checks = comp && !isVerified(r) ? [comp.identity?.entityPassed && "Company checked", comp.identity?.identityPassed && "Identity checked"].filter((x): x is string => !!x) : [];
  const licences = r.licences.filter((l) => l.confirmed_at);
  // what they do, where and how big (the client 2026-12-04: "what we display is as important as how"): the date they joined and how many
  // of them are on Pantara are said in the tiles and on the People tab under the head, so the head does not say them twice
  const facts = ([[MARK.trade, c.kind === "individual" ? ["Individual", c.trade].filter(Boolean).join(", ") : c.trade], [MARK.place, c.location],
    [MARK.size, c.kind !== "individual" && c.size && `${c.size} ${c.size === "1" ? "person" : "people"}`]] as const).filter(([, v]) => !!v);
  const marks = badges || plan || checks.length > 0 || licences.length > 0;
  return (
    <header className="rec-hero grid pb-8 border-b border-line">
      {/* a social profile's head, as early Facebook drew one (the owner, 2026-12-04: "cover pic, avatar, name and our current plan next to it
          along with person checked, audit firm"; "use only the Pantara colours for the cover"): the cover in Pantara's ink with its own
          squares, the picture standing over its foot, the name with the plan and the checks beside it, the doors on the right */}
      <div aria-hidden className="rec-cover"><span className="rec-cover-mark"><Mark size={64} />Pantara</span></div>
      <div className="rec-head">
        <span className="rec-avatar">{c.logo_file_id
          // eslint-disable-next-line @next/next/no-img-element -- served by our own /f route with visibility applied
          ? <img src={`/f/${c.logo_file_id}`} alt="" width={136} height={136} decoding="async" className="size-full object-cover" />
          : <span aria-hidden className="size-full grid place-items-center font-display font-[800] text-[34px] md:text-[44px]">{initialsFor(c.name, c.handle)}</span>}
          {/* eslint-disable-next-line @next/next/no-img-element -- same route */}
          {c.photo_file_id && <img src={`/f/${c.photo_file_id}`} alt="" width={44} height={44} loading="lazy" decoding="async" className="rec-avatar-person" />}
          {/* the picture is changed on the picture itself (the owner 2026-12-08: "set a picture can be an edit icon in the avatar"), only for its own record */}
          {mine && (
            <Link href="/settings#record" aria-label={c.logo_file_id ? "Change the picture" : "Set a picture"} title={c.logo_file_id ? "Change the picture" : "Set a picture"}
              className="absolute -left-1.5 -bottom-1.5 grid place-items-center size-10 rounded-full bg-ink text-paper shadow-[0_0_0_3px_var(--color-surface)] transition-transform duration-200 hover:scale-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink motion-reduce:transition-none">
              <Icon name="pencil" size={17} />
            </Link>
          )}
        </span>
        <div className="rec-head-who">
          <div className="flex items-center gap-x-2.5 gap-y-2 flex-wrap">
            <h1 className="font-display font-[800] text-[30px] md:text-[40px] leading-[1] tracking-[-0.04em] break-words"><Faced face={c.face} size={14}>{c.name}</Faced>{c.demo && <DemoMark />}</h1>
            {marks && (
              // the plan, the checks and the licences as Home's identity pills draw them (the owner 2026-12-04: "use the same UI" as Home's
              // "Identity checked"): one height, an icon and the words, each check in its colour with a ring; .rec-badges sizes the shared pills
              <span aria-label="Badges" role="group" className="rec-badges flex items-center gap-2 flex-wrap">
                {badges ?? (plan && <PlanBadge code={plan.code} name={plan.name} />)}
                {checks.map((k) => <span key={k} className={`${PILL} text-verified-deep`} style={{ background: "color-mix(in srgb, var(--color-verified) 14%, transparent)", boxShadow: "inset 0 0 0 1px color-mix(in srgb, var(--color-verified) 45%, transparent)" }}><Icon name={k === "Company checked" ? "building" : "card"} size={16} />{k}</span>)}
                {licences.map((l) => <span key={l.id} className={PILL} style={{ background: "var(--color-d-le-room)", color: "var(--color-d-le-deep)", boxShadow: "inset 0 0 0 1px color-mix(in srgb, var(--color-d-le) 35%, transparent)" }}><Icon name="doc" size={15} />{licenceWord(l.kind)} {l.number}</span>)}
              </span>
            )}
          </div>
          <div className="flex items-center gap-x-2 gap-y-1.5 flex-wrap text-[14px] text-ink-2">
            <span>@{c.handle}</span>
            {facts.map(([mark, f], i) => <span key={i} className="inline-flex items-center gap-1.5 min-w-0"><span aria-hidden className="text-ink-4">·</span>{mark}<span className="break-words">{f}</span></span>)}
            {c.state !== "active" && <Chip tone="quiet">{c.state}</Chip>}
            {!c.in_directory && self && <Chip tone="quiet">Not listed</Chip>}
            {available && <span className="inline-flex items-center min-h-8 px-3.5 rounded-full text-[13px] font-semibold text-verified-deep" style={{ background: "color-mix(in srgb, var(--color-verified) 14%, transparent)", boxShadow: "inset 0 0 0 1px color-mix(in srgb, var(--color-verified) 45%, transparent)" }}>Available for work{available.until && ` until ${fmtDate(available.until, tz)}`}</span>}
          </div>
          {stats && (
            <ul className="rec-stats" aria-label="On Pantara">
              {([["posts", stats.posts, "post"], ["followers", stats.followers, "follower"], ["following", stats.following, null]] as const).map(([k, n, one]) => (
                <li key={k}><b className="tabular-nums">{n.toLocaleString("en-GB")}</b> {one ? (n === 1 ? one : `${one}s`) : "following"}</li>
              ))}
            </ul>
          )}
        </div>
      </div>
      <div className="rec-under">
        <div className="grid gap-4 min-w-0">
        {(c.headline || c.summary) && (
          <div className="grid gap-1.5 max-w-[72ch]">
            {c.headline && <p className="text-[16px] md:text-[17px] leading-[1.4] font-medium">{c.headline}</p>}
            {c.summary && <p className="text-[14px] leading-[1.5] text-ink-2">{c.summary}</p>}
          </div>
        )}
        {/* one primary and the rest one secondary style (the client 2026-12-04: "the buttons and display variants could do with more cleanup") */}
        {mine && (
          <div className="flex gap-2 flex-wrap">
            <ButtonLink href="/settings#company" tone="brand">Edit the record</ButtonLink>
            <ButtonLink href="#credential" tone="line">Make a credential from this</ButtonLink>
          </div>
        )}
        {acts}
        {views && <div className="max-w-[440px]">{views}</div>}
        </div>
      </div>
    </header>
  );
}

/** The Trust Score as one card for the record's right column, as X's sidebar holds a panel (the owner 2026-12-04: "a 3 column format like
 *  X"): the ring and its likely range, and the way to how it is made; private, it says to whom it is shown. */
export function RecordScore({ r }: { r: RecordView }) {
  const c = r.company;
  const comp = r.score?.components;
  const band = comp?.band && comp.band.hi > comp.band.lo ? comp.band : null;
  return (
    <aside aria-label="Trust Score" className="rec-side-card justify-items-center text-center">
      {r.score ? (
        <>
          <ScoreCard value={r.score.value} size="md" bare label="Trust Score" sub={band ? `Likely ${band.lo} to ${band.hi}` : undefined} />
          <a href="#score" className="justify-self-stretch rounded-full px-4 py-2 text-[13px] font-semibold text-ink outline outline-1 -outline-offset-1 outline-line transition-colors hover:bg-[color:var(--tint-brand)]">How this score is made</a>
        </>
      ) : (
        <span className="grid gap-0.5 justify-items-start text-left w-full">
          <Label>Trust Score</Label>
          <span className="text-[14px] font-semibold text-ink">Private</span>
          <span className="text-[12.5px] text-ink-2">Shown to {c.score_audience === "counterparties" ? "companies it has worked with" : audienceWords(c.score_audience)} only.</span>
        </span>
      )}
    </aside>
  );
}
