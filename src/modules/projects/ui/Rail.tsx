// The project's rail (2026-11-15): how it stands, who is in it, what has happened. One raised panel instead of three cards; below lg it is
// a strip under the head and the second and third sections start folded.
import Link from "next/link";
import { fmtDateTime, type Fmt } from "@/core/when";
import { Input } from "@/ui/prim";
import { ActForm } from "@/ui/ActForm";
import { stateWord } from "@/ui/labels";
import { inviteCompanyAction, respondProjectAction } from "@/app/_actions/projects";
import { Faced } from "@/ui/FaceName";
import { CountUp } from "@/ui/CountUp";
import type { ProjectView } from "../project-queries";
import { Chain } from "./chain";
import { RailFold } from "./RailFold";
import "./project.css";

type Gate = { ok: true } | { ok: false; why: string };

export function Invitation({ p, gate }: { p: ProjectView; gate: () => Gate }) {
  if (!p.invitation) return null;
  return (
    <div className="rounded-[20px] bg-brand-soft p-5 grid gap-3 text-[14px]">
      <span><b><Faced face={p.company_face}>{p.company_name}</Faced></b> invites you into this project as <b>{p.invitation.part}</b>.</span>
      <div className="flex gap-2 flex-wrap">
        <ActForm gate={gate()} action={respondProjectAction} submit="Join" tone="brand" follow={false}><input type="hidden" name="projectId" value={p.id} /><input type="hidden" name="decision" value="join" /></ActForm>
        <ActForm gate={gate()} action={respondProjectAction} submit="Decline" tone="line" follow={false}><input type="hidden" name="projectId" value={p.id} /><input type="hidden" name="decision" value="decline" /></ActForm>
      </div>
    </div>
  );
}

function Stat({ k, v, tone, room, note }: { k: string; v: number; tone: string; room: string; note: string }) {
  return (
    <div title={note} className="pj-tile rounded-[14px] px-2.5 py-2 grid gap-0.5 min-w-0 shadow-[inset_0_1px_0_rgba(255,255,255,.7)]" style={{ background: v > 0 ? room : "var(--color-sunk)" }}>
      <span className="font-display font-[800] text-[22px] leading-none tracking-[-0.03em] tabular-nums" style={{ color: v > 0 ? tone : "var(--color-ink-3)" }}><CountUp to={v} /></span>
      <span className="text-[10.5px] font-semibold text-ink-3 truncate">{k}</span>
    </div>
  );
}

function Progress({ p }: { p: ProjectView }) {
  const f = p.figures;
  const yours = p.jobs.find((j) => j.mine && !["confirmed", "paid"].includes(j.state));
  const ready = p.jobs.find((j) => j.derived === "open");
  const fields = new Map<string, number>(); for (const j of p.jobs) if (j.field_id) fields.set(j.field_id, (fields.get(j.field_id) ?? 0) + 1);
  const split = [...p.jobs.reduce((m, j) => m.set(j.hue_solid, (m.get(j.hue_solid) ?? 0) + 1), new Map<string, number>())];
  const field = [...fields].sort((a, b) => b[1] - a[1])[0]?.[0];
  const go = "btn-depth pj-press h-9 rounded-full text-[13px] font-semibold grid place-items-center";
  return (
    <section aria-labelledby="pp-h" className="grid gap-3.5 p-4">
      <div className="flex items-baseline justify-between gap-2">
        <h2 id="pp-h" className="text-[13.5px] font-semibold text-ink">Progress</h2>
        <span className="text-[12px] text-ink-3 tabular-nums">{f.closed} of {f.total} closed{f.stopped ? ` · ${f.stopped} ended` : ""}{p.unseen > 0 && `, ${p.unseen} not visible to you`}</span>
      </div>
      {p.jobs.length > 0 && <div className="grid gap-2"><Chain light height={6} segments={p.jobs.map((j) => ({ code: j.code, title: j.title, link: j.link, mine: j.mine }))} /></div>}
      <div className="grid grid-cols-4 gap-1.5">
        <Stat k="Ready" v={f.ready} tone="var(--color-verified-deep)" room="var(--color-verified-room)" note={f.ready ? "can be taken today" : "nothing free yet"} />
        <Stat k="Waiting" v={f.waiting} tone="var(--color-open-deep)" room="var(--color-open-room)" note="on an earlier job" />
        <Stat k="In hand" v={f.held} tone="var(--color-brand-ink)" room="var(--color-brand-soft)" note="being worked on" />
        <Stat k="Closed" v={f.closed} tone="var(--color-ink-2)" room="var(--color-sunk)" note={`of ${f.total}`} />
      </div>
      {split.length > 1 && <span aria-hidden className="pj-fill flex h-1.5 rounded-full overflow-hidden gap-px">{split.map(([hue, n]) => <span key={hue} style={{ flex: n, background: hue }} />)}</span>}
      {(yours || (ready && !p.isOwner) || !p.isOwner || field) && (
        <div className="grid gap-1.5">
          {yours ? <Link href={`/jobs/${yours.code}`} className={`${go} btn-dark bg-ink text-paper hover:opacity-90`}>Open your step {yours.code}</Link>
            : ready && !p.isOwner ? <Link href={`/jobs/${ready.code}`} className={`${go} btn-dark bg-ink text-paper hover:opacity-90`}>Look at {ready.code}, open now</Link> : null}
          {!p.isOwner && <Link href={`/record/${p.company_handle}`} className={`${go} border border-line hover:bg-sunk`}>Who is running it</Link>}
          {field && <Link href={`/market?field=${field}`} className={`${go} border border-line hover:bg-sunk`}>Open work in this field</Link>}
        </div>
      )}
    </section>
  );
}

