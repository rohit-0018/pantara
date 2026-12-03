// The lower sections of a record (legacy/src/app/record/[handle]/page.tsx): about, the projects its work sits inside, what is
// attached, vouches, the people, what the companies that paid wrote, and the work it accepted from others.
import Link from "next/link";
import { PersonCard } from "./PersonCard";
import { profileHref } from "../person/look";
import { fmtDate, type Fmt } from "@/core/when";
import { withdrawVouchAction } from "@/app/_actions/vouches";
import { ActForm } from "@/ui/ActForm";
import { H, Label, Chip } from "@/ui/proto";
import { Pill, DemoMark } from "@/ui/prim";
import { stateWord } from "@/ui/labels";
import { confirmerWords } from "../../schema";
import type { RecordView } from "../../queries";
import type { RecordExtras } from "../../record-queries";
import { NamePeek } from "./NamePeek";
import { peekOf, type Peeks } from "./peeks";

type Gate = () => { ok: true } | { ok: false; why: string };
const card = "rounded-[20px] bg-surface p-5 md:p-6";

export function About({ r }: { r: RecordView }) {
  const c = r.company;
  if (!c.description && r.fields.length === 0 && r.social.length === 0) return null;
  return (
    <section className="grid gap-3">
      <H>About</H>
      <div className={`${card} grid gap-3`}>
        {c.description && <p className="text-[14px] text-ink-2 max-w-[70ch] whitespace-pre-wrap leading-[1.55]">{c.description}</p>}
        {r.fields.length > 0 && <div className="flex gap-1.5 flex-wrap">{r.fields.map((f) => <Chip key={`${f.id}-${f.kind}`} hue={{ solid: f.hue_deep, room: f.hue_room, deep: f.hue_deep }}>{f.name}{f.kind === "wanted" && " · wants"}</Chip>)}</div>}
        {r.social.length > 0 && <div className="flex gap-3 text-[13px]">{r.social.map((s) => <a key={s.id} className="underline" href={s.url} rel="noopener nofollow">{s.kind}</a>)}</div>}
      </div>
    </section>
  );
}

