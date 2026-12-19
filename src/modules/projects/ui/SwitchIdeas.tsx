// The switches "Make it a project" suggested (Checklist 31), each with why, off until the owner switches it on where it lives, or puts it
// aside. Nothing runs or spends credits from here.
import Link from "next/link";
import { ActForm } from "@/ui/ActForm";
import { dismissSwitchIdeaAction } from "@/app/_actions/projects";
import { IDEA_SAYS, type SwitchIdeaView, type IdeaKind } from "../switch-ideas";

type Gate = { ok: true } | { ok: false; why: string };

/** The Fold's one line. */
export function ideasLine(ideas: SwitchIdeaView[], on: Partial<Record<IdeaKind, boolean>>): string {
  const off = ideas.filter((i) => !on[i.kind]).length;
  return off ? `${off} suggested from the plan · off until you switch ${off === 1 ? "it" : "them"} on` : "All switched on";
}

export function SwitchIdeas({ projectId, ideas, on, canSet, gate }: { projectId: string; ideas: SwitchIdeaView[]; on: Partial<Record<IdeaKind, boolean>>; canSet: boolean; gate: () => Gate }) {
  return (
    <div className="grid gap-3">
      <p className="text-[13px] text-ink-2 leading-[1.4]">What the plan suggests running for this project. Each is off until you switch it on, and uses credits from your allowance only then.</p>
      <ul className="grid gap-2">{ideas.map((i) => { const s = IDEA_SAYS[i.kind]; return (
        <li key={i.kind} className="rounded-[14px] bg-paper p-3.5 grid gap-1.5">
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <span className="text-[14px] font-semibold">{s.title}</span>
            <span className={`ml-auto rounded-full px-2.5 py-0.5 text-[11.5px] font-semibold ${on[i.kind] ? "bg-verified-room text-verified-deep" : "bg-sunk text-ink-2"}`}>{on[i.kind] ? "On" : "Off · suggested"}</span>
          </div>
          <p className="text-[12.5px] text-ink-2">{i.why}</p>
          {!on[i.kind] && canSet && <div className="flex flex-wrap items-center gap-3">
            <Link href={s.where} className="tap-44 inline-flex items-center text-[13px] font-semibold text-ink underline underline-offset-2">Switch it on in {s.place}</Link>
            <ActForm gate={gate()} action={dismissSwitchIdeaAction} submit="Not now" tone="quiet" follow={false} className="[&>div]:mt-0">
              <input type="hidden" name="projectId" value={projectId} /><input type="hidden" name="kind" value={i.kind} />
            </ActForm>
          </div>}
        </li>); })}</ul>
    </div>
  );
}
