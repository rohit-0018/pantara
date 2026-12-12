// Who is in the project (2026-11-02; compact in the side panel since Kirill, 2026-11-22): the owner, every invited or joined company
// with its part, and the owner's invite form one fold away. The invitation the reader can answer stands under the head (QA row 31).
import Link from "next/link";
import { Input } from "@/ui/prim";
import { ActForm } from "@/ui/ActForm";
import { stateWord } from "@/ui/labels";
import { inviteCompanyAction, respondProjectAction } from "@/app/_actions/projects";
import type { ProjectView } from "../project-queries";
import { Faced } from "@/ui/FaceName";
import { card, cardHead, cardTitle } from "./panel/card";

type Gate = { ok: true } | { ok: false; why: string };
const initials = (name: string) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join("");

export function Invitation({ p, gate }: { p: ProjectView; gate: () => Gate }) {
  if (!p.invitation) return null;
  return (
    <div className="rounded-[20px] border border-line bg-[color-mix(in_srgb,var(--color-brand)_12%,var(--color-surface))] p-4 md:p-5 flex items-center gap-x-4 gap-y-3 flex-wrap text-[14px]">
      <span className="min-w-0 flex-1"><b><Faced face={p.company_face}>{p.company_name}</Faced></b> invites you in as <b>{p.invitation.part}</b>.</span>
      <div className="flex gap-2 flex-wrap">
        <ActForm gate={gate()} action={respondProjectAction} submit="Join" tone="brand" follow={false}><input type="hidden" name="projectId" value={p.id} /><input type="hidden" name="decision" value="join" /></ActForm>
        <ActForm gate={gate()} action={respondProjectAction} submit="Decline" tone="line" follow={false}><input type="hidden" name="projectId" value={p.id} /><input type="hidden" name="decision" value="decline" /></ActForm>
      </div>
    </div>
  );
}

function Face({ name }: { name: string }) {
  return <span aria-hidden className="grid place-items-center size-7 shrink-0 rounded-full bg-sunk text-[10.5px] font-bold text-ink-2">{initials(name)}</span>;
}

export function Companies({ p, gate }: { p: ProjectView; gate: () => Gate }) {
  const joined = p.members.filter((m) => m.state === "joined").length;
  const invited = p.members.filter((m) => m.state === "invited").length; // a company that declined or left is not still invited (tester 2026-12-12)
  return (
    <section aria-labelledby="pc-h" className={card} style={{ "--delay": "240ms" } as React.CSSProperties}>
      <div className={cardHead}>
        <h2 id="pc-h" className={cardTitle}>Companies</h2>
        <span className="text-[12px] text-ink-3">{1 + joined} in it{invited ? ` · ${invited} invited` : ""}</span>
      </div>
      <ul className="grid gap-2.5 text-[13px]">
        <li className="flex items-center gap-2.5 min-w-0"><Face name={p.company_name} /><Link href={`/record/${p.company_handle}`} title={p.company_name} className="font-semibold text-ink line-clamp-2 break-words min-w-0 hover:underline"><Faced face={p.company_face}>{p.company_name}</Faced></Link><span className="ml-auto shrink-0 rounded-full bg-[color-mix(in_srgb,var(--color-brand)_15%,var(--color-surface))] text-brand-ink px-2 h-[22px] inline-flex items-center text-[11px] font-semibold">Owner</span></li>
        {p.members.map((m) => (
          <li key={m.company_id} className="flex items-center gap-2.5 min-w-0">
            <Face name={m.name} />
            <span className="grid min-w-0"><Link className="font-semibold text-ink line-clamp-2 break-words hover:underline" title={m.name} href={`/record/${m.handle}`}><Faced face={m.face}>{m.name}</Faced></Link><span className="text-[11.5px] text-ink-3 break-words line-clamp-2" title={m.part}>{m.part}</span></span>
            <span className="ml-auto shrink-0 rounded-full bg-sunk px-2 h-[22px] inline-flex items-center text-[11px] font-semibold text-ink-2">{stateWord("project_member", m.state)}</span>
          </li>
        ))}
      </ul>
      {p.isOwner && (
        <details data-fold-action className="group rounded-[12px] bg-sunk">
          <summary className="cursor-pointer list-none flex items-center gap-2 px-3 h-10 text-[13px] font-semibold text-ink [&::-webkit-details-marker]:hidden">
            <span aria-hidden className="grid place-items-center size-5 rounded-full bg-brand text-[#1b1420] text-[14px] leading-none font-bold transition-transform duration-200 group-open:rotate-45 motion-reduce:transition-none">+</span>Invite a company
          </summary>
          <ActForm gate={gate()} action={inviteCompanyAction} submit="Invite" tone="line" className="grid gap-2.5 px-3 pb-3" follow={false}>
            <input type="hidden" name="projectId" value={p.id} />
            <label className="grid gap-1.5"><span className="text-[12.5px] font-semibold">Their handle, as on their record</span><Input name="companyId" required placeholder="their-handle" /></label>
            <label className="grid gap-1.5"><span className="text-[12.5px] font-semibold">Their part</span><Input name="part" required maxLength={200} placeholder="e.g. Builds the shell" /></label>
          </ActForm>
        </details>
      )}
    </section>
  );
}