function CompaniesList({ p, gate }: { p: ProjectView; gate: () => Gate }) {
  const row = "flex items-center gap-2.5 min-w-0";
  const dot = (name: string) => <span aria-hidden className="grid place-items-center size-6 rounded-full bg-sunk text-[10px] font-bold text-ink-2 shrink-0">{name.trim()[0]?.toUpperCase()}</span>;
  return (
    <div className="grid gap-3">
      <ul className="grid gap-2 text-[13px]">
        <li className={row}>{dot(p.company_name)}<b className="truncate"><Faced face={p.company_face}>{p.company_name}</Faced></b><span className="ml-auto shrink-0 rounded-full bg-ink text-paper px-2 py-0.5 text-[11px] font-semibold">owner</span></li>
        {p.members.map((m) => <li key={m.company_id} className={row}>{dot(m.name)}<span className="min-w-0 grid"><Link className="font-semibold truncate hover:underline" href={`/record/${m.handle}`}><Faced face={m.face}>{m.name}</Faced></Link><span className="text-[12px] text-ink-3 truncate">{m.part}</span></span><span className="ml-auto shrink-0 rounded-full bg-sunk px-2 py-0.5 text-[11px] font-semibold text-ink-2">{stateWord("project_member", m.state)}</span></li>)}
      </ul>
      {p.isOwner && (
        <details className="pj-fold group/inv">
          <summary className="btn-depth pj-press list-none cursor-pointer h-9 rounded-full border border-line bg-surface text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 w-full hover:border-ink/30 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink [&::-webkit-details-marker]:hidden"><span aria-hidden className="text-[16px] leading-none">+</span>Invite a company</summary>
          <ActForm gate={gate()} action={inviteCompanyAction} submit="Invite" tone="dark" className="grid gap-2.5 pt-3" follow={false}>
            <input type="hidden" name="projectId" value={p.id} />
            <label className="grid gap-1.5"><span className="text-[12.5px] font-semibold">Their handle, as on their record</span><Input name="companyId" required placeholder="their-handle" /></label>
            <label className="grid gap-1.5"><span className="text-[12.5px] font-semibold">Their part</span><Input name="part" required maxLength={200} placeholder="e.g. Builds the shell" /></label>
          </ActForm>
        </details>
      )}
    </div>
  );
}

const SHOWN = 5;
const BAR: Record<string, string> = { posted: "open", accepted: "held", delivered: "delivered", confirmed: "verified", settled: "verified-deep" };

function TimelineList({ p, tz }: { p: ProjectView; tz: Fmt }) {
  const all = [...p.timeline].reverse();
  const item = (t: (typeof all)[number], i: number) => (
    <li key={i} className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 items-start">
      <span aria-hidden className="mt-1 inline-block w-[3px] h-[11px] rounded-[2px] shrink-0" style={{ background: `var(--color-${BAR[t.what] ?? "mute"})` }} />
      <span className="grid gap-0.5 min-w-0"><span className="flex gap-x-2 flex-wrap items-baseline"><span className="font-mono text-[12px]">{t.code}</span><span className="font-semibold">{t.what}</span></span>
        <span className="text-[12px] text-ink-3 truncate">{t.title ? `${t.title} · ` : ""}{fmtDateTime(t.at, tz)}</span></span>
    </li>
  );
  if (all.length === 0) return <p className="text-[13px] text-ink-2">Nothing has happened yet.</p>;
  return (
    <div className="grid gap-3">
      <ol className="grid gap-2.5 text-[13px]">{all.slice(0, SHOWN).map(item)}</ol>
      {all.length > SHOWN && (
        <details className="pj-fold">
          <summary className="list-none cursor-pointer text-[12.5px] font-semibold text-brand-ink hover:underline w-fit [&::-webkit-details-marker]:hidden">See all {all.length}</summary>
          <ol className="grid gap-2.5 text-[13px] pt-2.5">{all.slice(SHOWN).map((t, i) => item(t, i + SHOWN))}</ol>
        </details>
      )}
    </div>
  );
}

export function Rail({ p, gate, tz }: { p: ProjectView; gate: () => Gate; tz: Fmt }) {
  return (
    <aside aria-label="About this project" className="pj-rail arrive rounded-[22px] border border-line bg-surface divide-y divide-line overflow-hidden lg:max-h-[calc(100dvh-68px-96px)] lg:overflow-y-auto overscroll-contain">
      <Progress p={p} />
      <RailFold id="pc-h" title="Companies" meta={String(p.members.length + 1)}><CompaniesList p={p} gate={gate} /></RailFold>
      <RailFold id="pt-h" title="Timeline" meta={p.timeline.length ? String(p.timeline.length) : undefined}><TimelineList p={p} tz={tz} /></RailFold>
    </aside>
  );
}
