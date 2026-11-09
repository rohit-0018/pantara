// The project page's side cards (2026-11-02). Who is in the project: the owner, every invited or joined company with its part, the invitation the reader can answer here
// (Join or Decline, QA row 31), and the owner's invite form. Beside it, everything that has happened, oldest first.
import Link from "next/link";
import { fmtDateTime, type Fmt } from "@/core/when";
import { Input } from "@/ui/prim";
import { ActForm } from "@/ui/ActForm";
import { stateWord } from "@/ui/labels";
import { inviteCompanyAction, respondProjectAction } from "@/app/_actions/projects";
import type { ProjectView } from "../project-queries";
import { Faced } from "@/ui/FaceName";

type Gate = { ok: true } | { ok: false; why: string };

export function Invitation({ p, gate }: { p: ProjectView; gate: () => Gate }) {
  if (!p.invitation) return null;
  return (
    <div className="rounded-[20px] bg-brand-soft p-5 md:p-6 grid gap-3 text-[14px]">
      <span><b><Faced face={p.company_face}>{p.company_name}</Faced></b> invites you into this project as <b>{p.invitation.part}</b>.</span>
      <div className="flex gap-2 flex-wrap">
        <ActForm gate={gate()} action={respondProjectAction} submit="Join" tone="brand" follow={false}><input type="hidden" name="projectId" value={p.id} /><input type="hidden" name="decision" value="join" /></ActForm>
        <ActForm gate={gate()} action={respondProjectAction} submit="Decline" tone="line" follow={false}><input type="hidden" name="projectId" value={p.id} /><input type="hidden" name="decision" value="decline" /></ActForm>
      </div>
    </div>
  );
}

export function Companies({ p, gate }: { p: ProjectView; gate: () => Gate }) {
  return (
    <section aria-labelledby="pc-h" className="arrive rounded-[18px] border border-line bg-surface p-4 grid gap-3" style={{ "--delay": "200ms" } as React.CSSProperties}>
      <h2 id="pc-h" className="text-[13.5px] font-semibold text-ink">Companies in the project</h2>
      <div className="grid gap-4">
        <ul className="grid gap-2.5 text-[13.5px]">
          <li className="flex items-center gap-2 flex-wrap"><b><Faced face={p.company_face}>{p.company_name}</Faced></b><span className="rounded-full bg-ink text-paper px-2.5 py-0.5 text-[11.5px] font-semibold">owner</span></li>
          {p.members.map((m) => <li key={m.company_id} className="flex items-center gap-2 flex-wrap"><Link className="underline font-semibold" href={`/record/${m.handle}`}><Faced face={m.face}>{m.name}</Faced></Link><span className="text-ink-2">{m.part}</span><span className="rounded-full bg-sunk px-2.5 py-0.5 text-[11.5px] font-semibold text-ink-2">{stateWord("project_member", m.state)}</span></li>)}
        </ul>
        {p.isOwner && <ActForm gate={gate()} action={inviteCompanyAction} submit="Invite" tone="line" className="grid gap-2" follow={false}><input type="hidden" name="projectId" value={p.id} /><div className="text-[14px] font-semibold pt-1">Invite a company</div><label className="grid gap-1.5"><span className="text-[13px] font-semibold">Their handle, as on their record</span><Input name="companyId" required placeholder="their-handle" /></label><label className="grid gap-1.5"><span className="text-[13px] font-semibold">Their part</span><Input name="part" required maxLength={200} placeholder="e.g. Builds the shell" /></label></ActForm>}
      </div>
    </section>
  );
}

export function Timeline({ p, tz }: { p: ProjectView; tz: Fmt }) {
  const stateOf: Record<string, string> = { posted: "open", accepted: "accepted", delivered: "delivered", confirmed: "confirmed", settled: "paid" };
  return (
    <section aria-labelledby="pt-h" className="arrive rounded-[18px] border border-line bg-surface p-4 grid gap-3" style={{ "--delay": "280ms" } as React.CSSProperties}>
      <h2 id="pt-h" className="text-[13.5px] font-semibold text-ink">Timeline</h2>
      <div tabIndex={0} role="region" aria-labelledby="pt-h" className="max-h-80 overflow-y-auto overscroll-contain [scrollbar-width:thin] rounded-[10px] focus-visible:outline-2 focus-visible:outline-brand focus-visible:outline-offset-2">
        {p.timeline.length === 0 ? <p className="text-[13px] text-ink-2">Nothing has happened yet.</p> : (
          <ol className="grid gap-2 text-[13px]">{p.timeline.map((t, i) => (
            <li key={i} className="grid grid-cols-[auto_minmax(0,1fr)] gap-3 items-center">
              <span aria-hidden className="w-[3px] h-[14px] rounded-[2px]" style={{ background: `var(--color-${stateOf[t.what] === "paid" ? "verified-deep" : stateOf[t.what] === "confirmed" ? "verified" : stateOf[t.what] === "accepted" ? "held" : stateOf[t.what] ?? "mute"})` }} />
              <span className="flex gap-2 flex-wrap items-baseline"><span className="font-mono whitespace-nowrap">{t.code}</span>{t.title && <span className="text-ink-2">{t.title}</span>}<span>{t.what}</span><span className="text-[12px] text-ink-3">{fmtDateTime(t.at, tz)}</span></span>
            </li>
          ))}</ol>
        )}
      </div>
    </section>
  );
}