/** Projects the work sits inside: the owner's view, since a project page opens only to its members. */
export function Projects({ x }: { x: RecordExtras }) {
  if (x.projects.length === 0) return null;
  const landed = x.projects.filter((p) => p.done === p.total).length;
  const held = x.projects.filter((p) => p.mine && p.done === p.total).length;
  return (
    <section className="grid gap-3">
      <H sub={`${landed} of ${x.projects.length} finished`}>Work inside projects</H>
      <div className={`${card} grid gap-4`}>
        <div className="grid grid-cols-3 gap-[2px] rounded-[16px] overflow-hidden">
          {[{ k: "Carried", n: x.projects.length, s: "projects you closed a job inside" }, { k: "Landed", n: landed, s: "of those, finished entirely" }, { k: "Held", n: held, s: "projects you ran yourself, closed" }].map((f) => (
            <div key={f.k} className="bg-sunk p-3 md:p-4 grid gap-0.5"><Label>{f.k}</Label><span className="font-display font-[800] text-[24px] leading-none">{f.n}</span><span className="text-[12px] text-ink-2">{f.s}</span></div>
          ))}
        </div>
        <ul className="grid">
          {x.projects.map((p) => (
            <li key={p.code} className="flex items-center justify-between gap-3 py-3 border-t border-line first:border-t-0">
              <div className="grid gap-0.5 min-w-0"><Link className="font-semibold text-[14px] hover:underline truncate" href={`/projects/${p.code}`}>{p.title}</Link><span className="text-[12.5px] text-ink-2">{p.theirs} of {p.total} closed by you</span></div>
              <Pill>{p.done === p.total ? "Closed" : "Still running"}</Pill>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/** Who may open what is attached, from the record's own field rule (Settings → Record); the file route applies the same rule. */
const mayOpen = (a: string | undefined) => a === "members" ? "Pantara members" : a === "counterparties" ? "companies it has worked with" : a === "nobody" ? "only the company" : "anyone";

export function Attached({ r, tz, own }: { r: RecordView; tz: Fmt | string; /** the viewer acts as this company: the "change" doors are theirs */ own?: boolean }) {
  const self = own ?? r.viewerKind === "self";
  const who = (f: "documents" | "licences") => (
    <span className="text-[12px] text-ink-3">Who may open this: <b className="font-semibold text-ink-2">{mayOpen(r.map[f])}</b>{self && <> · <Link className="underline" href="/settings#record">change</Link></>}</span>
  );
  return (
    <section id="licences" className="grid gap-3 scroll-mt-20">{/* a confirmed licence's notice lands here (gap P4-8) */}
      <H>Attached</H>
      {!r.documents.length && !r.licences.length ? <div className={card}><Label>Documents and licences</Label><p className="text-[13px] text-ink-2 mt-2">None shown.</p></div> : (
        <ul className="grid gap-2">
          {r.licences.map((l) => (
            <li key={l.id} className={`rounded-[20px] bg-surface px-5 md:px-6 py-4 flex items-center justify-between gap-3 flex-wrap`}>
              <div className="grid gap-0.5 min-w-0"><span className="font-semibold text-[14px]"><span className="uppercase">{l.kind}</span> <span className="whitespace-nowrap tabular-nums">{l.number}</span></span><span className="text-[12.5px] text-ink-2">{l.confirmed_at ? <>confirmed by {confirmerWords(l.confirmed_by_name, l.confirmed_by_company) ?? "a person whose identity check passed"} on {fmtDate(l.confirmed_at, tz)}{l.confirmed_by_demo && !r.company.demo && <> · <DemoMark /> a demonstration company&apos;s confirmation, not counted in the score</>}</> : "declared, not yet confirmed by anyone outside the company"}</span>{who("licences")}</div>
              <Pill hue={l.confirmed_at ? { room: "var(--color-verified-room)", deep: "var(--color-verified-deep)" } : undefined}>licence</Pill>
            </li>
          ))}
          {r.documents.map((d) => (
            <li key={d.id} className={`rounded-[20px] bg-surface px-5 md:px-6 py-4 flex items-center justify-between gap-3 flex-wrap`}>
              <div className="flex items-start gap-3 min-w-0">
                <span aria-hidden className="w-8 h-10 rounded-[6px] bg-sunk grid place-items-center text-[9.5px] font-bold text-ink-2 shrink-0">{d.mime === "application/pdf" ? "PDF" : "IMG"}</span>
                <div className="grid gap-0.5 min-w-0"><span className="font-semibold text-[14px] truncate">{d.title}</span><span className="text-[12.5px] text-ink-2">{d.kind}{d.issued_by && <> · {d.issued_by}</>}{d.valid_until && <> · valid until {fmtDate(d.valid_until, tz)}</>}</span>{who("documents")}</div>
              </div>
              <a className="text-[13px] font-semibold hover:underline" href={`/f/${d.file_id}`}>Open →</a>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

type Given = Awaited<ReturnType<typeof import("@/modules/vouches/queries").vouchesBy>>;
export function Vouches({ r, given = [], gate, own, peek }: { r: RecordView; given?: Given; gate?: Gate; /** the viewer acts as this company: Withdraw is theirs */ own?: boolean; peek?: Peeks }) {
  const self = own ?? r.viewerKind === "self";
  // the open offers it made are its own business: shown to its people, whichever company they act as now
  const shown = given.filter((g) => g.state === "confirmed" || r.viewerKind === "self");
  return (
    <section className="grid gap-3">
      <H sub="Two companies saying they worked together. Vouches do not move the public score.">Vouches</H>
      <div className={shown.length > 0 ? "grid md:grid-cols-2 gap-3" : "grid gap-3"}>{/* one card fills the row like its siblings (26 V-26) */}
        <div className={card}>
          <Label>Vouched for by</Label>{/* a vouch is both sides saying they worked together: who offered it, and that this company confirmed it (26 C-18) */}
          {r.vouches.length === 0 ? <p className="text-[13px] text-ink-2 mt-2">None confirmed.</p> : <ul className="mt-2 grid gap-1.5 text-[13.5px]">{r.vouches.map((v) => <li key={v.id} className="flex items-center gap-2 flex-wrap"><NamePeek name={v.from_name} handle={v.from_handle} face={v.from_face} className="font-semibold" {...peekOf(peek, v.from_handle)} /> · {v.field_name} · {v.year}{/* the confirming side may take it back too (gap P1-6) */}{self && <ActForm gate={gate?.()} action={withdrawVouchAction} submit="Withdraw" tone="line" follow={false} confirm={`Withdraw this vouch? It comes off both records. ${v.from_name} can offer you a new one after 30 days; you can offer them one at once.`}><input type="hidden" name="vouchId" value={v.id} /></ActForm>}</li>)}</ul>}
        </div>
        {shown.length > 0 && (
          <div className={card}>
            <Label>Vouches for</Label>
            <ul className="mt-2 grid gap-1.5 text-[13.5px]">{shown.map((g) => <li key={g.id} className="flex items-center gap-2 flex-wrap"><NamePeek name={g.to_name} handle={g.to_handle} face={g.to_face} className="font-semibold" {...peekOf(peek, g.to_handle)} /> · {g.field_name} · {g.year}{g.state !== "confirmed" && <Pill>{stateWord("vouch", g.state)}</Pill>}{self && g.state !== "superseded" && <ActForm gate={gate?.()} action={withdrawVouchAction} submit="Withdraw" tone="line" follow={false} confirm={`Withdraw this vouch? It comes off both records. You can offer ${g.to_name} a new one after 30 days; they can offer you one at once.`}><input type="hidden" name="vouchId" value={g.id} /></ActForm>}</li>)}</ul>
          </div>
        )}
      </div>
    </section>
  );
}

export function People({ r }: { r: RecordView }) {
  return (
    <section className="grid gap-3">
      <H sub={r.company.kind === "individual" && r.people === 1 ? "One person: the record is theirs." : `${r.people} ${r.people === 1 ? "person" : "people"} on the company.`}>People</H>
      {r.profiles.length === 0 ? <div className={card}><p className="text-[13px] text-ink-2">{r.company.personal_profile_attached ? "No personal profiles written yet." : "Personal profiles are kept separate."}</p></div> : (
        <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">{r.profiles.map((p) => <PersonCard key={p.id} p={p} showRole={r.company.kind !== "individual"} href={profileHref(r.company.handle, p.id)} handle={r.company.handle} />)}</div>
      )}
    </section>
  );
}

const SHOWN_VOICES = 6;
export function Voices({ x, tz, all, moreHref, peek }: { x: RecordExtras; tz: Fmt | string; all: boolean; moreHref: string; peek?: Peeks }) {
  if (x.voices.length === 0) return null;
  const rows = all ? x.voices : x.voices.slice(0, SHOWN_VOICES);
  return (
    <section className="grid gap-3">
      <H sub={`${x.acceptances} ${x.acceptances === 1 ? "acceptance" : "acceptances"} from ${x.voices.length} ${x.voices.length === 1 ? "company" : "companies"}`}>What the people who paid for it wrote</H>
      <ul className="grid gap-2">
        {rows.map((v) => (
          <li key={v.handle} className={`${card} grid gap-2`} style={{ boxShadow: "inset 3px 0 0 var(--color-line)" }}>
            <div className="flex items-baseline gap-x-3 gap-y-1 flex-wrap">
              <NamePeek name={v.name} handle={v.handle} face={v.face} className="font-semibold text-[14px]" {...peekOf(peek, v.handle)} />
              <span className="text-[12px] text-ink-3">{v.n} {v.n === 1 ? "acceptance" : "acceptances"}{v.n > 1 && <> · {fmtDate(v.first, tz)} to {fmtDate(v.last, tz)}</>}</span>
            </div>
            <blockquote className="pl-3 grid gap-1" style={{ boxShadow: "inset 2px 0 0 var(--color-line)" }}>
              <p className="text-[14px] leading-[1.5]">{v.latest.note ? <>&ldquo;{v.latest.note}&rdquo;</> : <span className="text-ink-2">Ticked without writing a line.</span>}</p>
              <span className="text-[12px] text-ink-3">{fmtDate(v.latest.at, tz)}</span>
            </blockquote>
          </li>
        ))}
      </ul>
      {!all && x.voices.length > SHOWN_VOICES ? <Link href={moreHref} scroll={false} className="justify-self-start text-[13px] font-semibold hover:underline">The {SHOWN_VOICES} who accepted the most, of {x.voices.length}. Show all →</Link> : null}
    </section>
  );
}

const SHOWN_ACCEPTED = 8;
export function AcceptedFromOthers({ x, tz, all, moreHref, peek }: { x: RecordExtras; tz: Fmt | string; all: boolean; moreHref: string; peek?: Peeks }) {
  if (x.accepted.length === 0) return null;
  const rows = all ? x.accepted : x.accepted.slice(0, SHOWN_ACCEPTED);
  return (
    <section className="grid gap-3">
      <H>Work they accepted from other people</H>
      <ul className="grid gap-2">
        {rows.map((a) => (
          <li key={a.id} className="rounded-[20px] bg-surface px-4 py-3 flex items-center gap-3 min-w-0">
            <span aria-hidden className="w-6 h-6 rounded-[7px] grid place-items-center text-[13px] font-bold shrink-0" style={{ background: "var(--color-verified-room)", color: "var(--color-verified-deep)" }}>✓</span>
            <div className="grid gap-0.5 min-w-0 flex-1">
              <span className="text-[13.5px] truncate">{a.note ? a.note : <Link className="hover:underline" href={`/jobs/${a.code}`}>{a.title}</Link>}</span>
              <span className="text-[12px] text-ink-2 truncate">{a.note && <><Link className="hover:underline" href={`/jobs/${a.code}`}>{a.title}</Link> · </>}<NamePeek name={a.name} handle={a.handle} face={a.face} className="font-semibold text-ink" {...peekOf(peek, a.handle)} /></span>
            </div>
            <span className="text-[12px] text-ink-3 whitespace-nowrap">{fmtDate(a.at, tz)}</span>
          </li>
        ))}
      </ul>
      {!all && x.accepted.length > SHOWN_ACCEPTED && <Link href={moreHref} scroll={false} className="justify-self-start rounded-full bg-surface px-4 py-2 text-[13px] font-semibold hover:bg-sunk">Show the other {x.accepted.length - SHOWN_ACCEPTED}</Link>}
    </section>
  );
}
