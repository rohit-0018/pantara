// "Let other founders start from this project" (Checklist Part 5 item 73): the owner's switch. On, the project's plans, what each job really
// cost, how long it took, its results and who did it are listed under Real plans for other founders to copy; money, messages and documents
// stay private. Server component; the switch is an InstantForm.
import Link from "next/link";
import { InstantForm } from "@/ui/InstantForm";
import { Switch } from "@/ui/Switch";
import { allowCopyAction } from "@/app/_actions/outcomes";

type Gate = { ok: true } | { ok: false; why: string };

export function CopyAllowed({ projectId, code, allowed, gate }: { projectId: string; code: string; allowed: boolean; gate: Gate }) {
  return (
    <div className="grid gap-2 text-[13px]">
      <p className="text-ink-2">Other founders can start from a real project: its plans, what each job really cost, how long it took, its results and who did it, so they can hire the same people. Your money, messages and documents stay private.</p>
      {gate.ok ? (
        <InstantForm action={allowCopyAction} className="flex items-center gap-3 flex-row-reverse justify-end">
          <input type="hidden" name="projectId" value={projectId} />
          <Switch name="allowed" label="Let other founders start from this project" defaultChecked={allowed} />
          <span className="font-semibold">Let other founders start from it</span>
        </InstantForm>
      ) : <p className="text-ink-3">{allowed ? "Other founders can start from it. " : "It is yours alone. "}{gate.why}</p>}
      {allowed && <Link href={`/projects/real/${code}`} className="underline underline-offset-2 justify-self-start">See it as they do</Link>}
    </div>
  );
}
